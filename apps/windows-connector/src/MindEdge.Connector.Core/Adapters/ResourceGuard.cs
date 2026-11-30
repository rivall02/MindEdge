using System.Diagnostics;
using System.Runtime.InteropServices;

namespace MindEdge.Connector.Core.Adapters;

public sealed record ResourceGuardEvent(string TaskId, string Reason, string Action, DateTimeOffset ObservedAt);

public sealed class ResourceGuard(AgentTaskStore tasks, CliAdapterStore adapters, LifecycleController lifecycle)
{
    public async Task<IReadOnlyList<ResourceGuardEvent>> EnforceAsync(CancellationToken cancellationToken = default)
    {
        var results = new List<ResourceGuardEvent>();
        var configurations = await adapters.LoadAsync(cancellationToken);
        foreach (var task in (await tasks.LoadAsync(cancellationToken)).Where(item => item.State == "running"))
        {
            var configuration = configurations.SingleOrDefault(item =>
                item.ProjectId == task.ProjectId && item.AdapterId == task.AdapterId);
            if (configuration is null) continue;
            string? reason = null;
            try
            {
                using var process = Process.GetProcessById(task.ProcessId);
                if (DateTimeOffset.UtcNow - task.StartedAt > TimeSpan.FromMinutes(configuration.MaximumDurationMinutes))
                    reason = $"Maximum execution duration ({configuration.MaximumDurationMinutes} minutes) was reached.";
                else if (process.WorkingSet64 > configuration.MaximumWorkingSetBytes)
                    reason = $"Working-set limit ({configuration.MaximumWorkingSetBytes} bytes) was reached.";
                else if (TryGetBatteryPercent(out var percent, out var onBattery) && onBattery && percent <= configuration.StopOnBatteryPercent)
                    reason = $"Battery reached {percent}%, at or below the configured safety threshold.";
            }
            catch (ArgumentException)
            {
                await tasks.SaveAsync(task with { State = "stopped", UpdatedAt = DateTimeOffset.UtcNow }, cancellationToken);
                continue;
            }
            if (reason is null) continue;
            await lifecycle.PauseAsync(task.TaskId, cancellationToken);
            results.Add(new ResourceGuardEvent(task.TaskId, reason, "paused_waiting_for_approval", DateTimeOffset.UtcNow));
        }
        return results;
    }

    private static bool TryGetBatteryPercent(out int percent, out bool onBattery)
    {
        percent = 255;
        onBattery = false;
        if (!OperatingSystem.IsWindows() || !GetSystemPowerStatus(out var status) || status.BatteryLifePercent == 255) return false;
        percent = status.BatteryLifePercent;
        onBattery = status.AcLineStatus == 0;
        return true;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct SystemPowerStatus
    {
        public byte AcLineStatus;
        public byte BatteryFlag;
        public byte BatteryLifePercent;
        public byte SystemStatusFlag;
        public uint BatteryLifeTime;
        public uint BatteryFullLifeTime;
    }

    [DllImport("kernel32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GetSystemPowerStatus(out SystemPowerStatus systemPowerStatus);
}
