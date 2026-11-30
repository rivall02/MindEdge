namespace MindEdge.Connector.Core.Evidence;

public sealed record GitSnapshot(
    string ProjectId,
    string Branch,
    string Commit,
    bool IsDirty,
    int StagedChanges,
    int UnstagedChanges,
    DateTimeOffset ObservedAt,
    string VerificationState);
