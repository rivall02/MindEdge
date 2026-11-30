# PWA & Approval Flow Specification

## Purpose

The PWA is the primary mobile experience for Android, iPhone, and iPad. It provides fast status awareness and bounded control without reproducing a full remote desktop.

## Primary navigation

- Account and security
- Devices
- Projects
- Active agents/tasks
- Reports and alerts
- Approvals
- Audit and recovery

## Core status screen

Within the target 30-second awareness window, show:

- Selected device and project.
- Live/degraded/offline state and last confirmed time.
- Agent and task state.
- Completed work.
- Current work.
- Verification evidence.
- Errors or blocked conditions.
- Required user action.
- Next expected update.
- Emergency Stop.

## Authentication flows

### Registration and login

- Email/password account.
- Verified email required before pairing or remote control.
- Rate limiting and session management.
- Password reset through time-limited email recovery.

### Device pairing

- User is authenticated.
- Windows displays a one-time QR payload.
- PWA scans and shows device identity.
- User confirms on both endpoints.
- Pairing completion is auditable.

### Step-up approval

Biometric/PIN confirmation is required for:

- Initial remote agent start.
- Resume after reconnect or wake.
- High-risk actions.

Ordinary instructions in an already approved active session use direct interaction unless risk or policy requires step-up approval.

## Action risk levels

| Level | Examples | Default treatment |
|---|---|---|
| Low | Read status, request report | No step-up |
| Medium | Send ordinary scoped instruction | Active-session confirmation |
| High | Start/resume agent, broad file change, shell/system operation | Biometric/PIN |
| Critical | Permission expansion, credential change, destructive/system action | Explicit step-up plus clear consequence; may be disallowed |

Risk classification is policy-driven and cannot be decided solely by the model.

## Remote-start flow

1. Select device.
2. Select project.
3. Select or accept last-used agent.
4. Enter bounded initial instruction.
5. Show essential target and resource profile.
6. Perform biometric/PIN approval.
7. Send expiring idempotent start request.
8. Show acknowledgement, then observed task state.

## Instruction flow

Ordinary instructions prioritize speed. The current device, project, and agent context remains visible. MindEdge validates the target and displays delivery/acceptance state without forcing a lengthy confirmation form for every message.

## Emergency Stop flow

- Always visible for an active task.
- Clearly identifies target device/project/agent.
- Sends high-priority stop request.
- Displays requested, stopping, stopped, stop failed, or unknown.
- Shows whether graceful or forced termination occurred.
- Provides post-stop state and recovery guidance.

## Reports and notifications

- Live status in PWA.
- On-demand report.
- Milestone report.
- Immediate important alert.
- Adaptive heartbeat after incidents.
- Quiet mode after three stable heartbeats or verified recovery.
- WhatsApp/Telegram generic alerts only.

## Offline behavior

The PWA may show decrypted cached reports. It cannot claim live control when the connector is unavailable. Actions that cannot be delivered remain blocked rather than silently queued, except explicitly safe, expiring requests defined by policy.

## Recovery behavior

- Email recovery revokes all sessions and devices.
- PWA requires login and device re-pairing.
- Encrypted history requires the user-held recovery key.
- Missing recovery key is explained before the recovery action completes.

## Accessibility and usability requirements

- Status cannot rely on color alone.
- High-risk actions use plain-language consequences.
- Touch targets and typography support mobile use.
- Loading, empty, degraded, offline, denied, and error states are explicit.
- Device/project identity remains visible during control actions.
- Destructive or irreversible actions are visually distinct.

## Acceptance criteria

- A user can identify project health within 30 seconds.
- The selected target is unambiguous.
- Start/resume/high-risk actions require step-up approval.
- Emergency Stop shows observed outcome.
- Offline state never appears controllable.
- Sensitive content never appears in external messaging alerts.

