using MindEdge.Connector.Core.Storage;

namespace MindEdge.Connector.Core.Adapters;

public sealed record CliAdapterConfiguration(
    string ProjectId,
    string AdapterId,
    string ExecutablePath,
    IReadOnlyList<string> PrefixArguments,
    int MaximumDurationMinutes,
    long MaximumWorkingSetBytes,
    int StopOnBatteryPercent);

public sealed class CliAdapterStore(string stateDirectory)
{
    private readonly AtomicJsonFileStore<CliAdapterDocument> _store =
        new(Path.Combine(Path.GetFullPath(stateDirectory), "cli-adapters.json"));

    public async Task<IReadOnlyList<CliAdapterConfiguration>> LoadAsync(CancellationToken cancellationToken = default) =>
        _store.Exists ? (await _store.ReadRequiredAsync(cancellationToken)).Adapters : [];

    public async Task<CliAdapterConfiguration> ConfigureAsync(string projectId, string adapterId, string executablePath,
        IReadOnlyList<string> prefixArguments, CancellationToken cancellationToken = default)
    {
        var fullExecutable = Path.GetFullPath(executablePath);
        if (!File.Exists(fullExecutable)) throw new FileNotFoundException("Adapter executable does not exist.", fullExecutable);
        if (Path.GetExtension(fullExecutable).ToLowerInvariant() is not (".exe" or ".com"))
            throw new InvalidOperationException("Only native executable adapters are accepted; shell scripts are not allowed.");
        var configuration = new CliAdapterConfiguration(projectId, adapterId, fullExecutable, prefixArguments,
            MaximumDurationMinutes: 120, MaximumWorkingSetBytes: 4L * 1024 * 1024 * 1024, StopOnBatteryPercent: 10);
        var adapters = (await LoadAsync(cancellationToken)).Where(item => item.ProjectId != projectId || item.AdapterId != adapterId)
            .Append(configuration).OrderBy(item => item.ProjectId, StringComparer.Ordinal).ToArray();
        await _store.WriteAsync(new CliAdapterDocument(1, adapters), overwrite: true, cancellationToken);
        return configuration;
    }

    public async Task<CliAdapterConfiguration> GetRequiredAsync(string projectId, string adapterId, CancellationToken cancellationToken = default) =>
        (await LoadAsync(cancellationToken)).SingleOrDefault(item => item.ProjectId == projectId && item.AdapterId == adapterId)
        ?? throw new KeyNotFoundException("No locally approved adapter matches this project and adapter identity.");
}

public sealed record CliAdapterDocument(int SchemaVersion, IReadOnlyList<CliAdapterConfiguration> Adapters);
