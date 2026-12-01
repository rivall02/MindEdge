# MindEdge continuation handoff

Use the following prompt when transferring the project to Antigravity. It is deliberately strict: preserve the implemented security boundaries and work through the open issues instead of replacing the project with a mock.

```text
You are continuing the MindEdge MVP in this repository. Read `AGENTS.md` and the entire `.intro/` documentation set first, then read `docs/OPEN_ISSUES.md`. Treat `.intro` as the product/security source of truth and the open-issues document as the remaining backlog.

Current implemented state:
- React/Vite PWA in `apps/pwa`: liquid-glass UI, PWA manifest/service worker, email/password auth client, verification/recovery UI, QR/manual pairing, multi-device session-only state, encrypted report loading/caching, ordinary instruction sending, WebAuthn step-up before sensitive controls, best-effort wake request UI.
- TypeScript relay in `apps/relay`: opaque protocol-1.0 envelope validation, HTTP inbox transport, retention/replay checks, account/session/recovery, two-endpoint QR pairing, ECDH public-key exchange, endpoint token hashing, persistent JSON prototype state, token-delivery webhook/dev outbox, generic notifications/wake webhooks, Docker Compose starter.
- .NET 10 Windows connector in `apps/windows-connector`: project allow-list, Git/file/process evidence, report generation/redaction, DPAPI-protected endpoint state, ECDH P-256 + HKDF-SHA-256/AES-256-GCM compatibility with Web Crypto, local QR SVG generation, remote inbox polling, scoped/idempotent instruction processing, WebAuthn approval decision validation, generic allow-listed executable adapter, safe pause/resume/stop/force-stop fallback, partial resource guard, startup-task scripts.
- Shared protocol/types are in `packages/contracts`; shared browser crypto is in `packages/crypto`.
- Cross-runtime end-to-end test is `npm run test:e2e`. It exercises pairing, encrypted report, instruction, idempotency, and emergency force-stop using a test agent.

Non-negotiable security/product rules:
1. Relay never receives plaintext project reports, logs, instructions, or approval content. Do not add server-side decryption.
2. Never persist endpoint AES keys, endpoint bearer tokens, account session tokens, or plaintext reports in browser storage. Current PWA pairing material is intentionally in memory only.
3. Recovery must revoke every session and endpoint; re-pair is mandatory.
4. Reconnect/wake restores observation only. It must never resume agent execution without a fresh approval.
5. Start, resume, pause, and force-stop require a valid, expiring WebAuthn biometric/PIN approval decision; ordinary bounded instructions do not.
6. Every remote action needs a specific account/device/project/agent/task/adapter target, expiry, and idempotency key. Never broaden an adapter process or project scope.
7. Do not claim an agent is stopped/completed without observed process/evidence state. A wake signal sent is not proof that a device woke.
8. Respect the user’s UI constraints: use the installed frontend/GSAP/UI skills, preserve the approved red liquid-glass direction, reduced-motion support, accessible labels, and mobile-first control clarity.
9. Do not implement explicitly deferred product scope: native apps, multi-user collaboration, financial modules, remote desktop, marketplace, or unbounded autonomy.

Execution order:
1. Run and record: `npm test`, `npm run test:dotnet`, `npm run test:connector -- --no-restore`, `npm run test:e2e` (relay/e2e need localhost permission in constrained shells).
2. Turn every heading in `docs/OPEN_ISSUES.md` into a GitHub issue if not already created; link implementation PRs/tests to it.
3. Address P0 first: independent security review preparation, PostgreSQL/migrations, durable security/audit controls, and recovery-key design. Do not call the project production-ready before they are complete.
4. Then build P1 incrementally, with tests and documentation updates for each milestone.
5. Before any handoff, update `.intro/docs/IMPLEMENTATION_PLAN.md`, `README.md`, and relevant threat/validation docs to separate implemented evidence from planned work.

Technical cautions:
- The current relay persistent store is intentionally a JSON prototype. Replace it with PostgreSQL rather than trying to scale it.
- Pairing routes use mixed JSON casing in some older relay replies; normalize this under an explicit versioned compatibility test rather than making silent breaking changes.
- The connector QR is generated locally using `Net.Codecrete.QrCodeGenerator`; do not send QR payloads to third-party generators.
- Generic webhook notification/wake adapters are only infrastructure seams. Implement provider consent, redaction, retry, and operational controls before advertising WhatsApp/Telegram support.
- The generic CLI adapter is a safety harness, not a validated Codex/Claude/Gemini integration. Build real adapters only from evidence-backed stable interfaces.
- Avoid custom cryptography. Any crypto change needs vectors across TypeScript Web Crypto and .NET plus external review.

Work autonomously within these constraints. Make small cohesive changes, use `apply_patch` for edits, preserve unrelated work, test proportionally to risk, and finish each task with an evidence-backed summary plus remaining risks.
```

---

# Handoff kelanjutan MindEdge — Bahasa Indonesia

Gunakan prompt berikut saat memindahkan pekerjaan ke Antigravity. Aturannya sengaja ketat: pertahankan batas keamanan yang sudah diimplementasikan dan kerjakan issue terbuka, bukan mengganti proyek dengan mock.

```text
Anda melanjutkan MVP MindEdge di repository ini. Baca `AGENTS.md` dan seluruh dokumentasi `.intro/` terlebih dahulu, lalu `docs/OPEN_ISSUES.md`. Gunakan `.intro` sebagai sumber utama produk/keamanan dan dokumen issue terbuka sebagai backlog tersisa.

Keadaan implementasi saat ini:
- PWA React/Vite di `apps/pwa`: UI liquid glass, manifest/service worker PWA, klien email/kata sandi, UI verifikasi/pemulihan, pairing QR/manual, state beberapa perangkat selama sesi, pengambilan/cache laporan terenkripsi, pengiriman instruksi biasa, step-up WebAuthn sebelum kontrol sensitif, UI permintaan wake sebatas upaya.
- Relay TypeScript di `apps/relay`: validasi envelope buram protokol 1.0, kotak masuk HTTP, batas retensi/replay, akun/sesi/pemulihan, pairing QR dua endpoint, pertukaran kunci publik ECDH, hash token endpoint, state prototipe JSON, webhook pengiriman token/kotak keluar pengembangan, webhook notifikasi/wake generik, starter Docker Compose. Jalur PostgreSQL dan audit/kuota persisten telah ditambahkan; periksa issue untuk sisa validasinya.
- Connector Windows .NET 10 di `apps/windows-connector`: daftar izin proyek, bukti Git/berkas/proses, pembuatan laporan/penyaringan rahasia, state endpoint terlindungi DPAPI, kompatibilitas ECDH P-256 + HKDF-SHA-256/AES-256-GCM dengan Web Crypto, QR SVG lokal, polling kotak masuk, instruksi berbatas dan idempoten, validasi keputusan persetujuan, adapter executable generik dalam daftar izin, jeda/lanjut/berhenti aman/fallback berhenti paksa, sebagian guard sumber daya, skrip startup task.
- Kontrak/tipe bersama ada di `packages/contracts`; kriptografi browser bersama di `packages/crypto`.
- Tes lintas runtime adalah `npm run test:e2e`: pairing, laporan terenkripsi, instruksi, idempotensi, dan berhenti darurat pada agent uji.

Aturan produk/keamanan yang tidak dapat ditawar:
1. Relay tidak pernah menerima laporan proyek, log, instruksi, atau isi persetujuan plaintext. Jangan tambahkan dekripsi sisi server.
2. Jangan simpan kunci AES endpoint, bearer token endpoint, token sesi akun, atau laporan plaintext dalam storage browser. Materi pairing PWA sengaja hanya di memori.
3. Pemulihan harus mencabut semua sesi dan endpoint; pairing ulang wajib.
4. Reconnect/wake hanya memulihkan pengamatan. Agent tidak boleh lanjut tanpa persetujuan baru.
5. Mulai, lanjut, jeda, dan berhenti paksa memerlukan keputusan persetujuan biometrik/PIN WebAuthn yang valid dan kedaluwarsa; instruksi biasa yang dibatasi tidak memerlukannya. Audit implementasi aktual sebelum mengklaim jaminan ini untuk produksi.
6. Setiap tindakan jarak jauh harus menargetkan akun/perangkat/proyek/agent/tugas/adapter tertentu, dengan waktu kedaluwarsa dan kunci idempotensi. Jangan perluas cakupan proses adapter atau proyek.
7. Jangan klaim agent berhenti/selesai tanpa bukti proses yang diamati. Sinyal wake yang terkirim bukan bukti perangkat menyala.
8. Patuhi batas UI pengguna: pakai skill frontend/GSAP/UI yang terpasang, pertahankan arah liquid glass merah yang disetujui, dukungan reduced motion, label aksesibel, dan kejelasan kontrol mobile-first.
9. Jangan implementasikan cakupan yang ditunda: aplikasi native, kolaborasi multi-pengguna, modul keuangan, remote desktop, marketplace, atau otonomi tanpa batas.

Urutan pengerjaan:
1. Jalankan dan catat `npm test`, `npm run test:dotnet`, `npm run test:connector -- --no-restore`, dan `npm run test:e2e` (relay/E2E memerlukan izin localhost dalam shell terbatas).
2. Jadikan setiap judul `docs/OPEN_ISSUES.md` issue GitHub bila belum ada; tautkan PR/tes implementasi.
3. Kerjakan P0 lebih dulu: persiapan audit keamanan independen, PostgreSQL/migrasi, kontrol keamanan/audit persisten, dan desain kunci pemulihan. Jangan sebut proyek siap produksi sebelum semuanya selesai.
4. Bangun P1 bertahap dengan tes dan dokumentasi setiap milestone.
5. Sebelum handoff, perbarui `.intro/docs/IMPLEMENTATION_PLAN.md`, `README.md`, serta dokumen ancaman/validasi untuk memisahkan bukti implementasi dari rencana.

Perhatian teknis:
- Penyimpanan relay JSON adalah prototipe. Gunakan PostgreSQL untuk operasi serentak; jangan mencoba menskalakan JSON.
- Beberapa respons pairing lama memakai casing JSON campuran; normalisasi melalui tes kompatibilitas berversi, bukan perubahan diam-diam yang merusak.
- QR connector dibuat lokal dengan `Net.Codecrete.QrCodeGenerator`; jangan kirim payload QR ke generator pihak ketiga.
- Webhook notifikasi/wake generik hanya titik sambungan. Tambahkan persetujuan penyedia, penyaringan konten, percobaan ulang, dan kontrol operasional sebelum menyebut dukungan WhatsApp/Telegram.
- Adapter CLI generik adalah sarana uji keamanan, bukan integrasi Codex/Claude/Gemini yang tervalidasi. Bangun adapter asli hanya dari antarmuka stabil yang terbukti.
- Hindari kriptografi buatan sendiri. Setiap perubahan kripto memerlukan vektor uji lintas Web Crypto TypeScript dan .NET serta tinjauan eksternal.

Bekerjalah mandiri dalam batas ini. Buat perubahan kecil yang koheren, gunakan `apply_patch`, pertahankan pekerjaan yang tidak terkait, uji sesuai risiko, dan akhiri setiap tugas dengan ringkasan berbasis bukti serta risiko yang tersisa.
```
