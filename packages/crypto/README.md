# @mindedge/crypto

Endpoint-only envelope encryption shared by trusted MindEdge clients.

- AES-256-GCM through the platform Web Crypto API.
- Fresh 96-bit nonce per message.
- Routing metadata is authenticated as additional data.
- Relay receives ciphertext and routing metadata, never keys or plaintext.

This package does not yet implement pairing key agreement, recovery-key wrapping, or persistent key storage.
