using System.Runtime.InteropServices;
using MindEdge.Connector.Core.Storage;

namespace MindEdge.Connector.Core.Identity;

public sealed class DeviceIdentityStore(string stateDirectory, string connectorVersion)
{
    public const int CurrentSchemaVersion = 1;
    private readonly AtomicJsonFileStore<DeviceIdentity> _store =
        new(Path.Combine(Path.GetFullPath(stateDirectory), "device-identity.json"));

    public async Task<DeviceIdentity> LoadOrCreateAsync(CancellationToken cancellationToken = default)
    {
        if (_store.Exists)
        {
            return Validate(await _store.ReadRequiredAsync(cancellationToken));
        }

        var identity = new DeviceIdentity(
            CurrentSchemaVersion,
            $"device_{Guid.NewGuid():N}",
            Environment.MachineName,
            RuntimeInformation.OSDescription,
            DateTimeOffset.UtcNow,
            connectorVersion);

        try
        {
            await _store.WriteAsync(identity, overwrite: false, cancellationToken);
            return identity;
        }
        catch (IOException) when (_store.Exists)
        {
            return Validate(await _store.ReadRequiredAsync(cancellationToken));
        }
    }

    private static DeviceIdentity Validate(DeviceIdentity identity)
    {
        if (identity.SchemaVersion != CurrentSchemaVersion)
        {
            throw new LocalStateException($"Unsupported device identity schema: {identity.SchemaVersion}");
        }

        if (!identity.DeviceId.StartsWith("device_", StringComparison.Ordinal) || identity.DeviceId.Length != 39)
        {
            throw new LocalStateException("Stored device identity is malformed.");
        }

        if (string.IsNullOrWhiteSpace(identity.MachineName) || string.IsNullOrWhiteSpace(identity.OperatingSystem))
        {
            throw new LocalStateException("Stored device identity is incomplete.");
        }

        return identity;
    }
}
