using MindEdge.Connector.Core.Storage;

namespace MindEdge.Connector.Core.Transport;

public sealed record ApprovalGrant(string ActionId, string AccountId, DateTimeOffset ExpiresAt);
public sealed record ProcessedCommand(string IdempotencyKey, string InstructionId, DateTimeOffset ProcessedAt);
public sealed record CommandLedgerDocument(int SchemaVersion, IReadOnlyList<ApprovalGrant> Approvals, IReadOnlyList<ProcessedCommand> Commands);

public sealed class CommandLedger(string stateDirectory)
{
    private readonly AtomicJsonFileStore<CommandLedgerDocument> _store =
        new(Path.Combine(Path.GetFullPath(stateDirectory), "command-ledger.json"));

    private async Task<CommandLedgerDocument> LoadAsync(CancellationToken cancellationToken)
    {
        var document = _store.Exists ? await _store.ReadRequiredAsync(cancellationToken) : new CommandLedgerDocument(1, [], []);
        var now = DateTimeOffset.UtcNow;
        return document with
        {
            Approvals = document.Approvals.Where(item => item.ExpiresAt > now).ToArray(),
            Commands = document.Commands.Where(item => item.ProcessedAt > now.AddDays(-7)).ToArray(),
        };
    }

    public async Task RecordApprovalAsync(RemoteApprovalDecision decision, CancellationToken cancellationToken = default)
    {
        var document = await LoadAsync(cancellationToken);
        var approvals = document.Approvals.Where(item => item.ActionId != decision.ActionId)
            .Append(new ApprovalGrant(decision.ActionId, decision.AccountId, decision.ExpiresAt)).ToArray();
        await _store.WriteAsync(document with { Approvals = approvals }, overwrite: true, cancellationToken);
    }

    public async Task<bool> HasApprovalAsync(string actionId, string accountId, CancellationToken cancellationToken = default)
    {
        var document = await LoadAsync(cancellationToken);
        return document.Approvals.Any(item => item.ActionId == actionId && item.AccountId == accountId);
    }

    public async Task<bool> IsProcessedAsync(string idempotencyKey, CancellationToken cancellationToken = default) =>
        (await LoadAsync(cancellationToken)).Commands.Any(item => item.IdempotencyKey == idempotencyKey);

    public async Task MarkProcessedAsync(RemoteInstruction instruction, CancellationToken cancellationToken = default)
    {
        var document = await LoadAsync(cancellationToken);
        await _store.WriteAsync(document with
        {
            Commands = document.Commands.Append(new ProcessedCommand(
                instruction.IdempotencyKey, instruction.InstructionId, DateTimeOffset.UtcNow)).ToArray(),
        }, overwrite: true, cancellationToken);
    }
}
