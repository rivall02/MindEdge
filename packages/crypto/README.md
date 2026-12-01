# @mindedge/crypto

Endpoint-only envelope encryption shared by trusted MindEdge clients.

- AES-256-GCM through the platform Web Crypto API.
- Fresh 96-bit nonce per message.
- Routing metadata is authenticated as additional data.
- Relay receives ciphertext and routing metadata, never keys or plaintext.

This package implements P-256 ECDH pairing key agreement and HKDF-SHA-256 derivation. Recovery-key wrapping and persistent key storage are not implemented.

---

# @mindedge/crypto — Bahasa Indonesia

Enkripsi envelope pada endpoint tepercaya MindEdge.

- AES-256-GCM melalui Web Crypto API pada platform.
- Nonce 96-bit baru untuk setiap pesan.
- Metadata perutean diautentikasi sebagai data tambahan.
- Relay menerima ciphertext dan metadata perutean, tanpa kunci atau plaintext.

Paket ini mengimplementasikan pertukaran kunci pairing ECDH P-256 dan penurunan kunci HKDF-SHA-256. Pembungkusan kunci pemulihan dan penyimpanan kunci permanen belum diimplementasikan.
