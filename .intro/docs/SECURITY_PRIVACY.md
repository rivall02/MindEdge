# Security and Privacy

## Principles

MindEdge applies security and privacy by design. User ownership, explicit consent, least privilege, transparency, and recoverability are mandatory product qualities.

## Security objectives

- Protect confidentiality, integrity, and availability of user data and connected systems.
- Ensure actions are attributable to an authenticated actor or authorized automation.
- Prevent intelligence, plugins, and retrieved content from bypassing policy.
- Limit the impact of compromised credentials, integrations, devices, or agents.
- Provide auditability and recovery for consequential actions.

## Trust boundaries

Potential boundaries include user clients, local devices, remote devices, relay infrastructure, cloud services, AI providers, plugins, third-party integrations, memory stores, and execution sandboxes. Exact deployment boundaries remain **TBD**.

## Required controls

### Identity and access

- Strong user and device authentication
- Least-privilege authorization
- Capability-scoped and revocable tokens
- Session visibility and termination
- Step-up authentication for sensitive actions
- Separation between reading, proposing, approving, and executing

### Data protection

- Encryption in transit and at rest where applicable
- Secure credential storage and rotation
- Data minimization and sensitivity classification
- Configurable retention, export, and deletion
- Backup, integrity verification, and recovery
- Clear provider data-sharing boundaries

### Execution safety

- Sandboxed execution where feasible
- Explicit tool capability declarations
- Human approval for sensitive actions
- Allow/deny policies, limits, and timeouts
- Idempotency or confirmation for repeat-sensitive operations
- Rollback or recovery paths where technically possible

### AI and agent safety

- Treat model output and retrieved content as untrusted
- Defend against direct and indirect prompt injection
- Keep authorization outside model reasoning
- Validate tool arguments and outputs
- Avoid exposing secrets in prompts, logs, or memory
- Constrain autonomous behavior by policy and measurable limits

### Audit and monitoring

- Record security-relevant access and actions
- Protect audit records from unauthorized modification
- Show users what happened, by whom, and under which permission
- Detect suspicious permission, device, and automation behavior
- Define incident response and notification procedures

## Privacy requirements

- Consent must be specific, understandable, and revocable.
- Collection must be limited to a stated purpose.
- Inferred data must be distinguished from user-provided facts.
- Memories must be inspectable and correctable.
- Private data must not become model-training data without explicit, informed authorization and verified provider terms.
- Proactive intelligence must not become continuous surveillance.

## High-risk actions

Financial transactions, credential changes, permission expansion, destructive file operations, deployment, publication, system configuration, external communication, and physical-device control require dedicated policies and appropriate approvals.

## Remote access constraints

Remote access requires an available, authenticated, and connected device or a supported relay. MindEdge must not promise control of offline systems. Connection state, requested capability, and approval state should be visible to the user.

## Founder-directed MVP controls

- Device pairing requires an authenticated MindEdge account and QR-based pairing confirmation.
- Multiple Windows devices require distinct identity and permission boundaries.
- Automatic reconnect or wake attempts must not automatically resume an agent.
- Agent start, resume after reconnect/wake, and high-risk actions require biometric or PIN confirmation.
- Emergency Stop is mandatory and must be scoped clearly to the selected device, project, or agent.
- Relay retention for status, reports, and logs is limited to 7 days.
- Summary reporting is the default; full logs require explicit per-project activation.
- Secrets, credentials, and tokens must be redacted and excluded from relay storage.
- WhatsApp and Telegram may receive only short alerts; full reports and sensitive project details remain in the protected PWA flow.
- The Windows connector runs with minimum required permissions and is limited to approved projects, agents, and folders.
- Remote agent start is allowed only on an available, authenticated, connected Windows device and requires initial-start approval.
- Background execution must enforce duration, CPU/RAM, network, temperature, and battery safeguards with user-visible limits.
- Account recovery uses a time-limited email recovery flow.
- Email verification is required before device pairing, project connection, or remote control is enabled.
- Successful account recovery revokes all active sessions and device connections.
- Devices must be paired again after account recovery, and the user must establish new local PIN/biometric approval state.
- End-to-end encryption keys are recoverable only through a user-held recovery key.
- If all trusted devices and the recovery key are lost, encrypted historical relay data is intentionally unrecoverable.

## Threats to evaluate

- Account and device takeover
- Token or credential theft
- Malicious plugins and supply-chain compromise
- Prompt injection and memory poisoning
- Cross-user or cross-project data leakage
- Relay impersonation and man-in-the-middle attacks
- Unauthorized autonomous action
- Destructive or repeated actions
- Audit tampering
- Data exfiltration through AI providers or integrations
- Inference of sensitive personal information

Formal threat modeling, regulatory scope, security standards, incident response ownership, and assurance targets remain **TBD**.

