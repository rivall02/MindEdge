using MindEdge.Connector.Core.Storage;

namespace MindEdge.Connector.Core.Adapters;

public sealed record CliAdapterConfiguration(
    string ProjectId,
    string AdapterId,
    string ExecutablePath,
    IReadOnlyList<string> PrefixArguments,
    int MaximumDurationMinutes,
    long MaximumWorkingSetBytes,
    int StopOnBatteryPercent,
    double MaximumCpuPercent = 90,
    long MaximumNetworkBytes = 1_073_741_824,
    int MaximumTemperatureCelsius = 85);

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

    public async Task<CliAdapterConfiguration> ConfigureLimitsAsync(string projectId, string adapterId, int durationMinutes,
        long workingSetBytes, int batteryPercent, double cpuPercent, long networkBytes, int temperatureCelsius,
        CancellationToken cancellationToken = default)
    {
        if (durationMinutes is < 1 or > 1440 || workingSetBytes < 256L * 1024 * 1024 ||
            batteryPercent is < 0 or > 100 || cpuPercent is < 1 or > 100 || networkBytes < 1 || temperatureCelsius is < 40 or > 110)
            throw new ArgumentOutOfRangeException(nameof(durationMinutes), "Resource limits are outside the supported safe range.");
        var configurations = (await LoadAsync(cancellationToken)).ToArray();
        var index = Array.FindIndex(configurations, item => item.ProjectId == projectId && item.AdapterId == adapterId);
        if (index < 0) throw new KeyNotFoundException("Adapter profile was not found.");
        var updated = configurations[index] with { MaximumDurationMinutes = durationMinutes, MaximumWorkingSetBytes = workingSetBytes,
            StopOnBatteryPercent = batteryPercent, MaximumCpuPercent = cpuPercent, MaximumNetworkBytes = networkBytes,
            MaximumTemperatureCelsius = temperatureCelsius };
        configurations[index] = updated;
        await _store.WriteAsync(new CliAdapterDocument(1, configurations), overwrite: true, cancellationToken);
        return updated;
    }
}

public sealed record CliAdapterDocument(int SchemaVersion, IReadOnlyList<CliAdapterConfiguration> Adapters);
