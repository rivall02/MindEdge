using System.Diagnostics;
using System.Text.Json;
using MindEdge.Connector.Core.Adapters;
using MindEdge.Connector.Core.Projects;

if (!OperatingSystem.IsWindows()) throw new PlatformNotSupportedException("Codex lifecycle validation requires Windows.");
if (args.Length != 1) throw new ArgumentException("Pass the absolute Codex CLI executable path.");
var codexPath = Path.GetFullPath(args[0]);
if (!File.Exists(codexPath) || Path.GetExtension(codexPath) != ".exe")
    throw new FileNotFoundException("Codex CLI executable was not found.", codexPath);

var validationRoot = Path.Combine(Path.GetTempPath(), $"mindedge-codex-lifecycle-{Guid.NewGuid():N}");
var projectRoot = Path.Combine(validationRoot, "disposable-project");
var stateRoot = Path.Combine(validationRoot, "state");
Directory.CreateDirectory(projectRoot);
AgentTaskRecord? task = null;
try
{
    var registry = new ProjectRegistry(new ProjectPathPolicy());
    var project = registry.Register("codex-validation", projectRoot,
        ProjectCapability.ReadMetadata, ProjectCapability.ExecuteAgent);
    var adapters = new CliAdapterStore(stateRoot);
    var adapter = await adapters.ConfigureAsync("codex-validation", "codex-cli",
        codexPath, ["exec", "--ephemeral", "--ignore-user-config", "--sandbox", "read-only",
            "--skip-git-repo-check", "--json"]);
    var tasks = new AgentTaskStore(stateRoot);
    var lifecycle = new LifecycleController(tasks);
    task = await new CliAgentAdapter(tasks).StartAsync(adapter, project, "task_codex_validation",
        "agent_codex_validation",
        "In the shell, run PowerShell Start-Sleep for 30 seconds, then reply with the single word complete. Do not read or modify files.");

    await Task.Delay(TimeSpan.FromSeconds(2));
    using (var process = Process.GetProcessById(task.ProcessId))
        if (process.HasExited) throw new InvalidOperationException("Codex exited before lifecycle controls could be validated.");

    var paused = await lifecycle.PauseAsync(task.TaskId);
    await Task.Delay(350);
    var pausedProcessIds = new[] { task.ProcessId }.Concat(WindowsProcessTree.GetDescendantProcessIds(task.ProcessId)).ToArray();
    if (paused.State != "paused" || !paused.RequiresApprovalBeforeResume || !pausedProcessIds.All(IsSuspended))
        throw new InvalidOperationException("Codex process tree was not fully paused for approval.");

    var resumed = await lifecycle.ResumeAsync(task.TaskId);
    if (resumed.State != "running" || resumed.RequiresApprovalBeforeResume)
        throw new InvalidOperationException("Codex process tree did not resume after explicit lifecycle approval.");

    var safeStopUnsupported = false;
    try { await lifecycle.StopAsync(task.TaskId, allowForceFallback: false); }
    catch (InvalidOperationException exception) when (exception.Message.Contains("force-stop approval is required", StringComparison.Ordinal))
    { safeStopUnsupported = true; }
    if (!safeStopUnsupported) throw new InvalidOperationException("Safe stop was not surfaced as unsupported.");

    var stopped = await lifecycle.StopAsync(task.TaskId, allowForceFallback: true);
    if (stopped.State != "stopped") throw new InvalidOperationException("Force-stop fallback did not stop Codex.");

    Console.WriteLine(JsonSerializer.Serialize(new
    {
        cli = "codex",
        adapter_id = adapter.AdapterId,
        pause_process_tree = "verified",
        resume_after_approval = "verified",
        safe_stop = "unsupported",
        force_stop_fallback = "verified",
        project = "disposable_empty_directory",
    }, new JsonSerializerOptions { WriteIndented = true }));
}
finally
{
    if (task is not null)
    {
        try
        {
            using var process = Process.GetProcessById(task.ProcessId);
            if (!process.HasExited) process.Kill(entireProcessTree: true);
        }
        catch (ArgumentException) { }
    }
    var expectedPrefix = Path.GetFullPath(Path.GetTempPath()).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
    var resolvedRoot = Path.GetFullPath(validationRoot);
    if (resolvedRoot.StartsWith(expectedPrefix, StringComparison.OrdinalIgnoreCase) &&
        Path.GetFileName(resolvedRoot).StartsWith("mindedge-codex-lifecycle-", StringComparison.Ordinal))
        Directory.Delete(resolvedRoot, recursive: true);
}

static bool IsSuspended(int processId)
{
    try
    {
        using var process = Process.GetProcessById(processId);
        return process.Threads.Cast<ProcessThread>().All(thread => thread.ThreadState == System.Diagnostics.ThreadState.Wait &&
            thread.WaitReason == System.Diagnostics.ThreadWaitReason.Suspended);
    }
    catch (ArgumentException) { return false; }
}
