using MindEdge.Connector.Core.Adapters;
using MindEdge.Connector.Core.Projects;
using MindEdge.Connector.Core.Security;

namespace MindEdge.Connector.Core.Transport;

public sealed class RemoteCommandProcessor(
    RelayHttpClient relay,
    EndpointTrust trust,
    ProjectRegistry projects,
    CliAdapterStore adapters,
    CliAgentAdapter agent,
    LifecycleController lifecycle,
    CommandLedger ledger,
    ProtectedStateStore<RecoveryKeyState> recoveryKeyStore)
{
    public async Task<IReadOnlyList<RemoteCommandResult>> ProcessOnceAsync(CancellationToken cancellationToken = default)
    {
        var inbox = await relay.LoadInboxAsync(trust, cancellationToken);
        var results = new List<RemoteCommandResult>();

        foreach (var envelope in inbox.Where(item => item.MessageTypeClass == "event"))
        {
            try
            {
                var enrollment = EnvelopeCrypto.Decrypt<RecoveryKeyEnrollment>(envelope, trust);
                ValidateRecoveryEnrollment(enrollment);
                var key = Base64Url.Decode(enrollment.RecoveryKeyMaterial);
                if (key.Length != 32) throw new InvalidOperationException("Recovery key material is invalid.");
                System.Security.Cryptography.CryptographicOperations.ZeroMemory(key);
                await recoveryKeyStore.SaveAsync(new RecoveryKeyState(
                    enrollment.AccountId, enrollment.RecoveryKeyMaterial, DateTimeOffset.UtcNow), cancellationToken);
            }
            finally { await relay.DeleteMessageAsync(trust, envelope.MessageId, cancellationToken); }
        }

        foreach (var envelope in inbox.Where(item => item.MessageTypeClass == "approval"))
        {
            try
            {
                var decision = EnvelopeCrypto.Decrypt<RemoteApprovalDecision>(envelope, trust);
                ValidateApproval(decision);
                if (decision.Decision == "approved") await ledger.RecordApprovalAsync(decision, cancellationToken);
            }
            finally { await relay.DeleteMessageAsync(trust, envelope.MessageId, cancellationToken); }
        }

        foreach (var envelope in inbox.Where(item => item.MessageTypeClass == "instruction"))
        {
            try
            {
                var instruction = EnvelopeCrypto.Decrypt<RemoteInstruction>(envelope, trust);
                results.Add(await ExecuteAsync(instruction, cancellationToken));
            }
            catch (Exception exception) when (exception is InvalidOperationException or UnauthorizedAccessException or KeyNotFoundException or ArgumentException)
            {
                results.Add(new RemoteCommandResult("unknown", "unknown", "rejected", exception.Message,
                    "unknown", "unknown", null, DateTimeOffset.UtcNow));
            }
            finally { await relay.DeleteMessageAsync(trust, envelope.MessageId, cancellationToken); }
        }
        return results;
    }

    private void ValidateRecoveryEnrollment(RecoveryKeyEnrollment enrollment)
    {
        if (enrollment.ContractKind != "recovery_key_enrollment" || enrollment.ProtocolVersion != "1.0" ||
            enrollment.AccountId != trust.AccountId || enrollment.DeviceId != trust.DeviceEndpointId ||
            enrollment.ExpiresAt <= DateTimeOffset.UtcNow || enrollment.CreatedAt > DateTimeOffset.UtcNow.AddMinutes(1))
            throw new UnauthorizedAccessException("Recovery key enrollment is invalid, expired, or targets another endpoint.");
    }

    private void ValidateApproval(RemoteApprovalDecision decision)
    {
        if (decision.ContractKind != "approval_decision" || decision.ProtocolVersion != "1.0" ||
            decision.AccountId != trust.AccountId || decision.DeviceId != trust.DeviceEndpointId ||
            decision.StepUpMethod != "biometric_or_pin" || decision.ExpiresAt <= DateTimeOffset.UtcNow)
            throw new UnauthorizedAccessException("Approval decision is invalid, expired, or targets another endpoint.");
        if (decision.Decision is not ("approved" or "denied")) throw new InvalidOperationException("Approval decision is invalid.");
    }

    private async Task<RemoteCommandResult> ExecuteAsync(RemoteInstruction instruction, CancellationToken cancellationToken)
    {
        ValidateInstruction(instruction);
        if (await ledger.IsProcessedAsync(instruction.IdempotencyKey, cancellationToken))
            return Result(instruction, "duplicate_ignored", "This idempotency key was already executed.", null);

        var capability = instruction.RequestedCapabilities.SingleOrDefault()
            ?? throw new InvalidOperationException("Exactly one command capability is required.");
        var sensitive = instruction.RiskLevel is "high" or "critical" || capability is
            "send_instruction" or "start_task" or "pause_task" or "resume_task" or "safe_stop" or "force_stop_fallback";
        if (sensitive && !await ledger.HasApprovalAsync(instruction.InstructionId, instruction.AccountId, cancellationToken))
            return Result(instruction, "requires_approval", "A valid biometric/PIN approval is required.", null);

        var project = projects.GetRequired(instruction.ProjectId);
        AgentTaskRecord task;
        switch (capability)
        {
            case "send_instruction":
            case "start_task":
                var adapter = await adapters.GetRequiredAsync(instruction.ProjectId, instruction.AdapterId, cancellationToken);
                task = await agent.StartAsync(adapter, project, instruction.TaskId, instruction.AgentId, instruction.InstructionText, cancellationToken);
                break;
            case "pause_task":
                task = await lifecycle.PauseAsync(instruction.TaskId, cancellationToken);
                break;
            case "resume_task":
                task = await lifecycle.ResumeAsync(instruction.TaskId, cancellationToken);
                break;
            case "safe_stop":
                task = await lifecycle.StopAsync(instruction.TaskId, allowForceFallback: false, cancellationToken);
                break;
            case "force_stop_fallback":
                task = await lifecycle.StopAsync(instruction.TaskId, allowForceFallback: true, cancellationToken);
                break;
            default:
                throw new InvalidOperationException($"Remote capability is unsupported by this adapter: {capability}");
        }
        await ledger.MarkProcessedAsync(instruction, cancellationToken);
        return Result(instruction, "executed", $"Observed task state: {task.State}.", task.ProcessId);
    }

    private void ValidateInstruction(RemoteInstruction instruction)
    {
        if (instruction.ContractKind != "instruction" || instruction.ProtocolVersion != "1.0")
            throw new InvalidOperationException("Instruction contract is invalid.");
        if (instruction.AccountId != trust.AccountId || instruction.DeviceId != trust.DeviceEndpointId)
            throw new UnauthorizedAccessException("Instruction targets another account or device.");
        if (instruction.ExpiresAt <= DateTimeOffset.UtcNow || instruction.CreatedAt > DateTimeOffset.UtcNow.AddMinutes(1))
            throw new InvalidOperationException("Instruction is expired or has an invalid creation time.");
        if (instruction.IdempotencyKey.Length is < 16 or > 128)
            throw new InvalidOperationException("Instruction idempotency key is invalid.");
    }

    private static RemoteCommandResult Result(RemoteInstruction instruction, string status, string detail, int? processId) =>
        new(instruction.InstructionId, instruction.IdempotencyKey, status, detail, instruction.ProjectId,
            instruction.TaskId, processId, DateTimeOffset.UtcNow);
}
