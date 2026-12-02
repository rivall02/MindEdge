using MindEdge.Connector.Core.Evidence;
using MindEdge.Connector.Core.Identity;

namespace MindEdge.Connector.Core.Reports;

public sealed record AdapterReportContext(string AdapterId, string Provider, string? ProviderVersion,
    string AgentId, string TaskId, string TaskState, int? StructuredEventCount = null,
    int? CommandExecutionCount = null, int? InvalidEventCount = null);

public sealed class ProjectReportGenerator
{
    public ProjectReport Generate(
        DeviceIdentity device,
        string accountId,
        string projectId,
        GitSnapshot git,
        FileEvidenceSnapshot files,
        ProcessEvidenceSnapshot? process = null,
        string adapterId = "adapter_local_readonly",
        string taskId = "task_observation",
        AdapterReportContext? adapter = null)
    {
        var generatedAt = DateTimeOffset.UtcNow;
        var warnings = new List<string>();
        var limitations = new List<string> { "File evidence contains counts and timestamps only, never source content." };
        if (adapter is null) limitations.Insert(0, "No provider adapter is connected; task progress is unknown.");
        else if (adapter.Provider == "codex")
            limitations.Insert(0, "Codex progress and output text are not collected; only bounded lifecycle event metadata is observed.");
        if (files.Truncated) warnings.Add("File observation reached its safe limit and is incomplete.");

        var currentWork = adapter is not null
            ? $"{adapter.Provider} task state observed as {adapter.TaskState}."
            : process is { State: "running" }
            ? $"Confirmed agent process is running ({process.ProcessName})."
            : "No confirmed running agent process is attached.";
        var verificationResults = new List<string> { $"Git {git.Branch} at {git.Commit[..12]}; staged={git.StagedChanges}, unstaged={git.UnstagedChanges}." };
        if (adapter is not null)
            verificationResults.Add($"Adapter {adapter.AdapterId}; provider={adapter.Provider}; version={adapter.ProviderVersion ?? "unavailable"}; structured_events={adapter.StructuredEventCount?.ToString() ?? "unavailable"}; command_events={adapter.CommandExecutionCount?.ToString() ?? "unavailable"}.");
        if (adapter?.InvalidEventCount > 0) warnings.Add($"Adapter ignored {adapter.InvalidEventCount} invalid or unsupported structured event(s).");

        return new ProjectReport(
            "report",
            "1.0",
            $"report_{Guid.NewGuid():N}",
            accountId,
            device.DeviceId,
            projectId,
            adapter?.AgentId ?? process?.AgentId ?? "agent_unbound",
            adapter?.TaskId ?? taskId,
            adapter?.AdapterId ?? adapterId,
            generatedAt,
            adapter?.TaskState ?? (process?.State == "running" ? "running" : "unknown"),
            "online",
            [],
            currentWork,
            [$"{files.RecentlyModifiedFiles} file(s) changed in the observation window."],
            verificationResults,
            [],
            warnings,
            null,
            generatedAt.AddMinutes(1),
            [$"git_{git.Commit}", $"files_{files.ObservedAt:yyyyMMddHHmmss}"],
            limitations);
    }
}
