using System.Diagnostics;
using MindEdge.Connector.Core.Projects;

namespace MindEdge.Connector.Core.Evidence;

public sealed class GitEvidenceCollector(ProjectRegistry registry)
{
    private static readonly TimeSpan CommandTimeout = TimeSpan.FromSeconds(10);

    public async Task<GitSnapshot> ObserveAsync(string projectId, CancellationToken cancellationToken = default)
    {
        var project = registry.GetRequired(projectId);
        var projectRoot = registry.ResolveForObservation(projectId, project.CanonicalRoot, ProjectCapability.ObserveGit);

        var insideWorkTree = await RunGitAsync(projectRoot, ["rev-parse", "--is-inside-work-tree"], cancellationToken);
        if (!string.Equals(insideWorkTree.Trim(), "true", StringComparison.Ordinal))
        {
            throw new GitObservationException("Approved project is not a Git working tree.");
        }

        var branch = (await RunGitAsync(projectRoot, ["branch", "--show-current"], cancellationToken)).Trim();
        var commit = (await RunGitAsync(projectRoot, ["rev-parse", "HEAD"], cancellationToken)).Trim();
        var status = await RunGitAsync(
            projectRoot,
            ["status", "--porcelain=v1", "--untracked-files=no", "--no-renames"],
            cancellationToken);

        var staged = 0;
        var unstaged = 0;
        foreach (var line in status.Split('\n', StringSplitOptions.RemoveEmptyEntries))
        {
            if (line.Length < 2)
            {
                continue;
            }

            if (line[0] is not ' ' and not '?') staged++;
            if (line[1] is not ' ' and not '?') unstaged++;
        }

        return new GitSnapshot(
            projectId,
            string.IsNullOrEmpty(branch) ? "detached" : branch,
            commit,
            staged + unstaged > 0,
            staged,
            unstaged,
            DateTimeOffset.UtcNow,
            "observed");
    }

    private static async Task<string> RunGitAsync(
        string projectRoot,
        IReadOnlyList<string> arguments,
        CancellationToken cancellationToken)
    {
        var startInfo = new ProcessStartInfo
        {
            FileName = "git",
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };
        startInfo.ArgumentList.Add("-C");
        startInfo.ArgumentList.Add(projectRoot);
        foreach (var argument in arguments)
        {
            startInfo.ArgumentList.Add(argument);
        }

        using var process = new Process { StartInfo = startInfo };
        try
        {
            if (!process.Start())
            {
                throw new GitObservationException("Git process did not start.");
            }
        }
        catch (Exception exception) when (exception is InvalidOperationException or System.ComponentModel.Win32Exception)
        {
            throw new GitObservationException("Git is unavailable on this device.", exception);
        }

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(CommandTimeout);

        try
        {
            var standardOutput = process.StandardOutput.ReadToEndAsync(timeout.Token);
            var standardError = process.StandardError.ReadToEndAsync(timeout.Token);
            await process.WaitForExitAsync(timeout.Token);
            var output = await standardOutput;
            var error = await standardError;

            if (process.ExitCode != 0)
            {
                throw new GitObservationException($"Git observation failed with exit code {process.ExitCode}: {SanitizeError(error)}");
            }

            if (output.Length > 1_000_000)
            {
                throw new GitObservationException("Git metadata exceeded the safe observation limit.");
            }

            return output;
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            if (!process.HasExited) process.Kill(entireProcessTree: true);
            throw new GitObservationException("Git observation timed out.");
        }
    }

    private static string SanitizeError(string value)
    {
        var firstLine = value.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? "unknown error";
        return firstLine.Length <= 300 ? firstLine : firstLine[..300];
    }
}

public sealed class GitObservationException : InvalidOperationException
{
    public GitObservationException(string message) : base(message) { }
    public GitObservationException(string message, Exception innerException) : base(message, innerException) { }
}
