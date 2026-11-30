using System.Text.RegularExpressions;

namespace MindEdge.Connector.Core.Security;

public sealed class SecretRedactor
{
    private const int MaximumInputLength = 1_000_000;
    private const string Replacement = "[REDACTED]";

    private static readonly Regex[] Patterns =
    [
        Create(@"-----BEGIN [A-Z0-9 ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]+PRIVATE KEY-----"),
        Create(@"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,})\b"),
        Create(@"(?i)\bBearer\s+[A-Za-z0-9._~+/=-]{12,}"),
        Create(@"(?i)\b(password|passwd|pwd|token|secret|api[_-]?key|access[_-]?key)\b(\s*[:=]\s*)([^\s,;]{4,})"),
        Create(@"(?i)(\b(?:Server|Host)=[^;\r\n]+;[^\r\n]*?\bPassword=)([^;\r\n]+)"),
    ];

    public RedactionResult Redact(string input)
    {
        ArgumentNullException.ThrowIfNull(input);
        if (input.Length > MaximumInputLength)
        {
            throw new RedactionException("Input exceeds the safe redaction limit.");
        }

        var value = input;
        var count = 0;
        foreach (var pattern in Patterns)
        {
            value = pattern.Replace(value, match =>
            {
                count++;
                if (match.Groups.Count == 4)
                {
                    return $"{match.Groups[1].Value}{match.Groups[2].Value}{Replacement}";
                }

                if (match.Groups.Count == 3)
                {
                    return $"{match.Groups[1].Value}{Replacement}";
                }

                return Replacement;
            });
        }

        return new RedactionResult(value, count, count > 0);
    }

    private static Regex Create(string pattern) => new(
        pattern,
        RegexOptions.CultureInvariant | RegexOptions.NonBacktracking,
        TimeSpan.FromMilliseconds(250));
}

public sealed record RedactionResult(string Value, int RedactionCount, bool ContainsRedactions);
public sealed class RedactionException(string message) : InvalidOperationException(message);
