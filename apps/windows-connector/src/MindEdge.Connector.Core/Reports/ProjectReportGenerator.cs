using MindEdge.Connector.Core.Evidence;
using MindEdge.Connector.Core.Identity;

namespace MindEdge.Connector.Core.Reports;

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
        string taskId = "task_observation")
    {
        var generatedAt = DateTimeOffset.UtcNow;
        var warnings = new List<string>();
        var limitations = new List<string>
        {
            "No provider adapter is connected; task progress is unknown.",
            "File evidence contains counts and timestamps only, never source content.",
        };
        if (files.Truncated) warnings.Add("File observation reached its safe limit and is incomplete.");

        var currentWork = process is { State: "running" }
            ? $"Confirmed agent process is running ({process.ProcessName})."
            : "No confirmed running agent process is attached.";

        return new ProjectReport(
            "report",
            "1.0",
            $"report_{Guid.NewGuid():N}",
            accountId,
            device.DeviceId,
            projectId,
            process?.AgentId ?? "agent_unbound",
            taskId,
            adapterId,
            generatedAt,
            process?.State == "running" ? "running" : "unknown",
            "online",
            [],
            currentWork,
            [$"{files.RecentlyModifiedFiles} file(s) changed in the observation window."],
            [$"Git {git.Branch} at {git.Commit[..12]}; staged={git.StagedChanges}, unstaged={git.UnstagedChanges}."],
            [],
            warnings,
            null,
            generatedAt.AddMinutes(1),
            [$"git_{git.Commit}", $"files_{files.ObservedAt:yyyyMMddHHmmss}"],
            limitations);
    }
}
