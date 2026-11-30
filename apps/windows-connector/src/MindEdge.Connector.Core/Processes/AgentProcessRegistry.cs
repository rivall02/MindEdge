namespace MindEdge.Connector.Core.Processes;

public sealed class AgentProcessRegistry
{
    private readonly Dictionary<int, AgentProcessBinding> _bindings = [];

    public AgentProcessBinding RegisterCandidate(int processId, string projectId, string agentId, bool userConfirmed)
    {
        if (processId <= 0) throw new ArgumentOutOfRangeException(nameof(processId));
        if (string.IsNullOrWhiteSpace(projectId)) throw new ArgumentException("Project identity is required.", nameof(projectId));
        if (string.IsNullOrWhiteSpace(agentId)) throw new ArgumentException("Agent identity is required.", nameof(agentId));

        var binding = new AgentProcessBinding(processId, projectId, agentId, userConfirmed, DateTimeOffset.UtcNow);
        _bindings.Add(processId, binding);
        return binding;
    }

    public AgentProcessBinding GetConfirmed(int processId)
    {
        if (!_bindings.TryGetValue(processId, out var binding))
        {
            throw new KeyNotFoundException("Process is not registered with the connector.");
        }

        if (!binding.UserConfirmed)
        {
            throw new UnauthorizedAccessException("Ambiguous process binding has not been confirmed by the user.");
        }

        return binding;
    }
}

public sealed record AgentProcessBinding(
    int ProcessId,
    string ProjectId,
    string AgentId,
    bool UserConfirmed,
    DateTimeOffset RegisteredAt);
