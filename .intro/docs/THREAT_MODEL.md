# MVP Threat Model

## Scope

This threat model covers the personal-account MVP: PWA (TypeScript/React), managed/self-hosted relay (Node.js/TypeScript), Windows connector (.NET 10), projects, agent adapters, end-to-end encrypted reports, pairing, recovery, and remote controls.

## Cryptographic & Protocol Baseline (Implemented)

1. **Pairing & Key Agreement**:
   - Curve: NIST P-256 (`secp256r1`) ECDH.
   - Key Derivation: HKDF-SHA-256 with 32-byte salt and info parameter `mindedge-p256-aes256gcm-pairing`.
   - Output: 256-bit symmetric AES-GCM key (`aes-256-gcm`).
   - Pairing Lifespan: 10-minute expiry on pairing challenge; one-time claim by PWA; confirmation step by Windows connector; replay attempts rejected.
   - Endpoint Authentication: Bearer tokens hashed with SHA-256 before relay storage; raw bearer tokens never persisted on relay.

2. **Authenticated Encryption (E2EE)**:
   - Algorithm: AES-256-GCM (12-byte IV/nonce, 16-byte authentication tag).
   - Additional Authenticated Data (AAD): Canonical JSON string of routing metadata (`version`, `message_id`, `recipient_endpoint_id`, `sender_endpoint_id`, `message_type_class`, `created_at`, `expires_at`). Any alteration of routing metadata invalidates the auth tag.
   - Relay Access: Relay only validates envelope structure and routes opaque ciphertext; relay possesses no decryption keys and cannot read plaintext.

3. **Secret Storage & Memory Lifetime**:
   - Windows Connector: Endpoint identity and derived symmetric keys are protected via Windows DPAPI (`DataProtectionScope.CurrentUser`) in user-scoped local app data. Plaintext secrets are never stored in registry or unencrypted files.
   - PWA (Browser): Endpoint credentials, derived AES keys, and decrypted reports are strictly held in memory during the active session. They are never written to `localStorage`, `sessionStorage`, or IndexedDB.

4. **WebAuthn Step-up & Action Authorization**:
   - High-risk actions (`start`, `resume`, `pause`, `stop`, `force_stop`) mandate an authenticated biometric or device-PIN approval decision signed via WebAuthn (`userVerification: required`).
   - Approval decisions are scoped to a specific `account_id`, `action`, target device, and 5-minute expiry.
   - Ordinary instructions are bounded, target-specific, and protected with an idempotency key.

5. **Revocation & Recovery**:
   - Account recovery via email/link increments the account's `security_version`.
   - All active sessions and paired endpoint bearer tokens under that account are immediately revoked.
   - Re-pairing via physical QR code is mandatory following recovery.
   - Reconnect or wake events only restore observation status; agents never resume automatically.

## Protected assets

- Account and device identity.
- Encryption and recovery keys.
- Project source and metadata.
- Agent instructions, reports, logs, and evidence.
- Provider credentials and local secrets.
- Device control capabilities.
- Approval decisions and audit records.

## Adversaries

- Remote account attacker.
- Malicious or compromised relay operator.
- Network attacker.
- Malicious project content or prompt injection.
- Compromised AI provider/agent/plugin.
- Local unprivileged malware.
- Malicious self-hosted configuration.
- User mistake or lost device.

## Primary threats and mitigations

| Threat | Impact | Required mitigation |
|---|---|---|
| Credential stuffing/account takeover | Remote device control | Verified email, strong password hashing (scrypt / Argon2id), rate limits, session revocation, anomaly alerts |
| Stolen mobile session | Unauthorized instructions | In-memory key material, session expiry, revocation on security version bump, step-up biometric/PIN approval |
| QR interception/replay | Rogue device pairing | Short-lived one-time QR (10m), two-endpoint confirmation, replay rejection, public-key verification |
| Relay compromise | Data disclosure or message tampering | End-to-end encryption (AES-256-GCM), authenticated messages with AAD routing, metadata minimization, no server decryption capability |
| Command replay | Duplicate execution | Nonce/sequence, expiry (15m), idempotency ledger on connector |
| Prompt injection from project/log | Unsafe agent action | Treat content as untrusted, deterministic policy outside model, scoped tools, allow-listed folders |
| Secret leakage in logs | Credential compromise | Local redaction (API keys, tokens, auth headers), allow-list, sensitivity filters, no relay plaintext |
| Wrong device/project targeting | Unintended changes | Canonical identities, visible target context, reject ambiguity |
| Malicious adapter/plugin | Privilege escalation | Signed/integrity-verified packages, capability sandbox, review and revocation, allow-listed executables |
| Connector privilege abuse | Host compromise | Least privilege per-user service, narrow folder/process scope, no arbitrary shell execution |
| Force-stop corruption | Incomplete/locked work | Safe stop first, degraded label, state inspection, recovery guidance |
| Recovery-email compromise | Account takeover | Time-limited recovery, revoke all endpoints, security notifications |
| Lost recovery key | Permanent history loss | Clear onboarding, user-held backup verification, honest irrecoverability |
| Denial of service | Loss of monitoring/control | Backoff, queues, quotas, health visibility, self-host option |
| Malicious update | Supply-chain compromise | Signed releases, integrity verification, rollback, reproducible build goals |

## Security invariants

- Relay cannot decrypt project reports or instructions.
- Model output cannot grant permission.
- Reconnect cannot resume execution without approval.
- Unapproved folders and processes remain inaccessible.
- Every remote command has an unambiguous target and expiry.
- Emergency Stop reports observed outcome, not request submission.
- Account recovery revokes all existing sessions and devices.
- Secrets are redacted before leaving Windows.

## Abuse cases tested and regression-verified

- [x] Reuse an expired or previously claimed QR code (rejected by pairing state machine).
- [x] Replay a previously executed command (rejected by command ledger).
- [x] Modify ciphertext or routing metadata in transit (rejected by AES-GCM tag verification).
- [x] Send instruction without valid target or beyond expiry (rejected by validator).
- [x] Unapproved folder escape via traversal or symlink (rejected by `ProjectPathPolicy`).
- [x] Force-stop applied without step-up approval (rejected by `RemoteCommandProcessor`).
- [x] Account recovery revokes all existing paired endpoints and active sessions (verified by account & relay test suite).
- [x] Impersonate another sender endpoint on relay (rejected by endpoint authenticator).

## Residual risks & audit requirements

- Endpoint compromise can expose plaintext available on that endpoint.
- Hardware/OS-level side-channel attacks on DPAPI or Web Crypto.
- Force-stop cannot guarantee application-level consistency of external agent files.
- Wake support varies by hardware and network (wake signal sent != device awake).
- Metadata (endpoint IDs, message sizes, timestamps) remains observable to the relay network operator.
- Independent third-party cryptographic and penetration review must be commissioned prior to production release.

## Review gates

Before public release, conduct dependency review, secret scanning, abuse testing, update-channel review, and an independent security assessment appropriate to project maturity.

