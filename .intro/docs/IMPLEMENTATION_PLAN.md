# Implementation Plan

## Status

This plan is implementation-ready sequencing, not authorization to start production development. Phase entry requires the validation gates and founder approval described below.

## Milestone 0 — Repository and governance foundation

- Initialize version control when approved.
- Add Apache-2.0 candidate license after final review.
- Add contribution, code-of-conduct, security, and support policies.
- Establish branch, review, release, and secret-handling rules.
- Add architecture decision record structure.

**Exit:** Governance and repository rules are approved.

## Milestone 1 — Shared contracts

- Define canonical schemas for identity, capabilities, task state, events, evidence, instructions, approvals, and encrypted envelopes.
- Add schema validation and compatibility tests.
- Define protocol versioning and migration rules.

**Progress:** Complete for protocol `1.0`. JSON Schema, TypeScript domain types, and shared valid/invalid fixtures are implemented in `packages/contracts`. Both Node and .NET 10 validate the same fixture corpus with matching results.

**Exit:** C# and TypeScript can validate the same fixtures.

## Milestone 2 — Read-only Windows Connector

- Device identity and local configuration.
- Project allow-list.
- Process and working-directory observation.
- Git/file/process evidence.
- Local report generation and redaction.
- No remote execution yet.

**Progress:** In progress. The .NET 10 connector implements the V-01 permission boundary, persistent device identity, atomically persisted allow-list, Git/file/process evidence, local canonical report generation, and secret redaction. Pairing private state and endpoint trust are Windows-DPAPI protected. The connector creates local one-time QR SVGs, performs ECDH P-256/HKDF-SHA-256 pairing with the PWA, encrypts reports using AES-256-GCM, polls the encrypted inbox, validates targeted expiring/idempotent commands, and enforces approval decisions for sensitive lifecycle actions. A generic local allow-listed executable adapter, safe pause/resume, force-stop fallback, and duration/RAM/battery guard exist. Installer/service packaging, verified real-agent adapters, CPU/network/thermal enforcement, signed updates, and independent security review remain open.

**Exit:** Approved project visible; unapproved scope inaccessible.

## Milestone 3 — Minimal relay and PWA status

- Account login and verified email.
- One-time QR pairing.
- End-to-end encrypted report exchange.
- Device/project list and status screen.
- Seven-day ciphertext retention.

**Progress:** In progress. The relay validates opaque protocol `1.0` envelopes, rejects replay/plaintext, enforces retention, authenticates hashed endpoint tokens, supports recipient-scoped HTTP transport, and persists prototype account/session/endpoint/ciphertext state atomically. PostgreSQL migrations provide durable accounts, hashed endpoint tokens, sessions, ciphertext, proxy-aware quotas, and an append-only metadata-only security audit. A best-effort operator webhook reports health, queue depth, expiry purge counts, and abuse categories without blocking encrypted traffic. The relay supports email/password registration, concrete Resend verification/recovery delivery with signed event webhooks and bounded idempotent retries, recovery revocation, one-time QR pairing, ECDH public-key enrollment, generic notification/wake webhooks, and a Docker Compose self-hosting starter. Shared Web Crypto/.NET AES-256-GCM encrypts and authenticates routing metadata. The PWA creates, exports, verifies, and imports a checksum-protected user-held recovery key without browser persistence. The connector receives it through the encrypted endpoint channel, stores it with Windows DPAPI, and sends a second per-report ciphertext to an account-scoped recovery vault. Account sessions can retrieve that ciphertext after endpoint revocation, but only the user-held key can decrypt it. WebSocket transport and operational deployment evidence remain open.

**Exit:** Mobile PWA displays a decrypted locally generated report while relay remains unable to read it.

## Milestone 4 — First adapter and instruction path

- Implement one representative adapter.
- Capability negotiation.
- Scoped ordinary instruction.
- Idempotency, expiry, and audit.
- Evidence-backed result update.

**Exit:** One instruction executes once against the correct approved project.

## Milestone 5 — Lifecycle and safety controls

- Remote start with biometric/PIN step-up.
- Safe pause/resume.
- Emergency Stop.
- Force-stop fallback.
- Resource profiles and safeguards.
- Reconnect/wake approval behavior.

**Exit:** Safety validation suite passes.

## Milestone 6 — Adapter expansion

- Validate and add provider API adapters.
- Validate Codex, Claude Code, and Gemini CLI adapters.
- Publish compatibility matrix and limitations.
- Add version-specific conformance tests.

**Exit:** Every advertised capability has verified evidence.

## Milestone 7 — Managed/self-hosted relay parity

- Package self-hosted relay.
- Add managed deployment operations.
- Run shared conformance suite.
- Add upgrade, migration, health, backup, and deletion procedures.

**Exit:** Both forms preserve the same security and product semantics.

## Milestone 8 — Pilot readiness

- Threat-model review and security testing.
- Accessibility and mobile usability testing.
- Performance, reliability, and incident runbooks.
- Recovery-key onboarding.
- Documentation and known limitations.

**Exit:** Controlled personal pilot is approved.

## Work explicitly deferred

- Native mobile apps.
- Multi-user/team collaboration.
- Finance and broader Personal modules.
- Full remote desktop.
- Large plugin marketplace.
- Unbounded autonomous execution.
- Microservice decomposition without evidence.

## Quality gates for every milestone

- Threat and privacy impact reviewed.
- Tests and evidence attached.
- Documentation updated.
- No secret leakage.
- Backward/forward compatibility considered.
- Rollback or recovery documented.
- Founder approval for scope changes.

## Completion definition

The MVP is complete only when a user can securely pair multiple Windows devices, remotely understand a selected project's evidence-backed state, send scoped instructions, start and stop supported agents, recover from failures, and use managed or self-hosted relay connectivity without exposing plaintext project reports to the relay.

---

# Rencana Implementasi — Bahasa Indonesia

## Status

Rencana ini mengurutkan implementasi tetapi pada saat ditulis tidak memberi izin otomatis untuk pengembangan produksi. Masuk setiap fase mengikuti gerbang validasi dan persetujuan pendiri. Lihat README repository serta issue untuk progres terbaru.

## Milestone 0 — Fondasi repository dan tata kelola

Inisialisasi version control setelah disetujui; tambah kandidat lisensi Apache-2.0 setelah tinjauan akhir; buat kebijakan kontribusi, kode etik, keamanan, dan dukungan; tetapkan aturan branch, review, rilis, serta rahasia; dan siapkan struktur ADR.

**Selesai ketika:** Aturan tata kelola dan repository disetujui.

## Milestone 1 — Kontrak bersama

Definisikan skema kanonis identitas, kemampuan, state tugas, peristiwa, bukti, instruksi, persetujuan, dan envelope terenkripsi. Tambahkan validasi, tes kompatibilitas, versi protokol, dan aturan migrasi.

**Progres yang tercatat:** Selesai untuk protokol `1.0`. JSON Schema, tipe domain TypeScript, serta fixture valid/tidak valid ada di `packages/contracts`; Node dan .NET 10 memvalidasi kumpulan fixture yang sama dengan hasil sepadan.

**Selesai ketika:** C# dan TypeScript memvalidasi fixture yang sama.

## Milestone 2 — Connector Windows baca saja

Identitas perangkat, konfigurasi lokal, daftar izin proyek, observasi proses/working directory, bukti Git/berkas/proses, laporan dan penyaringan rahasia lokal; belum ada eksekusi jarak jauh pada fase awal.

**Progres yang tercatat:** Connector .NET 10 menerapkan batas izin V-01, identitas dan daftar izin persisten, bukti Git/berkas/proses, laporan kanonis, redaksi rahasia, state DPAPI, QR lokal, pairing ECDH P-256/HKDF, laporan AES-256-GCM, polling terenkripsi, validasi perintah bertarget/idempoten/kedaluwarsa, serta pemeriksaan envelope persetujuan. Adapter executable generik, jeda/lanjut aman, fallback berhenti paksa, dan guard durasi/RAM/baterai tersedia. Installer, adapter agent asli, pengamanan CPU/jaringan/suhu, pembaruan bertanda tangan, dan audit independen masih terbuka.

**Selesai ketika:** Proyek disetujui terlihat dan cakupan yang tidak disetujui tidak dapat diakses.

## Milestone 3 — Relay minimal dan status PWA

Login dan email terverifikasi, pairing QR sekali pakai, pertukaran laporan terenkripsi ujung ke ujung, daftar/status perangkat-proyek, serta masa simpan ciphertext tujuh hari.

**Progres yang tercatat:** Relay memvalidasi envelope buram `1.0`, menolak replay/plaintext, membatasi retensi, mengautentikasi hash token endpoint, dan menyediakan kotak masuk HTTP. Migrasi PostgreSQL menyimpan akun, hash token endpoint, sesi, ciphertext, kuota sadar proxy, serta audit keamanan persisten tanpa konten sensitif. Webhook operator best-effort mengirim kesehatan, kedalaman antrean, jumlah data kedaluwarsa yang dibersihkan, dan kategori penyalahgunaan tanpa memblokir lalu lintas terenkripsi. Relay juga menyediakan akun, pengiriman verifikasi/pemulihan konkret melalui Resend dengan webhook event bertanda tangan dan percobaan ulang idempoten terbatas, pencabutan saat pemulihan, pairing, webhook generik, serta starter Compose. PWA membuat, mengekspor, memverifikasi, serta mengimpor kunci pemulihan milik pengguna dengan checksum tanpa menyimpannya di browser. Connector menerima kunci melalui kanal endpoint terenkripsi, menyimpannya dengan DPAPI Windows, lalu mengirim ciphertext kedua untuk setiap laporan ke vault pemulihan khusus akun. Sesi akun dapat mengambil ciphertext tersebut setelah endpoint dicabut, tetapi hanya kunci milik pengguna yang dapat mendekripsinya. WebSocket dan bukti deployment masih terbuka. Bukti WebAuthn belum terikat secara kriptografis pada keputusan (SEC-05).

**Selesai ketika:** PWA seluler menampilkan laporan lokal yang didekripsi sementara relay tidak dapat membacanya.

## Milestone 4 — Adapter pertama dan jalur instruksi

Satu adapter representatif; negosiasi kemampuan; instruksi biasa berbatas; idempotensi, kedaluwarsa, audit; dan pembaruan hasil berbasis bukti.

**Selesai ketika:** Satu instruksi berjalan sekali pada proyek yang benar dan disetujui.

## Milestone 5 — Kendali siklus hidup dan keselamatan

Mulai jarak jauh dengan step-up biometrik/PIN, jeda/lanjut aman, Emergency Stop, fallback paksa, profil/guard sumber daya, serta persetujuan reconnect/wake.

**Selesai ketika:** Suite validasi keselamatan lulus, termasuk bukti otorisasi yang terverifikasi.

## Milestone 6 — Perluasan adapter

Validasi/tambah adapter API penyedia dan Codex, Claude Code, Gemini CLI; publikasikan matriks kompatibilitas dan batasan; tes kepatuhan per versi.

**Selesai ketika:** Setiap kemampuan yang diumumkan memiliki bukti terverifikasi.

## Milestone 7 — Kesetaraan relay terkelola/mandiri

Kemas relay mandiri, operasi deployment terkelola, tes kepatuhan bersama, prosedur upgrade, migrasi, kesehatan, cadangan, dan penghapusan.

**Selesai ketika:** Kedua bentuk memiliki semantik keamanan dan produk yang sama.

## Milestone 8 — Kesiapan pilot

Tinjauan model ancaman/tes keamanan, aksesibilitas dan kegunaan seluler, kinerja/keandalan/runbook insiden, onboarding kunci pemulihan, dokumentasi dan batasan.

**Selesai ketika:** Pilot pribadi terkendali disetujui.

## Pekerjaan yang sengaja ditunda

Aplikasi mobile native, kolaborasi tim/multi-pengguna, Finance dan Personal yang luas, remote desktop penuh, marketplace plugin besar, eksekusi otonom tanpa batas, dan pemecahan microservice tanpa bukti.

## Gerbang mutu setiap milestone

Dampak ancaman/privasi ditinjau; tes dan bukti dilampirkan; dokumentasi diperbarui; tidak ada kebocoran rahasia; kompatibilitas maju/mundur dipertimbangkan; rollback/pemulihan didokumentasikan; perubahan cakupan mendapat persetujuan pendiri.

## Definisi selesai

MVP selesai hanya ketika pengguna dapat memasangkan beberapa perangkat Windows dengan aman, memahami state proyek yang dipilih secara jarak jauh berdasarkan bukti, mengirim instruksi berbatas, memulai/menghentikan agent yang didukung, pulih dari kegagalan, serta memakai relay terkelola atau mandiri tanpa membuka laporan plaintext ke relay.

