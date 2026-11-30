namespace MindEdge.Connector.Core.Projects;

public sealed class ProjectRegistry
{
    private readonly ProjectPathPolicy _pathPolicy;
    private readonly Dictionary<string, ProjectRegistration> _projects = new(StringComparer.Ordinal);

    public ProjectRegistry(ProjectPathPolicy pathPolicy, IEnumerable<ProjectRegistration>? registrations = null)
    {
        _pathPolicy = pathPolicy;
        if (registrations is null)
        {
            return;
        }

        foreach (var registration in registrations)
        {
            var validated = registration with
            {
                CanonicalRoot = _pathPolicy.ValidateProjectRoot(registration.CanonicalRoot),
                Capabilities = NormalizeCapabilities(registration.Capabilities),
            };
            _projects.Add(validated.ProjectId, validated);
        }
    }

    public ProjectRegistration Register(string projectId, string path, params ProjectCapability[] capabilities)
    {
        if (string.IsNullOrWhiteSpace(projectId))
        {
            throw new ArgumentException("Project identity is required.", nameof(projectId));
        }

        if (capabilities.Length == 0)
        {
            throw new ArgumentException("At least one read-only capability is required.", nameof(capabilities));
        }

        var registration = new ProjectRegistration(
            projectId,
            _pathPolicy.ValidateProjectRoot(path),
            DateTimeOffset.UtcNow,
            NormalizeCapabilities(capabilities));

        _projects.Add(projectId, registration);
        return registration;
    }

    public ProjectRegistration GetRequired(string projectId) =>
        _projects.TryGetValue(projectId, out var project)
            ? project
            : throw new KeyNotFoundException("Project is not in the connector allow-list.");

    public string ResolveForObservation(string projectId, string candidatePath, ProjectCapability capability)
    {
        var project = GetRequired(projectId);
        if (!project.Capabilities.Contains(capability))
        {
            throw new UnauthorizedAccessException($"Project capability is not approved: {capability}");
        }

        return _pathPolicy.ResolveApprovedPath(project.CanonicalRoot, candidatePath);
    }

    public IReadOnlyList<ProjectRegistration> List() =>
        _projects.Values.OrderBy(project => project.ProjectId, StringComparer.Ordinal).ToArray();

    public bool Remove(string projectId) => _projects.Remove(projectId);

    public ProjectRegistration GrantCapability(string projectId, ProjectCapability capability)
    {
        var current = GetRequired(projectId);
        var updated = current with { Capabilities = NormalizeCapabilities(current.Capabilities.Append(capability)) };
        _projects[projectId] = updated;
        return updated;
    }

    private static IReadOnlyList<ProjectCapability> NormalizeCapabilities(IEnumerable<ProjectCapability> capabilities) =>
        capabilities.Distinct().Order().ToArray();
}
