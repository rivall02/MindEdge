using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using MindEdge.Connector.Core.Security;

namespace MindEdge.Connector.Core.Transport;

public static class EnvelopeCrypto
{
    private static readonly JsonSerializerOptions PayloadOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public static EncryptedEnvelope Encrypt(object payload, EndpointTrust trust, string messageTypeClass,
        DateTimeOffset createdAt, DateTimeOffset expiresAt)
    {
        var key = Base64Url.Decode(trust.EnvelopeKey);
        try { return Encrypt(payload, key, trust.DeviceEndpointId, trust.ClientEndpointId, messageTypeClass, createdAt, expiresAt); }
        finally { CryptographicOperations.ZeroMemory(key); }
    }

    public static EncryptedEnvelope Encrypt(object payload, byte[] key, string senderEndpointId, string recipientEndpointId,
        string messageTypeClass, DateTimeOffset createdAt, DateTimeOffset expiresAt)
    {
        if (key.Length != 32) throw new CryptographicException("Envelope key is invalid.");
        var nonce = RandomNumberGenerator.GetBytes(12);
        var messageId = $"message_{Guid.NewGuid():N}";
        var route = new[]
        {
            "1.0", messageId, senderEndpointId, recipientEndpointId, messageTypeClass,
            createdAt.UtcDateTime.ToString("O"), expiresAt.UtcDateTime.ToString("O"),
        };
        var aad = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(route));
        var plaintext = JsonSerializer.SerializeToUtf8Bytes(payload, PayloadOptions);
        try
        {
            var ciphertext = new byte[plaintext.Length];
            var tag = new byte[16];
            using var aes = new AesGcm(key, tag.Length);
            aes.Encrypt(nonce, plaintext, ciphertext, tag, aad);
            return new EncryptedEnvelope(
                "encrypted_envelope", "1.0", messageId, senderEndpointId,
                recipientEndpointId, messageTypeClass, route[5], route[6], Base64Url.Encode(nonce),
                Base64Url.Encode(ciphertext.Concat(tag).ToArray()), Base64Url.Encode(aad));
        }
        finally
        {
            CryptographicOperations.ZeroMemory(plaintext);
        }
    }

    public static T Decrypt<T>(EncryptedEnvelope envelope, EndpointTrust trust)
    {
        if (!string.Equals(envelope.RecipientEndpointId, trust.DeviceEndpointId, StringComparison.Ordinal) ||
            !string.Equals(envelope.SenderEndpointId, trust.ClientEndpointId, StringComparison.Ordinal))
            throw new CryptographicException("Envelope endpoint binding is invalid.");

        var route = new[]
        {
            "1.0", envelope.MessageId, envelope.SenderEndpointId, envelope.RecipientEndpointId, envelope.MessageTypeClass,
            envelope.CreatedAt, envelope.ExpiresAt,
        };
        var expectedAad = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(route));
        var suppliedAad = Base64Url.Decode(envelope.AuthenticationData);
        if (!CryptographicOperations.FixedTimeEquals(expectedAad, suppliedAad))
            throw new CryptographicException("Envelope routing metadata authentication failed.");

        var key = Base64Url.Decode(trust.EnvelopeKey);
        var nonce = Base64Url.Decode(envelope.SequenceOrNonce);
        var combined = Base64Url.Decode(envelope.Ciphertext);
        if (key.Length != 32 || nonce.Length != 12 || combined.Length < 17)
            throw new CryptographicException("Envelope cryptographic fields are invalid.");
        var ciphertext = combined.AsSpan(0, combined.Length - 16);
        var tag = combined.AsSpan(combined.Length - 16);
        var plaintext = new byte[ciphertext.Length];
        try
        {
            using var aes = new AesGcm(key, 16);
            aes.Decrypt(nonce, ciphertext, tag, plaintext, expectedAad);
            return JsonSerializer.Deserialize<T>(plaintext, PayloadOptions)
                ?? throw new CryptographicException("Envelope payload is empty.");
        }
        finally
        {
            CryptographicOperations.ZeroMemory(key);
            CryptographicOperations.ZeroMemory(plaintext);
        }
    }
}

public sealed record EncryptedEnvelope(
    [property: JsonPropertyName("contract_kind")] string ContractKind,
    [property: JsonPropertyName("protocol_version")] string ProtocolVersion,
    [property: JsonPropertyName("message_id")] string MessageId,
    [property: JsonPropertyName("sender_endpoint_id")] string SenderEndpointId,
    [property: JsonPropertyName("recipient_endpoint_id")] string RecipientEndpointId,
    [property: JsonPropertyName("message_type_class")] string MessageTypeClass,
    [property: JsonPropertyName("created_at")] string CreatedAt,
    [property: JsonPropertyName("expires_at")] string ExpiresAt,
    [property: JsonPropertyName("sequence_or_nonce")] string SequenceOrNonce,
    [property: JsonPropertyName("ciphertext")] string Ciphertext,
    [property: JsonPropertyName("authentication_data")] string AuthenticationData);
