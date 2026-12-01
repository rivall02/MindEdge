# Product Specification

## Product objective

MindEdge provides a user-controlled intelligence and coordination layer across work, devices, knowledge, productivity, personal life, finances, and automation. This document defines the long-term product model; it is not an approved MVP specification.

## Primary actor

The primary actor is the individual user who owns or is authorized to access connected data and systems. Future multi-user, household, team, organization, and delegated-access models are **TBD**.

## Product areas

1. **Workspace:** Projects, files, terminal, development workflows, devices, monitoring, previews, deployment, and remote access.
2. **Personal:** Goals, habits, routines, journals, development, and contextual guidance.
3. **Knowledge:** Notes, documents, retrieval, learning, knowledge relationships, and source-aware answers.
4. **Productivity:** Tasks, calendar, scheduling, reminders, priorities, rescheduling, and analysis.
5. **Finance:** Income, expenses, budgets, assets, goals, and analysis.
6. **Automation:** Agents, workflows, schedules, events, integrations, and plugins.

## Shared intelligence capabilities

- Context assembly from authorized sources.
- Transparent and correctable memory.
- Provider-agnostic model access.
- Planning and tool orchestration.
- Policy and permission checks.
- Outcome evaluation and feedback.
- Audit trails for sensitive actions.

## Operating modes

### Reactive

The system acts only after a direct user instruction. This should be the safest default for new capabilities and sensitive areas.

### Proactive

The system offers recommendations, warnings, or reminders using authorized context. Suggestions do not become actions unless policy or user approval permits them.

### Autonomous

The system performs bounded actions under explicit permissions, policies, limits, and approval rules. Autonomous operation must support monitoring, suspension, audit, and recovery.

## Functional requirements

- Users can connect and disconnect supported services and devices.
- Users can inspect and manage permissions by integration and capability.
- Users can inspect, correct, export, and delete memories where applicable.
- Users can distinguish recommendations from executed actions.
- Sensitive actions require appropriate approval and authentication.
- The system records meaningful action provenance and outcomes.
- Core modules interact through defined contracts rather than hidden coupling.
- Provider failures do not corrupt user data or silently change behavior.

## Non-functional requirements

- Security and privacy by design.
- Cross-platform where feasible.
- Accessible, understandable interaction design.
- Maintainable modular architecture.
- Observable behavior and actionable errors.
- Resilient synchronization and recovery.
- Internationalization readiness for a global audience.
- Performance targets and supported platforms: **TBD**.

## Out of scope until approved

- Unrestricted autonomous computer control.
- Automated financial transactions.
- Silent data collection or training on private user data.
- Self-modifying production code without review and recovery controls.
- Medical, legal, or financial authority beyond clearly bounded informational support.

## MVP status

The following MVP direction has been approved for architecture and technical validation. It does not authorize production implementation until the validation gates in `ARCHITECTURE_VALIDATION_PLAN.md` are satisfied.

### Initial user and problem

- **Initial user:** A student/developer who works on several software projects from Windows devices and may need to leave the laptop unexpectedly.
- **Primary problem:** The user loses visibility into and control over projects and AI coding agents running on a remote Windows device.
- **Secondary problem:** Personal finance management is part of the long-term vision, but it is not the first MVP problem.

### MVP experience

The user opens a PWA from a mobile device and can select a registered Windows device and project to:

1. See current project status and progress.
2. Read concise but meaningful reports, logs, errors, and test results.
3. Send a new instruction to the agent.
4. Trigger an emergency stop.

Normal instructions should follow the direct, fast interaction intended by the initial use case; a lengthy confirmation form is not required for every ordinary instruction. Biometric/PIN confirmation is reserved for initial start, reconnect/resume, and high-risk actions according to the approval policy.

Reports combine live status, on-demand reports, milestone updates, and adaptive periodic reports. Stable work should not generate repetitive notifications. Important failures, blocked work, and meaningful changes may trigger immediate reporting. WhatsApp and Telegram are optional, user-enabled notification channels; the PWA remains the primary experience.

External messaging channels may send only short alerts that direct the user to the PWA. Full reports and sensitive project details remain available through the end-to-end encrypted PWA experience.

### Supported devices and connection

- Multiple Windows laptops/desktops may be registered under one account.
- Android, iPhone, and iPad are mobile control clients through the PWA in the MVP.
- Native mobile applications are a later expansion, not an MVP requirement.
- The connection model is hybrid: execution remains on Windows; a relay enables secure remote communication.
- The relay may retain status, logs, and reports for up to 7 days.
- Summary data is the default. Full logs may be enabled per selected project.
- Source code, credentials, tokens, and secrets are not relay data and must be redacted or excluded.

### Reconnection and approval

MindEdge may attempt automatic reconnect and supported wake behavior. After reconnect or wake, it may read and report status, but the agent must not resume work until the user explicitly approves it. Initial agent starts, reconnect/resume, and high-risk actions require biometric or PIN confirmation.

### MVP decision boundary

The remaining implementation gates include final acceptance test cases, measured performance targets, verified initial adapter set, relay deployment details, and technical implementation choices. These are documented as validation work rather than unresolved product intent.

### MVP success definition

The MVP is successful when a user who is away from the laptop can open the PWA quickly, identify the accurate state of a selected project, understand important problems, send an instruction, and stop the agent when necessary.

### MVP ownership model

The MVP is designed for one personal account owner connecting their own devices and projects. Team workspaces, multi-user access, delegated permissions, shared projects, and collaboration are deferred until a later phase.

### Account recovery

Account recovery uses a time-limited email recovery flow. A successful recovery revokes all active sessions and device connections; devices must be paired again before they can execute or report under the recovered account.

Email verification is required before a user can pair a Windows device, connect a project, or use remote control.

### Project and agent discovery

- Git repositories are the priority project type.
- Ordinary Windows folders may also be added manually.
- MindEdge may detect agent processes and working folders automatically.
- The user must be able to confirm or correct the detected agent–project relationship.
- Automatic detection is not permission to expose the entire computer.
- Scanning is limited to user-registered project folders and explicitly enabled coding locations such as selected folders under Documents or Desktop.
- Whole-drive automatic scanning is not allowed.
- The Windows connector starts automatically in the background when Windows starts, while remaining disableable by the user.

The PWA may start a new agent in the background on an available, connected Windows device. The previously used agent for a project may be selected as the default, but the user can change it. Initial remote start requires biometric or PIN confirmation.

Background execution uses safe default resource limits and supports per-project profiles. Limits include maximum duration, CPU/RAM use, network data, temperature, and battery level. Users may adjust profiles for individual projects.

---

# Spesifikasi Produk — Bahasa Indonesia

## Tujuan produk

MindEdge menyediakan lapisan kecerdasan dan koordinasi di bawah kendali pengguna untuk pekerjaan, perangkat, pengetahuan, produktivitas, kehidupan pribadi, keuangan, serta otomatisasi. Dokumen ini menjelaskan model produk jangka panjang, bukan spesifikasi MVP yang seluruhnya disetujui.

## Aktor utama

Aktor utama adalah pengguna individu yang memiliki atau diberi izin mengakses data dan sistem terhubung. Model multi-pengguna, rumah tangga, tim, organisasi, dan akses yang didelegasikan masih **TBD**.

## Bidang produk

1. **Workspace:** Proyek, berkas, terminal, alur pengembangan, perangkat, pemantauan, preview, deployment, dan akses jarak jauh.
2. **Personal:** Tujuan, kebiasaan, rutinitas, jurnal, pengembangan, dan panduan kontekstual.
3. **Knowledge:** Catatan, dokumen, retrieval, pembelajaran, hubungan pengetahuan, dan jawaban berbasis sumber.
4. **Productivity:** Tugas, kalender, jadwal, pengingat, prioritas, penjadwalan ulang, dan analisis.
5. **Finance:** Pendapatan, pengeluaran, anggaran, aset, tujuan, dan analisis.
6. **Automation:** Agent, alur kerja, jadwal, peristiwa, integrasi, dan plugin.

## Kemampuan kecerdasan bersama

Penyusunan konteks dari sumber berizin; memori transparan yang dapat dikoreksi; akses model netral penyedia; perencanaan/orkestrasi alat; pemeriksaan kebijakan/izin; evaluasi hasil/umpan balik; dan jejak audit tindakan sensitif.

## Mode operasi

### Reaktif

Sistem bertindak hanya setelah instruksi langsung pengguna. Ini bawaan paling aman bagi kemampuan baru dan bidang sensitif.

### Proaktif

Sistem memberi rekomendasi, peringatan, atau pengingat memakai konteks berizin. Saran tidak menjadi tindakan kecuali kebijakan atau persetujuan pengguna mengizinkannya.

### Otonom

Sistem melakukan tindakan berbatas dengan izin, kebijakan, limit, dan aturan persetujuan eksplisit. Operasi otonom harus dapat dipantau, dijeda, diaudit, dan dipulihkan.

## Persyaratan fungsional

- Pengguna dapat menghubungkan/memutus layanan dan perangkat yang didukung.
- Pengguna dapat memeriksa dan mengelola izin per integrasi/kemampuan.
- Pengguna dapat memeriksa, mengoreksi, mengekspor, dan menghapus memori bila sesuai.
- Pengguna dapat membedakan rekomendasi dari tindakan yang dijalankan.
- Tindakan sensitif memerlukan persetujuan/autentikasi sesuai.
- Sistem mencatat asal tindakan dan hasil yang bermakna.
- Modul inti berinteraksi melalui kontrak jelas, bukan ketergantungan tersembunyi.
- Kegagalan penyedia tidak merusak data atau diam-diam mengubah perilaku.

## Persyaratan nonfungsional

Keamanan/privasi sejak desain; lintas platform bila memungkinkan; interaksi aksesibel dan mudah dipahami; arsitektur modular terpelihara; perilaku dapat diamati dan error dapat ditindaklanjuti; sinkronisasi/pemulihan tangguh; siap internasionalisasi; target kinerja dan platform dukungan masih **TBD** saat dokumen dibuat.

## Di luar cakupan sampai disetujui

Kendali komputer otonom tanpa batas, transaksi keuangan otomatis, pengumpulan data diam-diam atau pelatihan dengan data privat, perubahan kode produksi sendiri tanpa tinjauan/pemulihan, serta otoritas medis/hukum/keuangan di luar informasi yang dibatasi dengan jelas.

## Status MVP

Arah berikut disetujui untuk validasi arsitektur/teknis. Dokumen awal ini tidak otomatis memberi izin implementasi produksi sebelum gerbang `ARCHITECTURE_VALIDATION_PLAN.md` terpenuhi. Implementasi lokal yang disetujui kemudian ada di repository; lihat panduan percobaan dan issue untuk status terkini.

### Pengguna dan masalah awal

- **Pengguna:** Mahasiswa/pengembang dengan beberapa proyek Windows yang bisa harus meninggalkan laptop mendadak.
- **Masalah utama:** Hilangnya visibilitas dan kendali atas proyek serta agent coding AI pada Windows jarak jauh.
- **Masalah kedua:** Keuangan pribadi penting bagi visi panjang, tetapi bukan masalah pertama MVP.

### Pengalaman MVP

Pengguna membuka PWA seluler, memilih perangkat Windows dan proyek terdaftar, lalu dapat melihat status/progres, membaca laporan/log/error/hasil tes yang singkat namun bermakna, mengirim instruksi baru, dan memicu Emergency Stop. Instruksi biasa harus cepat tanpa formulir konfirmasi panjang; biometrik/PIN disediakan untuk mulai awal, reconnect/lanjut, dan tindakan berisiko tinggi sesuai kebijakan. Laporan menggabungkan status langsung, permintaan, milestone, serta pembaruan berkala adaptif tanpa spam. Masalah penting memicu peringatan segera. WhatsApp/Telegram adalah kanal opsional yang diaktifkan pengguna, sedangkan PWA tetap utama. Kanal eksternal hanya membawa peringatan singkat; rincian sensitif tetap terenkripsi di PWA.

### Perangkat dan koneksi yang didukung

- Satu akun dapat mendaftarkan beberapa laptop/desktop Windows.
- Android, iPhone, dan iPad adalah klien kontrol melalui PWA; aplikasi native ditunda.
- Eksekusi tetap di Windows; relay menyediakan komunikasi jarak jauh hibrida.
- Relay dapat menyimpan status/log/laporan maksimal tujuh hari.
- Ringkasan bawaan; log lengkap diaktifkan per proyek.
- Source code, kredensial, token, dan rahasia disaring atau tidak masuk relay.

### Reconnect dan persetujuan

MindEdge boleh mencoba reconnect dan wake yang didukung. Setelahnya, ia boleh membaca/melaporkan status tetapi tidak melanjutkan agent tanpa persetujuan eksplisit. Mulai awal, reconnect/lanjut, dan tindakan berisiko tinggi membutuhkan biometrik/PIN. Bukti WebAuthn saat ini belum diverifikasi secara kriptografis; lihat SEC-05.

### Batas keputusan MVP

Gerbang implementasi tersisa meliputi kasus tes penerimaan akhir, target kinerja terukur, set adapter awal yang terverifikasi, rincian deployment relay, dan pilihan teknis. Ini pekerjaan validasi, bukan maksud produk yang belum jelas.

### Definisi keberhasilan MVP

Saat jauh dari laptop, pengguna dapat cepat membuka PWA, mengenali state akurat proyek terpilih, memahami masalah penting, mengirim instruksi, dan menghentikan agent bila perlu.

### Model kepemilikan

MVP untuk satu pemilik akun pribadi yang menghubungkan perangkat/proyek sendiri. Workspace tim, multi-pengguna, izin delegasi, proyek bersama, dan kolaborasi ditunda.

### Pemulihan akun

Pemulihan lewat email terbatas waktu mencabut semua sesi/perangkat; pairing ulang diperlukan. Email terverifikasi wajib sebelum pairing perangkat, menghubungkan proyek, atau mengendalikan jarak jauh.

### Penemuan proyek dan agent

- Repository Git didahulukan; folder Windows biasa dapat ditambah manual.
- Proses agent dan folder kerja boleh dideteksi otomatis dalam cakupan berizin.
- Pengguna dapat mengonfirmasi atau membetulkan hubungan agent–proyek.
- Deteksi otomatis tidak berarti izin membuka seluruh komputer.
- Pemindaian dibatasi ke folder proyek terdaftar dan lokasi coding yang diaktifkan seperti folder tertentu di Documents/Desktop; tidak boleh memindai seluruh drive.
- Connector dimaksudkan mulai otomatis saat Windows aktif dan dapat dinonaktifkan pengguna.

PWA boleh memulai agent baru di latar belakang hanya pada Windows yang tersedia/terhubung; agent terakhir bisa menjadi pilihan awal tetapi dapat diganti. Mulai jarak jauh memerlukan persetujuan biometrik/PIN. Eksekusi latar belakang memakai batas sumber daya bawaan dan profil per proyek untuk durasi maksimum, CPU/RAM, data jaringan, suhu, dan baterai; pengguna dapat menyesuaikannya.

