namespace MindEdge.Connector.Core.Evidence;

public sealed record FileEvidenceSnapshot(
    string ProjectId,
    int ObservedFiles,
    int RecentlyModifiedFiles,
    DateTimeOffset? LatestModification,
    bool Truncated,
    DateTimeOffset ObservedAt,
    string VerificationState);
