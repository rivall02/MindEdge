# Recommended Technical Direction

## Status

This is the recommended starting direction, authorized for validation—not a final dependency lock. Every choice must pass feasibility, security, license, and prototype checks before production implementation.

## Architecture style

- Monorepo for shared contracts, documentation, PWA, relay/control plane, and connector integration tests.
- Modular monolith for the control plane.
- Separately permissioned Windows Connector.
- Versioned provider/agent adapters.
- Managed and self-hosted relay using the same protocol.

## Recommended stack

| Area | Recommendation | Rationale |
|---|---|---|
| Windows Connector | C#/.NET Worker Service packaged as a Windows service | Strong Windows integration, background service model, process/resource APIs, mature tooling |
| PWA | React + TypeScript with a lightweight build tool and PWA support | Shared web skills, mobile-responsive UI, installable client, broad ecosystem |
| Relay/control plane | TypeScript on Node.js using a lightweight HTTP/WebSocket framework | Shared schemas with PWA, good real-time support, self-hostable |
| API contracts | Versioned JSON Schema initially | Human-readable, language-neutral, suitable for adapter/event validation |
| Real-time transport | Authenticated WebSocket plus HTTPS APIs | Bidirectional connector/client communication with standard fallback operations |
| Metadata store | PostgreSQL | Mature relational constraints, managed/self-host options, audit and retention support |
| Encrypted payload storage | PostgreSQL initially; object storage only if evidence requires it | Avoid premature infrastructure while payload volume is small and retention is seven days |
| Local connector state | Encrypted local store with OS-protected secrets | Offline queues, device policy, and credential separation |
| Cryptography | Audited platform libraries and established protocols; no custom cryptography | Reduces catastrophic design risk |
| Observability | OpenTelemetry-compatible traces, metrics, and structured logs | Vendor-neutral diagnostics |
| Connector tests | xUnit plus Windows integration tests | Native fit for connector implementation |
| PWA/control-plane tests | Unit tests plus Playwright end-to-end tests | Covers contracts and critical user flows |
| Self-host packaging | Container image and Compose-style reference deployment | Accessible self-host onboarding without requiring orchestration platforms |
| License | Apache-2.0 | Permissive adoption with explicit patent terms |

## Important constraints

- TypeScript and C# contracts must be generated or validated from one canonical schema source.
- The connector and relay cannot share plaintext project content through diagnostics.
- PostgreSQL stores routing/account metadata and ciphertext, not source-code mirrors.
- A message broker, cache cluster, microservices, Kubernetes, graph database, or vector database is not justified for the first MVP without measured need.
- Native mobile apps remain deferred.
- Provider SDKs remain inside adapters and must not leak provider-specific types into core domains.

## Authentication direction

Use a standards-based, security-reviewed authentication implementation supporting verified email, strong password hashing, session revocation, rate limiting, and recovery. Do not implement password cryptography manually. Pairing and end-to-end device keys remain separate from account-login credentials.

## Cryptography direction

- Use established authenticated-encryption and key-agreement primitives through audited libraries.
- Keep long-term private key material in OS-protected or browser-appropriate secure storage where available.
- Separate authentication, encryption, signing, and recovery concerns.
- Version ciphertext envelopes and support key rotation.
- Require an expert review before implementation is approved.

## Alternatives to evaluate

- Rust for the Windows Connector if validation demonstrates a meaningful security/resource advantage that outweighs integration and contributor cost.
- A full-stack web framework if server-rendered flows materially improve product needs.
- SQLite for a minimal single-user self-host profile if protocol and migration behavior remain compatible with PostgreSQL deployments.
- Protobuf if JSON event size/performance becomes a measured problem.

## Rejection criteria

Reject a stack candidate if it:

- Requires broad administrator privileges for ordinary monitoring.
- Prevents self-hosted deployment.
- Forces plaintext relay processing.
- Creates provider lock-in.
- Has incompatible licensing.
- Cannot support reliable Windows background operation.
- Makes schema compatibility or migration unsafe.
- Adds infrastructure without a validated need.

## Decision gate

The stack becomes approved only after a thin vertical validation proves: Windows connector observation, one adapter, local report generation, end-to-end encrypted relay exchange, PWA decryption, and Emergency Stop acknowledgement.

