using System.Diagnostics;
using System.Runtime.InteropServices;

namespace MindEdge.Connector.Core.Adapters;

public sealed class LifecycleController(AgentTaskStore tasks)
{
    public async Task<AgentTaskRecord> PauseAsync(string taskId, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetRequiredAsync(taskId, cancellationToken);
        using var process = Process.GetProcessById(task.ProcessId);
        var status = NtSuspendProcess(process.Handle);
        if (status != 0) throw new InvalidOperationException($"Windows could not suspend the process (NTSTATUS 0x{status:X8}).");
        var updated = task with { State = "paused", UpdatedAt = DateTimeOffset.UtcNow, RequiresApprovalBeforeResume = true };
        await tasks.SaveAsync(updated, cancellationToken);
        return updated;
    }

    public async Task<AgentTaskRecord> ResumeAsync(string taskId, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetRequiredAsync(taskId, cancellationToken);
        using var process = Process.GetProcessById(task.ProcessId);
        var status = NtResumeProcess(process.Handle);
        if (status != 0) throw new InvalidOperationException($"Windows could not resume the process (NTSTATUS 0x{status:X8}).");
        var updated = task with { State = "running", UpdatedAt = DateTimeOffset.UtcNow, RequiresApprovalBeforeResume = false };
        await tasks.SaveAsync(updated, cancellationToken);
        return updated;
    }

    public async Task<AgentTaskRecord> StopAsync(string taskId, bool allowForceFallback, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetRequiredAsync(taskId, cancellationToken);
        using var process = Process.GetProcessById(task.ProcessId);
        var gracefulRequested = process.CloseMainWindow();
        if (gracefulRequested && await WaitForExitAsync(process, TimeSpan.FromSeconds(10), cancellationToken))
        {
            var stopped = task with { State = "stopped", UpdatedAt = DateTimeOffset.UtcNow };
            await tasks.SaveAsync(stopped, cancellationToken);
            return stopped;
        }
        if (!allowForceFallback) throw new InvalidOperationException("Safe stop was unsupported or timed out; force-stop approval is required.");
        process.Kill(entireProcessTree: true);
        await process.WaitForExitAsync(cancellationToken);
        var forced = task with { State = "stopped", UpdatedAt = DateTimeOffset.UtcNow };
        await tasks.SaveAsync(forced, cancellationToken);
        return forced;
    }

    private static async Task<bool> WaitForExitAsync(Process process, TimeSpan timeout, CancellationToken cancellationToken)
    {
        using var timeoutSource = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutSource.CancelAfter(timeout);
        try { await process.WaitForExitAsync(timeoutSource.Token); return true; }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested) { return false; }
    }

    [DllImport("ntdll.dll")]
    private static extern int NtSuspendProcess(IntPtr processHandle);

    [DllImport("ntdll.dll")]
    private static extern int NtResumeProcess(IntPtr processHandle);
}
