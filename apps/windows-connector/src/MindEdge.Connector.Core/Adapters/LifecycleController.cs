using System.Diagnostics;
using System.Runtime.InteropServices;

namespace MindEdge.Connector.Core.Adapters;

public sealed class LifecycleController(AgentTaskStore tasks)
{
    public async Task<AgentTaskRecord> PauseAsync(string taskId, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetRequiredAsync(taskId, cancellationToken);
        var suspended = new List<int>();
        try
        {
            // Stop the root first so it cannot create another child while the snapshot is being suspended.
            SuspendRequired(task.ProcessId);
            suspended.Add(task.ProcessId);
            foreach (var processId in WindowsProcessTree.GetDescendantProcessIds(task.ProcessId))
            {
                try { SuspendRequired(processId); suspended.Add(processId); }
                catch (ArgumentException) { /* The child exited after the process snapshot. */ }
            }
        }
        catch
        {
            foreach (var processId in suspended.AsEnumerable().Reverse()) TryResume(processId);
            throw;
        }
        var updated = task with { State = "paused", UpdatedAt = DateTimeOffset.UtcNow, RequiresApprovalBeforeResume = true };
        await tasks.SaveAsync(updated, cancellationToken);
        return updated;
    }

    public async Task<AgentTaskRecord> ResumeAsync(string taskId, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetRequiredAsync(taskId, cancellationToken);
        // Resume descendants before the root so the root cannot race ahead and create untracked work.
        foreach (var processId in WindowsProcessTree.GetDescendantProcessIds(task.ProcessId).AsEnumerable().Reverse())
            try { ResumeRequired(processId); }
            catch (ArgumentException) { /* The child exited while its root was suspended. */ }
        ResumeRequired(task.ProcessId);
        var updated = task with { State = "running", UpdatedAt = DateTimeOffset.UtcNow, RequiresApprovalBeforeResume = false };
        await tasks.SaveAsync(updated, cancellationToken);
        return updated;
    }

    public async Task<AgentTaskRecord> StopAsync(string taskId, bool allowForceFallback, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetRequiredAsync(taskId, cancellationToken);
        await tasks.SaveAsync(task with { State = "stopping", UpdatedAt = DateTimeOffset.UtcNow }, cancellationToken);
        using var process = Process.GetProcessById(task.ProcessId);
        var gracefulRequested = process.CloseMainWindow();
        if (gracefulRequested && await WaitForExitAsync(process, TimeSpan.FromSeconds(10), cancellationToken))
        {
            var stopped = task with { State = "stopped", UpdatedAt = DateTimeOffset.UtcNow };
            await tasks.SaveAsync(stopped, cancellationToken);
            return stopped;
        }
        if (!allowForceFallback)
        {
            await tasks.SaveAsync(task with { UpdatedAt = DateTimeOffset.UtcNow }, cancellationToken);
            throw new InvalidOperationException("Safe stop was unsupported or timed out; force-stop approval is required.");
        }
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

    private static void SuspendRequired(int processId)
    {
        using var process = Process.GetProcessById(processId);
        var status = NtSuspendProcess(process.Handle);
        if (status != 0) throw new InvalidOperationException($"Windows could not suspend process {processId} (NTSTATUS 0x{status:X8}).");
    }

    private static void ResumeRequired(int processId)
    {
        using var process = Process.GetProcessById(processId);
        var status = NtResumeProcess(process.Handle);
        if (status != 0) throw new InvalidOperationException($"Windows could not resume process {processId} (NTSTATUS 0x{status:X8}).");
    }

    private static void TryResume(int processId)
    {
        try { ResumeRequired(processId); }
        catch (ArgumentException) { }
    }
}

public static class WindowsProcessTree
{
    private const uint SnapshotProcesses = 0x00000002;
    private static readonly IntPtr InvalidHandleValue = new(-1);

    public static IReadOnlyList<int> GetDescendantProcessIds(int rootProcessId)
    {
        if (!OperatingSystem.IsWindows()) throw new PlatformNotSupportedException("Windows process trees require Windows.");
        var snapshot = CreateToolhelp32Snapshot(SnapshotProcesses, 0);
        if (snapshot == InvalidHandleValue) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
        try
        {
            var children = new Dictionary<int, List<int>>();
            var entry = new ProcessEntry32 { Size = (uint)Marshal.SizeOf<ProcessEntry32>() };
            if (Process32First(snapshot, ref entry))
            {
                do
                {
                    var parent = checked((int)entry.ParentProcessId);
                    if (!children.TryGetValue(parent, out var values)) children[parent] = values = [];
                    values.Add(checked((int)entry.ProcessId));
                    entry.Size = (uint)Marshal.SizeOf<ProcessEntry32>();
                } while (Process32Next(snapshot, ref entry));
            }
            var descendants = new List<int>();
            var pending = new Queue<int>();
            pending.Enqueue(rootProcessId);
            while (pending.TryDequeue(out var parent))
            {
                if (!children.TryGetValue(parent, out var directChildren)) continue;
                foreach (var child in directChildren)
                {
                    descendants.Add(child);
                    pending.Enqueue(child);
                }
            }
            return descendants;
        }
        finally { CloseHandle(snapshot); }
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct ProcessEntry32
    {
        public uint Size;
        public uint Usage;
        public uint ProcessId;
        public IntPtr DefaultHeapId;
        public uint ModuleId;
        public uint Threads;
        public uint ParentProcessId;
        public int BasePriority;
        public uint Flags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string? ExecutableFile;
    }

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint processId);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true, EntryPoint = "Process32FirstW")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool Process32First(IntPtr snapshot, ref ProcessEntry32 entry);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true, EntryPoint = "Process32NextW")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool Process32Next(IntPtr snapshot, ref ProcessEntry32 entry);

    [DllImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool CloseHandle(IntPtr handle);
}
