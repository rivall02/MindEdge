# Relay & End-to-End Encryption Specification

## Purpose

The relay connects trusted PWA clients and Windows connectors across networks while remaining unable to read end-to-end encrypted project reports, logs, or instructions.

## Deployment forms

- **Managed relay:** Operated by MindEdge for convenience.
- **Self-hosted relay:** Operated by the user with the same protocol and behavior.

Both forms must use the same versioned protocol, retention semantics, authentication requirements, and ciphertext format.

## Relay responsibilities

- Authenticate accounts and registered device/client endpoints.
- Route encrypted messages to intended recipients.
- Store encrypted status, reports, and permitted logs for up to seven days.
- Enforce quotas, expiry, deletion, and replay protection metadata.
- Maintain minimal operational and security audit metadata.
- Support device revocation and session invalidation.
- Deliver short generic notification triggers without reading report content.

## Relay non-responsibilities

- Decrypting project content.
- Generating project reports.
- Executing project commands.
- Holding provider credentials.
- Restoring encrypted history without the user's recovery key.
- Expanding device or project permission.

## Trust model

The relay is trusted for availability and routing, but not confidentiality of report content. Endpoint clients are trusted only after account authentication, pairing, key enrollment, and policy checks.

Metadata such as account identifier, endpoint identifier, message size, timestamps, routing target, expiry, and delivery state may remain visible to the relay. Metadata minimization is required.

## Key roles

- Account identity key or equivalent authentication binding.
- Device encryption/signing keys for each trusted Windows connector and client.
- Session keys derived or negotiated per secure session.
- User-held recovery key for encrypted-history recovery.

Exact algorithms and libraries require a dedicated cryptographic review. Do not design custom cryptography.

## Pairing flow

1. Verified account initiates pairing.
2. Windows connector creates a short-lived, one-time QR payload.
3. PWA scans the QR and displays the device identity.
4. User confirms on both endpoints.
5. Endpoints establish trusted key bindings.
6. Relay records only the routing identity and public material required by the protocol.
7. QR payload expires and cannot be reused.

## Message envelope

The relay-visible envelope should contain only necessary routing metadata:

```text
protocol_version
message_id
sender_endpoint_id
recipient_endpoint_id
message_type_class
created_at
expires_at
sequence_or_nonce
ciphertext
integrity/authentication data
```

Project names, instructions, logs, and report details belong inside ciphertext.

## Retention

- Encrypted report/status/log messages expire after seven days.
- Commands and approval messages use shorter task-appropriate expiry.
- Delivery receipts and security metadata have separately documented retention.
- User deletion requests remove eligible ciphertext before scheduled expiry.
- Backups must honor eventual deletion and documented recovery windows.

## Recovery and revocation

- Email recovery restores account access, not encryption secrets by itself.
- Successful recovery revokes all sessions and device connections.
- Devices must be paired again.
- Historical ciphertext can be recovered only with the user-held recovery key.
- Losing all trusted devices and the recovery key makes historical ciphertext unrecoverable.
- A revoked endpoint cannot decrypt future messages or send accepted commands.

## Notifications

WhatsApp and Telegram receive only generic alerts such as “A project needs attention; open MindEdge.” Sensitive details remain encrypted and available only through the PWA.

## Managed/self-hosted compatibility

- Shared protocol conformance tests.
- Version negotiation and defined support window.
- Export/import of encrypted user data where feasible.
- No managed-only plaintext dependency.
- Self-hosted deployments expose health and upgrade diagnostics without leaking content.

## Abuse and reliability controls

- Rate limits by account and endpoint.
- Message size and queue limits.
- Replay protection.
- Expired-command rejection.
- Idempotent delivery semantics.
- Backpressure and retry with bounded queues.
- Audit of account recovery, pairing, revocation, and failed authentication.
- Denial-of-service and enumeration resistance.

## Acceptance criteria

- Relay inspection cannot reveal report, log, or instruction content.
- A recipient can detect tampering or wrong-sender messages.
- Expired and replayed commands are rejected.
- Seven-day report retention is enforced.
- Account recovery revokes every previous endpoint.
- Managed and self-hosted relays pass the same protocol tests.
- Generic notification delivery does not expose sensitive project details.

