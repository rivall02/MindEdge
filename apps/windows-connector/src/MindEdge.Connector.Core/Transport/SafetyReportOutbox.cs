using MindEdge.Connector.Core.Storage;
using MindEdge.Connector.Core.Security;

namespace MindEdge.Connector.Core.Transport;

public sealed record PendingSafetyReport(string AccountId, EncryptedEnvelope Report, EncryptedEnvelope? Recovery,
    bool ReportSent = false, bool RecoverySent = false, bool AttentionSent = false);

public sealed record SafetyReportOutboxDocument(int SchemaVersion, IReadOnlyList<PendingSafetyReport> Pending);

/// <summary>Durable ciphertext-only retry queue for reports created after a safety pause.</summary>
public sealed class SafetyReportOutbox(string stateDirectory)
{
    private readonly AtomicJsonFileStore<SafetyReportOutboxDocument> _store =
        new(Path.Combine(Path.GetFullPath(stateDirectory), "safety-report-outbox.json"));
    private readonly SemaphoreSlim _gate = new(1, 1);

    public async Task EnqueueAsync(PendingSafetyReport item, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var pending = (await LoadAsync(cancellationToken)).Pending.ToList();
            pending.Add(item);
            await _store.WriteAsync(new SafetyReportOutboxDocument(1, pending), overwrite: true, cancellationToken);
        }
        finally { _gate.Release(); }
    }

    public async Task<IReadOnlyList<PendingSafetyReport>> PendingAsync(CancellationToken cancellationToken = default) =>
        (await LoadAsync(cancellationToken)).Pending;

    public async Task FlushAsync(EndpointTrust trust, Func<EncryptedEnvelope, CancellationToken, Task> sendEnvelope,
        Func<CancellationToken, Task> sendAttention, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var pending = (await LoadAsync(cancellationToken)).Pending.ToList();
            for (var index = 0; index < pending.Count; index++)
            {
                var item = pending[index];
                if (DateTimeOffset.Parse(item.Report.ExpiresAt) <= DateTimeOffset.UtcNow)
                {
                    pending.RemoveAt(index--);
                    await SaveAsync(pending, cancellationToken);
                    continue;
                }
                if (item.AccountId != trust.AccountId || item.Report.SenderEndpointId != trust.DeviceEndpointId ||
                    item.Report.RecipientEndpointId != trust.ClientEndpointId) continue;

                if (!item.ReportSent)
                {
                    await sendEnvelope(item.Report, cancellationToken);
                    pending[index] = item = item with { ReportSent = true };
                    await SaveAsync(pending, cancellationToken);
                }
                if (!item.RecoverySent && item.Recovery is not null)
                {
                    await sendEnvelope(item.Recovery, cancellationToken);
                    pending[index] = item = item with { RecoverySent = true };
                    await SaveAsync(pending, cancellationToken);
                }
                // An optional provider alert must never delay either encrypted report destination.
                if (!item.AttentionSent)
                {
                    await sendAttention(cancellationToken);
                    pending[index] = item = item with { AttentionSent = true };
                    await SaveAsync(pending, cancellationToken);
                }
                pending.RemoveAt(index--);
                await SaveAsync(pending, cancellationToken);
            }
        }
        finally { _gate.Release(); }
    }

    private async Task<SafetyReportOutboxDocument> LoadAsync(CancellationToken cancellationToken)
    {
        var document = _store.Exists
            ? await _store.ReadRequiredAsync(cancellationToken)
            : new SafetyReportOutboxDocument(1, []);
        if (document.SchemaVersion != 1) throw new LocalStateException("Safety report outbox schema is unsupported.");
        return document;
    }

    private Task SaveAsync(IReadOnlyList<PendingSafetyReport> pending, CancellationToken cancellationToken) =>
        _store.WriteAsync(new SafetyReportOutboxDocument(1, pending), overwrite: true, cancellationToken);
}
