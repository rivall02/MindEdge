namespace MindEdge.Connector.Core.Projects;

public sealed record ProjectRegistration(
    string ProjectId,
    string CanonicalRoot,
    DateTimeOffset ApprovedAt,
    IReadOnlyList<ProjectCapability> Capabilities);

public enum ProjectCapability
{
    ReadMetadata,
    ObserveGit,
    ObserveProcesses,
    ObserveFileChanges,
    ExecuteAgent,
}
