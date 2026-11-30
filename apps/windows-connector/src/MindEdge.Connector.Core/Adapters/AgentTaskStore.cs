using MindEdge.Connector.Core.Storage;

namespace MindEdge.Connector.Core.Adapters;

public sealed record AgentTaskRecord(
    string TaskId, string ProjectId, string AgentId, string AdapterId, int ProcessId,
    string State, DateTimeOffset StartedAt, DateTimeOffset UpdatedAt, bool RequiresApprovalBeforeResume);

public sealed class AgentTaskStore(string stateDirectory)
{
    private readonly AtomicJsonFileStore<AgentTaskDocument> _store =
        new(Path.Combine(Path.GetFullPath(stateDirectory), "agent-tasks.json"));

    public async Task<IReadOnlyList<AgentTaskRecord>> LoadAsync(CancellationToken cancellationToken = default) =>
        _store.Exists ? (await _store.ReadRequiredAsync(cancellationToken)).Tasks : [];

    public async Task SaveAsync(AgentTaskRecord task, CancellationToken cancellationToken = default)
    {
        var tasks = (await LoadAsync(cancellationToken)).Where(item => item.TaskId != task.TaskId).Append(task).ToArray();
        await _store.WriteAsync(new AgentTaskDocument(1, tasks), overwrite: true, cancellationToken);
    }

    public async Task<AgentTaskRecord> GetRequiredAsync(string taskId, CancellationToken cancellationToken = default) =>
        (await LoadAsync(cancellationToken)).SingleOrDefault(item => item.TaskId == taskId)
        ?? throw new KeyNotFoundException("The target task is not registered locally.");
}

public sealed record AgentTaskDocument(int SchemaVersion, IReadOnlyList<AgentTaskRecord> Tasks);
