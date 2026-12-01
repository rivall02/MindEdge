# MindEdge MVP Brief

## Status

- **Phase:** 0 — Vision, Concept & Product Foundation
- **Purpose:** Consolidated product direction for founder review before implementation
- **Implementation status:** Not started
- **Technology stack:** TBD
- **License:** Apache-2.0 adopted for the repository foundation

## One-sentence definition

MindEdge MVP is a personal, hybrid, end-to-end encrypted project-awareness and agent-control system that lets a student/developer monitor and safely manage software agents running on multiple Windows devices through a mobile PWA.

## Initial user

A student/developer who works on several software projects from Windows laptops/desktops, may need to leave unexpectedly, and currently loses visibility into projects and AI coding agents while away from the laptop.

Personal finance management remains an important long-term MindEdge domain but is not part of this first MVP problem.

## Primary user outcome

When away from a laptop, the user can open the PWA quickly, identify the accurate state of a selected project, understand important problems, send an instruction, and stop the agent when necessary.

## MVP scope

### Included

- One personal account owner.
- Multiple Windows laptops/desktops.
- Android, iPhone, and iPad access through an installable PWA.
- Git repositories as the priority project type.
- Manually added ordinary folders.
- Automatic agent and working-folder detection within approved scopes.
- User confirmation/correction of detected agent–project relationships.
- Starting a new agent remotely in the background.
- Monitoring active agents and project state.
- Evidence-based progress reports.
- Logs, errors, test/build results, and milestone reports.
- Sending instructions to an agent.
- Mandatory Emergency Stop.
- Automatic reconnect and supported wake attempts.
- Read-only status recovery after reconnect/wake.
- Explicit approval before agent resume.
- Safe execution limits and per-project profiles.
- Hybrid connectivity through a managed or self-hosted relay.
- End-to-end encrypted relay data.
- Seven-day relay retention.
- Optional full logs per project.
- Optional short alerts through WhatsApp or Telegram.
- Basic adapters for supported AI providers and coding agents.

### Excluded from first MVP

- Multi-user teams and shared workspaces.
- Full remote desktop streaming.
- Whole-drive scanning.
- Automatic financial transactions or the Finance module.
- Native mobile applications.
- Storing project source code in the relay.
- Storing credentials, tokens, or secrets in the relay.
- Unbounded autonomous execution.
- Silent permission expansion.

## Primary interaction flow

1. User verifies an email account and logs in with email/password.
2. User pairs a Windows connector using account authentication plus a one-time QR code.
3. Connector starts in the background with minimum permissions.
4. User explicitly enables project folders or coding locations.
5. MindEdge detects supported agents and working folders within that scope.
6. User confirms or corrects the agent–project relationship.
7. User selects a device and project in the PWA.
8. PWA shows the latest decrypted report and live connection state.
9. User may send an instruction, start a new agent, or trigger Emergency Stop.
10. Initial start, reconnect/resume, and high-risk actions require biometric/PIN confirmation.

## Reporting model

The default report is compact but evidence-backed:

- Project and device
- Agent and connection state
- Last update and execution duration
- Completed work
- Current work
- Recent changes
- Verification: tests, build, or other observed evidence
- Errors, warnings, or blocked conditions
- Required user action
- Next expected update
- Evidence references and confidence where applicable

Reporting behavior:

- **Live status:** Available in the PWA.
- **On-demand report:** Generated when requested.
- **Milestone report:** Sent after meaningful verified progress.
- **Immediate alert:** Sent for failure, blocking condition, high-risk event, or required decision.
- **Adaptive heartbeat:** After an incident, send a limited number of stability updates; after three consecutive stable heartbeats or a verified recovery milestone, use quiet mode with exponential backoff.
- **Quiet mode:** No repetitive reports when nothing meaningful has changed.

WhatsApp and Telegram receive only short alerts that direct the user to the PWA. Full reports remain in the encrypted PWA flow.

## Adapter contract

Every provider or agent adapter should expose a common capability contract:

- Register and authenticate
- Discover or receive task state
- Report observable progress and evidence
- Stream or collect logs and errors
- Report test/build results when available
- Accept a new instruction
- Start a new task when supported
- Pause/resume when supported
- Stop safely when supported
- Provide a force-stop fallback when safe stop is unavailable
- Report unsupported capabilities explicitly

Adapters may begin with different implementation depth, but no adapter may pretend to support a capability it cannot verify. Emergency Stop must always resolve to either a verified safe stop or a clearly labeled Windows process force-stop fallback.

## Execution safety

Background tasks use safe defaults and per-project profiles. Profiles control maximum duration, CPU/RAM, network data, temperature, and battery level.

When a limit is reached, the default behavior is a graceful pause, an evidence-backed report, and a wait for user approval. For immediate hardware-safety conditions such as critical temperature, a protective stop may override graceful pause.

Remote start and resume require an available, authenticated, connected Windows device. A reconnect may restore read-only status but may not resume the agent automatically.

## Privacy and data flow

```text
Agent / project evidence
        ↓
Windows connector creates report locally
        ↓ encrypt
Managed or self-hosted relay stores/forwards ciphertext
        ↓ decrypt on trusted user client
Mobile PWA displays report
```

The relay retains encrypted status, logs, and reports for a maximum of seven days. Summary reporting is the default. Full logs require explicit per-project activation. Source code, credentials, tokens, and secrets are excluded or redacted.

## Identity and recovery

- Normal login: verified email and password.
- Device pairing: authenticated account plus one-time QR confirmation.
- Initial start, reconnect/resume, and high-risk actions: biometric or PIN confirmation.
- Account recovery: time-limited email recovery.
- Recovery revokes every session and device connection.
- Devices must be paired again after recovery.
- The user holds the encryption recovery key.
- If all trusted devices and the recovery key are lost, encrypted historical data is not recoverable.

## Recommended validation targets

These are proposed acceptance targets, not measured results:

- A connected project reaches a meaningful first status view within 30 seconds of opening the PWA.
- Every displayed completion claim links to observable evidence or is labeled as an agent report rather than verified fact.
- Emergency Stop produces a visible acknowledgement and final process state.
- Reconnect never resumes an agent without explicit approval.
- No unauthorized project or folder is exposed through automatic detection.
- Relay operators cannot read end-to-end encrypted report content.
- Three stable post-incident heartbeats are sufficient to enter quiet mode unless new information appears.

## Recommended remaining product decisions

- **License:** Apache-2.0 is recommended for broad open-source adoption and explicit patent protection; confirm with a legal review before publication.
- **Architecture:** Start with a modular monolith for the control plane and a separately permissioned Windows connector; do not split services until evidence requires it.
- **Managed relay:** Provide a hosted default with transparent retention and data handling.
- **Self-hosted relay:** Provide a documented, compatible deployment package rather than a separate product behavior.
- **Authentication:** Use secure password hashing, rate limiting, session revocation, verified email, and WebAuthn/passkey evaluation for future hardening; do not treat PWA biometric support as universally available.
- **Observability:** Keep audit records separate from user-visible project logs and protect both with distinct retention and access policies.

## Exit criteria before implementation

1. Founder reviews this brief and the affected foundation documents.
2. The exact first agent/provider adapter set is listed.
3. Report schema and evidence rules are accepted.
4. Threat model and key-recovery design are reviewed.
5. Managed/self-hosted relay boundaries are documented.
6. License and contribution governance are approved.
7. A technical validation plan is approved without installing production dependencies.

---

# Ringkasan MVP MindEdge — Bahasa Indonesia

## Status saat brief dibuat

- **Fase:** 0 — Visi, Konsep, dan Fondasi Produk
- **Tujuan:** Menyatukan arah produk untuk tinjauan pendiri sebelum implementasi
- **Implementasi:** Belum dimulai pada saat itu; status terbaru ada di README repository
- **Tech stack:** TBD pada saat itu
- **Lisensi:** Apache-2.0 untuk fondasi repository

## Definisi satu kalimat

MVP MindEdge adalah sistem pemantauan proyek dan kendali agent pribadi yang hibrida serta terenkripsi ujung ke ujung, sehingga mahasiswa/pengembang dapat memantau dan mengelola agent perangkat lunak dengan aman pada beberapa perangkat Windows melalui PWA seluler.

## Pengguna awal

Mahasiswa/pengembang yang mengerjakan beberapa proyek di laptop/desktop Windows, kadang harus pergi mendadak, dan kini kehilangan visibilitas atas proyek serta agent coding AI ketika jauh dari laptop. Pengelolaan keuangan pribadi tetap bidang penting jangka panjang, tetapi bukan masalah pertama MVP.

## Hasil utama bagi pengguna

Saat jauh dari laptop, pengguna dapat cepat membuka PWA, mengenali state akurat proyek terpilih, memahami masalah penting, mengirim instruksi, dan menghentikan agent bila perlu.

## Cakupan MVP

### Termasuk

- Satu pemilik akun pribadi; beberapa laptop/desktop Windows.
- Akses Android, iPhone, dan iPad melalui PWA yang dapat dipasang.
- Repository Git sebagai jenis proyek utama dan folder biasa yang ditambahkan manual.
- Deteksi agent/folder kerja dalam cakupan disetujui serta konfirmasi/koreksi hubungan agent–proyek oleh pengguna.
- Memulai agent baru jarak jauh di latar belakang; memantau agent aktif dan state proyek.
- Laporan progres berbasis bukti, log, error, hasil tes/build, dan laporan milestone.
- Instruksi kepada agent dan Emergency Stop wajib.
- Reconnect otomatis dan upaya wake yang didukung; setelahnya pemulihan status baca saja dan persetujuan sebelum agent lanjut.
- Batas eksekusi aman dan profil per proyek.
- Koneksi hibrida melalui relay terkelola atau mandiri dengan data terenkripsi ujung ke ujung dan masa simpan tujuh hari.
- Log lengkap opsional per proyek; peringatan singkat WhatsApp/Telegram opsional; adapter dasar untuk penyedia AI/agent coding yang didukung.

### Tidak termasuk MVP pertama

Tim multi-pengguna, remote desktop penuh, pemindaian seluruh drive, transaksi keuangan otomatis atau modul Finance, aplikasi mobile native, source code di relay, kredensial/token/rahasia di relay, eksekusi otonom tanpa batas, dan perluasan izin diam-diam.

## Alur interaksi utama

1. Pengguna memverifikasi email lalu login dengan email/kata sandi.
2. Pengguna memasangkan Connector Windows dengan akun terautentikasi dan QR sekali pakai.
3. Connector berjalan di latar belakang dengan izin minimum.
4. Pengguna mengaktifkan folder proyek/lokasi coding secara eksplisit.
5. MindEdge mendeteksi agent dan folder kerja dalam cakupan itu.
6. Pengguna mengonfirmasi atau membetulkan hubungan agent–proyek.
7. Pengguna memilih perangkat dan proyek di PWA.
8. PWA menampilkan laporan terbaru yang didekripsi dan state koneksi langsung.
9. Pengguna dapat mengirim instruksi, memulai agent, atau memakai Emergency Stop.
10. Mulai awal, reconnect/lanjut, dan tindakan berisiko tinggi membutuhkan konfirmasi biometrik/PIN.

## Model pelaporan

Laporan bawaan singkat tetapi berbasis bukti: proyek/perangkat, state agent/koneksi, pembaruan terakhir/durasi, pekerjaan selesai/sedang berjalan, perubahan terbaru, verifikasi melalui tes/build/bukti lain, error/peringatan/hambatan, tindakan pengguna, pembaruan berikutnya, serta referensi bukti dan keyakinan bila relevan.

Perilaku pelaporan yang dituju:

- **Status langsung:** Di PWA.
- **Atas permintaan:** Dibuat saat diminta.
- **Milestone:** Dikirim setelah kemajuan bermakna yang terverifikasi.
- **Peringatan segera:** Untuk kegagalan, hambatan, risiko tinggi, atau keputusan pengguna.
- **Heartbeat adaptif:** Setelah insiden, kirim beberapa pembaruan stabilitas; setelah tiga heartbeat stabil berturut-turut atau pemulihan terverifikasi, masuk mode tenang dengan exponential backoff.
- **Mode tenang:** Tidak mengirim laporan berulang saat tidak ada perubahan bermakna.

WhatsApp/Telegram hanya menerima peringatan singkat yang mengarahkan ke PWA. Laporan lengkap tetap pada alur PWA terenkripsi. Perilaku ini merupakan sasaran produk, belum semuanya tersedia pada build percobaan lokal.

## Kontrak adapter

Setiap adapter penyedia/agent perlu menawarkan kontrak kemampuan bersama: daftar/autentikasi, menemukan/menerima state tugas, melaporkan progres/bukti, mengalirkan atau mengambil log/error, hasil tes/build bila ada, menerima instruksi, memulai tugas, jeda/lanjut/berhenti aman bila didukung, fallback berhenti paksa, dan menyatakan kemampuan yang tidak didukung. Kedalaman implementasi boleh berbeda, tetapi dukungan tidak boleh diklaim tanpa verifikasi. Emergency Stop harus berakhir sebagai berhenti aman terverifikasi atau fallback proses Windows yang berlabel jelas.

## Keselamatan eksekusi

Tugas latar belakang memakai batas aman bawaan dan profil per proyek: durasi maksimum, CPU/RAM, data jaringan, suhu, serta baterai. Saat batas tercapai, perilaku bawaan adalah jeda aman, laporan berbasis bukti, lalu menunggu persetujuan. Bahaya perangkat keras segera seperti suhu kritis boleh memicu berhenti pelindung. Mulai/lanjut jarak jauh memerlukan perangkat tersedia, terautentikasi, dan terhubung; reconnect tidak boleh otomatis melanjutkan agent.

## Privasi dan aliran data

`Bukti agent/proyek → Connector Windows membuat laporan lokal → enkripsi → relay terkelola/mandiri menyimpan/meneruskan ciphertext → dekripsi pada klien tepercaya → PWA menampilkan laporan`.

Relay menyimpan status, log, dan laporan terenkripsi maksimal tujuh hari. Ringkasan adalah bawaan, log lengkap memerlukan aktivasi per proyek, dan source code/kredensial/token/rahasia dikecualikan atau disaring.

## Identitas dan pemulihan

Login memakai email terverifikasi/kata sandi; pairing memakai akun terautentikasi dan QR sekali pakai; mulai/lanjut/tindakan berisiko tinggi memerlukan biometrik/PIN; pemulihan akun memakai email terbatas waktu dan mencabut seluruh sesi/perangkat; perangkat dipasangkan ulang; pengguna memegang kunci pemulihan enkripsi. Jika semua perangkat tepercaya dan kunci pemulihan hilang, data historis terenkripsi tidak dapat dipulihkan. Kunci pemulihan itu belum diimplementasikan dalam MVP percobaan.

## Target validasi yang direkomendasikan

Ini usulan, bukan hasil terukur:

- Status proyek yang bermakna terlihat dalam 30 detik setelah PWA dibuka.
- Klaim selesai terkait bukti atau diberi label sebagai laporan agent, bukan fakta terverifikasi.
- Emergency Stop menampilkan penerimaan dan state proses akhir.
- Reconnect tidak melanjutkan agent tanpa persetujuan.
- Deteksi otomatis tidak membuka folder/proyek tanpa izin.
- Operator relay tidak membaca laporan terenkripsi.
- Tiga heartbeat stabil setelah insiden cukup untuk mode tenang bila tidak ada informasi baru.

## Keputusan produk lanjutan yang direkomendasikan

Lisensi Apache-2.0 untuk adopsi luas dan ketentuan paten, dengan tinjauan hukum sebelum publikasi; control plane monolit modular plus connector berizin terpisah; relay terkelola bawaan yang transparan; paket relay mandiri yang kompatibel; hash kata sandi aman, rate limit, pencabutan sesi, email terverifikasi, dan evaluasi WebAuthn/passkey tanpa menganggap semua PWA mendukung biometrik; pisahkan audit dari log proyek dengan aturan akses dan masa simpan masing-masing.

## Kriteria keluar sebelum implementasi saat brief dibuat

1. Pendiri meninjau brief dan dokumen fondasi terdampak.
2. Set adapter/penyedia pertama ditulis jelas.
3. Skema laporan dan aturan bukti diterima.
4. Model ancaman dan desain pemulihan kunci ditinjau.
5. Batas relay terkelola/mandiri didokumentasikan.
6. Lisensi dan tata kelola kontribusi disetujui.
7. Rencana validasi teknis disetujui tanpa memasang dependensi produksi.

