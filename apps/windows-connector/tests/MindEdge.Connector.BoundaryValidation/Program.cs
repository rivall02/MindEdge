using System.Text.Json;
using System.Text.Json.Serialization;
using Json.Schema;
using MindEdge.Connector.Core.Identity;
using MindEdge.Connector.Core.Evidence;
using MindEdge.Connector.Core.Processes;
using MindEdge.Connector.Core.Projects;
using MindEdge.Connector.Core.Reports;
using MindEdge.Connector.Core.Security;
using MindEdge.Connector.Core.Storage;
using MindEdge.Connector.Core.Transport;
using MindEdge.Connector.Core.Adapters;

var validationRoot = Path.Combine(Path.GetTempPath(), $"mindedge-boundary-{Guid.NewGuid():N}");
var approvedRoot = Path.Combine(validationRoot, "approved");
var approvedChild = Path.Combine(approvedRoot, "src", "Program.cs");
var siblingRoot = Path.Combine(validationRoot, "private-sibling");

Directory.CreateDirectory(Path.GetDirectoryName(approvedChild)!);
Directory.CreateDirectory(siblingRoot);
File.WriteAllText(approvedChild, "// disposable validation fixture");

try
{
    var policy = new ProjectPathPolicy();
    var registry = new ProjectRegistry(policy);
    registry.Register("approved", approvedRoot, ProjectCapability.ReadMetadata);

    Check(
        "approved child is accessible",
        () => registry.ResolveForObservation("approved", approvedChild, ProjectCapability.ReadMetadata) == Path.GetFullPath(approvedChild));
    Rejects<ProjectScopeException>(
        "unapproved sibling is inaccessible",
        () => registry.ResolveForObservation("approved", siblingRoot, ProjectCapability.ReadMetadata));
    Rejects<ProjectScopeException>(
        "path traversal is inaccessible",
        () => registry.ResolveForObservation("approved", Path.Combine(approvedRoot, "..", "private-sibling"), ProjectCapability.ReadMetadata));
    Rejects<UnauthorizedAccessException>(
        "unapproved capability is inaccessible",
        () => registry.ResolveForObservation("approved", approvedChild, ProjectCapability.ObserveGit));
    Rejects<KeyNotFoundException>(
        "unknown project identity is inaccessible",
        () => registry.ResolveForObservation("unknown", approvedChild, ProjectCapability.ReadMetadata));
    Rejects<ProjectScopeException>(
        "drive root cannot be registered",
        () => policy.ValidateProjectRoot(Path.GetPathRoot(approvedRoot)!));

    var stateRoot = Path.Combine(validationRoot, "state");
    var identityStore = new DeviceIdentityStore(stateRoot, "validation");
    var firstIdentity = await identityStore.LoadOrCreateAsync();
    var reloadedIdentity = await identityStore.LoadOrCreateAsync();
    Check("device identity is stable across reload", () => firstIdentity == reloadedIdentity);
    Check("device identity uses a non-machine identifier", () => firstIdentity.DeviceId != Environment.MachineName);

    var registryStore = new ProjectRegistryStore(stateRoot, policy);
    var persistentRegistry = await registryStore.LoadAsync();
    persistentRegistry.Register("persistent-project", approvedRoot, ProjectCapability.ReadMetadata, ProjectCapability.ObserveGit);
    await registryStore.SaveAsync(persistentRegistry);
    var reloadedRegistry = await registryStore.LoadAsync();
    Check(
        "project allow-list survives restart",
        () => reloadedRegistry.GetRequired("persistent-project").CanonicalRoot == Path.GetFullPath(approvedRoot));
    Check(
        "atomic state writes leave no temporary files",
        () => !Directory.EnumerateFiles(stateRoot, "*.tmp", SearchOption.TopDirectoryOnly).Any());

    var guardStateRoot = Path.Combine(validationRoot, "resource-guard-state");
    var commandInterpreter = Environment.GetEnvironmentVariable("ComSpec")
        ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "cmd.exe");
    var guardProcessStart = new System.Diagnostics.ProcessStartInfo
    {
        FileName = commandInterpreter,
        UseShellExecute = false,
        CreateNoWindow = true,
    };
    guardProcessStart.ArgumentList.Add("/d");
    guardProcessStart.ArgumentList.Add("/c");
    guardProcessStart.ArgumentList.Add("ping -t 127.0.0.1 > nul");
    using (var guardProcess = System.Diagnostics.Process.Start(guardProcessStart)
        ?? throw new InvalidOperationException("Could not start disposable resource-guard process."))
    {
        try
        {
            IReadOnlyList<int> guardDescendants = [];
            for (var attempt = 0; attempt < 20 && guardDescendants.Count == 0; attempt++)
            {
                await Task.Delay(100);
                guardDescendants = WindowsProcessTree.GetDescendantProcessIds(guardProcess.Id);
            }
            Check("resource guard fixture has a child process", () => guardDescendants.Count > 0);
            var adapterStore = new CliAdapterStore(guardStateRoot);
            await adapterStore.ConfigureAsync("guard-project", "guard-adapter", commandInterpreter, []);
            await adapterStore.ConfigureLimitsAsync("guard-project", "guard-adapter",
                durationMinutes: 1, workingSetBytes: 4L * 1024 * 1024 * 1024, batteryPercent: 0,
                cpuPercent: 100, networkBytes: 1_073_741_824, temperatureCelsius: 110);
            var guardTaskStore = new AgentTaskStore(guardStateRoot);
            await guardTaskStore.SaveAsync(new AgentTaskRecord("guard-task", "guard-project", "guard-agent",
                "guard-adapter", guardProcess.Id, "running", DateTimeOffset.UtcNow.AddMinutes(-2),
                DateTimeOffset.UtcNow, RequiresApprovalBeforeResume: false));

            var guardEvents = await new ResourceGuard(guardTaskStore, adapterStore, new LifecycleController(guardTaskStore)).EnforceAsync();
            var pausedGuardTask = await guardTaskStore.GetRequiredAsync("guard-task");
            Check("resource breach pauses the process and requires approval before resume", () =>
                guardEvents.Count == 1 && guardEvents[0].Action == "paused_waiting_for_approval" &&
                guardEvents[0].RequiresApprovalBeforeResume && pausedGuardTask.State == "paused" &&
                pausedGuardTask.RequiresApprovalBeforeResume);
            Check("resource pause suspends the full process tree", () =>
                new[] { guardProcess.Id }.Concat(guardDescendants).All(IsProcessSuspended));
            Check("unsupported network and temperature telemetry are explicit in guard evidence", () =>
                guardEvents[0].Evidence.Contains("network_bytes=unavailable", StringComparison.Ordinal) &&
                guardEvents[0].Evidence.Contains("temperature=unavailable", StringComparison.Ordinal));
        }
        finally
        {
            try { if (!guardProcess.HasExited) guardProcess.Kill(entireProcessTree: true); }
            catch (InvalidOperationException) { }
            await guardProcess.WaitForExitAsync();
        }
    }

    var identityPath = Path.Combine(stateRoot, "device-identity.json");
    await File.WriteAllTextAsync(identityPath, "{\"schema_version\":999}");
    await RejectsAsync<LocalStateException>(
        "unsupported identity schema fails closed",
        () => identityStore.LoadOrCreateAsync());

    var gitRoot = Path.Combine(validationRoot, "git-project");
    Directory.CreateDirectory(gitRoot);
    await RunGitAsync(gitRoot, "init");
    await RunGitAsync(gitRoot, "config", "user.email", "validation@mindedge.local");
    await RunGitAsync(gitRoot, "config", "user.name", "MindEdge Validation");
    await File.WriteAllTextAsync(Path.Combine(gitRoot, "README.md"), "initial\n");
    await RunGitAsync(gitRoot, "add", "README.md");
    await RunGitAsync(gitRoot, "commit", "-m", "validation baseline");

    var gitRegistry = new ProjectRegistry(policy);
    gitRegistry.Register(
        "git-project",
        gitRoot,
        ProjectCapability.ObserveGit,
        ProjectCapability.ObserveFileChanges,
        ProjectCapability.ObserveProcesses);
    var cleanSnapshot = await new GitEvidenceCollector(gitRegistry).ObserveAsync("git-project");
    Check("Git branch and commit are observed", () => cleanSnapshot.Branch.Length > 0 && cleanSnapshot.Commit.Length == 40);
    Check("clean Git state is observed", () => !cleanSnapshot.IsDirty);

    await File.AppendAllTextAsync(Path.Combine(gitRoot, "README.md"), "changed\n");
    var dirtySnapshot = await new GitEvidenceCollector(gitRegistry).ObserveAsync("git-project");
    Check("tracked Git change is observed without file content", () => dirtySnapshot.IsDirty && dirtySnapshot.UnstagedChanges == 1);

    var fileSnapshot = new FileEvidenceCollector(gitRegistry).Observe("git-project", TimeSpan.FromHours(1));
    Check("file metadata is observed without content", () => fileSnapshot.ObservedFiles >= 1 && fileSnapshot.RecentlyModifiedFiles >= 1);

    var processRegistry = new AgentProcessRegistry();
    processRegistry.RegisterCandidate(Environment.ProcessId, "git-project", "agent_validation_unconfirmed", userConfirmed: false);
    Rejects<UnauthorizedAccessException>(
        "unconfirmed process cannot be observed",
        () => new ProcessEvidenceCollector(gitRegistry, processRegistry).Observe(Environment.ProcessId));

    var confirmedProcesses = new AgentProcessRegistry();
    confirmedProcesses.RegisterCandidate(Environment.ProcessId, "git-project", "agent_validation", userConfirmed: true);
    var processSnapshot = new ProcessEvidenceCollector(gitRegistry, confirmedProcesses).Observe(Environment.ProcessId);
    Check("confirmed process metadata is observed", () => processSnapshot.State == "running" && processSnapshot.WorkingSetBytes > 0);

    var report = new ProjectReportGenerator().Generate(
        firstIdentity,
        "account_validation",
        "git-project",
        dirtySnapshot,
        fileSnapshot,
        processSnapshot);
    Check("report distinguishes observed evidence from unknown progress", () => report.TaskState == "running" && report.Limitations.Count > 0);
    ValidateReportAgainstCanonicalSchema(report);

    var codexReport = new ProjectReportGenerator().Generate(
        firstIdentity,
        "account_validation",
        "git-project",
        dirtySnapshot,
        fileSnapshot,
        adapter: new AdapterReportContext(
            "codex-cli", "codex", "0.171.0-alpha.13.2", "agent_codex", "task_codex",
            "running", StructuredEventCount: 4, CommandExecutionCount: 0, InvalidEventCount: 0));
    Check("Codex report surfaces bounded versioned metadata and honest limitations", () =>
        codexReport.AdapterId == "codex-cli" && codexReport.TaskState == "running" &&
        codexReport.VerificationResults.Any(value => value.Contains("version=0.171.0-alpha.13.2", StringComparison.Ordinal)) &&
        codexReport.Limitations.Any(value => value.Contains("output text are not collected", StringComparison.Ordinal)));

    var secretText = "Authorization: Bearer abcdefghijklmnopqrstuvwxyz password=hunter2 api_key=sk-abcdefghijklmnopqrstuvwxyz123456";
    var redacted = new SecretRedactor().Redact(secretText);
    Check(
        "known secret forms are redacted before evidence leaves Windows",
        () => redacted.ContainsRedactions && !redacted.Value.Contains("hunter2", StringComparison.Ordinal) && !redacted.Value.Contains("sk-abc", StringComparison.Ordinal));
    Check("redaction preserves non-secret context", () => redacted.Value.Contains("Authorization", StringComparison.Ordinal));

    using var deviceAgreement = PairingKeyAgreement.Create();
    using var clientAgreement = PairingKeyAgreement.Create();
    var pairingContext = (PairingId: "pairing_validation", DeviceId: "device_validation", ClientId: "client_validation");
    var deviceKey = deviceAgreement.DeriveEnvelopeKey(clientAgreement.PublicKey, pairingContext.PairingId, pairingContext.DeviceId, pairingContext.ClientId);
    var clientKey = clientAgreement.DeriveEnvelopeKey(deviceAgreement.PublicKey, pairingContext.PairingId, pairingContext.DeviceId, pairingContext.ClientId);
    Check("ECDH/HKDF pairing derives the same endpoint key", () => deviceKey.SequenceEqual(clientKey) && deviceKey.Length == 32);

    var protectedStorePath = Path.Combine(stateRoot, "validation-secret.protected");
    var protectedStore = new ProtectedStateStore<EndpointTrust>(protectedStorePath);
    var trust = new EndpointTrust("https://relay.invalid", "account_validation", pairingContext.DeviceId,
        "device-token-must-not-appear", pairingContext.ClientId, Base64Url.Encode(deviceKey), DateTimeOffset.UtcNow);
    await protectedStore.SaveAsync(trust);
    Check("DPAPI-protected state does not contain endpoint secrets", () =>
        !System.Text.Encoding.UTF8.GetString(File.ReadAllBytes(protectedStorePath)).Contains("device-token", StringComparison.Ordinal));
    var reloadedTrust = await protectedStore.LoadAsync();
    Check("DPAPI-protected endpoint trust reloads for the same Windows user", () => reloadedTrust == trust);

    var encrypted = EnvelopeCrypto.Encrypt(report, trust, "report", DateTimeOffset.UtcNow, DateTimeOffset.UtcNow.AddDays(7));
    var reverseTrust = trust with { DeviceEndpointId = pairingContext.ClientId, ClientEndpointId = pairingContext.DeviceId };
    var decryptedReport = EnvelopeCrypto.Decrypt<ProjectReport>(encrypted, reverseTrust);
    Check("Windows AES-GCM envelope round-trips with authenticated routing", () => decryptedReport.ReportId == report.ReportId);
    var tampered = encrypted with { SenderEndpointId = "device_attacker" };
    Rejects<System.Security.Cryptography.CryptographicException>(
        "tampered envelope routing is rejected",
        () => EnvelopeCrypto.Decrypt<ProjectReport>(tampered, reverseTrust));
    var changedMessageId = encrypted with { MessageId = "message_replayed_under_new_id" };
    Rejects<System.Security.Cryptography.CryptographicException>(
        "tampered envelope message ID is rejected",
        () => EnvelopeCrypto.Decrypt<ProjectReport>(changedMessageId, reverseTrust));

    var safetyOutbox = new SafetyReportOutbox(stateRoot);
    await safetyOutbox.EnqueueAsync(new PendingSafetyReport(trust.AccountId, encrypted, null));
    var safetyOutboxText = await File.ReadAllTextAsync(Path.Combine(stateRoot, "safety-report-outbox.json"));
    Check("safety report retry queue stores ciphertext without report plaintext", () =>
        !safetyOutboxText.Contains(report.ReportId, StringComparison.Ordinal) &&
        safetyOutboxText.Contains(encrypted.Ciphertext, StringComparison.Ordinal));
    await RejectsAsync<HttpRequestException>("failed safety report delivery remains queued", () =>
        safetyOutbox.FlushAsync(trust, (_, _) => throw new HttpRequestException("relay unavailable"), _ => Task.CompletedTask));
    var retried = 0;
    var attentions = 0;
    await new SafetyReportOutbox(stateRoot).FlushAsync(trust,
        (_, _) => { retried++; return Task.CompletedTask; },
        _ => { attentions++; return Task.CompletedTask; });
    var pendingAfterRetry = await new SafetyReportOutbox(stateRoot).PendingAsync();
    Check("safety report is retried once and cleared after delivery", () =>
        retried == 1 && attentions == 1 && pendingAfterRetry.Count == 0);

    var recoveryKey = System.Security.Cryptography.RandomNumberGenerator.GetBytes(32);
    var recoveryRecipient = $"recovery_{trust.AccountId}";
    var recoveryEnvelope = EnvelopeCrypto.Encrypt(report, recoveryKey, trust.DeviceEndpointId,
        recoveryRecipient, "report", DateTimeOffset.UtcNow, DateTimeOffset.UtcNow.AddDays(7));
    var recoveryTrust = trust with
    {
        DeviceEndpointId = recoveryRecipient,
        ClientEndpointId = trust.DeviceEndpointId,
        EnvelopeKey = Base64Url.Encode(recoveryKey),
    };
    var recoveredReport = EnvelopeCrypto.Decrypt<ProjectReport>(recoveryEnvelope, recoveryTrust);
    Check("recovery vault report opens only with the user-held key", () => recoveredReport.ReportId == report.ReportId);
    await safetyOutbox.EnqueueAsync(new PendingSafetyReport(trust.AccountId, encrypted, recoveryEnvelope));
    var sentMessageIds = new List<string>();
    await RejectsAsync<HttpRequestException>("attention failure preserves delivery progress", () =>
        safetyOutbox.FlushAsync(trust,
            (item, _) => { sentMessageIds.Add(item.MessageId); return Task.CompletedTask; },
            _ => throw new HttpRequestException("notification unavailable")));
    Check("notification failure cannot delay encrypted recovery report", () =>
        sentMessageIds.Count(id => id == encrypted.MessageId) == 1 &&
        sentMessageIds.Count(id => id == recoveryEnvelope.MessageId) == 1);
    await new SafetyReportOutbox(stateRoot).FlushAsync(trust,
        (item, _) => { sentMessageIds.Add(item.MessageId); return Task.CompletedTask; },
        _ => Task.CompletedTask);
    Check("retry does not resend a confirmed report and sends recovery copy", () =>
        sentMessageIds.Count(id => id == encrypted.MessageId) == 1 &&
        sentMessageIds.Count(id => id == recoveryEnvelope.MessageId) == 1);
    var wrongRecoveryKey = System.Security.Cryptography.RandomNumberGenerator.GetBytes(32);
    var wrongRecoveryTrust = recoveryTrust with
    {
        EnvelopeKey = Base64Url.Encode(wrongRecoveryKey),
    };
    Rejects<System.Security.Cryptography.CryptographicException>(
        "wrong recovery key cannot open vault ciphertext",
        () => EnvelopeCrypto.Decrypt<ProjectReport>(recoveryEnvelope, wrongRecoveryTrust));
    System.Security.Cryptography.CryptographicOperations.ZeroMemory(recoveryKey);
    System.Security.Cryptography.CryptographicOperations.ZeroMemory(wrongRecoveryKey);

    var commandLedger = new CommandLedger(stateRoot);
    var decision = new RemoteApprovalDecision("approval_decision", "1.0", "approval_validation", "instruction_validation",
        "account_validation", pairingContext.DeviceId, "git-project", "agent_validation", "task_validation",
        "adapter_validation", "approved", "biometric_or_pin", DateTimeOffset.UtcNow, DateTimeOffset.UtcNow.AddMinutes(5));
    await commandLedger.RecordApprovalAsync(decision);
    await CheckAsync("step-up approval is scoped to one action and account", async () =>
        await commandLedger.HasApprovalAsync("instruction_validation", "account_validation") &&
        !await commandLedger.HasApprovalAsync("instruction_other", "account_validation"));

    var adapters = new CliAdapterStore(stateRoot);
    var scriptAdapter = Path.Combine(validationRoot, "unsafe-adapter.cmd");
    await File.WriteAllTextAsync(scriptAdapter, "@echo off");
    await RejectsAsync<InvalidOperationException>("shell-script adapters are rejected", () =>
        adapters.ConfigureAsync("git-project", "adapter_bad", scriptAdapter, []));

    var codexEvents = new CodexEventAccumulator();
    const string privateAgentText = "private-agent-output-must-not-persist";
    codexEvents.Accept(JsonSerializer.Serialize(new { type = "thread.started" }));
    codexEvents.Accept(JsonSerializer.Serialize(new { type = "item.completed", item = new { type = "agent_message", text = privateAgentText } }));
    codexEvents.Accept(JsonSerializer.Serialize(new { type = "turn.completed" }));
    var codexObservationStore = new CodexTaskObservationStore(stateRoot);
    await codexObservationStore.SaveAsync(new CodexTaskObservation("task_private_output", "validation", "completed",
        codexEvents.EventCount, codexEvents.CommandExecutionCount, codexEvents.InvalidEventCount, DateTimeOffset.UtcNow));
    var codexObservationText = await File.ReadAllTextAsync(Path.Combine(stateRoot, "codex-task-observations.json"));
    Check("Codex JSON becomes bounded metadata without persisting agent text", () =>
        codexEvents.Completed && !codexEvents.Failed && codexEvents.EventCount == 3 &&
        !codexObservationText.Contains(privateAgentText, StringComparison.Ordinal));

    System.Security.Cryptography.CryptographicOperations.ZeroMemory(deviceKey);
    System.Security.Cryptography.CryptographicOperations.ZeroMemory(clientKey);

    Console.WriteLine("Windows connector security and remote-control validation passed.");
    return 0;
}
finally
{
    DeleteValidationTree(validationRoot);
}

static void Check(string name, Func<bool> assertion)
{
    if (!assertion())
    {
        throw new InvalidOperationException($"FAIL: {name}");
    }

    Console.WriteLine($"PASS: {name}");
}

static async Task CheckAsync(string name, Func<Task<bool>> assertion)
{
    if (!await assertion()) throw new InvalidOperationException($"FAIL: {name}");
    Console.WriteLine($"PASS: {name}");
}

static void Rejects<TException>(string name, Action action) where TException : Exception
{
    try
    {
        action();
        throw new InvalidOperationException($"FAIL: {name} did not reject the operation");
    }
    catch (TException)
    {
        Console.WriteLine($"PASS: {name}");
    }
}

static bool IsProcessSuspended(int processId)
{
    try
    {
        using var process = System.Diagnostics.Process.GetProcessById(processId);
        return process.Threads.Cast<System.Diagnostics.ProcessThread>().All(thread =>
            thread.ThreadState == System.Diagnostics.ThreadState.Wait &&
            thread.WaitReason == System.Diagnostics.ThreadWaitReason.Suspended);
    }
    catch (ArgumentException) { return false; }
}

static async Task RejectsAsync<TException>(string name, Func<Task> action) where TException : Exception
{
    try
    {
        await action();
        throw new InvalidOperationException($"FAIL: {name} did not reject the operation");
    }
    catch (TException)
    {
        Console.WriteLine($"PASS: {name}");
    }
}

static async Task RunGitAsync(string workingDirectory, params string[] arguments)
{
    var startInfo = new System.Diagnostics.ProcessStartInfo
    {
        FileName = "git",
        WorkingDirectory = workingDirectory,
        RedirectStandardError = true,
        RedirectStandardOutput = true,
        UseShellExecute = false,
        CreateNoWindow = true,
    };
    foreach (var argument in arguments) startInfo.ArgumentList.Add(argument);

    using var process = System.Diagnostics.Process.Start(startInfo)
        ?? throw new InvalidOperationException("Could not start Git validation process.");
    var error = await process.StandardError.ReadToEndAsync();
    await process.WaitForExitAsync();
    if (process.ExitCode != 0)
    {
        throw new InvalidOperationException($"Git validation setup failed: {error}");
    }
}

static void DeleteValidationTree(string root)
{
    if (!Directory.Exists(root)) return;

    foreach (var file in Directory.EnumerateFiles(root, "*", SearchOption.AllDirectories))
    {
        File.SetAttributes(file, FileAttributes.Normal);
    }

    foreach (var directory in Directory.EnumerateDirectories(root, "*", SearchOption.AllDirectories))
    {
        File.SetAttributes(directory, FileAttributes.Directory);
    }

    Directory.Delete(root, recursive: true);
}

static void ValidateReportAgainstCanonicalSchema(ProjectReport report)
{
    var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };
    options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower));
    var reportElement = JsonSerializer.SerializeToElement(report, options);

    var schemaPath = FindRepositoryFile(Path.Combine("packages", "contracts", "schema", "protocol.schema.json"));
    using var schemaDocument = JsonDocument.Parse(File.ReadAllText(schemaPath));
    var schema = JsonSchema.Build(schemaDocument.RootElement, new BuildOptions { Dialect = Dialect.Draft202012 });
    var result = schema.Evaluate(reportElement, new EvaluationOptions { RequireFormatValidation = true });
    Check("generated local report satisfies canonical protocol schema", () => result.IsValid);
}

static string FindRepositoryFile(string relativePath)
{
    var current = new DirectoryInfo(AppContext.BaseDirectory);
    while (current is not null)
    {
        var candidate = Path.Combine(current.FullName, relativePath);
        if (File.Exists(candidate)) return candidate;
        current = current.Parent;
    }

    throw new FileNotFoundException($"Could not locate repository file: {relativePath}");
}
