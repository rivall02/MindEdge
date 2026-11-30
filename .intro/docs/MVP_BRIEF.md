# MindEdge MVP Brief

## Status

- **Phase:** 0 — Vision, Concept & Product Foundation
- **Purpose:** Consolidated product direction for founder review before implementation
- **Implementation status:** Not started
- **Technology stack:** TBD
- **License:** Apache-2.0 adopted for the repository foundation

## One-sentence definition

MindEdge MVP is a personal, hybrid, end-to-end encrypted project-awareness and agent-control system that lets a student/developer monitor and safely manage software agents running on multiple Windows devices through a mobile PWA.

## Initial user

A student/developer who works on several software projects from Windows laptops/desktops, may need to leave unexpectedly, and currently loses visibility into projects and AI coding agents while away from the laptop.

Personal finance management remains an important long-term MindEdge domain but is not part of this first MVP problem.

## Primary user outcome

When away from a laptop, the user can open the PWA quickly, identify the accurate state of a selected project, understand important problems, send an instruction, and stop the agent when necessary.

## MVP scope

### Included

- One personal account owner.
- Multiple Windows laptops/desktops.
- Android, iPhone, and iPad access through an installable PWA.
- Git repositories as the priority project type.
- Manually added ordinary folders.
- Automatic agent and working-folder detection within approved scopes.
- User confirmation/correction of detected agent–project relationships.
- Starting a new agent remotely in the background.
- Monitoring active agents and project state.
- Evidence-based progress reports.
- Logs, errors, test/build results, and milestone reports.
- Sending instructions to an agent.
- Mandatory Emergency Stop.
- Automatic reconnect and supported wake attempts.
- Read-only status recovery after reconnect/wake.
- Explicit approval before agent resume.
- Safe execution limits and per-project profiles.
- Hybrid connectivity through a managed or self-hosted relay.
- End-to-end encrypted relay data.
- Seven-day relay retention.
- Optional full logs per project.
- Optional short alerts through WhatsApp or Telegram.
- Basic adapters for supported AI providers and coding agents.

### Excluded from first MVP

- Multi-user teams and shared workspaces.
- Full remote desktop streaming.
- Whole-drive scanning.
- Automatic financial transactions or the Finance module.
- Native mobile applications.
- Storing project source code in the relay.
- Storing credentials, tokens, or secrets in the relay.
- Unbounded autonomous execution.
- Silent permission expansion.

## Primary interaction flow

1. User verifies an email account and logs in with email/password.
2. User pairs a Windows connector using account authentication plus a one-time QR code.
3. Connector starts in the background with minimum permissions.
4. User explicitly enables project folders or coding locations.
5. MindEdge detects supported agents and working folders within that scope.
6. User confirms or corrects the agent–project relationship.
7. User selects a device and project in the PWA.
8. PWA shows the latest decrypted report and live connection state.
9. User may send an instruction, start a new agent, or trigger Emergency Stop.
10. Initial start, reconnect/resume, and high-risk actions require biometric/PIN confirmation.

## Reporting model

The default report is compact but evidence-backed:

- Project and device
- Agent and connection state
- Last update and execution duration
- Completed work
- Current work
- Recent changes
- Verification: tests, build, or other observed evidence
- Errors, warnings, or blocked conditions
- Required user action
- Next expected update
- Evidence references and confidence where applicable

Reporting behavior:

- **Live status:** Available in the PWA.
- **On-demand report:** Generated when requested.
- **Milestone report:** Sent after meaningful verified progress.
- **Immediate alert:** Sent for failure, blocking condition, high-risk event, or required decision.
- **Adaptive heartbeat:** After an incident, send a limited number of stability updates; after three consecutive stable heartbeats or a verified recovery milestone, use quiet mode with exponential backoff.
- **Quiet mode:** No repetitive reports when nothing meaningful has changed.

WhatsApp and Telegram receive only short alerts that direct the user to the PWA. Full reports remain in the encrypted PWA flow.

## Adapter contract

Every provider or agent adapter should expose a common capability contract:

- Register and authenticate
- Discover or receive task state
- Report observable progress and evidence
- Stream or collect logs and errors
- Report test/build results when available
- Accept a new instruction
- Start a new task when supported
- Pause/resume when supported
- Stop safely when supported
- Provide a force-stop fallback when safe stop is unavailable
- Report unsupported capabilities explicitly

Adapters may begin with different implementation depth, but no adapter may pretend to support a capability it cannot verify. Emergency Stop must always resolve to either a verified safe stop or a clearly labeled Windows process force-stop fallback.

## Execution safety

Background tasks use safe defaults and per-project profiles. Profiles control maximum duration, CPU/RAM, network data, temperature, and battery level.

When a limit is reached, the default behavior is a graceful pause, an evidence-backed report, and a wait for user approval. For immediate hardware-safety conditions such as critical temperature, a protective stop may override graceful pause.

Remote start and resume require an available, authenticated, connected Windows device. A reconnect may restore read-only status but may not resume the agent automatically.

## Privacy and data flow

```text
Agent / project evidence
        ↓
Windows connector creates report locally
        ↓ encrypt
Managed or self-hosted relay stores/forwards ciphertext
        ↓ decrypt on trusted user client
Mobile PWA displays report
```

The relay retains encrypted status, logs, and reports for a maximum of seven days. Summary reporting is the default. Full logs require explicit per-project activation. Source code, credentials, tokens, and secrets are excluded or redacted.

## Identity and recovery

- Normal login: verified email and password.
- Device pairing: authenticated account plus one-time QR confirmation.
- Initial start, reconnect/resume, and high-risk actions: biometric or PIN confirmation.
- Account recovery: time-limited email recovery.
- Recovery revokes every session and device connection.
- Devices must be paired again after recovery.
- The user holds the encryption recovery key.
- If all trusted devices and the recovery key are lost, encrypted historical data is not recoverable.

## Recommended validation targets

These are proposed acceptance targets, not measured results:

- A connected project reaches a meaningful first status view within 30 seconds of opening the PWA.
- Every displayed completion claim links to observable evidence or is labeled as an agent report rather than verified fact.
- Emergency Stop produces a visible acknowledgement and final process state.
- Reconnect never resumes an agent without explicit approval.
- No unauthorized project or folder is exposed through automatic detection.
- Relay operators cannot read end-to-end encrypted report content.
- Three stable post-incident heartbeats are sufficient to enter quiet mode unless new information appears.

## Recommended remaining product decisions

- **License:** Apache-2.0 is recommended for broad open-source adoption and explicit patent protection; confirm with a legal review before publication.
- **Architecture:** Start with a modular monolith for the control plane and a separately permissioned Windows connector; do not split services until evidence requires it.
- **Managed relay:** Provide a hosted default with transparent retention and data handling.
- **Self-hosted relay:** Provide a documented, compatible deployment package rather than a separate product behavior.
- **Authentication:** Use secure password hashing, rate limiting, session revocation, verified email, and WebAuthn/passkey evaluation for future hardening; do not treat PWA biometric support as universally available.
- **Observability:** Keep audit records separate from user-visible project logs and protect both with distinct retention and access policies.

## Exit criteria before implementation

1. Founder reviews this brief and the affected foundation documents.
2. The exact first agent/provider adapter set is listed.
3. Report schema and evidence rules are accepted.
4. Threat model and key-recovery design are reviewed.
5. Managed/self-hosted relay boundaries are documented.
6. License and contribution governance are approved.
7. A technical validation plan is approved without installing production dependencies.

