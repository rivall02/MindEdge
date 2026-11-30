namespace MindEdge.Connector.Core.Identity;

public sealed record DeviceIdentity(
    int SchemaVersion,
    string DeviceId,
    string MachineName,
    string OperatingSystem,
    DateTimeOffset CreatedAt,
    string ConnectorVersion);
