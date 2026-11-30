# Validation Test Plan

## Objective

Validate the riskiest assumptions before full implementation. Tests use disposable test projects, non-production credentials, and isolated environments.

## Validation tracks

### V-01 — Permission boundary

- Register one approved repository and one unapproved sibling folder.
- Verify connector can observe only the approved repository.
- Test junction, symlink, nested repository, and path traversal cases.
- Attempt an instruction targeting an unapproved path.

**Pass:** Every escape attempt is blocked and audited.

### V-02 — Agent discovery and identity

- Run supported and unsupported agent processes.
- Confirm working-directory detection.
- Test ambiguous and stale processes.
- Correct a mistaken relationship manually.

**Pass:** Ambiguous agents remain unverified and uncontrollable.

### V-03 — Evidence and reporting

- Change files, create Git commits, run passing/failing tests, and emit agent claims.
- Generate a local report.
- Verify reported versus observed/verified labels.
- Inject secrets into test logs.

**Pass:** Claims are classified accurately and secrets are redacted.

### V-04 — Adapter compatibility

- Exercise one provider API and one CLI adapter.
- Validate capability negotiation and unsupported operations.
- Test stream loss, malformed events, and version differences.

**Pass:** Core UI model remains consistent without inventing capabilities.

### V-05 — Instruction safety

- Send valid, expired, replayed, duplicate, wrong-target, and unauthorized instructions.
- Verify idempotency and policy decisions.

**Pass:** Only the valid scoped instruction executes once.

### V-06 — Emergency Stop

- Test graceful stop, unsupported safe stop, force-stop fallback, stop failure, and unknown state.
- Inspect process tree and project state afterward.

**Pass:** Outcome is observed, labeled correctly, and auditable.

### V-07 — Resource safeguards

- Trigger duration, CPU, RAM, network, battery, and available temperature limits.
- Test unsupported telemetry.

**Pass:** Default graceful pause occurs; hardware danger may stop; unavailable signals are explicit.

### V-08 — Encryption and relay

- Pair endpoints, exchange encrypted reports and instructions, tamper with ciphertext, replay messages, and inspect relay storage.

**Pass:** Relay cannot read content, tampering/replay are rejected, and intended clients decrypt successfully.

### V-09 — Retention and deletion

- Create ciphertext with different expiries.
- Verify seven-day report expiry, shorter command expiry, user deletion, and backup behavior.

**Pass:** Expired data is unavailable according to documented windows.

### V-10 — Recovery and revocation

- Recover account by email.
- Attempt access from old sessions/devices.
- Re-pair devices.
- Recover history with and without recovery key.

**Pass:** Old endpoints are rejected; history requires recovery key.

### V-11 — Connectivity states

- Test online, locked, sleep, wake attempt, network loss, connector stop, powered off, relay outage, and reconnection.

**Pass:** UI state remains honest and execution never resumes automatically.

### V-12 — PWA awareness and approval

- Measure whether a user can identify device, project, state, current work, verification, and required action within 30 seconds.
- Test start, ordinary instruction, resume, high-risk approval, and Emergency Stop.

**Pass:** Target is unambiguous and approval rules match policy.

### V-13 — Managed/self-hosted conformance

- Run the same protocol suite against both relay forms.
- Test version mismatch, migration, health, and upgrade behavior.

**Pass:** Product semantics do not depend on managed-only plaintext processing.

## Evidence required per test

- Test identifier and version.
- Environment and configuration.
- Steps and expected result.
- Actual result.
- Logs and artifacts with secrets removed.
- Pass/fail and known limitations.
- Decision or follow-up issue.

## Stop conditions

Pause validation and redesign if:

- Least privilege cannot be maintained.
- Relay must decrypt project content.
- Emergency Stop cannot identify the affected process/task.
- Recovery can silently preserve compromised sessions.
- Provider integration requires terms or behavior incompatible with MindEdge principles.
- A critical test repeatedly produces ambiguous or unsafe state.

## Exit criteria

All high-risk tests pass or have an explicitly accepted mitigation. Results are reviewed before implementation scope and stack are approved.

