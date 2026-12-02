using System.Diagnostics;
using MindEdge.Connector.Core.Projects;

namespace MindEdge.Connector.Core.Adapters;

public sealed class CliAgentAdapter(AgentTaskStore tasks, CodexTaskObservationStore? codexObservations = null)
{
    public async Task<AgentTaskRecord> StartAsync(CliAdapterConfiguration adapter, ProjectRegistration project,
        string taskId, string agentId, string instruction, CancellationToken cancellationToken = default)
    {
        if (!project.Capabilities.Contains(ProjectCapability.ExecuteAgent))
            throw new UnauthorizedAccessException("This project has not been locally approved for agent execution.");
        if (instruction.Length is < 1 or > 12000) throw new ArgumentOutOfRangeException(nameof(instruction));

        var isCodex = adapter.Provider == "codex";
        if (isCodex && (adapter.ProviderVersion is null || adapter.AdapterId != "codex-cli"))
            throw new InvalidOperationException("Codex adapter version and identity must be verified before launch.");
        if (isCodex && codexObservations is null)
            throw new InvalidOperationException("Codex event observation store is required.");
        var start = new ProcessStartInfo
        {
            FileName = adapter.ExecutablePath,
            WorkingDirectory = project.CanonicalRoot,
            UseShellExecute = !isCodex,
            CreateNoWindow = isCodex,
            WindowStyle = ProcessWindowStyle.Hidden,
            RedirectStandardOutput = isCodex,
            RedirectStandardError = isCodex,
        };
        foreach (var argument in adapter.PrefixArguments) start.ArgumentList.Add(argument);
        start.ArgumentList.Add(instruction);
        var process = Process.Start(start) ?? throw new InvalidOperationException("Agent process did not start.");
        var now = DateTimeOffset.UtcNow;
        var task = new AgentTaskRecord(taskId, project.ProjectId, agentId, adapter.AdapterId, process.Id,
            "running", now, now, RequiresApprovalBeforeResume: false);
        await tasks.SaveAsync(task, cancellationToken);
        if (isCodex)
        {
            _ = new CodexEventMonitor(tasks, codexObservations!).MonitorAsync(process, task, adapter.ProviderVersion!);
        }
        else process.Dispose();
        return task;
    }
}
