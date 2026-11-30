# ADR 0001 — Hybrid local execution and encrypted relay

- **Date:** 2026-11-30
- **Status:** Accepted for validation

## Context

MindEdge must let a personal user monitor and control agents on Windows devices from a mobile PWA without uploading project execution or plaintext reports to a central service.

## Decision

Use a hybrid architecture:

- Projects and agents execute locally on Windows.
- A least-privileged Windows Connector observes and controls approved scope.
- A managed or self-hosted relay routes and retains end-to-end encrypted messages.
- A PWA decrypts reports and sends authenticated instructions.

## Alternatives considered

- Fully local: insufficient for reliable out-of-network access.
- Fully hosted execution: conflicts with the initial local-device problem and data-control goals.
- Plaintext managed relay: simpler processing but violates the approved privacy boundary.

## Consequences

- Key lifecycle, device pairing, revocation, and recovery become core architecture concerns.
- Relay-side plaintext search and report generation are unavailable.
- Windows Connector security is critical.
- Managed and self-hosted relays require protocol parity.

## Validation

Follow `.intro/docs/VALIDATION_TEST_PLAN.md` before production implementation.

