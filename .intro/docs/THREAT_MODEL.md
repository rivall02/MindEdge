# MVP Threat Model

## Scope

This threat model covers the personal-account MVP: PWA, managed/self-hosted relay, Windows connector, projects, agent adapters, end-to-end encrypted reports, pairing, recovery, and remote controls.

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
| Credential stuffing/account takeover | Remote device control | Verified email, strong password hashing, rate limits, session revocation, anomaly alerts |
| Stolen mobile session | Unauthorized instructions | Secure session storage, expiry, revocation, step-up approval |
| QR interception/replay | Rogue device pairing | Short-lived one-time QR, two-endpoint confirmation, replay rejection |
| Relay compromise | Data disclosure or message tampering | End-to-end encryption, authenticated messages, metadata minimization |
| Command replay | Duplicate execution | Nonce/sequence, expiry, idempotency key |
| Prompt injection from project/log | Unsafe agent action | Treat content as untrusted, deterministic policy outside model, scoped tools |
| Secret leakage in logs | Credential compromise | Local redaction, allow-list, sensitivity filters, no relay plaintext |
| Wrong device/project targeting | Unintended changes | Canonical identities, visible target context, reject ambiguity |
| Malicious adapter/plugin | Privilege escalation | Signed/integrity-verified packages, capability sandbox, review and revocation |
| Connector privilege abuse | Host compromise | Least privilege, narrow folder/process scope, explicit elevation |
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

## Abuse cases to test

- Reuse an expired QR code.
- Replay a previously valid start command.
- Modify ciphertext or routing metadata.
- Send instruction to a stale task identifier.
- Inject instructions through a project README or test log.
- Escape an approved project root using a junction/symlink.
- Trigger force-stop on the wrong process tree.
- Recover account while an agent is running.
- Attempt access from a revoked device.
- Send oversized logs or rapid event floods.

## Residual risks

- Endpoint compromise can expose plaintext available on that endpoint.
- Provider terms and data handling differ by adapter.
- Force-stop cannot guarantee application-level consistency.
- Wake support varies by hardware and network.
- Metadata may remain visible to relay infrastructure.
- User-managed self-hosted deployments can be misconfigured.

## Review gates

Before implementation approval, assign owners and test cases for every high-impact threat. Before public release, conduct dependency review, secret scanning, abuse testing, update-channel review, and an independent security assessment appropriate to project maturity.

