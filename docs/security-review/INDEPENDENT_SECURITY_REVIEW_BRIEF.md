# Independent Security Review Brief & Verification Package

This document prepares MindEdge for an external, independent third-party cryptographic and application security audit (Issue #1).

## 1. System Overview & Cryptographic Architecture

MindEdge implements an end-to-end encrypted protocol across three runtime tiers:
1. **PWA Client (Web Crypto API)**: Mobile-first React interface executing in browser sandbox. Pairings, derived AES keys, and decrypted content remain in RAM only.
2. **Relay Server (Node.js / Express or HTTP / TypeScript)**: Blind message broker and rendezvous point. Handles opaque envelope routing, rate-limiting, and hashed token authentication. No access to plaintext reports or keys.
3. **Windows Connector (.NET 10 System.Security.Cryptography)**: Local agent runner. Enforces directory boundaries, redact secrets, performs process lifecycle control, and stores endpoint identity via Windows DPAPI.

### Cryptographic Primitives
- **Key Agreement**: NIST P-256 (`secp256r1`) ECDH (`ECDH.Create(ECCurve.NamedCurves.nistP256)` in .NET, `SubtleCrypto.deriveBits` in browser).
- **KDF**: HKDF with SHA-256, 32-byte salt, info string `mindedge-p256-aes256gcm-pairing`.
- **Payload Encryption**: AES-256-GCM (12-byte random IV, 16-byte authentication tag).
- **Authenticated Additional Data (AAD)**: Deterministic JSON string representation of envelope routing metadata (`version`, `message_id`, `recipient_endpoint_id`, `sender_endpoint_id`, `message_type_class`, `created_at`, `expires_at`).
- **Secret Storage**: Windows DPAPI (`DataProtectionScope.CurrentUser`) on Windows; session memory on PWA (no browser disk persistence).
- **Token Storage**: SHA-256 digest of bearer tokens stored on relay; timing-safe comparison on authentication.

---

## 2. Review Focus Areas & Audit Questions

Auditors are asked to specifically examine:

1. **Key Agreement & Replay Invariants**:
   - Is the one-time QR exchange vulnerable to race conditions or middleperson substitution?
   - Does HKDF derivation enforce cryptographic domain separation across versions?
   - Are ephemeral ECDH key pairs securely destroyed after key derivation?

2. **Authenticated Encryption & Transport Integrity**:
   - Does the canonicalization of AAD prevent any metadata manipulation or downgrade attacks?
   - Is IV uniqueness guaranteed across restarts and burst command transmissions?
   - Can an attacker force the relay to replay ciphertext to exhaust resources or trigger race conditions?

3. **Step-up Authorization & WebAuthn**:
   - Are high-risk commands (`start`, `resume`, `pause`, `stop`, `force_stop`) securely gated by user verification?
   - Does the connector validate that an approval decision was created within 5 minutes, targeted to the specific account and action?

4. **Account Recovery & Endpoint Revocation**:
   - Does incrementing `security_version` deterministically invalidate every issued session and paired endpoint token?
   - Can a revoked endpoint use cached state to execute commands or decrypt subsequent messages?

5. **Local Boundary & Secret Redaction**:
   - Does `ProjectPathPolicy` resist symlink, junction, and alternate data stream (ADS) traversal attacks on NTFS?
   - Does `SecretRedactor` catch high-entropy credentials, bearer tokens, and private keys before report generation?

---

## 3. Automated Test Verification Evidence

The following automated test suites execute in CI/CD and validate the implemented invariants:
- `npm test`: Relay envelope routing, opaque payload handling, account session invalidation, and replay rejection.
- `npm run test:dotnet`: Shared cross-runtime contract validation against canonical fixtures.
- `npm run test:connector -- --no-restore`: Windows Connector boundary validation (NTFS traversal prevention, DPAPI isolation, secret redaction, WebAuthn action scoping, shell script rejection).
- `npm run test:e2e`: Full vertical slice verifying cross-runtime pairing, AES-256-GCM encryption/decryption, idempotent instruction processing, and emergency force-stop.

---

## 4. Audit Findings & Remediation Tracker

| ID | Component | Severity | Description | Status | Remediation / Verification |
|---|---|---|---|---|---|
| SEC-01 | Relay Persistence | High | Development relay used atomic JSON files; lack of transactional isolation for concurrent requests. | In Progress (Issue #2) | Migrating to PostgreSQL with ACID transactions and migration runner. |
| SEC-02 | Rate Limiting | Medium | Fixed-window in-memory limiter vulnerable to proxy spoofing and service restarts. | In Progress (Issue #3) | Implementing proxy-aware durable rate limiter and security audit log. |
| SEC-03 | Recovery Key | Medium | Account recovery revokes endpoints, but user-held offline recovery key not yet exported in PWA onboarding. | In Progress (Issue #4) | Implementing recovery key onboarding and encrypted vault history recovery. |
| SEC-04 | Independent Audit Sign-off | External | Formal assessment by certified third-party firm. | Open (External Dependency) | Audit brief prepared; requires contractual engagement by founder. |
