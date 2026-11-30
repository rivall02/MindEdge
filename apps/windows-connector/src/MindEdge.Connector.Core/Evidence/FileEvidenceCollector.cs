using MindEdge.Connector.Core.Projects;

namespace MindEdge.Connector.Core.Evidence;

public sealed class FileEvidenceCollector(ProjectRegistry registry)
{
    private const int MaximumObservedFiles = 100_000;
    private static readonly HashSet<string> ExcludedDirectories = new(StringComparer.OrdinalIgnoreCase)
    {
        ".git", ".mindedge", "node_modules", "bin", "obj", "dist", "build", "out",
    };

    public FileEvidenceSnapshot Observe(string projectId, TimeSpan recentWindow)
    {
        if (recentWindow <= TimeSpan.Zero)
        {
            throw new ArgumentOutOfRangeException(nameof(recentWindow), "Recent window must be positive.");
        }

        var project = registry.GetRequired(projectId);
        var root = registry.ResolveForObservation(projectId, project.CanonicalRoot, ProjectCapability.ObserveFileChanges);
        var threshold = DateTimeOffset.UtcNow - recentWindow;
        var observed = 0;
        var recent = 0;
        DateTimeOffset? latest = null;
        var truncated = false;

        var pending = new Stack<string>();
        pending.Push(root);
        while (pending.TryPop(out var directory))
        {
            foreach (var childDirectory in Directory.EnumerateDirectories(directory))
            {
                var info = new DirectoryInfo(childDirectory);
                if ((info.Attributes & FileAttributes.ReparsePoint) != 0 || ExcludedDirectories.Contains(info.Name))
                {
                    continue;
                }

                pending.Push(childDirectory);
            }

            foreach (var file in Directory.EnumerateFiles(directory))
            {
                var info = new FileInfo(file);
                if ((info.Attributes & FileAttributes.ReparsePoint) != 0)
                {
                    continue;
                }

                observed++;
                var modified = new DateTimeOffset(info.LastWriteTimeUtc, TimeSpan.Zero);
                if (modified >= threshold) recent++;
                if (latest is null || modified > latest) latest = modified;

                if (observed >= MaximumObservedFiles)
                {
                    truncated = true;
                    pending.Clear();
                    break;
                }
            }
        }

        return new FileEvidenceSnapshot(
            projectId,
            observed,
            recent,
            latest,
            truncated,
            DateTimeOffset.UtcNow,
            "observed");
    }
}
