using MindEdge.Connector.Core.Storage;

namespace MindEdge.Connector.Core.Projects;

public sealed class ProjectRegistryStore(string stateDirectory, ProjectPathPolicy pathPolicy)
{
    public const int CurrentSchemaVersion = 1;
    private readonly AtomicJsonFileStore<ProjectRegistryDocument> _store =
        new(Path.Combine(Path.GetFullPath(stateDirectory), "project-registry.json"));

    public async Task<ProjectRegistry> LoadAsync(CancellationToken cancellationToken = default)
    {
        if (!_store.Exists)
        {
            return new ProjectRegistry(pathPolicy);
        }

        var document = await _store.ReadRequiredAsync(cancellationToken);
        if (document.SchemaVersion != CurrentSchemaVersion)
        {
            throw new LocalStateException($"Unsupported project registry schema: {document.SchemaVersion}");
        }

        return new ProjectRegistry(pathPolicy, document.Projects);
    }

    public Task SaveAsync(ProjectRegistry registry, CancellationToken cancellationToken = default) =>
        _store.WriteAsync(
            new ProjectRegistryDocument(CurrentSchemaVersion, registry.List()),
            overwrite: true,
            cancellationToken);
}

public sealed record ProjectRegistryDocument(
    int SchemaVersion,
    IReadOnlyList<ProjectRegistration> Projects);
