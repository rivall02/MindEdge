# MVP Threat Model

## Scope

This threat model covers the personal-account MVP: PWA (TypeScript/React), managed/self-hosted relay (Node.js/TypeScript), Windows connector (.NET 10), projects, agent adapters, end-to-end encrypted reports, pairing, recovery, and remote controls.

## Cryptographic & Protocol Baseline (Implemented)

1. **Pairing & Key Agreement**:
   - Curve: NIST P-256 (`secp256r1`) ECDH.
   - Key Derivation: HKDF-SHA-256 with salt `SHA256(pairingId)` and JSON-encoded context `['MindEdge pairing key','1.0',deviceEndpointId,clientEndpointId]`.
   - Output: 256-bit symmetric AES-GCM key (`aes-256-gcm`).
   - Pairing Lifespan: 5-minute expiry on pairing challenge; one-time claim by PWA; confirmation command on Windows connector; replay attempts rejected. The Windows confirmation currently does not display or compare a client fingerprint, so interception before the intended PWA claims the QR remains a risk.
   - Endpoint Authentication: Bearer tokens hashed with SHA-256 before relay storage; raw bearer tokens never persisted on relay.

2. **Authenticated Encryption (E2EE)**:
   - Algorithm: AES-256-GCM (12-byte IV/nonce, 16-byte authentication tag).
   - Additional Authenticated Data (AAD): Canonical JSON array of `['1.0', message_id, sender_endpoint_id, recipient_endpoint_id, message_type_class, created_at, expires_at]`. Altering these routing fields invalidates the auth tag.
   - Relay Access: Relay only validates envelope structure and routes opaque ciphertext; relay possesses no decryption keys and cannot read plaintext.

3. **Secret Storage & Memory Lifetime**:
   - Windows Connector: Endpoint trust and derived symmetric keys are protected via current-user Windows DPAPI in user-scoped local app data. Plaintext secrets are never stored in registry or unencrypted files.
   - PWA (Browser): Endpoint credentials, derived AES keys, and decrypted reports are strictly held in memory during the active session. They are never written to `localStorage`, `sessionStorage`, or IndexedDB.

4. **WebAuthn Step-up & Action Authorization**:
   - High-risk actions currently trigger a local WebAuthn user-verification ceremony in the PWA, but the resulting approval is not bound to a server-verified WebAuthn signature. This is an open security gap (SEC-05); high-risk remote control is experimental.
   - Approval decisions are scoped to a specific `account_id`, `action`, target device, and 5-minute expiry.
   - Ordinary instructions are bounded, target-specific, and protected with an idempotency key.

5. **Revocation & Recovery**:
   - Account recovery via email/link increments the account's `security_version`.
   - All active sessions and paired endpoint bearer tokens under that account are immediately revoked.
   - Re-pairing via physical QR code is mandatory following recovery.
   - Reconnect or wake events only restore observation status; agents never resume automatically.

## Protected assets

- Account and device identity.
- Encryption and recovery keys.
- Project source and metadata.
- Agent instructions, reports, logs, and evidence.
- Provider credentials and local secrets.
- Device control capabilities.
- Approval decisions and audit records.

## Adversaries

- Remote account attacker.
- Malicious or compromised relay operator.
- Network attacker.
- Malicious project content or prompt injection.
- Compromised AI provider/agent/plugin.
- Local unprivileged malware.
- Malicious self-hosted configuration.
- User mistake or lost device.

## Primary threats and mitigations

| Threat | Impact | Required mitigation |
|---|---|---|
| Credential stuffing/account takeover | Remote device control | Verified email, strong password hashing (scrypt / Argon2id), rate limits, session revocation, anomaly alerts |
| Stolen mobile session | Unauthorized instructions | In-memory key material, session expiry, revocation on security version bump, step-up biometric/PIN approval |
| QR interception/replay | Rogue client pairing | Short-lived one-time QR (5m), Windows confirmation command, replay rejection; claimant fingerprint comparison is still required |
| Relay compromise | Data disclosure or message tampering | End-to-end encryption (AES-256-GCM), authenticated messages with AAD routing, metadata minimization, no server decryption capability |
| Command replay | Duplicate execution | Nonce/sequence, expiry (15m), idempotency ledger on connector |
| Prompt injection from project/log | Unsafe agent action | Treat content as untrusted, deterministic policy outside model, scoped tools, allow-listed folders |
| Secret leakage in logs | Credential compromise | Local redaction (API keys, tokens, auth headers), allow-list, sensitivity filters, no relay plaintext |
| Wrong device/project targeting | Unintended changes | Canonical identities, visible target context, reject ambiguity |
| Malicious adapter/plugin | Privilege escalation | Signed/integrity-verified packages, capability sandbox, review and revocation, allow-listed executables |
| Connector privilege abuse | Host compromise | Per-user limited scheduled-task packaging is available but unverified in a signed release; narrow folder/process scope, no arbitrary shell execution |
| Force-stop corruption | Incomplete/locked work | Safe stop first, degraded label, state inspection, recovery guidance |
| Recovery-email compromise | Account takeover | Time-limited recovery, revoke all endpoints, security notifications |
| Lost recovery key | Permanent history loss | Clear onboarding, user-held backup verification, honest irrecoverability |
| Denial of service | Loss of monitoring/control | Backoff, queues, quotas, health visibility, self-host option |
| Malicious update | Supply-chain compromise | Signed releases, integrity verification, rollback, reproducible build goals |

## Security invariants

- Relay cannot decrypt project reports or instructions.
- Model output cannot grant permission.
- Reconnect cannot resume execution without approval.
- Unapproved folders and processes remain inaccessible.
- Every remote command has an unambiguous target and expiry.
- Emergency Stop reports observed outcome, not request submission.
- Account recovery revokes all existing sessions and devices.
- Secrets are redacted before leaving Windows.

## Abuse cases tested and regression-verified

- [x] Reuse an expired or previously claimed QR code (rejected by pairing state machine).
- [x] Replay a previously executed command (rejected by command ledger).
- [x] Modify ciphertext or routing metadata in transit (rejected by AES-GCM tag verification).
- [x] Send instruction without valid target or beyond expiry (rejected by validator).
- [x] Unapproved folder escape via traversal or symlink (rejected by `ProjectPathPolicy`).
- [x] Force-stop without a matching approval-decision envelope is rejected by `RemoteCommandProcessor`; cryptographic WebAuthn proof is not yet verified (SEC-05).
- [x] Account recovery revokes all existing paired endpoints and active sessions (verified by account & relay test suite).
- [x] Impersonate another sender endpoint on relay (rejected by endpoint authenticator).

## Residual risks & audit requirements

- Endpoint compromise can expose plaintext available on that endpoint.
- Hardware/OS-level side-channel attacks on DPAPI or Web Crypto.
- Force-stop cannot guarantee application-level consistency of external agent files.
- Wake support varies by hardware and network (wake signal sent != device awake).
- Metadata (endpoint IDs, message sizes, timestamps) remains observable to the relay network operator.
- Independent third-party cryptographic and penetration review must be commissioned prior to production release.
- SEC-05: WebAuthn proof is not cryptographically bound to the approval envelope or verified by the relay/connector.
- SEC-06: `pair-confirm` does not show a claimant fingerprint for comparison with the PWA. A stolen one-time QR could be claimed before the intended client and then confirmed by an unsuspecting user.
- Local endpoint disable and account recovery close matching realtime sockets and revoke HTTP credentials. Realtime closure has relay integration coverage; independently review races with concurrent upgrades and multiple relay instances.

## Review gates

Before public release, conduct dependency review, secret scanning, abuse testing, update-channel review, and an independent security assessment appropriate to project maturity.

---

# Model Ancaman MVP — Bahasa Indonesia

## Cakupan

Model ini mencakup MVP akun pribadi: PWA TypeScript/React, relay terkelola/mandiri Node.js/TypeScript, Connector Windows .NET 10, proyek, adapter agent, laporan terenkripsi ujung ke ujung, pairing, pemulihan, dan kendali jarak jauh.

## Dasar kriptografi dan protokol yang diimplementasikan

1. **Pairing dan pertukaran kunci:** ECDH NIST P-256 (`secp256r1`); HKDF-SHA-256 dengan salt `SHA256(pairingId)` dan konteks JSON `['MindEdge pairing key','1.0',deviceEndpointId,clientEndpointId]`; menghasilkan kunci AES-GCM 256-bit. Pairing berlaku lima menit, diklaim sekali oleh PWA, dikonfirmasi melalui perintah Connector Windows, dan replay ditolak. Konfirmasi Windows belum menampilkan atau membandingkan fingerprint klien yang mengklaim QR, sehingga penyadapan sebelum PWA yang benar mengklaimnya masih berisiko. Bearer token endpoint disimpan sebagai hash SHA-256 di relay.
2. **Enkripsi terautentikasi:** AES-256-GCM memakai IV/nonce 12 byte dan tag 16 byte. AAD adalah array JSON kanonis `['1.0', message_id, sender_endpoint_id, recipient_endpoint_id, message_type_class, created_at, expires_at]`; perubahan field ini menggagalkan verifikasi tag. Relay memvalidasi struktur dan meneruskan ciphertext tanpa kunci dekripsi.
3. **Penyimpanan rahasia:** Connector melindungi kepercayaan endpoint dan kunci simetris turunan dengan Windows DPAPI untuk pengguna saat ini. PWA menahan kredensial endpoint, kunci AES, dan laporan yang didekripsi hanya selama sesi di memori, tanpa `localStorage`, `sessionStorage`, atau IndexedDB.
4. **WebAuthn dan otorisasi tindakan:** Tindakan berisiko tinggi saat ini memicu verifikasi pengguna WebAuthn lokal, tetapi keputusan persetujuan belum diikat ke tanda tangan WebAuthn yang diverifikasi server. Ini celah keamanan terbuka SEC-05; kendali jarak jauh berisiko tinggi masih eksperimental. Keputusan persetujuan memuat akun, tindakan, target, serta kedaluwarsa lima menit. Instruksi biasa dibatasi pada target dan kunci idempotensi.
5. **Pencabutan dan pemulihan:** Pemulihan email menaikkan `security_version`, mencabut sesi serta bearer token endpoint yang terkait, dan mewajibkan pairing ulang lewat QR. Reconnect/wake hanya mengembalikan pengamatan, tidak melanjutkan agent otomatis.

## Aset terlindungi

Identitas akun/perangkat; kunci enkripsi/pemulihan; source dan metadata proyek; instruksi, laporan, log, serta bukti agent; kredensial penyedia dan rahasia lokal; kemampuan kendali perangkat; keputusan persetujuan dan catatan audit.

## Pihak yang dapat menyerang

Penyerang akun jarak jauh, operator relay jahat/disusupi, penyerang jaringan, konten proyek atau prompt injection berbahaya, penyedia/agent/plugin AI disusupi, malware lokal tanpa hak istimewa, konfigurasi self-hosted berbahaya, serta kesalahan pengguna atau perangkat hilang.

## Ancaman utama dan mitigasi

| Ancaman | Dampak | Mitigasi wajib |
|---|---|---|
| Credential stuffing/pengambilalihan akun | Kendali perangkat jarak jauh | Email terverifikasi, hash kata sandi kuat, rate limit, pencabutan sesi, peringatan anomali |
| Sesi mobile dicuri | Instruksi tanpa izin | Kunci hanya di memori, sesi kedaluwarsa, pencabutan saat versi keamanan naik, persetujuan biometrik/PIN yang diverifikasi |
| QR disadap/diulang | Pairing klien jahat | QR sekali pakai lima menit, perintah konfirmasi Windows, tolak replay; perbandingan fingerprint pengklaim masih diperlukan |
| Relay disusupi | Data bocor atau pesan diubah | Enkripsi ujung ke ujung AES-256-GCM, AAD, minimisasi metadata, tanpa dekripsi server |
| Perintah diulang | Eksekusi ganda | Nonce/urutan, kedaluwarsa singkat, ledger idempotensi connector |
| Prompt injection dalam proyek/log | Tindakan agent tidak aman | Konten tidak tepercaya, kebijakan deterministik di luar model, alat dan folder berbatas izin |
| Rahasia bocor dalam log | Kredensial disusupi | Penyaringan lokal API key/token/header, daftar izin, filter sensitivitas, tanpa plaintext relay |
| Salah target perangkat/proyek | Perubahan tidak diinginkan | Identitas kanonis, konteks target terlihat, tolak ambiguitas |
| Adapter/plugin jahat | Eskalasi izin | Paket bertanda tangan/berintegritas, sandbox kemampuan, tinjauan, pencabutan, executable dalam daftar izin |
| Penyalahgunaan izin connector | Host disusupi | Paket Scheduled Task per pengguna dengan izin terbatas tersedia tetapi belum diuji sebagai rilis bertanda tangan; folder/proses sempit, tanpa shell arbitrer |
| Berhenti paksa merusak state | Pekerjaan tidak lengkap/terkunci | Upayakan berhenti aman, label degradasi, inspeksi state, panduan pemulihan |
| Email pemulihan disusupi | Akun diambil alih | Pemulihan terbatas waktu, cabut semua endpoint, notifikasi keamanan |
| Kunci pemulihan hilang | Riwayat hilang permanen | Onboarding jelas, verifikasi cadangan milik pengguna, akibat tidak dapat dipulihkan dijelaskan jujur |
| Denial of service | Pemantauan/kendali hilang | Backoff, antrean, kuota, kesehatan layanan, opsi self-hosted |
| Pembaruan jahat | Rantai pasok disusupi | Rilis bertanda tangan, pemeriksaan integritas, rollback, target build dapat direproduksi |

## Invariant keamanan

- Relay tidak dapat mendekripsi laporan proyek atau instruksi.
- Output model tidak dapat memberikan izin.
- Reconnect tidak dapat melanjutkan eksekusi tanpa persetujuan.
- Folder dan proses yang tidak disetujui tetap tidak dapat diakses.
- Setiap perintah jarak jauh memiliki target dan kedaluwarsa jelas.
- Emergency Stop melaporkan hasil yang diamati, bukan sekadar permintaan.
- Pemulihan akun mencabut sesi dan perangkat lama.
- Rahasia disaring sebelum meninggalkan Windows.

## Kasus penyalahgunaan yang diuji

- [x] QR kedaluwarsa atau telah diklaim ulang ditolak state machine.
- [x] Perintah yang sudah dieksekusi ditolak ledger.
- [x] Ciphertext atau metadata yang diubah ditolak tag AES-GCM.
- [x] Instruksi tanpa target valid atau melewati masa berlaku ditolak validator.
- [x] Keluar dari folder terizin lewat traversal/symlink ditolak `ProjectPathPolicy`.
- [x] Berhenti paksa tanpa envelope persetujuan yang cocok ditolak `RemoteCommandProcessor`; bukti WebAuthn kriptografis belum diverifikasi (SEC-05).
- [x] Pemulihan akun mencabut endpoint dan sesi lama menurut tes akun/relay.
- [x] Penyamaran endpoint pengirim ditolak autentikator relay.

## Risiko tersisa dan kebutuhan audit

Endpoint yang disusupi dapat membuka plaintext yang tersedia di sana; serangan side-channel OS/perangkat keras terhadap DPAPI/Web Crypto; berhenti paksa tidak menjamin konsistensi berkas agent; dukungan wake bervariasi; metadata endpoint, ukuran, dan waktu masih terlihat operator relay. SEC-05 (bukti WebAuthn belum diverifikasi secara kriptografis) dan SEC-06 (fingerprint pengklaim QR belum dibandingkan saat `pair-confirm`) belum diperbaiki. Pencabutan lokal dan pemulihan akun menutup socket realtime yang cocok serta kredensial HTTP; kasus race saat upgrade bersamaan dan banyak instans relay masih perlu audit independen. Audit kriptografi dan penetration test pihak ketiga diperlukan sebelum rilis produksi.

## Gerbang tinjauan

Sebelum rilis publik, lakukan tinjauan dependensi, pemindaian rahasia, tes penyalahgunaan, tinjauan kanal pembaruan, dan penilaian keamanan independen sesuai kematangan proyek.

