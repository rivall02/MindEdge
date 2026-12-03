# Independent Security Review Brief & Verification Package

This document prepares MindEdge for an external, independent third-party cryptographic and application security audit (Issue #1).

## 1. System Overview & Cryptographic Architecture

MindEdge implements an end-to-end encrypted protocol across three runtime tiers:
1. **PWA Client (Web Crypto API)**: Mobile-first React interface executing in browser sandbox. Pairings, derived AES keys, and decrypted content remain in RAM only.
2. **Relay Server (Node.js HTTP / TypeScript)**: Blind message broker and rendezvous point. Handles opaque envelope routing, rate-limiting, and hashed token authentication. No access to plaintext reports or keys.
3. **Windows Connector (.NET 10 System.Security.Cryptography)**: Local agent runner. Enforces directory boundaries, redact secrets, performs process lifecycle control, and stores endpoint identity via Windows DPAPI.

### Cryptographic Primitives
- **Key Agreement**: NIST P-256 (`secp256r1`) ECDH (`ECDH.Create(ECCurve.NamedCurves.nistP256)` in .NET, `SubtleCrypto.deriveBits` in browser).
- **KDF**: HKDF-SHA-256, with salt `SHA256(pairingId)` and JSON-encoded context `['MindEdge pairing key','1.0',deviceEndpointId,clientEndpointId]`.
- **Payload Encryption**: AES-256-GCM (12-byte random IV, 16-byte authentication tag).
- **Authenticated Additional Data (AAD)**: Deterministic JSON array `['1.0',message_id,sender_endpoint_id,recipient_endpoint_id,message_type_class,created_at,expires_at]`; auditors must compare exact encoding in both runtimes.
- **Secret Storage**: Windows DPAPI for the current user on Windows; session memory on PWA (no browser disk persistence).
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
   - Does the relay or connector verify a WebAuthn signature bound to the approval? The current PWA only calls `navigator.credentials.create` and sends an unsigned `step_up_method` label; this is an open high-severity finding.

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
| SEC-02 | Rate Limiting | Medium | Fixed-window in-memory limiter vulnerable to proxy spoofing and service restarts. | Remediated in local MVP; external review pending | PostgreSQL-backed proxy-aware quotas, metadata-only audit events, control-action auditing, and best-effort operator alerts are implemented and tested. |
| SEC-03 | Recovery Key | Medium | User-held recovery-key lifecycle and vault authorization require independent review. | Implemented (Issue #4) | Review checksum format, in-memory PWA handling, encrypted enrollment, DPAPI storage, vault authorization, and loss semantics. |
| SEC-04 | Independent Audit Sign-off | External | Formal assessment by certified third-party firm. | Open (External Dependency) | Audit brief prepared; requires contractual engagement by founder. |
| SEC-05 | WebAuthn approval binding | High | PWA currently creates a local WebAuthn credential but the approval sent to the connector is not cryptographically bound to its signature. | Open | Add server-verified assertion/challenge and bind the result to action, account, target, and expiry before relying on high-risk remote controls. |
| SEC-06 | Envelope message ID authentication | High | The initial AAD omitted `message_id`, allowing a relay to relabel a ciphertext envelope. | Remediated in local MVP; external review pending | Bind message ID in TypeScript and .NET AAD; regression tests and cross-runtime E2E pass. Existing pre-fix envelopes are incompatible. |

---

# Ringkasan Audit Keamanan Independen dan Paket Verifikasi — Bahasa Indonesia

Dokumen ini mempersiapkan MindEdge untuk audit kriptografi dan keamanan aplikasi oleh pihak ketiga yang independen (Issue #1). Tabel temuan bahasa Inggris mencerminkan status saat pertama ditulis; periksa issue dan commit terkini sebelum menganggap statusnya mutakhir.

## 1. Ikhtisar sistem dan arsitektur kriptografi

MindEdge menerapkan protokol terenkripsi ujung ke ujung di tiga lingkungan runtime:

1. **Klien PWA (Web Crypto API):** Antarmuka React yang mendahulukan seluler dan berjalan dalam sandbox browser. Materi pairing, kunci AES turunan, dan isi yang didekripsi hanya berada di RAM.
2. **Server relay (Node.js/HTTP/TypeScript):** Perantara pesan yang tidak membaca konten dan titik pertemuan endpoint. Relay menangani perutean envelope buram, pembatasan permintaan, dan autentikasi token yang disimpan sebagai hash. Relay tidak memiliki akses ke laporan plaintext atau kunci.
3. **Connector Windows (.NET 10 System.Security.Cryptography):** Menjalankan agent lokal, menegakkan batas direktori, menyaring rahasia, mengendalikan siklus hidup proses, dan melindungi rahasia endpoint melalui Windows DPAPI.

### Primitif kriptografi

- **Pertukaran kunci:** ECDH NIST P-256 (`secp256r1`), melalui `ECDH.Create(ECCurve.NamedCurves.nistP256)` di .NET dan `SubtleCrypto.deriveBits` di browser.
- **KDF:** HKDF dengan SHA-256 dan salt 32 byte; konteks turunan pairing harus diverifikasi terhadap implementasi aktual sebelum audit.
- **Enkripsi payload:** AES-256-GCM, IV acak 12 byte, dan tag autentikasi 16 byte.
- **Additional Authenticated Data (AAD):** Array JSON deterministik `['1.0',message_id,sender_endpoint_id,recipient_endpoint_id,message_type_class,created_at,expires_at]`. Auditor perlu mencocokkan encoding persis di kedua runtime.
- **Penyimpanan rahasia:** Windows DPAPI pada Windows; memori sesi pada PWA tanpa penyimpanan disk browser.
- **Penyimpanan token:** Digest SHA-256 bearer token disimpan di relay; autentikasi memakai perbandingan yang aman terhadap waktu.

## 2. Fokus tinjauan dan pertanyaan audit

Auditor diminta memeriksa secara khusus:

1. **Pertukaran kunci dan pencegahan replay:** Apakah QR sekali pakai rentan terhadap race condition atau penyisipan pihak ketiga? Apakah HKDF memisahkan domain antar versi? Apakah pasangan kunci ECDH sementara dimusnahkan setelah penurunan kunci?
2. **Enkripsi terautentikasi dan integritas transport:** Apakah kanonisasi AAD mencegah perubahan metadata atau downgrade? Apakah IV unik setelah restart dan saat ledakan perintah? Bisakah replay ciphertext menguras sumber daya atau memicu race condition?
3. **Otorisasi tambahan dan WebAuthn:** Apakah perintah berisiko tinggi (`start`, `resume`, `pause`, `stop`, `force_stop`) benar-benar dibatasi oleh verifikasi pengguna? Apakah connector memvalidasi umur keputusan maksimal lima menit serta target akun/tindakan? Audit juga harus memeriksa apakah bukti WebAuthn diverifikasi secara kriptografis oleh pihak penerima.
4. **Pemulihan akun dan pencabutan endpoint:** Apakah kenaikan `security_version` membatalkan semua sesi dan bearer token endpoint? Bisakah endpoint yang dicabut memakai state cache untuk menjalankan perintah atau mendekripsi pesan baru?
5. **Batas lokal dan penyaringan rahasia:** Apakah `ProjectPathPolicy` tahan terhadap symlink, junction, dan alternate data stream NTFS? Apakah `SecretRedactor` menemukan kredensial berentropi tinggi, bearer token, dan private key sebelum laporan dibuat?

## 3. Bukti tes otomatis

- `npm test`: Perutean envelope relay, penanganan payload buram, pembatalan sesi akun, dan penolakan replay.
- `npm run test:dotnet`: Validasi kontrak lintas runtime dengan fixture yang sama.
- `npm run test:connector -- --no-restore`: Batas Connector Windows, termasuk traversal NTFS, DPAPI, penyaringan rahasia, cakupan tindakan, dan penolakan skrip shell.
- `npm run test:e2e`: Pairing lintas runtime, enkripsi/dekripsi AES-256-GCM, instruksi idempoten, dan berhenti darurat.

## 4. Temuan dan pelacakan perbaikan

| ID | Komponen | Tingkat | Uraian | Status saat brief dibuat | Perbaikan/verifikasi |
|---|---|---|---|---|---|
| SEC-01 | Penyimpanan relay | Tinggi | JSON pengembangan tidak menyediakan isolasi transaksi serentak. | Dalam pengerjaan (Issue #2) | Migrasi PostgreSQL, transaksi ACID, dan runner migrasi. |
| SEC-02 | Pembatasan permintaan | Sedang | Limiter dalam memori rentan spoofing proxy dan restart layanan. | Diperbaiki pada MVP lokal; menunggu audit luar | Kuota PostgreSQL sadar proxy, audit tanpa konten sensitif, audit tindakan kontrol, dan peringatan operator best-effort sudah diterapkan serta diuji. |
| SEC-03 | Kunci pemulihan | Sedang | Siklus hidup kunci pemulihan milik pengguna dan otorisasi vault memerlukan peninjauan independen. | Diimplementasikan (Issue #4) | Tinjau format checksum, penanganan PWA di memori, enrollment terenkripsi, penyimpanan DPAPI, otorisasi vault, dan konsekuensi kehilangan. |
| SEC-04 | Persetujuan audit independen | Eksternal | Penilaian resmi oleh pihak ketiga bersertifikasi. | Terbuka | Brief siap; kontrak audit memerlukan keterlibatan pendiri. |
| SEC-05 | Pengikatan persetujuan WebAuthn | Tinggi | PWA membuat kredensial WebAuthn lokal, tetapi persetujuan ke connector belum diikat secara kriptografis pada tanda tangannya. | Terbuka | Verifikasi assertion/challenge di server dan ikat hasilnya pada tindakan, akun, target, serta kedaluwarsa sebelum kontrol jarak jauh berisiko tinggi dianggap aman. |
| SEC-06 | Autentikasi ID envelope | Tinggi | AAD awal tidak memuat `message_id`, sehingga relay dapat mengganti label ID ciphertext. | Diperbaiki pada MVP lokal; menunggu audit luar | Ikat ID pesan pada AAD TypeScript/.NET; tes regresi dan E2E lintas runtime lulus. Envelope lama tidak kompatibel. |

---

## Addendum 2026-12-03: client memory vault

Added after this brief was written and in scope for review: `packages/memory/src/vault.ts` and `apps/pwa/src/data/memory-store.ts`. PBKDF2-SHA-256 (600,000 iterations, 16-byte random salt), AES-256-GCM with a random 12-byte IV per save, additional data binding account and revision. The derived key is non-extractable and held in memory only. Questions: passphrase strength policy, offline guessing of a copied vault, rollback to an older complete vault (not detected), script injection while unlocked, and secret-filter bypass.

**Tambahan (Bahasa Indonesia):** brankas memori di klien kini termasuk cakupan tinjauan. Perhatikan kekuatan frasa sandi, tebakan luring pada salinan brankas, pengembalian ke brankas lama (tidak terdeteksi), injeksi skrip saat terbuka, dan celah filter rahasia.
