# Architecture & Technical Validation Plan

## Approval status

The founder has approved the current MVP direction and the recommendation to validate architecture and technical feasibility before implementation.

## Objective

Select an evidence-backed architecture and technical direction for the approved MVP without prematurely committing to a framework, provider, hosting vendor, or production dependency.

## Approved product boundary

The validation must support the MVP defined in `MVP_BRIEF.md`:

- One personal account owner.
- Multiple Windows devices and projects.
- Mobile PWA as the primary client.
- Windows background connector.
- Managed and self-hosted relay options.
- End-to-end encrypted reports and logs.
- Basic adapters for multiple agents/providers.
- Remote monitoring, instruction, remote start, Emergency Stop, reconnect, and approval controls.

## Validation workstreams

### A. Windows connector

Validate background startup, allow-listed folder and process scope, device identity, QR pairing, agent discovery, Git/folder evidence collection, local report generation, safe pause, force-stop, resource signals, and update/rollback considerations.

**Deliverable:** connector capability and permission boundary report.

### B. Agent adapter contract

Define a normalized model for agent identity, task identity, project scope, lifecycle state, events, logs, errors, test/build evidence, start/instruction/pause/resume/stop capabilities, and unsupported capability reporting.

**Deliverable:** adapter contract proposal and compatibility matrix.

### C. Relay and encryption

Validate device enrollment and revocation, end-to-end key creation, user-held recovery key, encrypted report upload/retrieval, seven-day retention, managed/self-hosted compatibility, account-recovery revocation, and relay inability to read report content.

**Deliverable:** data-flow diagram, key lifecycle, and threat review.

### D. PWA and approval model

Validate email/password login, verified email, QR pairing, device/project selection, PWA installation, status display, adaptive reports, initial-start approval, reconnect/resume approval, high-risk approval, Emergency Stop, and mobile-browser limitations.

**Deliverable:** interaction state model and acceptance criteria.

### E. Connectivity and recovery

Validate online, connector-stopped, network-loss, locked, sleeping, wake-supported, powered-off, relay-unavailable, account-recovery, and device-revocation states.

**Deliverable:** connection state machine and recovery behavior matrix.

### F. Stack evaluation

Compare candidates only after the preceding constraints are clear. Evaluate Windows integration, PWA support, real-time communication, encryption/key management, persistence, adapter extensibility, testing, observability, managed/self-hosted distribution, licensing, and contributor experience.

**Deliverable:** scored technology options with trade-offs and recommendation.

## Recommended sequence

1. Freeze the MVP capability and evidence vocabulary.
2. Define the adapter contract.
3. Validate the Windows permission and process model.
4. Validate the encryption/key lifecycle.
5. Define relay and connection state behavior.
6. Validate PWA interaction and approval states.
7. Compare technical stack candidates.
8. Produce an implementation-ready architecture proposal.

## Architecture decision gates

Do not begin production implementation until the following are approved:

- Connector permission boundary.
- Adapter contract and initial adapter set.
- Encryption and recovery lifecycle.
- Relay managed/self-hosted boundary.
- Connection and reconnect state machine.
- Emergency Stop behavior.
- PWA approval model.
- Initial technology stack and license compatibility.

## Current non-goals

- Building the full application.
- Supporting every agent implementation in production immediately.
- Selecting a cloud provider by convenience.
- Adding Personal, Finance, Knowledge, or broad Automation modules to the first build.
- Optimizing features that have not passed feasibility validation.

