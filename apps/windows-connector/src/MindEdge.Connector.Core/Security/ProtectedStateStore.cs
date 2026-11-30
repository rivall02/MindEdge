using System.Text.Json;

namespace MindEdge.Connector.Core.Security;

public sealed class ProtectedStateStore<T>(string path)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task SaveAsync(T value, CancellationToken cancellationToken = default)
    {
        var directory = Path.GetDirectoryName(path) ?? throw new InvalidOperationException("Protected state path requires a directory.");
        Directory.CreateDirectory(directory);
        var plaintext = JsonSerializer.SerializeToUtf8Bytes(value, JsonOptions);
        try
        {
            var protectedBytes = WindowsSecretProtector.Protect(plaintext);
            var temporary = path + ".tmp";
            await File.WriteAllBytesAsync(temporary, protectedBytes, cancellationToken);
            File.Move(temporary, path, overwrite: true);
        }
        finally
        {
            System.Security.Cryptography.CryptographicOperations.ZeroMemory(plaintext);
        }
    }

    public async Task<T?> LoadAsync(CancellationToken cancellationToken = default)
    {
        if (!File.Exists(path)) return default;
        var protectedBytes = await File.ReadAllBytesAsync(path, cancellationToken);
        var plaintext = WindowsSecretProtector.Unprotect(protectedBytes);
        try { return JsonSerializer.Deserialize<T>(plaintext, JsonOptions); }
        finally { System.Security.Cryptography.CryptographicOperations.ZeroMemory(plaintext); }
    }

    public void Delete()
    {
        if (File.Exists(path)) File.Delete(path);
    }
}
