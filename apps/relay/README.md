# MindEdge Relay

Minimal protocol core for opaque end-to-end encrypted message routing.

Current guarantees:

- accepts canonical protocol `1.0` encrypted envelopes only;
- rejects plaintext/unknown fields;
- routes by recipient endpoint without inspecting ciphertext;
- rejects replayed message identifiers;
- enforces seven-day report/event retention and shorter command retention;
- purges expired ciphertext and scopes deletion to the recipient.
- endpoint bearer tokens are stored as SHA-256 hashes and compared in constant time;
- authenticated HTTP endpoints bind sender identity and recipient inbox access;
- request bodies are capped at 256 KiB and responses disable caching.

The relay also includes account authentication, pairing-driven endpoint registration, atomic prototype persistence, a rate-limit baseline, and generic notification/wake webhooks. PostgreSQL storage, WebSocket transport, durable abuse/audit controls, concrete delivery providers, and production deployment hardening remain open. HTTPS termination is expected at the deployment proxy.
