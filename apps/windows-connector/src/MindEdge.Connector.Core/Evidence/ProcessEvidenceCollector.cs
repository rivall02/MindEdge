using System.Diagnostics;
using MindEdge.Connector.Core.Processes;
using MindEdge.Connector.Core.Projects;

namespace MindEdge.Connector.Core.Evidence;

public sealed class ProcessEvidenceCollector(ProjectRegistry projects, AgentProcessRegistry processes)
{
    public ProcessEvidenceSnapshot Observe(int processId)
    {
        var binding = processes.GetConfirmed(processId);
        var project = projects.GetRequired(binding.ProjectId);
        projects.ResolveForObservation(binding.ProjectId, project.CanonicalRoot, ProjectCapability.ObserveProcesses);

        try
        {
            using var process = Process.GetProcessById(processId);
            return new ProcessEvidenceSnapshot(
                binding.ProjectId,
                binding.AgentId,
                process.Id,
                process.ProcessName,
                process.StartTime.ToUniversalTime(),
                process.TotalProcessorTime.TotalMilliseconds,
                process.WorkingSet64,
                "running",
                DateTimeOffset.UtcNow,
                "observed");
        }
        catch (ArgumentException)
        {
            return new ProcessEvidenceSnapshot(
                binding.ProjectId,
                binding.AgentId,
                processId,
                "unavailable",
                null,
                null,
                null,
                "stopped",
                DateTimeOffset.UtcNow,
                "observed");
        }
    }
}

public sealed record ProcessEvidenceSnapshot(
    string ProjectId,
    string AgentId,
    int ProcessId,
    string ProcessName,
    DateTimeOffset? StartedAt,
    double? TotalProcessorMilliseconds,
    long? WorkingSetBytes,
    string State,
    DateTimeOffset ObservedAt,
    string VerificationState);
