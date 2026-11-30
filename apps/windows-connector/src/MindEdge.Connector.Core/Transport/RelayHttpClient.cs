using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using MindEdge.Connector.Core.Security;

namespace MindEdge.Connector.Core.Transport;

public sealed class RelayHttpClient(HttpClient httpClient)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<PairingStartResponse> StartPairingAsync(string relayUrl, string endpointId, string deviceName,
        string publicKey, CancellationToken cancellationToken = default)
    {
        using var response = await httpClient.PostAsJsonAsync(new Uri(new Uri(EnsureSlash(relayUrl)), "v1/pairing/start"), new
        {
            device_endpoint_id = endpointId,
            device_name = deviceName,
            device_public_key = publicKey,
        }, cancellationToken);
        return await ReadRequiredAsync<PairingStartResponse>(response, cancellationToken);
    }

    public async Task<DevicePairingResponse> ConfirmPairingAsync(PendingPairing pending,
        CancellationToken cancellationToken = default)
    {
        using var response = await httpClient.PostAsJsonAsync(new Uri(new Uri(EnsureSlash(pending.RelayUrl)), "v1/pairing/device-confirm"), new
        {
            pairing_id = pending.PairingId,
            secret = pending.Secret,
        }, cancellationToken);
        return await ReadRequiredAsync<DevicePairingResponse>(response, cancellationToken);
    }

    public async Task SendEnvelopeAsync(EndpointTrust trust, object envelope, CancellationToken cancellationToken = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(new Uri(EnsureSlash(trust.RelayUrl)), "v1/messages"))
        {
            Content = JsonContent.Create(envelope, options: JsonOptions),
        };
        request.Headers.Authorization = new("Bearer", trust.DeviceToken);
        using var response = await httpClient.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode) throw await RelayRequestException.CreateAsync(response, cancellationToken);
    }

    public async Task<IReadOnlyList<EncryptedEnvelope>> LoadInboxAsync(EndpointTrust trust, CancellationToken cancellationToken = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, new Uri(new Uri(EnsureSlash(trust.RelayUrl)), "v1/messages"));
        request.Headers.Authorization = new("Bearer", trust.DeviceToken);
        using var response = await httpClient.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode) throw await RelayRequestException.CreateAsync(response, cancellationToken);
        var inbox = await response.Content.ReadFromJsonAsync<RelayInbox>(JsonOptions, cancellationToken)
            ?? throw new RelayRequestException((int)response.StatusCode, "Relay returned an empty inbox.");
        return inbox.Messages;
    }

    public async Task DeleteMessageAsync(EndpointTrust trust, string messageId, CancellationToken cancellationToken = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Delete,
            new Uri(new Uri(EnsureSlash(trust.RelayUrl)), $"v1/messages/{Uri.EscapeDataString(messageId)}"));
        request.Headers.Authorization = new("Bearer", trust.DeviceToken);
        using var response = await httpClient.SendAsync(request, cancellationToken);
        if (response.StatusCode is not System.Net.HttpStatusCode.NoContent and not System.Net.HttpStatusCode.NotFound)
            throw await RelayRequestException.CreateAsync(response, cancellationToken);
    }

    private static async Task<T> ReadRequiredAsync<T>(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        if (!response.IsSuccessStatusCode) throw await RelayRequestException.CreateAsync(response, cancellationToken);
        return await response.Content.ReadFromJsonAsync<T>(JsonOptions, cancellationToken)
            ?? throw new RelayRequestException((int)response.StatusCode, "Relay returned an empty response.");
    }

    private static string EnsureSlash(string value) => value.EndsWith('/') ? value : value + "/";
}

public sealed record RelayInbox([property: JsonPropertyName("messages")] IReadOnlyList<EncryptedEnvelope> Messages);

public sealed record PairingStartResponse(
    [property: JsonPropertyName("pairingId")] string PairingId,
    [property: JsonPropertyName("secret")] string Secret,
    [property: JsonPropertyName("deviceEndpointId")] string DeviceEndpointId,
    [property: JsonPropertyName("deviceName")] string DeviceName,
    [property: JsonPropertyName("devicePublicKey")] string DevicePublicKey,
    [property: JsonPropertyName("expiresAt")] DateTimeOffset ExpiresAt);

public sealed record DevicePairingResponse(
    [property: JsonPropertyName("accountId")] string AccountId,
    [property: JsonPropertyName("deviceEndpointId")] string DeviceEndpointId,
    [property: JsonPropertyName("deviceToken")] string DeviceToken,
    [property: JsonPropertyName("clientEndpointId")] string ClientEndpointId,
    [property: JsonPropertyName("clientPublicKey")] string ClientPublicKey);

public sealed class RelayRequestException(int statusCode, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;

    public static async Task<RelayRequestException> CreateAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        return new RelayRequestException((int)response.StatusCode, $"Relay request failed ({(int)response.StatusCode}): {body}");
    }
}
