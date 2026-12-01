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

---

# Spesifikasi Relay dan Enkripsi Ujung ke Ujung — Bahasa Indonesia

## Tujuan

Relay menghubungkan PWA dan Connector Windows tepercaya lintas jaringan tanpa dapat membaca laporan proyek, log, atau instruksi yang terenkripsi ujung ke ujung.

## Bentuk deployment

- **Relay terkelola:** Dioperasikan MindEdge untuk kemudahan.
- **Relay mandiri:** Dioperasikan pengguna dengan protokol dan perilaku yang sama.

Keduanya harus memakai protokol berversi, aturan masa simpan, syarat autentikasi, dan format ciphertext yang sama.

## Tanggung jawab relay

- Mengautentikasi akun dan endpoint perangkat/klien terdaftar.
- Meneruskan pesan terenkripsi ke penerima yang dituju.
- Menyimpan status, laporan, dan log yang diizinkan dalam bentuk terenkripsi hingga tujuh hari.
- Menegakkan kuota, kedaluwarsa, penghapusan, serta metadata pencegahan replay.
- Menjaga metadata operasi dan audit keamanan seminimal mungkin.
- Mendukung pencabutan perangkat dan pembatalan sesi.
- Mengirim pemicu notifikasi umum tanpa membaca laporan.

## Hal di luar tanggung jawab relay

Mendekripsi isi proyek, membuat laporan, menjalankan perintah proyek, menyimpan kredensial penyedia, memulihkan riwayat tanpa kunci pemulihan pengguna, atau memperluas izin perangkat/proyek.

## Model kepercayaan

Relay dipercaya untuk ketersediaan dan perutean, bukan kerahasiaan laporan. Klien endpoint dipercaya hanya setelah autentikasi akun, pairing, pendaftaran kunci, dan pemeriksaan kebijakan. Relay mungkin melihat ID akun/endpoint, ukuran pesan, waktu, target, kedaluwarsa, dan state pengiriman; metadata harus diminimalkan.

## Peran kunci

- Kunci identitas akun atau ikatan autentikasi setara.
- Kunci enkripsi/penandatanganan bagi setiap connector Windows dan klien tepercaya.
- Kunci sesi yang diturunkan atau dinegosiasikan per sesi aman.
- Kunci pemulihan yang dipegang pengguna untuk riwayat terenkripsi.

Algoritme dan pustaka pasti memerlukan audit kriptografi tersendiri. Jangan merancang kriptografi buatan sendiri.

## Alur pairing

1. Akun terverifikasi memulai pairing.
2. Connector Windows membuat payload QR sekali pakai berumur pendek.
3. PWA memindai QR dan menampilkan identitas perangkat.
4. Pengguna mengonfirmasi kedua endpoint.
5. Endpoint membuat ikatan kunci tepercaya.
6. Relay hanya mencatat identitas perutean dan materi publik yang diperlukan.
7. QR kedaluwarsa dan tidak dapat dipakai ulang.

## Envelope pesan

Envelope yang terlihat relay hanya memuat metadata perutean yang perlu: `protocol_version`, `message_id`, `sender_endpoint_id`, `recipient_endpoint_id`, `message_type_class`, `created_at`, `expires_at`, `sequence_or_nonce`, `ciphertext`, dan data integritas/autentikasi. Nama proyek, instruksi, log, dan rincian laporan berada di dalam ciphertext.

## Masa simpan

- Status/laporan/log terenkripsi kedaluwarsa setelah tujuh hari.
- Perintah dan persetujuan memakai masa berlaku lebih singkat sesuai tugas.
- Tanda terima dan metadata keamanan memiliki aturan masa simpan tersendiri.
- Permintaan penghapusan pengguna menghapus ciphertext yang memenuhi syarat sebelum jadwal kedaluwarsa.
- Cadangan mengikuti penghapusan akhirnya dan jendela pemulihan yang terdokumentasi.

## Pemulihan dan pencabutan

- Pemulihan email mengembalikan akses akun, bukan rahasia enkripsi.
- Pemulihan berhasil mencabut semua sesi dan koneksi perangkat.
- Perangkat harus dipasangkan ulang.
- Ciphertext lama hanya dapat dipulihkan dengan kunci pemulihan milik pengguna.
- Jika semua perangkat tepercaya dan kunci pemulihan hilang, ciphertext historis tidak dapat dipulihkan.
- Endpoint dicabut tidak dapat mendekripsi pesan mendatang atau mengirim perintah yang diterima.

## Notifikasi

WhatsApp dan Telegram, jika kelak didukung, hanya menerima peringatan umum seperti “Sebuah proyek perlu perhatian; buka MindEdge.” Rincian sensitif tetap terenkripsi dan hanya tersedia melalui PWA.

## Kompatibilitas relay terkelola dan mandiri

Gunakan tes kepatuhan protokol bersama, negosiasi versi serta jendela dukungan, ekspor/impor data terenkripsi bila mungkin, tanpa ketergantungan plaintext khusus relay terkelola, serta diagnosis kesehatan/pembaruan self-hosted tanpa kebocoran konten.

## Kendali penyalahgunaan dan keandalan

Pembatasan per akun/endpoint, ukuran pesan/antrean, pencegahan replay, penolakan perintah kedaluwarsa, pengiriman idempoten, backpressure dan percobaan ulang berbatas, audit pemulihan/pairing/pencabutan/autentikasi gagal, serta ketahanan terhadap denial-of-service dan enumerasi.

## Kriteria penerimaan

- Pemeriksaan relay tidak dapat mengungkap isi laporan, log, atau instruksi.
- Penerima mendeteksi manipulasi atau pesan dari pengirim yang salah.
- Perintah kedaluwarsa atau replay ditolak.
- Masa simpan laporan tujuh hari ditegakkan.
- Pemulihan akun mencabut setiap endpoint sebelumnya.
- Relay terkelola dan mandiri lulus tes protokol yang sama.
- Notifikasi umum tidak mengungkap rincian proyek sensitif.

