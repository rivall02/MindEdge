# Open issues for MindEdge MVP hardening

These are the remaining implementation and validation gaps after the current vertical slice. Each heading is intended to become one GitHub issue, in the listed priority order.

## P0 — Commission an independent security review of pairing, encryption, approval, and recovery

**Problem:** The MVP uses ECDH P-256, HKDF-SHA-256, AES-256-GCM, DPAPI, bearer endpoint tokens, WebAuthn user verification, and recovery revocation. It has automated tests but has not undergone independent cryptographic/application-security review.

**Acceptance criteria:**

- Threat model is updated against the implemented protocol.
- Review covers key lifecycle, QR interception/replay, endpoint revocation, WebAuthn semantics, session handling, secret storage, and relay metadata.
- Findings are tracked, remediated, and regression-tested before a pilot.

## P0 — Replace development relay persistence with PostgreSQL and migrations

**Problem:** The self-hosted relay persists state in atomic JSON files. It is suitable for a local prototype, but not concurrent, resilient production operation.

**Acceptance criteria:**

- PostgreSQL schema and migrations persist accounts, hashed endpoint tokens, sessions, pairing state, ciphertext envelopes, audit metadata, and deletion markers.
- Transactional replay protection, retention purge, account recovery revocation, backup/restore, and concurrent access are tested.
- The relay remains unable to persist plaintext payloads.

## P0 — Add durable abuse controls, audit trail, and security observability

**Problem:** Rate limiting is an in-memory fixed window and security events have no durable audit surface.

**Acceptance criteria:**

- Account/IP/endpoint quotas are durable and proxy-aware.
- Login, verification, recovery, pairing, revocation, failed authentication, rate-limit, and control-action events are audited without sensitive content.
- Operators receive health, queue-depth, expiry-purge, and abuse alerts.

## P0 — Implement recovery-key onboarding and encrypted-history recovery

**Problem:** Email recovery correctly revokes endpoints, but user-held recovery keys and historical ciphertext recovery are not implemented.

**Acceptance criteria:**

- The user creates, verifies, exports, and safely stores a recovery key during onboarding.
- Historical encrypted report access follows the documented recovery-key model.
- Loss of both trusted endpoints and recovery key has clear, tested UX.

## P1 — Productionize email verification and recovery delivery

**Problem:** The relay supports a generic delivery webhook and a development outbox, but no concrete email provider template, retry policy, or anti-enumeration operational path exists.

**Acceptance criteria:**

- Production provider adapter/configuration uses one-time, expiring links and no sensitive content.
- Delivery failures, retries, bounces, and outage behavior are observable.
- Registration, verification, recovery, session revocation, and re-pairing pass end-to-end against the deployment topology.

## P1 — Add authenticated WebSocket transport with polling fallback

**Problem:** Connector and PWA currently use encrypted HTTP inbox polling. This works but is not live enough for the target experience and wastes battery/network.

**Acceptance criteria:**

- Authenticated WebSocket transport delivers encrypted envelope availability and connection state.
- HTTP polling remains a bounded fallback.
- Reconnect reconciles a cursor, does not resume an agent, and never duplicates instruction execution.

## P1 — Finish Windows Connector service packaging, install, update, and revocation lifecycle

**Problem:** The connector has a user-scoped scheduled-task helper but no installer, service-grade lifecycle, signed update channel, or local repair/uninstall UX.

**Acceptance criteria:**

- Signed installer registers a least-privilege per-user background connector.
- Upgrade/rollback/repair/uninstall are documented and tested.
- Local disable/revoke removes credentials, stops polling, and reports honest state to the PWA.

## P1 — Complete resource and device-safety enforcement

**Problem:** Duration, working-set RAM, and low-battery pause exist; CPU quota, network-data quota, temperature telemetry, and clear unsupported-telemetry reporting do not.

**Acceptance criteria:**

- CPU/RAM/network/temperature/battery policy is configured per adapter profile.
- Unsupported hardware telemetry is explicitly unavailable, never assumed safe.
- A breached threshold safely pauses by default, sends an evidence-backed report, and requires approval to resume.

## P1 — Validate first real agent adapters and publish capability conformance

**Problem:** The current adapter is a local generic allow-listed executable. Codex, Claude Code, and Gemini CLI have not been validated as real MindEdge adapters.

**Acceptance criteria:**

- Start with one real supported CLI/agent based on documented interfaces and controlled Windows tests.
- Capability negotiation, structured evidence, ordinary instruction, pause, safe stop, and force-stop fallback are verified per version.
- Unsupported behavior is surfaced as unsupported rather than approximated.

## P1 — Build production PWA state management and full mobile status UX

**Problem:** The PWA implements auth, pairing, encrypted report retrieval, and bounded controls, but device/project navigation, report history, alert inbox, approval history, and offline-state presentation need production polish and tests.

**Acceptance criteria:**

- Multiple paired devices and projects have unambiguous selection and timestamped live/cached/degraded/offline states.
- Cached ciphertext remains locally decryptable only while the in-memory paired key exists.
- Mobile accessibility, keyboard navigation, screen-reader labels, install flow, error states, and reduced motion receive automated/manual coverage.

## P1 — Integrate opt-in WhatsApp and Telegram generic notifications

**Problem:** A generic outbound webhook exists, but WhatsApp/Telegram provider adapters, consent UX, retries, and opt-out controls are absent.

**Acceptance criteria:**

- User explicitly enables a selected channel and can disable it.
- Messages contain only the approved generic trigger, never project/report/instruction content.
- Delivery failures do not block the encrypted control path.

## P2 — Add managed/self-hosted deployment parity, operational runbooks, and disaster recovery tests

**Problem:** A Docker Compose starter exists, but managed deployment, TLS/reverse proxy guidance, backups, deletion windows, upgrades, health checks, and parity tests are incomplete.

**Acceptance criteria:**

- Managed and self-hosted builds pass the same protocol conformance suite.
- TLS termination, environment configuration, backup/restore, deletion, upgrade, and incident runbooks are documented and rehearsed.
- Health endpoints disclose no sensitive data.

## P2 — Pilot readiness: performance, accessibility, reliability, and disclosure process

**Problem:** Unit, boundary, and vertical-slice tests pass, but acceptance targets have not been measured with a personal pilot.

**Acceptance criteria:**

- Measure 30-second awareness, report latency, reconnect behavior, battery/network impact, and failure recovery on supported Windows/mobile environments.
- Complete accessibility and privacy reviews.
- Publish known limitations, support process, responsible disclosure path, and pilot checklist.
