namespace MindEdge.Connector.Core.Transport;

public sealed record RemoteInstruction(
    string ContractKind, string ProtocolVersion, string InstructionId, string AccountId, string DeviceId,
    string ProjectId, string AgentId, string TaskId, string AdapterId, string InstructionText,
    IReadOnlyList<string> RequestedCapabilities, string RiskLevel, string IdempotencyKey,
    DateTimeOffset CreatedAt, DateTimeOffset ExpiresAt);

public sealed record RemoteApprovalDecision(
    string ContractKind, string ProtocolVersion, string ApprovalId, string ActionId, string AccountId,
    string DeviceId, string ProjectId, string AgentId, string TaskId, string AdapterId, string Decision,
    string StepUpMethod, DateTimeOffset DecidedAt, DateTimeOffset ExpiresAt);

public sealed record RecoveryKeyEnrollment(
    string ContractKind, string ProtocolVersion, string AccountId, string DeviceId,
    string RecoveryKeyMaterial, DateTimeOffset CreatedAt, DateTimeOffset ExpiresAt);

public sealed record RecoveryKeyState(string AccountId, string RecoveryKeyMaterial, DateTimeOffset EnrolledAt);

public sealed record RemoteCommandResult(
    string InstructionId, string IdempotencyKey, string Status, string Detail, string ProjectId,
    string TaskId, int? ProcessId, DateTimeOffset ObservedAt);
