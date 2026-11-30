namespace MindEdge.Connector.Core.Security;

public sealed record PendingPairing(
    string RelayUrl,
    string PairingId,
    string Secret,
    string DeviceEndpointId,
    string DeviceName,
    string PrivateKey,
    DateTimeOffset ExpiresAt);

public sealed record EndpointTrust(
    string RelayUrl,
    string AccountId,
    string DeviceEndpointId,
    string DeviceToken,
    string ClientEndpointId,
    string EnvelopeKey,
    DateTimeOffset PairedAt);
