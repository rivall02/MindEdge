using System.Diagnostics;
using System.Runtime.InteropServices;

namespace MindEdge.Connector.Core.Adapters;

public sealed record ResourceGuardEvent(string TaskId, string Reason, string Action, DateTimeOffset ObservedAt,
    string Evidence = "", bool RequiresApprovalBeforeResume = true);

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
            var evidence = new List<string>();
            try
            {
                using var process = Process.GetProcessById(task.ProcessId);
                evidence.Add($"working_set_bytes={process.WorkingSet64}");
                var cpu = process.TotalProcessorTime.TotalMilliseconds;
                await Task.Delay(500, cancellationToken);
                process.Refresh();
                var cpuPercent = Math.Clamp((process.TotalProcessorTime.TotalMilliseconds - cpu) / 500 / Environment.ProcessorCount * 100, 0, 100);
                evidence.Add($"cpu_percent={cpuPercent:F1}");
                if (cpuPercent > configuration.MaximumCpuPercent)
                    reason = $"CPU limit ({configuration.MaximumCpuPercent}% per machine) was exceeded.";
                if (DateTimeOffset.UtcNow - task.StartedAt > TimeSpan.FromMinutes(configuration.MaximumDurationMinutes))
                    reason = $"Maximum execution duration ({configuration.MaximumDurationMinutes} minutes) was reached.";
                else if (process.WorkingSet64 > configuration.MaximumWorkingSetBytes)
                    reason = $"Working-set limit ({configuration.MaximumWorkingSetBytes} bytes) was reached.";
                else if (TryGetBatteryPercent(out var percent, out var onBattery))
                {
                    evidence.Add($"battery_percent={percent};on_battery={onBattery}");
                    if (onBattery && percent <= configuration.StopOnBatteryPercent)
                        reason = $"Battery reached {percent}%, at or below the configured safety threshold.";
                }
                else evidence.Add("battery=unavailable");
                var thermal = WindowsSafetyTelemetry.ReadTemperatureCelsius();
                evidence.Add(thermal is null ? "temperature=unavailable" : $"temperature_celsius={thermal}");
                if (thermal is int temperature && temperature >= configuration.MaximumTemperatureCelsius)
                    reason = $"Temperature reached {temperature}°C, at or above the configured safety threshold.";
                evidence.Add("network_bytes=unavailable");
            }
            catch (ArgumentException)
            {
                await tasks.SaveAsync(task with { State = "stopped", UpdatedAt = DateTimeOffset.UtcNow }, cancellationToken);
                continue;
            }
            if (reason is null) continue;
            await lifecycle.PauseAsync(task.TaskId, cancellationToken);
            results.Add(new ResourceGuardEvent(task.TaskId, reason, "paused_waiting_for_approval", DateTimeOffset.UtcNow,
                string.Join(';', evidence), true));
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

public static class WindowsSafetyTelemetry
{
    public static int? ReadTemperatureCelsius() => null; // No supported, portable thermal API is available to this user-scoped connector.

}
