# Open issues for MindEdge MVP hardening

These are the remaining implementation and validation gaps after the current vertical slice. Each heading is intended to become one GitHub issue, in the listed priority order.

## P0 — Commission an independent security review of pairing, encryption, approval, and recovery

**Problem:** The MVP uses ECDH P-256, HKDF-SHA-256, AES-256-GCM, DPAPI, bearer endpoint tokens, WebAuthn user verification, and recovery revocation. It has automated tests but has not undergone independent cryptographic/application-security review.

**Acceptance criteria:**

- Threat model is updated against the implemented protocol.
- Review covers key lifecycle, QR interception/replay, endpoint revocation, WebAuthn semantics, session handling, secret storage, and relay metadata.
- Findings are tracked, remediated, and regression-tested before a pilot.

## P0 — Replace development relay persistence with PostgreSQL and migrations

**Problem:** The self-hosted relay persists state in atomic JSON files. It is suitable for a local prototype, but not concurrent, resilient production operation.

**Acceptance criteria:**

- PostgreSQL schema and migrations persist accounts, hashed endpoint tokens, sessions, pairing state, ciphertext envelopes, audit metadata, and deletion markers.
- Transactional replay protection, retention purge, account recovery revocation, backup/restore, and concurrent access are tested.
- The relay remains unable to persist plaintext payloads.

## P0 — Add durable abuse controls, audit trail, and security observability

**Status:** Closed as GitHub issue #3 after durable proxy-aware quotas, metadata-only security auditing, control-action auditing, and best-effort operator health/queue/purge/abuse alerts were implemented and tested.

**Problem:** Rate limiting is an in-memory fixed window and security events have no durable audit surface.

**Acceptance criteria:**

- Account/IP/endpoint quotas are durable and proxy-aware.
- Login, verification, recovery, pairing, revocation, failed authentication, rate-limit, and control-action events are audited without sensitive content.
- Operators receive health, queue-depth, expiry-purge, and abuse alerts.

## P0 — Implement recovery-key onboarding and encrypted-history recovery

**Status:** Closed as GitHub issue #4 after user-held key generation/export/verification, DPAPI-protected connector enrollment, per-report recovery ciphertext, account-authorized history retrieval, and loss/wrong-key UX were implemented and tested.

**Problem:** Email recovery correctly revokes endpoints, but user-held recovery keys and historical ciphertext recovery are not implemented.

**Acceptance criteria:**

- The user creates, verifies, exports, and safely stores a recovery key during onboarding.
- Historical encrypted report access follows the documented recovery-key model.
- Loss of both trusted endpoints and recovery key has clear, tested UX.

## P1 — Productionize email verification and recovery delivery

**Status:** Closed as GitHub issue #5 after adding the concrete Resend adapter and templates, bounded idempotent retries, signed delivery/bounce webhooks, metadata-only audit events, anti-enumeration responses, deployment configuration, and a provider-backed registration-to-re-pairing E2E test.

**Problem:** The relay supports a generic delivery webhook and a development outbox, but no concrete email provider template, retry policy, or anti-enumeration operational path exists.

**Acceptance criteria:**

- Production provider adapter/configuration uses one-time, expiring links and no sensitive content.
- Delivery failures, retries, bounces, and outage behavior are observable.
- Registration, verification, recovery, session revocation, and re-pairing pass end-to-end against the deployment topology.

## P1 — Add authenticated WebSocket transport with polling fallback

**Status:** Closed as GitHub issue #6 after authenticated one-time tickets, availability-only notifications, cursor reconciliation, a bounded polling fallback, and PWA/Windows connector integration were implemented and tested. Reconnect reconciles the inbox and never resumes an agent.

**Problem:** Connector and PWA currently use encrypted HTTP inbox polling. This works but is not live enough for the target experience and wastes battery/network.

**Acceptance criteria:**

- Authenticated WebSocket transport delivers encrypted envelope availability and connection state.
- HTTP polling remains a bounded fallback.
- Reconnect reconciles a cursor, does not resume an agent, and never duplicates instruction execution.

## P1 — Finish Windows Connector service packaging, install, update, and revocation lifecycle

**Problem:** The connector has a user-scoped scheduled-task helper but no installer, service-grade lifecycle, signed update channel, or local repair/uninstall UX.

**Acceptance criteria:**

- Signed installer registers a least-privilege per-user background connector.
- Upgrade/rollback/repair/uninstall are documented and tested.
- Local disable/revoke removes credentials, stops polling, and reports honest state to the PWA.

## P1 — Complete resource and device-safety enforcement

**Problem:** Duration, working-set RAM, and low-battery pause exist; CPU quota, network-data quota, temperature telemetry, and clear unsupported-telemetry reporting do not.

**Acceptance criteria:**

- CPU/RAM/network/temperature/battery policy is configured per adapter profile.
- Unsupported hardware telemetry is explicitly unavailable, never assumed safe.
- A breached threshold safely pauses by default, sends an evidence-backed report, and requires approval to resume.

## P1 — Validate first real agent adapters and publish capability conformance

**Status:** Implemented for the experimental, version-pinned Codex CLI profile. The combined disposable Windows validation verifies ordinary instruction, JSON metadata reduction, whole-tree pause, approval-gated resume, explicit unsupported safe stop, and approved force-stop fallback. Claude Code and Gemini CLI remain future adapters, not blockers for this first-adapter issue.

**Problem:** The current adapter is a local generic allow-listed executable. Codex, Claude Code, and Gemini CLI have not been validated as real MindEdge adapters.

**Acceptance criteria:**

- Start with one real supported CLI/agent based on documented interfaces and controlled Windows tests.
- Capability negotiation, structured evidence, ordinary instruction, pause, safe stop, and force-stop fallback are verified per version.
- Unsupported behavior is surfaced as unsupported rather than approximated.

## P1 — Build production PWA state management and full mobile status UX

**Problem:** The PWA implements auth, pairing, encrypted report retrieval, and bounded controls, but device/project navigation, report history, alert inbox, approval history, and offline-state presentation need production polish and tests.

**Acceptance criteria:**

- Multiple paired devices and projects have unambiguous selection and timestamped live/cached/degraded/offline states.
- Cached ciphertext remains locally decryptable only while the in-memory paired key exists.
- Mobile accessibility, keyboard navigation, screen-reader labels, install flow, error states, and reduced motion receive automated/manual coverage.

## P1 — Integrate opt-in WhatsApp and Telegram generic notifications

**Status:** Closed as GitHub issue #11 after account-scoped opt-in/opt-out UX, Telegram and WhatsApp generic-only adapters, bounded retries, recovery consent reset, throttling, and non-blocking delivery were implemented and covered by relay tests. Live provider-account validation remains a deployment prerequisite, not a claim of this local test suite.

**Problem:** A generic outbound webhook exists, but WhatsApp/Telegram provider adapters, consent UX, retries, and opt-out controls are absent.

**Acceptance criteria:**

- User explicitly enables a selected channel and can disable it.
- Messages contain only the approved generic trigger, never project/report/instruction content.
- Delivery failures do not block the encrypted control path.

## P2 — Add managed/self-hosted deployment parity, operational runbooks, and disaster recovery tests

**Problem:** A Docker Compose starter exists, but managed deployment, TLS/reverse proxy guidance, backups, deletion windows, upgrades, health checks, and parity tests are incomplete.

**Acceptance criteria:**

- Managed and self-hosted builds pass the same protocol conformance suite.
- TLS termination, environment configuration, backup/restore, deletion, upgrade, and incident runbooks are documented and rehearsed.
- Health endpoints disclose no sensitive data.

## P2 — Pilot readiness: performance, accessibility, reliability, and disclosure process

**Problem:** Unit, boundary, and vertical-slice tests pass, but acceptance targets have not been measured with a personal pilot.

**Acceptance criteria:**

- Measure 30-second awareness, report latency, reconnect behavior, battery/network impact, and failure recovery on supported Windows/mobile environments.
- Complete accessibility and privacy reviews.
- Publish known limitations, support process, responsible disclosure path, and pilot checklist.

---

# Issue terbuka untuk penguatan MVP MindEdge — Bahasa Indonesia

Berikut celah implementasi dan validasi yang tersisa setelah alur vertikal saat ini. Setiap judul merupakan satu issue GitHub sesuai urutan prioritasnya. Beberapa uraian masalah mencatat keadaan saat issue pertama kali dibuat; periksa status GitHub dan bukti terbaru sebelum menyimpulkan bahwa pekerjaan masih terbuka.

## P0 — Audit keamanan independen untuk pairing, enkripsi, persetujuan, dan pemulihan

**Masalah:** MVP memakai ECDH P-256, HKDF-SHA-256, AES-256-GCM, DPAPI, bearer token endpoint, verifikasi pengguna WebAuthn, dan pencabutan saat pemulihan. Tes otomatis tersedia, tetapi audit kriptografi/keamanan aplikasi independen belum dilakukan.

**Kriteria penerimaan:**

- Perbarui model ancaman sesuai protokol yang diimplementasikan.
- Tinjau siklus hidup kunci, penyadapan/pemakaian ulang QR, pencabutan endpoint, semantik WebAuthn, sesi, penyimpanan rahasia, dan metadata relay.
- Catat temuan, perbaiki, dan uji regresi sebelum pilot.

## P0 — Ganti penyimpanan relay pengembangan dengan PostgreSQL dan migrasi

**Masalah:** Relay yang dihosting sendiri menyimpan state dalam berkas JSON atomik. Ini cocok untuk prototipe lokal, tetapi tidak untuk operasi produksi serentak dan tangguh.

**Kriteria penerimaan:**

- Skema dan migrasi PostgreSQL menyimpan akun, hash token endpoint, sesi, state pairing, envelope ciphertext, metadata audit, dan penanda penghapusan.
- Uji pencegahan replay transaksional, penghapusan data kedaluwarsa, pencabutan saat pemulihan akun, pencadangan/pemulihan, dan akses serentak.
- Relay tetap tidak dapat menyimpan payload plaintext.

## P0 — Kontrol penyalahgunaan persisten, jejak audit, dan observabilitas keamanan

**Status:** Ditutup sebagai issue GitHub #3 setelah kuota persisten sadar proxy, audit keamanan tanpa konten sensitif, audit tindakan kontrol, serta peringatan operator untuk kesehatan/antrean/pembersihan/penyalahgunaan diterapkan dan diuji.

**Masalah:** Pembatasan permintaan semula memakai jendela tetap dalam memori dan peristiwa keamanan tidak memiliki permukaan audit persisten.

**Kriteria penerimaan:**

- Kuota akun/IP/endpoint persisten dan memahami proxy.
- Catat login, verifikasi, pemulihan, pairing, pencabutan, autentikasi gagal, pembatasan permintaan, dan tindakan kontrol tanpa konten sensitif.
- Operator menerima kesehatan layanan, kedalaman antrean, penghapusan data kedaluwarsa, dan peringatan penyalahgunaan.

## P0 — Onboarding kunci pemulihan dan pemulihan riwayat terenkripsi

**Status:** Ditutup sebagai GitHub issue #4 setelah pembuatan/ekspor/verifikasi kunci milik pengguna, enrollment connector terlindungi DPAPI, ciphertext pemulihan per laporan, pengambilan riwayat dengan otorisasi akun, serta UX kehilangan/kunci salah diimplementasikan dan diuji.

**Masalah:** Pemulihan email mencabut endpoint dengan benar, tetapi kunci pemulihan milik pengguna dan pemulihan ciphertext historis belum ada.

**Kriteria penerimaan:**

- Pengguna membuat, memverifikasi, mengekspor, dan menyimpan kunci pemulihan secara aman saat onboarding.
- Akses laporan terenkripsi lama mengikuti model kunci pemulihan yang didokumentasikan.
- Jika semua endpoint tepercaya dan kunci pemulihan hilang, UX menjelaskan akibatnya secara jelas dan telah diuji.

## P1 — Pengiriman email verifikasi dan pemulihan siap produksi

**Status:** Ditutup sebagai GitHub issue #5 setelah adapter dan template Resend, percobaan ulang idempoten yang terbatas, webhook pengiriman/bounce bertanda tangan, audit tanpa data sensitif, respons anti-enumerasi, konfigurasi deployment, serta tes E2E dari registrasi hingga pairing ulang berbasis provider diterapkan.

**Masalah:** Relay memiliki webhook pengiriman generik dan kotak keluar pengembangan, tetapi belum ada template penyedia email, aturan percobaan ulang, atau jalur operasional anti-enumerasi.

**Kriteria penerimaan:**

- Konfigurasi/adapter penyedia produksi memakai tautan sekali pakai, kedaluwarsa, dan tanpa konten sensitif.
- Kegagalan, percobaan ulang, bounce, dan gangguan pengiriman dapat diamati.
- Registrasi, verifikasi, pemulihan, pencabutan sesi, dan pairing ulang lulus E2E pada topologi deployment.

## P1 — Transport WebSocket terautentikasi dengan fallback polling

**Status:** Ditutup sebagai GitHub issue #6 setelah tiket sekali pakai terautentikasi, notifikasi ketersediaan saja, rekonsiliasi cursor, fallback polling berbatas, dan integrasi PWA/connector Windows diterapkan dan diuji. Reconnect menyelaraskan inbox dan tidak pernah melanjutkan agent otomatis.

**Masalah:** Connector dan PWA memakai polling kotak masuk HTTP terenkripsi. Cara ini bekerja, tetapi kurang langsung dan menghabiskan baterai/jaringan.

**Kriteria penerimaan:**

- WebSocket terautentikasi mengirim ketersediaan envelope terenkripsi dan state koneksi.
- Polling HTTP tetap tersedia sebagai fallback yang dibatasi.
- Reconnect menyelaraskan cursor, tidak melanjutkan agent otomatis, dan tidak menggandakan eksekusi instruksi.

## P1 — Kemasan layanan, instalasi, pembaruan, dan pencabutan Connector Windows

**Masalah:** Connector memiliki helper scheduled task per pengguna, tetapi belum memiliki installer, siklus hidup sekelas layanan, kanal pembaruan bertanda tangan, atau UX perbaikan/pencopotan lokal.

**Kriteria penerimaan:**

- Installer bertanda tangan mendaftarkan connector latar belakang per pengguna dengan hak akses minimum.
- Upgrade, rollback, perbaikan, dan pencopotan didokumentasikan dan diuji.
- Penonaktifan/pencabutan lokal menghapus kredensial, menghentikan polling, dan melaporkan keadaan sebenarnya ke PWA.

## P1 — Penegakan sumber daya dan keselamatan perangkat

**Masalah:** Batas durasi, RAM working set, dan jeda saat baterai rendah sudah ada; kuota CPU, data jaringan, telemetri suhu, serta pelaporan telemetri yang tidak didukung belum ada.

**Kriteria penerimaan:**

- Kebijakan CPU/RAM/jaringan/suhu/baterai dapat diatur per profil adapter.
- Telemetri perangkat keras yang tidak didukung ditandai tidak tersedia, bukan diasumsikan aman.
- Pelanggaran ambang menjeda secara aman sebagai bawaan, mengirim laporan berbasis bukti, dan memerlukan persetujuan untuk melanjutkan.

## P1 — Validasi adapter agent asli dan kepatuhan kemampuannya

**Status:** Diimplementasikan untuk profil Codex CLI eksperimental yang dikunci per versi. Validasi Windows gabungan di direktori sementara memverifikasi instruksi biasa, reduksi metadata JSON, jeda seluruh process tree, resume dengan persetujuan, safe stop yang dinyatakan tidak didukung, dan fallback berhenti paksa setelah persetujuan. Claude Code dan Gemini CLI tetap menjadi adapter tahap berikutnya, bukan penghambat issue adapter pertama ini.

**Masalah:** Adapter saat ini adalah executable generik lokal dalam daftar izin. Codex, Claude Code, dan Gemini CLI belum divalidasi sebagai adapter MindEdge asli.

**Kriteria penerimaan:**

- Mulai dari satu CLI/agent nyata berdasarkan antarmuka terdokumentasi dan tes Windows terkontrol.
- Negosiasi kemampuan, bukti terstruktur, instruksi biasa, jeda, berhenti aman, dan fallback paksa diverifikasi per versi.
- Perilaku yang tidak didukung ditampilkan demikian, bukan diperkirakan.

## P1 — Manajemen state PWA produksi dan UX status seluler lengkap

**Masalah:** PWA sudah memiliki autentikasi, pairing, pengambilan laporan terenkripsi, dan kontrol berbatas; navigasi perangkat/proyek, riwayat laporan, kotak peringatan, riwayat persetujuan, dan tampilan offline masih perlu dipoles serta diuji.

**Kriteria penerimaan:**

- Pemilihan beberapa perangkat dan proyek tidak ambigu; state langsung/cache/degradasi/offline memiliki waktu yang jelas.
- Ciphertext dalam cache hanya dapat didekripsi secara lokal selama kunci pairing masih ada di memori.
- Aksesibilitas seluler, keyboard, label pembaca layar, instalasi, error, dan reduced motion diuji otomatis/manual.

## P1 — Notifikasi generik WhatsApp dan Telegram atas pilihan pengguna

**Masalah:** Webhook keluar generik tersedia, tetapi adapter penyedia WhatsApp/Telegram, UX persetujuan, percobaan ulang, dan kontrol berhenti belum ada.

**Kriteria penerimaan:**

- Pengguna mengaktifkan kanal yang dipilih secara eksplisit dan dapat menonaktifkannya.
- Pesan hanya berisi pemicu umum yang disetujui, tanpa konten proyek/laporan/instruksi.
- Kegagalan pengiriman tidak menghambat jalur kontrol terenkripsi.

## P2 — Kesetaraan deployment terkelola/mandiri dan pemulihan bencana

**Masalah:** Starter Docker Compose tersedia, tetapi deployment terkelola, panduan TLS/reverse proxy, cadangan, jendela penghapusan, upgrade, pemeriksaan kesehatan, dan tes kesetaraan belum lengkap.

**Kriteria penerimaan:**

- Build terkelola dan mandiri lulus rangkaian kesesuaian protokol yang sama.
- Terminasi TLS, konfigurasi lingkungan, backup/restore, penghapusan, upgrade, dan runbook insiden didokumentasikan serta dilatih.
- Endpoint kesehatan tidak membocorkan data sensitif.

## P2 — Kesiapan pilot: kinerja, aksesibilitas, keandalan, dan proses pengungkapan

**Masalah:** Tes unit, batas, dan alur vertikal lulus, tetapi target penerimaan belum diukur lewat pilot pribadi.

**Kriteria penerimaan:**

- Ukur kesadaran status dalam 30 detik, latensi laporan, reconnect, dampak baterai/jaringan, dan pemulihan kegagalan pada Windows/seluler yang didukung.
- Selesaikan tinjauan aksesibilitas dan privasi.
- Publikasikan batasan yang diketahui, proses dukungan, jalur pengungkapan bertanggung jawab, dan daftar periksa pilot.
