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
    int MaximumTemperatureCelsius = 85,
    string Provider = "generic",
    string? ProviderVersion = null,
    IReadOnlyDictionary<string, string>? CapabilityStates = null);

public sealed class CliAdapterStore(string stateDirectory)
{
    private static readonly HashSet<string> ValidatedCodexVersions = ["0.171.0-alpha.13.2"];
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

    public async Task<CliAdapterConfiguration> ConfigureCodexAsync(string projectId, string executablePath,
        CancellationToken cancellationToken = default)
    {
        var fullExecutable = Path.GetFullPath(executablePath);
        if (!File.Exists(fullExecutable) || !string.Equals(Path.GetFileName(fullExecutable), "codex.exe", StringComparison.OrdinalIgnoreCase))
            throw new FileNotFoundException("Codex adapter requires the native codex.exe executable.", fullExecutable);
        var start = new System.Diagnostics.ProcessStartInfo
        {
            FileName = fullExecutable,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        start.ArgumentList.Add("--version");
        using var process = System.Diagnostics.Process.Start(start)
            ?? throw new InvalidOperationException("Codex CLI version probe did not start.");
        var outputTask = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var errorTask = process.StandardError.ReadToEndAsync(cancellationToken);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(10));
        await process.WaitForExitAsync(timeout.Token);
        var output = (await outputTask).Trim();
        _ = await errorTask;
        if (process.ExitCode != 0 || !output.StartsWith("codex-cli ", StringComparison.Ordinal) || output.Length > 128)
            throw new InvalidOperationException("Codex CLI returned an unsupported version response.");
        var version = output["codex-cli ".Length..];
        if (!ValidatedCodexVersions.Contains(version))
            throw new InvalidOperationException($"Codex CLI {version} has not passed the MindEdge Windows capability validation.");
        var capabilities = new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["send_instruction"] = "supported",
            ["start_task"] = "supported",
            ["observe_status"] = "supported",
            ["observe_progress"] = "unsupported",
            ["observe_logs"] = "unsupported",
            ["pause_task"] = "supported",
            ["resume_task"] = "supported",
            ["safe_stop"] = "unsupported",
            ["force_stop_fallback"] = "supported",
        };
        var configuration = new CliAdapterConfiguration(projectId, "codex-cli", fullExecutable,
            ["exec", "--ephemeral", "--ignore-user-config", "--sandbox", "read-only", "--skip-git-repo-check", "--json"],
            MaximumDurationMinutes: 120, MaximumWorkingSetBytes: 4L * 1024 * 1024 * 1024,
            StopOnBatteryPercent: 10, Provider: "codex", ProviderVersion: version, CapabilityStates: capabilities);
        var adapters = (await LoadAsync(cancellationToken)).Where(item => item.ProjectId != projectId || item.AdapterId != configuration.AdapterId)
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
