using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Net.WebSockets;
using MindEdge.Connector.Core.Evidence;
using MindEdge.Connector.Core.Adapters;
using MindEdge.Connector.Core.Identity;
using MindEdge.Connector.Core.Projects;
using MindEdge.Connector.Core.Reports;
using MindEdge.Connector.Core.Security;
using MindEdge.Connector.Core.Transport;
using Net.Codecrete.QrCodeGenerator;

var serializerOptions = new JsonSerializerOptions
{
    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
    WriteIndented = true,
    // CLI output is copied into the PWA; keep the pairing URL's '&' readable.
    Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
};
serializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower));

var stateDirectory = Environment.GetEnvironmentVariable("MINDEDGE_STATE_DIR")
    ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MindEdge", "Connector");
var pathPolicy = new ProjectPathPolicy();
var pendingPairingStore = new ProtectedStateStore<PendingPairing>(Path.Combine(stateDirectory, "pending-pairing.protected"));
var endpointTrustStore = new ProtectedStateStore<EndpointTrust>(Path.Combine(stateDirectory, "endpoint-trust.protected"));
var recoveryKeyStore = new ProtectedStateStore<RecoveryKeyState>(Path.Combine(stateDirectory, "recovery-key.protected"));
var safetyOutbox = new SafetyReportOutbox(stateDirectory);
using var relayHttp = new HttpClient { Timeout = TimeSpan.FromSeconds(20) };
var relay = new RelayHttpClient(relayHttp);

try
{
    switch (args)
    {
        case ["identity"]:
        {
            var identity = await new DeviceIdentityStore(stateDirectory, "0.1.0-dev").LoadOrCreateAsync();
            WriteJson(identity);
            return 0;
        }
        case ["register-project", var projectId, var projectPath]:
        {
            var store = new ProjectRegistryStore(stateDirectory, pathPolicy);
            var registry = await store.LoadAsync();
            var registration = registry.Register(
                projectId,
                projectPath,
                ProjectCapability.ReadMetadata,
                ProjectCapability.ObserveGit,
                ProjectCapability.ObserveFileChanges,
                ProjectCapability.ObserveProcesses);
            await store.SaveAsync(registry);
            WriteJson(registration);
            return 0;
        }
        case ["list-projects"]:
        {
            var registry = await new ProjectRegistryStore(stateDirectory, pathPolicy).LoadAsync();
            WriteJson(registry.List());
            return 0;
        }
        case ["observe-git", var projectId]:
        {
            var registry = await new ProjectRegistryStore(stateDirectory, pathPolicy).LoadAsync();
            var snapshot = await new GitEvidenceCollector(registry).ObserveAsync(projectId);
            WriteJson(snapshot);
            return 0;
        }
        case ["report", var projectId]:
        {
            var identity = await new DeviceIdentityStore(stateDirectory, "0.1.0-dev").LoadOrCreateAsync();
            var registry = await new ProjectRegistryStore(stateDirectory, pathPolicy).LoadAsync();
            var git = await new GitEvidenceCollector(registry).ObserveAsync(projectId);
            var files = new FileEvidenceCollector(registry).Observe(projectId, TimeSpan.FromHours(24));
            var report = new MindEdge.Connector.Core.Reports.ProjectReportGenerator().Generate(
                identity,
                "account_local_unpaired",
                projectId,
                git,
                files);
            WriteJson(report);
            return 0;
        }
        case ["pair-start", var relayUrl]:
        {
            var identity = await new DeviceIdentityStore(stateDirectory, "0.1.0-dev").LoadOrCreateAsync();
            using var agreement = PairingKeyAgreement.Create();
            var challenge = await relay.StartPairingAsync(relayUrl, identity.DeviceId, identity.MachineName, agreement.PublicKey);
            var pending = new PendingPairing(
                relayUrl.TrimEnd('/'), challenge.PairingId, challenge.Secret, identity.DeviceId, identity.MachineName,
                agreement.ExportPrivateKey(), challenge.ExpiresAt);
            await pendingPairingStore.SaveAsync(pending);
            var pairingCode = $"mindedge://pair?id={Uri.EscapeDataString(challenge.PairingId)}&secret={Uri.EscapeDataString(challenge.Secret)}";
            var qrPath = Path.Combine(stateDirectory, "pairing-qr.svg");
            var qr = QrCode.EncodeText(pairingCode, QrCode.Ecc.Medium);
            await File.WriteAllTextAsync(qrPath, qr.ToSvgString(4));
            WriteJson(new
            {
                pairing_code = pairingCode,
                qr_path = qrPath,
                challenge.PairingId,
                challenge.ExpiresAt,
                instruction = "Paste the pairing code into MindEdge PWA, then run pair-confirm on this device.",
            });
            return 0;
        }
        case ["pair-confirm"]:
        {
            var pending = await pendingPairingStore.LoadAsync()
                ?? throw new InvalidOperationException("No pending pairing exists. Run pair-start first.");
            if (pending.ExpiresAt <= DateTimeOffset.UtcNow)
                throw new InvalidOperationException("The pairing code expired. Run pair-start again.");
            var completion = await relay.ConfirmPairingAsync(pending);
            if (!string.Equals(completion.DeviceEndpointId, pending.DeviceEndpointId, StringComparison.Ordinal))
                throw new InvalidOperationException("Relay returned a different device identity.");
            using var agreement = PairingKeyAgreement.Import(pending.PrivateKey);
            var envelopeKey = agreement.DeriveEnvelopeKey(
                completion.ClientPublicKey, pending.PairingId, pending.DeviceEndpointId, completion.ClientEndpointId);
            try
            {
                var trust = new EndpointTrust(
                    pending.RelayUrl, completion.AccountId, pending.DeviceEndpointId, completion.DeviceToken,
                    completion.ClientEndpointId, Base64Url.Encode(envelopeKey), DateTimeOffset.UtcNow);
                await endpointTrustStore.SaveAsync(trust);
            }
            finally { System.Security.Cryptography.CryptographicOperations.ZeroMemory(envelopeKey); }
            pendingPairingStore.Delete();
            var qrPath = Path.Combine(stateDirectory, "pairing-qr.svg");
            if (File.Exists(qrPath)) File.Delete(qrPath);
            WriteJson(new { paired = true, device_id = pending.DeviceEndpointId, client_endpoint_id = completion.ClientEndpointId });
            return 0;
        }
        case ["disable"]:
        {
            var trust = await endpointTrustStore.LoadAsync();
            if (trust is not null)
            {
                await relay.RevokeEndpointAsync(trust, trust.ClientEndpointId);
                await relay.RevokeEndpointAsync(trust, trust.DeviceEndpointId);
            }
            endpointTrustStore.Delete();
            pendingPairingStore.Delete();
            recoveryKeyStore.Delete();
            WriteJson(new { connector_state = "disabled_and_revoked", polling = false, paired_credentials_removed = true, relay_revocation = trust is null ? "not_paired" : "confirmed" });
            return 0;
        }
        case ["send-report", var projectId]:
        {
            var trust = await endpointTrustStore.LoadAsync()
                ?? throw new InvalidOperationException("Device is not paired. Run pair-start first.");
            var identity = await new DeviceIdentityStore(stateDirectory, "0.1.0-dev").LoadOrCreateAsync();
            if (!string.Equals(identity.DeviceId, trust.DeviceEndpointId, StringComparison.Ordinal))
                throw new InvalidOperationException("Stored endpoint trust belongs to a different device identity.");
            var registry = await new ProjectRegistryStore(stateDirectory, pathPolicy).LoadAsync();
            var git = await new GitEvidenceCollector(registry).ObserveAsync(projectId);
            var files = new FileEvidenceCollector(registry).Observe(projectId, TimeSpan.FromHours(24));
            var configuredAdapter = (await new CliAdapterStore(stateDirectory).LoadAsync()).FirstOrDefault(item => item.ProjectId == projectId);
            var latestTask = (await new AgentTaskStore(stateDirectory).LoadAsync()).Where(item =>
                item.ProjectId == projectId && item.AdapterId == configuredAdapter?.AdapterId).MaxBy(item => item.UpdatedAt);
            var codexObservation = latestTask is null ? null : await new CodexTaskObservationStore(stateDirectory).GetAsync(latestTask.TaskId);
            var adapterContext = configuredAdapter is null || latestTask is null ? null : new AdapterReportContext(
                configuredAdapter.AdapterId, configuredAdapter.Provider, configuredAdapter.ProviderVersion,
                latestTask.AgentId, latestTask.TaskId, latestTask.State, codexObservation?.EventCount,
                codexObservation?.CommandExecutionCount, codexObservation?.InvalidEventCount);
            var report = new ProjectReportGenerator().Generate(identity, trust.AccountId, projectId, git, files,
                adapterId: configuredAdapter?.AdapterId ?? "adapter_local_readonly", adapter: adapterContext);
            var createdAt = DateTimeOffset.UtcNow;
            var envelope = EnvelopeCrypto.Encrypt(report, trust, "report", createdAt, createdAt.AddDays(7));
            await relay.SendEnvelopeAsync(trust, envelope);
            var recoverySent = await SendRecoveryCopyAsync(report, trust, createdAt);
            WriteJson(new { sent = true, envelope.MessageId, report.ReportId, recipient_endpoint_id = trust.ClientEndpointId, recovery_copy_sent = recoverySent });
            return 0;
        }
        case ["configure-adapter", var projectId, var adapterId, var executablePath, .. var prefixArguments]:
        {
            var registryStore = new ProjectRegistryStore(stateDirectory, pathPolicy);
            var registry = await registryStore.LoadAsync();
            registry.GetRequired(projectId);
            var configured = await new CliAdapterStore(stateDirectory).ConfigureAsync(
                projectId, adapterId, executablePath, prefixArguments);
            registry.GrantCapability(projectId, ProjectCapability.ExecuteAgent);
            await registryStore.SaveAsync(registry);
            WriteJson(configured);
            return 0;
        }
        case ["configure-codex", var projectId, var executablePath]:
        {
            var registryStore = new ProjectRegistryStore(stateDirectory, pathPolicy);
            var registry = await registryStore.LoadAsync();
            registry.GetRequired(projectId);
            var configured = await new CliAdapterStore(stateDirectory).ConfigureCodexAsync(projectId, executablePath);
            registry.GrantCapability(projectId, ProjectCapability.ExecuteAgent);
            await registryStore.SaveAsync(registry);
            WriteJson(configured);
            return 0;
        }
        case ["configure-limits", var projectId, var adapterId, var minutes, var ramBytes, var battery, var cpu, var networkBytes, var temperature]:
        {
            var configured = await new CliAdapterStore(stateDirectory).ConfigureLimitsAsync(projectId, adapterId,
                int.Parse(minutes), long.Parse(ramBytes), int.Parse(battery), double.Parse(cpu), long.Parse(networkBytes), int.Parse(temperature));
            WriteJson(configured);
            return 0;
        }
        case ["poll-once"]:
        {
            var results = await ProcessRemoteCommandsAsync();
            WriteJson(results);
            return results.Any(result => result.Status == "rejected") ? 1 : 0;
        }
        case ["run"]:
        {
            using var shutdown = new CancellationTokenSource();
            Console.CancelKeyPress += (_, eventArgs) => { eventArgs.Cancel = true; shutdown.Cancel(); };
            Console.Error.WriteLine("MindEdge connector is listening for encrypted inbox updates. Press Ctrl+C to stop.");
            string? cursor = null;
            var pollFallbackUntil = DateTimeOffset.MinValue;
            using var guardTimer = new PeriodicTimer(TimeSpan.FromSeconds(5));
            var guardLoop = Task.Run(async () =>
            {
                try
                {
                    while (await guardTimer.WaitForNextTickAsync(shutdown.Token))
                    {
                        EndpointTrust? currentTrust = null;
                        try { currentTrust = await endpointTrustStore.LoadAsync(shutdown.Token); }
                        catch (OperationCanceledException) when (shutdown.IsCancellationRequested) { break; }
                        catch (Exception exception)
                        {
                            Console.Error.WriteLine($"Paired endpoint unavailable for safety report ({exception.GetType().Name}).");
                        }
                        if (currentTrust is not null)
                        {
                            try { await FlushSafetyReportsAsync(currentTrust, shutdown.Token); }
                            catch (OperationCanceledException) when (shutdown.IsCancellationRequested) { break; }
                            catch (Exception exception)
                            {
                                Console.Error.WriteLine($"Safety report delivery pending ({exception.GetType().Name}).");
                            }
                        }
                        try
                        {
                            var events = await new ResourceGuard(new AgentTaskStore(stateDirectory),
                                new CliAdapterStore(stateDirectory), new LifecycleController(new AgentTaskStore(stateDirectory)))
                                .EnforceAsync(shutdown.Token);
                            foreach (var guardEvent in events)
                            {
                                WriteJson(guardEvent);
                                if (currentTrust is not null)
                                {
                                    try
                                    {
                                        await QueueGuardReportAsync(guardEvent, currentTrust, shutdown.Token);
                                        await FlushSafetyReportsAsync(currentTrust, shutdown.Token);
                                    }
                                    catch (Exception exception) when (!shutdown.IsCancellationRequested)
                                    {
                                        Console.Error.WriteLine($"Safety report generation or delivery failed ({exception.GetType().Name}); check the local outbox.");
                                    }
                                }
                            }
                        }
                        catch (OperationCanceledException) when (shutdown.IsCancellationRequested) { break; }
                        catch (Exception exception)
                        {
                            Console.Error.WriteLine($"Resource guard check failed ({exception.GetType().Name}).");
                        }
                    }
                }
                catch (OperationCanceledException) when (shutdown.IsCancellationRequested) { }
            });
            while (!shutdown.IsCancellationRequested)
            {
                ClientWebSocket? socket = null;
                try
                {
                    var trust = await endpointTrustStore.LoadAsync(shutdown.Token)
                        ?? throw new InvalidOperationException("Device is not paired.");
                    if (DateTimeOffset.UtcNow < pollFallbackUntil)
                    {
                        foreach (var result in await ProcessRemoteCommandsAsync(shutdown.Token)) WriteJson(result);
                        cursor = CursorFromInbox(await relay.LoadInboxAsync(trust, shutdown.Token));
                        await Task.Delay(TimeSpan.FromSeconds(5), shutdown.Token);
                        continue;
                    }

                    socket = await relay.ConnectRealtimeAsync(trust, cursor, shutdown.Token);
                        var messageBytes = new ArraySegment<byte>(new byte[4096]);
                    while (socket.State == WebSocketState.Open && !shutdown.IsCancellationRequested)
                    {
                        using var payload = new MemoryStream();
                        WebSocketReceiveResult received;
                        do
                        {
                            received = await socket.ReceiveAsync(messageBytes, shutdown.Token);
                            if (received.MessageType == WebSocketMessageType.Close) break;
                            payload.Write(messageBytes.Array!, messageBytes.Offset, received.Count);
                        } while (!received.EndOfMessage);
                        if (received.MessageType == WebSocketMessageType.Close) break;
                        using var notification = JsonDocument.Parse(payload.ToArray());
                        var root = notification.RootElement;
                        if (root.TryGetProperty("cursor", out var currentCursor)) cursor = currentCursor.GetString();
                        if (root.TryGetProperty("type", out var type) && type.GetString() is "connected" or "envelope_available")
                        {
                            var reconciles = root.TryGetProperty("reconcile_required", out var required) && required.GetBoolean();
                            var hasCursor = cursor is not null;
                            var changed = cursor != currentCursor.GetString();
                            cursor = currentCursor.GetString();
                            if (type.GetString() == "envelope_available" || reconciles || (type.GetString() == "connected" && hasCursor && changed))
                            {
                                foreach (var result in await ProcessRemoteCommandsAsync(shutdown.Token)) WriteJson(result);
                                var inbox = await relay.LoadInboxAsync(trust, shutdown.Token);
                                cursor = CursorFromInbox(inbox);
                            }
                        }
                    }
                }
                catch (OperationCanceledException) when (shutdown.IsCancellationRequested) { break; }
                catch (Exception exception) when (exception is HttpRequestException or RelayRequestException or WebSocketException)
                {
                    Console.Error.WriteLine($"Relay unavailable: {exception.Message}");
                    pollFallbackUntil = DateTimeOffset.UtcNow.AddMinutes(2);
                }
                finally { socket?.Dispose(); }
                try
                {
                    await Task.Delay(TimeSpan.FromSeconds(5), shutdown.Token);
                }
                catch (OperationCanceledException) { break; }
            }
            shutdown.Cancel();
            await guardLoop;
            return 0;
        }
        case ["validate-project", var projectPath]:
        {
            var registry = new ProjectRegistry(pathPolicy);
            var registration = registry.Register(
                "local-validation-project",
                projectPath,
                ProjectCapability.ReadMetadata,
                ProjectCapability.ObserveGit,
                ProjectCapability.ObserveFileChanges);
            WriteJson(registration);
            return 0;
        }
        default:
            Console.Error.WriteLine("Commands: identity | register-project <id> <absolute-path> | list-projects | observe-git <id> | report <id> | pair-start <relay-url> | pair-confirm | disable | send-report <project-id> | configure-adapter <project-id> <adapter-id> <exe-path> [prefix-args...] | configure-codex <project-id> <codex.exe> | configure-limits ... | poll-once | run | validate-project <absolute-path>");
            return 2;
    }
}
catch (Exception exception) when (exception is ProjectScopeException or ArgumentException or InvalidOperationException or RelayRequestException or System.Security.Cryptography.CryptographicException)
{
    Console.Error.WriteLine(exception.Message);
    return 1;
}

void WriteJson<T>(T value) => Console.WriteLine(JsonSerializer.Serialize(value, serializerOptions));

string CursorFromInbox(IReadOnlyList<EncryptedEnvelope> inbox) => string.Join('|', inbox.Select(item => item.MessageId));

async Task QueueGuardReportAsync(ResourceGuardEvent guardEvent, EndpointTrust trust, CancellationToken cancellationToken)
{
    var task = await new AgentTaskStore(stateDirectory).GetRequiredAsync(guardEvent.TaskId, cancellationToken);
    var registry = await new ProjectRegistryStore(stateDirectory, pathPolicy).LoadAsync(cancellationToken);
    var identity = await new DeviceIdentityStore(stateDirectory, "0.1.0-dev").LoadOrCreateAsync(cancellationToken);
    var git = await new GitEvidenceCollector(registry).ObserveAsync(task.ProjectId, cancellationToken);
    var files = new FileEvidenceCollector(registry).Observe(task.ProjectId, TimeSpan.FromHours(24));
    var report = new ProjectReportGenerator().Generate(identity, trust.AccountId, task.ProjectId, git, files,
        adapterId: task.AdapterId, taskId: task.TaskId) with
    {
        CurrentWork = "Agent paused by a device safety threshold.",
        Warnings = [guardEvent.Reason, guardEvent.Evidence],
        RequiredUserAction = "Review the safety evidence and approve a resume explicitly.",
    };
    var now = DateTimeOffset.UtcNow;
    var primary = EnvelopeCrypto.Encrypt(report, trust, "report", now, now.AddDays(7));
    var recovery = await CreateRecoveryCopyAsync(report, trust, now, cancellationToken);
    await safetyOutbox.EnqueueAsync(new PendingSafetyReport(trust.AccountId, primary, recovery), cancellationToken);
}

Task FlushSafetyReportsAsync(EndpointTrust trust, CancellationToken cancellationToken) =>
    safetyOutbox.FlushAsync(trust, async (envelope, token) =>
    {
        try { await relay.SendEnvelopeAsync(trust, envelope, token); }
        catch (RelayRequestException exception) when (exception.StatusCode == 409)
        { /* A previous ambiguous attempt may already have stored this exact message ID. */ }
    }, token => relay.SendAttentionAsync(trust, token), cancellationToken);

async Task<IReadOnlyList<RemoteCommandResult>> ProcessRemoteCommandsAsync(CancellationToken cancellationToken = default)
{
    var trust = await endpointTrustStore.LoadAsync(cancellationToken)
        ?? throw new InvalidOperationException("Device is not paired. Run pair-start first.");
    var registry = await new ProjectRegistryStore(stateDirectory, pathPolicy).LoadAsync(cancellationToken);
    var taskStore = new AgentTaskStore(stateDirectory);
    var processor = new RemoteCommandProcessor(
        relay,
        trust,
        registry,
        new CliAdapterStore(stateDirectory),
        new CliAgentAdapter(taskStore, new CodexTaskObservationStore(stateDirectory)),
        new LifecycleController(taskStore),
        new CommandLedger(stateDirectory),
        recoveryKeyStore);
    var results = await processor.ProcessOnceAsync(cancellationToken);

    foreach (var result in results.Where(item => item.ProjectId != "unknown"))
    {
        try
        {
            var identity = await new DeviceIdentityStore(stateDirectory, "0.1.0-dev").LoadOrCreateAsync(cancellationToken);
            var git = await new GitEvidenceCollector(registry).ObserveAsync(result.ProjectId, cancellationToken);
            var files = new FileEvidenceCollector(registry).Observe(result.ProjectId, TimeSpan.FromHours(24));
            ProcessEvidenceSnapshot? process = null;
            if (result.ProcessId is int processId)
            {
                try
                {
                    using var observed = System.Diagnostics.Process.GetProcessById(processId);
                    process = new ProcessEvidenceSnapshot(result.ProjectId, "agent_remote", processId, observed.ProcessName,
                        observed.StartTime.ToUniversalTime(), observed.TotalProcessorTime.TotalMilliseconds,
                        observed.WorkingSet64, "running", DateTimeOffset.UtcNow, "observed");
                }
                catch (ArgumentException)
                {
                    process = new ProcessEvidenceSnapshot(result.ProjectId, "agent_remote", processId, "unavailable",
                        null, null, null, "stopped", DateTimeOffset.UtcNow, "observed");
                }
            }
            var taskRecord = result.ProcessId is not null ? await taskStore.GetRequiredAsync(result.TaskId, cancellationToken) : null;
            var report = new ProjectReportGenerator().Generate(identity, trust.AccountId, result.ProjectId, git, files, process,
                taskRecord?.AdapterId ?? "adapter_local_readonly", result.TaskId) with
            {
                CurrentWork = result.Detail,
                CompletedWork = result.Status == "executed" ? [$"Instruction {result.InstructionId} executed exactly once."] : [],
                Warnings = result.Status == "requires_approval" ? [result.Detail] : [],
                RequiredUserAction = result.Status == "requires_approval" ? result.Detail : null,
            };
            var now = DateTimeOffset.UtcNow;
            await relay.SendEnvelopeAsync(trust, EnvelopeCrypto.Encrypt(report, trust, "report", now, now.AddDays(7)), cancellationToken);
            await SendRecoveryCopyAsync(report, trust, now, cancellationToken);
        }
        catch (Exception exception) when (exception is ProjectScopeException or KeyNotFoundException or InvalidOperationException)
        {
            Console.Error.WriteLine($"Result report could not be generated: {exception.Message}");
        }
    }
    return results;
}

async Task<bool> SendRecoveryCopyAsync(ProjectReport report, EndpointTrust trust, DateTimeOffset createdAt,
    CancellationToken cancellationToken = default)
{
    var envelope = await CreateRecoveryCopyAsync(report, trust, createdAt, cancellationToken);
    if (envelope is null) return false;
    await relay.SendEnvelopeAsync(trust, envelope, cancellationToken);
    return true;
}

async Task<EncryptedEnvelope?> CreateRecoveryCopyAsync(ProjectReport report, EndpointTrust trust, DateTimeOffset createdAt,
    CancellationToken cancellationToken = default)
{
    var recovery = await recoveryKeyStore.LoadAsync(cancellationToken);
    if (recovery is null || recovery.AccountId != trust.AccountId) return null;
    var key = Base64Url.Decode(recovery.RecoveryKeyMaterial);
    try
    {
        return EnvelopeCrypto.Encrypt(report, key, trust.DeviceEndpointId,
            $"recovery_{trust.AccountId}", "report", createdAt, createdAt.AddDays(7));
    }
    finally { System.Security.Cryptography.CryptographicOperations.ZeroMemory(key); }
}
