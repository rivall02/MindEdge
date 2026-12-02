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
    var adapter = await adapters.ConfigureCodexAsync("codex-validation", codexPath);
    var tasks = new AgentTaskStore(stateRoot);
    var observationStore = new CodexTaskObservationStore(stateRoot);
    var lifecycle = new LifecycleController(tasks);
    task = await new CliAgentAdapter(tasks, observationStore).StartAsync(adapter, project, "task_codex_validation",
        "agent_codex_validation",
        "In the shell, run PowerShell Start-Sleep for 30 seconds, then reply with the single word complete. Do not read or modify files.");

    CodexTaskObservation? runningObservation = null;
    for (var attempt = 0; attempt < 100 && runningObservation is null; attempt++)
    {
        await Task.Delay(100);
        var candidate = await observationStore.GetAsync(task.TaskId);
        if (candidate is { EventCount: > 0 }) runningObservation = candidate;
    }
    if (runningObservation is null) throw new InvalidOperationException("Codex emitted no bounded JSON lifecycle event before control validation.");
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
    CodexTaskObservation? observation = null;
    for (var attempt = 0; attempt < 50 && observation?.State != "stopped"; attempt++)
    {
        await Task.Delay(100);
        observation = await observationStore.GetAsync(task.TaskId);
    }
    if (observation is null || observation.State != "stopped" || observation.EventCount == 0)
        throw new InvalidOperationException($"Codex structured lifecycle metadata was incomplete (state={observation?.State ?? "missing"}, events={observation?.EventCount ?? 0}).");

    Console.WriteLine(JsonSerializer.Serialize(new
    {
        cli = "codex",
        adapter_id = adapter.AdapterId,
        cli_version = adapter.ProviderVersion,
        capabilities = adapter.CapabilityStates,
        pause_process_tree = "verified",
        resume_after_approval = "verified",
        safe_stop = "unsupported",
        force_stop_fallback = "verified",
        structured_event_metadata = "verified_without_agent_text",
        observed_event_count = observation.EventCount,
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
