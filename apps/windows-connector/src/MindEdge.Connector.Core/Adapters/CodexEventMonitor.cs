using System.Diagnostics;
using System.Text.Json;
using MindEdge.Connector.Core.Storage;

namespace MindEdge.Connector.Core.Adapters;

public sealed record CodexTaskObservation(string TaskId, string CliVersion, string State,
    int EventCount, int CommandExecutionCount, int InvalidEventCount, DateTimeOffset ObservedAt);

public sealed record CodexTaskObservationDocument(int SchemaVersion, IReadOnlyList<CodexTaskObservation> Observations);

public sealed class CodexTaskObservationStore(string stateDirectory)
{
    private readonly AtomicJsonFileStore<CodexTaskObservationDocument> _store =
        new(Path.Combine(Path.GetFullPath(stateDirectory), "codex-task-observations.json"));
    private readonly SemaphoreSlim _gate = new(1, 1);

    public async Task SaveAsync(CodexTaskObservation observation, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var current = _store.Exists ? await _store.ReadRequiredAsync(cancellationToken) : new CodexTaskObservationDocument(1, []);
            if (current.SchemaVersion != 1) throw new LocalStateException("Codex observation schema is unsupported.");
            var values = current.Observations.Where(item => item.TaskId != observation.TaskId).Append(observation).TakeLast(100).ToArray();
            await _store.WriteAsync(new CodexTaskObservationDocument(1, values), overwrite: true, cancellationToken);
        }
        finally { _gate.Release(); }
    }

    public async Task<CodexTaskObservation?> GetAsync(string taskId, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try { return !_store.Exists ? null : (await _store.ReadRequiredAsync(cancellationToken)).Observations.LastOrDefault(item => item.TaskId == taskId); }
        finally { _gate.Release(); }
    }
}

public sealed class CodexEventAccumulator
{
    private static readonly HashSet<string> AllowedEvents =
        ["thread.started", "turn.started", "item.started", "item.updated", "item.completed", "turn.completed", "turn.failed", "error"];
    public int EventCount { get; private set; }
    public int CommandExecutionCount { get; private set; }
    public int InvalidEventCount { get; private set; }
    public bool Completed { get; private set; }
    public bool Failed { get; private set; }

    public void Accept(string line)
    {
        if (line.Length is 0 or > 1_048_576) { InvalidEventCount++; return; }
        try
        {
            using var document = JsonDocument.Parse(line, new JsonDocumentOptions { MaxDepth = 16 });
            if (!document.RootElement.TryGetProperty("type", out var typeElement)) { InvalidEventCount++; return; }
            var type = typeElement.GetString();
            if (type is null || !AllowedEvents.Contains(type)) { InvalidEventCount++; return; }
            EventCount++;
            Completed |= type == "turn.completed";
            Failed |= type is "turn.failed" or "error";
            if (type == "item.completed" && document.RootElement.TryGetProperty("item", out var item) &&
                item.TryGetProperty("type", out var itemType) && itemType.GetString() == "command_execution")
                CommandExecutionCount++;
        }
        catch (JsonException) { InvalidEventCount++; }
    }
}

public sealed class CodexEventMonitor(AgentTaskStore tasks, CodexTaskObservationStore observations)
{
    public async Task MonitorAsync(Process process, AgentTaskRecord task, string cliVersion)
    {
        var accumulator = new CodexEventAccumulator();
        var state = "failed";
        try
        {
            var stderrDrain = DrainAsync(process.StandardError);
            while (await process.StandardOutput.ReadLineAsync() is { } line)
            {
                accumulator.Accept(line);
                if (accumulator.EventCount == 1 || accumulator.EventCount % 10 == 0)
                    await observations.SaveAsync(new CodexTaskObservation(task.TaskId, cliVersion, "running",
                        accumulator.EventCount, accumulator.CommandExecutionCount, accumulator.InvalidEventCount, DateTimeOffset.UtcNow));
            }
            await process.WaitForExitAsync();
            await stderrDrain;
            state = process.ExitCode == 0 && accumulator.Completed && !accumulator.Failed ? "completed" : "failed";
        }
        catch (Exception) { /* Exit and pipe races are finalized from durable task state below. */ }
        finally
        {
            try
            {
                var current = await tasks.GetRequiredAsync(task.TaskId);
                for (var attempt = 0; attempt < 20 && current.State == "stopping"; attempt++)
                {
                    await Task.Delay(50);
                    current = await tasks.GetRequiredAsync(task.TaskId);
                }
                if (current.State == "stopped") state = "stopped";
                else await tasks.SaveAsync(current with { State = state, UpdatedAt = DateTimeOffset.UtcNow });
            }
            catch (Exception) { /* Monitoring must never crash the connector process. */ }
            try
            {
                await observations.SaveAsync(new CodexTaskObservation(task.TaskId, cliVersion, state,
                    accumulator.EventCount, accumulator.CommandExecutionCount, accumulator.InvalidEventCount, DateTimeOffset.UtcNow));
            }
            catch (Exception) { /* Observation failure is reflected by the task state and never exposes raw output. */ }
            process.Dispose();
        }
    }

    private static async Task DrainAsync(StreamReader reader)
    {
        while (await reader.ReadLineAsync() is not null) { }
    }
}
