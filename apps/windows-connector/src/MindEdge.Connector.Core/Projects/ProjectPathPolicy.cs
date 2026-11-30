namespace MindEdge.Connector.Core.Projects;

public sealed class ProjectPathPolicy
{
    private static readonly StringComparison PathComparison = OperatingSystem.IsWindows()
        ? StringComparison.OrdinalIgnoreCase
        : StringComparison.Ordinal;

    public string ValidateProjectRoot(string candidatePath)
    {
        if (string.IsNullOrWhiteSpace(candidatePath))
        {
            throw new ProjectScopeException("Project path is required.");
        }

        if (!Path.IsPathFullyQualified(candidatePath))
        {
            throw new ProjectScopeException("Project path must be absolute.");
        }

        if (candidatePath.StartsWith("\\\\", StringComparison.Ordinal))
        {
            throw new ProjectScopeException("Network paths require an explicit future policy and are not supported yet.");
        }

        var canonicalPath = Canonicalize(candidatePath);
        if (!Directory.Exists(canonicalPath))
        {
            throw new ProjectScopeException("Project path does not exist or is not a directory.");
        }

        var root = Path.GetPathRoot(canonicalPath);
        if (string.Equals(TrimEndingSeparator(canonicalPath), TrimEndingSeparator(root ?? string.Empty), PathComparison))
        {
            throw new ProjectScopeException("A drive root cannot be registered as a project.");
        }

        RejectReparsePoints(canonicalPath);
        return canonicalPath;
    }

    public string ResolveApprovedPath(string approvedProjectRoot, string candidatePath)
    {
        var canonicalRoot = ValidateProjectRoot(approvedProjectRoot);
        var canonicalCandidate = Canonicalize(candidatePath);
        var rootWithSeparator = EnsureEndingSeparator(canonicalRoot);

        if (!canonicalCandidate.StartsWith(rootWithSeparator, PathComparison) &&
            !string.Equals(canonicalCandidate, canonicalRoot, PathComparison))
        {
            throw new ProjectScopeException("Requested path escapes the approved project root.");
        }

        RejectReparsePointsBetween(canonicalRoot, canonicalCandidate);
        return canonicalCandidate;
    }

    private static string Canonicalize(string path) => TrimEndingSeparator(Path.GetFullPath(path));

    private static string TrimEndingSeparator(string path) =>
        path.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);

    private static string EnsureEndingSeparator(string path) =>
        path.EndsWith(Path.DirectorySeparatorChar) ? path : path + Path.DirectorySeparatorChar;

    private static void RejectReparsePoints(string path)
    {
        var current = new DirectoryInfo(path);
        while (current is not null)
        {
            if ((current.Attributes & FileAttributes.ReparsePoint) != 0)
            {
                throw new ProjectScopeException($"Reparse points are not allowed in an approved project path: {current.FullName}");
            }

            current = current.Parent;
        }
    }

    private static void RejectReparsePointsBetween(string root, string candidate)
    {
        var relative = Path.GetRelativePath(root, candidate);
        var current = root;
        foreach (var segment in relative.Split(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar))
        {
            if (segment is "." or ".." || string.IsNullOrEmpty(segment))
            {
                continue;
            }

            current = Path.Combine(current, segment);
            if (!File.Exists(current) && !Directory.Exists(current))
            {
                continue;
            }

            if ((File.GetAttributes(current) & FileAttributes.ReparsePoint) != 0)
            {
                throw new ProjectScopeException($"Reparse point traversal is not allowed: {current}");
            }
        }
    }
}

public sealed class ProjectScopeException(string message) : InvalidOperationException(message);
