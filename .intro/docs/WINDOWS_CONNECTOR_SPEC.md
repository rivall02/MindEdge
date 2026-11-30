# Windows Connector Specification

## Purpose

The Windows Connector is MindEdge's trusted local execution boundary. It observes approved projects and agent processes, generates evidence-based reports locally, enforces policy and resource safeguards, and exchanges end-to-end encrypted messages with trusted clients through the relay.

## Responsibilities

- Register and identify the Windows device.
- Pair with one verified personal account using a one-time QR flow.
- Start automatically in the background while remaining user-disableable.
- Maintain an explicit allow-list of projects, folders, agents, and capabilities.
- Detect supported agent processes and candidate working directories within approved scope.
- Collect process, Git, file-change, command, test, build, and resource evidence.
- Normalize adapter events using `ADAPTER_CONTRACT.md`.
- Generate concise reports locally.
- Redact secrets before encryption or relay transmission.
- Accept authenticated, scoped instructions.
- Start, pause, resume, safely stop, or force-stop agents according to capability and policy.
- Enforce duration, CPU, RAM, network, temperature, and battery safeguards.
- Maintain local audit records and synchronize encrypted report data.

## Non-responsibilities

- Scanning entire drives by default.
- Uploading project source code to the relay.
- Storing account passwords or provider credentials in general logs.
- Granting itself new permissions.
- Resuming work automatically after reconnect, wake, recovery, or a safety pause.
- Treating model output as authorization.

## Proposed internal modules

| Module | Responsibility |
|---|---|
| Device Identity | Device key material, registration, pairing, and revocation |
| Policy Engine | Permission, approval, risk, and resource-limit decisions |
| Project Registry | Approved repositories/folders and per-project profiles |
| Agent Registry | Installed/detected adapters and capability maps |
| Process Observer | Approved process discovery and lifecycle observation |
| Evidence Collector | Git, files, commands, tests, builds, logs, and resources |
| Report Generator | Local evidence-backed summaries |
| Command Dispatcher | Validated instructions and lifecycle controls |
| Safety Controller | Graceful pause, Emergency Stop, and force-stop fallback |
| Secure Transport | Encryption, relay connection, retries, and cursors |
| Local Audit Store | Security-relevant local events and diagnostic history |

These are logical modules and do not require separate processes.

## Permission model

The connector operates with minimum required privileges. Access is granted by capability and scope:

- Device capability: read status, wake configuration, or resource metrics.
- Project capability: read metadata, observe changes, execute approved tasks.
- Agent capability: observe, instruct, start, pause, resume, or stop.
- Folder scope: explicit project roots and user-enabled coding directories.
- Time scope: active session, persistent project permission, or one-time action.

Administrative elevation must be exceptional, explicit, time-bounded, and auditable. Normal monitoring must not require administrator privileges.

## Project registration

1. User explicitly adds a Git repository or folder.
2. Connector resolves and canonicalizes the path.
3. Connector verifies the target remains inside the approved root.
4. User selects allowed capabilities.
5. Connector records project identity and local policy.
6. Auto-detected agents are offered for confirmation.

Symlinks, junctions, network paths, removable media, and nested repositories require explicit handling and must not silently escape the approved scope.

## Agent discovery

Agent discovery may use approved process metadata, command line, working directory, adapter registration, local session artifacts, or official hooks. Detection produces a candidate relationship, not immediate trust.

Ambiguous relationships are marked `unverified` and cannot receive remote instructions until confirmed.

## Evidence collection

Evidence is collected only within approved scope:

- Process state and exit code.
- Git branch, status, commit, and diff metadata.
- File-change metadata; file contents only when required and permitted locally.
- Command start, completion, exit code, duration, and redacted output.
- Test/build command result and artifact reference.
- Agent-reported events.
- CPU, RAM, network, battery, and available temperature signals.

The connector distinguishes observed, verified, reported, inferred, and conflicting evidence.

## Instruction flow

1. Receive an encrypted request.
2. Verify sender, device, project, task, expiry, nonce/idempotency key, and signature/authentication context.
3. Decrypt locally.
4. Evaluate permission, approval state, risk, and resource policy.
5. Reject ambiguous or stale targets.
6. Dispatch through the selected adapter.
7. Observe acknowledgement and resulting state.
8. Record audit event.
9. Generate and encrypt an updated report.

## Lifecycle controls

- **Start:** Requires connected device, approved project/agent, bounded instruction, and biometric/PIN approval.
- **Pause:** Prefer an adapter-supported safe boundary; otherwise report unsupported.
- **Resume:** Requires approval after reconnect, wake, recovery, or safety pause.
- **Safe stop:** Request supported graceful termination and verify final state.
- **Emergency Stop:** Attempt safe stop first unless immediate hardware/security risk requires force stop.
- **Force stop:** Terminate the scoped Windows process tree, mark degraded, and inspect resulting state.

No stop request is considered successful until the process/task state is observed.

## Resource safeguards

Each project has a safe default profile and optional Light, Normal, or Intensive profile. Limits cover maximum duration, CPU/RAM, network transfer, battery level, and temperature where reliable telemetry exists.

Default response to a limit is graceful pause, report, and wait for approval. Critical hardware-safety conditions may trigger protective stop. Unsupported telemetry must be shown as unavailable rather than assumed safe.

## Background and update behavior

- Connector starts with Windows using the least-privileged supported mechanism.
- User can pause, disable, repair, or uninstall it locally.
- Updates require integrity verification and a rollback strategy.
- A failed update must not leave uncontrolled agent processes.
- Connector version and adapter versions are visible in the PWA.

## Local storage

Store only what is required for device identity, project policy, adapter configuration, encrypted queues, local audit, and short-term recovery. Provider credentials use an OS-protected credential boundary. Logs have explicit retention and redaction.

## Acceptance criteria

- An approved test project is observable while an unapproved folder remains inaccessible.
- An ambiguous process is not automatically controlled.
- Reports identify evidence provenance.
- Secrets are redacted before transmission.
- Duplicate instructions do not execute twice.
- Reconnect restores status but never resumes work without approval.
- Emergency Stop returns an observed final state.
- Connector can be disabled locally.
- Revoked devices cannot exchange new messages.

