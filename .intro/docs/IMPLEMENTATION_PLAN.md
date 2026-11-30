# Implementation Plan

## Status

This plan is implementation-ready sequencing, not authorization to start production development. Phase entry requires the validation gates and founder approval described below.

## Milestone 0 — Repository and governance foundation

- Initialize version control when approved.
- Add Apache-2.0 candidate license after final review.
- Add contribution, code-of-conduct, security, and support policies.
- Establish branch, review, release, and secret-handling rules.
- Add architecture decision record structure.

**Exit:** Governance and repository rules are approved.

## Milestone 1 — Shared contracts

- Define canonical schemas for identity, capabilities, task state, events, evidence, instructions, approvals, and encrypted envelopes.
- Add schema validation and compatibility tests.
- Define protocol versioning and migration rules.

**Progress:** Complete for protocol `1.0`. JSON Schema, TypeScript domain types, and shared valid/invalid fixtures are implemented in `packages/contracts`. Both Node and .NET 10 validate the same fixture corpus with matching results.

**Exit:** C# and TypeScript can validate the same fixtures.

## Milestone 2 — Read-only Windows Connector

- Device identity and local configuration.
- Project allow-list.
- Process and working-directory observation.
- Git/file/process evidence.
- Local report generation and redaction.
- No remote execution yet.

**Progress:** In progress. The .NET 10 connector implements the V-01 permission boundary, persistent device identity, atomically persisted allow-list, Git/file/process evidence, local canonical report generation, and secret redaction. Pairing private state and endpoint trust are Windows-DPAPI protected. The connector creates local one-time QR SVGs, performs ECDH P-256/HKDF-SHA-256 pairing with the PWA, encrypts reports using AES-256-GCM, polls the encrypted inbox, validates targeted expiring/idempotent commands, and enforces approval decisions for sensitive lifecycle actions. A generic local allow-listed executable adapter, safe pause/resume, force-stop fallback, and duration/RAM/battery guard exist. Installer/service packaging, verified real-agent adapters, CPU/network/thermal enforcement, signed updates, and independent security review remain open.

**Exit:** Approved project visible; unapproved scope inaccessible.

## Milestone 3 — Minimal relay and PWA status

- Account login and verified email.
- One-time QR pairing.
- End-to-end encrypted report exchange.
- Device/project list and status screen.
- Seven-day ciphertext retention.

**Progress:** In progress. The relay validates opaque protocol `1.0` envelopes, rejects replay/plaintext, enforces retention, authenticates hashed endpoint tokens, supports recipient-scoped HTTP transport, rate-limits requests, and persists prototype account/session/endpoint/ciphertext state atomically. It supports email/password registration, verification, recovery revocation, one-time QR pairing, ECDH public-key enrollment, generic notification/wake webhooks, and a Docker Compose self-hosting starter. Shared Web Crypto/.NET AES-256-GCM encrypts and authenticates routing metadata. The PWA has in-memory pairing keys, integrity-aware decrypt, ciphertext-only IndexedDB cache, auth/recovery views, QR/manual pairing, multiple session-only devices, report display, instruction sending, and WebAuthn user-verification before sensitive controls. PostgreSQL, durable quotas/audit, recovery keys, WebSocket transport, production email/provider integrations, and operational deployment evidence remain open.

**Exit:** Mobile PWA displays a decrypted locally generated report while relay remains unable to read it.

## Milestone 4 — First adapter and instruction path

- Implement one representative adapter.
- Capability negotiation.
- Scoped ordinary instruction.
- Idempotency, expiry, and audit.
- Evidence-backed result update.

**Exit:** One instruction executes once against the correct approved project.

## Milestone 5 — Lifecycle and safety controls

- Remote start with biometric/PIN step-up.
- Safe pause/resume.
- Emergency Stop.
- Force-stop fallback.
- Resource profiles and safeguards.
- Reconnect/wake approval behavior.

**Exit:** Safety validation suite passes.

## Milestone 6 — Adapter expansion

- Validate and add provider API adapters.
- Validate Codex, Claude Code, and Gemini CLI adapters.
- Publish compatibility matrix and limitations.
- Add version-specific conformance tests.

**Exit:** Every advertised capability has verified evidence.

## Milestone 7 — Managed/self-hosted relay parity

- Package self-hosted relay.
- Add managed deployment operations.
- Run shared conformance suite.
- Add upgrade, migration, health, backup, and deletion procedures.

**Exit:** Both forms preserve the same security and product semantics.

## Milestone 8 — Pilot readiness

- Threat-model review and security testing.
- Accessibility and mobile usability testing.
- Performance, reliability, and incident runbooks.
- Recovery-key onboarding.
- Documentation and known limitations.

**Exit:** Controlled personal pilot is approved.

## Work explicitly deferred

- Native mobile apps.
- Multi-user/team collaboration.
- Finance and broader Personal modules.
- Full remote desktop.
- Large plugin marketplace.
- Unbounded autonomous execution.
- Microservice decomposition without evidence.

## Quality gates for every milestone

- Threat and privacy impact reviewed.
- Tests and evidence attached.
- Documentation updated.
- No secret leakage.
- Backward/forward compatibility considered.
- Rollback or recovery documented.
- Founder approval for scope changes.

## Completion definition

The MVP is complete only when a user can securely pair multiple Windows devices, remotely understand a selected project's evidence-backed state, send scoped instructions, start and stop supported agents, recover from failures, and use managed or self-hosted relay connectivity without exposing plaintext project reports to the relay.

