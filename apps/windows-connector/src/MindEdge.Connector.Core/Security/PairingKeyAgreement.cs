using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace MindEdge.Connector.Core.Security;

public sealed class PairingKeyAgreement : IDisposable
{
    private readonly ECDiffieHellman _key;

    private PairingKeyAgreement(ECDiffieHellman key) => _key = key;

    public string PublicKey => Base64Url.Encode(_key.ExportSubjectPublicKeyInfo());
    public string ExportPrivateKey() => Base64Url.Encode(_key.ExportPkcs8PrivateKey());

    public static PairingKeyAgreement Create() => new(ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256));

    public static PairingKeyAgreement Import(string privateKey)
    {
        var key = ECDiffieHellman.Create();
        key.ImportPkcs8PrivateKey(Base64Url.Decode(privateKey), out _);
        return new PairingKeyAgreement(key);
    }

    public byte[] DeriveEnvelopeKey(string peerPublicKey, string pairingId, string deviceEndpointId, string clientEndpointId)
    {
        using var peer = ECDiffieHellman.Create();
        peer.ImportSubjectPublicKeyInfo(Base64Url.Decode(peerPublicKey), out _);
        var sharedSecret = _key.DeriveRawSecretAgreement(peer.PublicKey);
        try
        {
            var salt = SHA256.HashData(Encoding.UTF8.GetBytes(pairingId));
            var info = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new[]
            {
                "MindEdge pairing key", "1.0", deviceEndpointId, clientEndpointId,
            }));
            var output = new byte[32];
            HKDF.DeriveKey(HashAlgorithmName.SHA256, sharedSecret, output, salt, info);
            return output;
        }
        finally { CryptographicOperations.ZeroMemory(sharedSecret); }
    }

    public void Dispose() => _key.Dispose();
}

public static class Base64Url
{
    public static string Encode(ReadOnlySpan<byte> value) => Convert.ToBase64String(value)
        .TrimEnd('=').Replace('+', '-').Replace('/', '_');

    public static byte[] Decode(string value)
    {
        var base64 = value.Replace('-', '+').Replace('_', '/');
        base64 += new string('=', (4 - base64.Length % 4) % 4);
        return Convert.FromBase64String(base64);
    }
}
