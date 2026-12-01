# Windows Connector Specification

## Purpose

The Windows Connector is MindEdge's trusted local execution boundary. It observes approved projects and agent processes, generates evidence-based reports locally, enforces policy and resource safeguards, and exchanges end-to-end encrypted messages with trusted clients through the relay.

## Responsibilities

- Register and identify the Windows device.
- Pair with one verified personal account using a one-time QR flow.
- Start automatically in the background while remaining user-disableable.
- Maintain an explicit allow-list of projects, folders, agents, and capabilities.
- Detect supported agent processes and candidate working directories within approved scope.
- Collect process, Git, file-change, command, test, build, and resource evidence.
- Normalize adapter events using `ADAPTER_CONTRACT.md`.
- Generate concise reports locally.
- Redact secrets before encryption or relay transmission.
- Accept authenticated, scoped instructions.
- Start, pause, resume, safely stop, or force-stop agents according to capability and policy.
- Enforce duration, CPU, RAM, network, temperature, and battery safeguards.
- Maintain local audit records and synchronize encrypted report data.

## Non-responsibilities

- Scanning entire drives by default.
- Uploading project source code to the relay.
- Storing account passwords or provider credentials in general logs.
- Granting itself new permissions.
- Resuming work automatically after reconnect, wake, recovery, or a safety pause.
- Treating model output as authorization.

## Proposed internal modules

| Module | Responsibility |
|---|---|
| Device Identity | Device key material, registration, pairing, and revocation |
| Policy Engine | Permission, approval, risk, and resource-limit decisions |
| Project Registry | Approved repositories/folders and per-project profiles |
| Agent Registry | Installed/detected adapters and capability maps |
| Process Observer | Approved process discovery and lifecycle observation |
| Evidence Collector | Git, files, commands, tests, builds, logs, and resources |
| Report Generator | Local evidence-backed summaries |
| Command Dispatcher | Validated instructions and lifecycle controls |
| Safety Controller | Graceful pause, Emergency Stop, and force-stop fallback |
| Secure Transport | Encryption, relay connection, retries, and cursors |
| Local Audit Store | Security-relevant local events and diagnostic history |

These are logical modules and do not require separate processes.

## Permission model

The connector operates with minimum required privileges. Access is granted by capability and scope:

- Device capability: read status, wake configuration, or resource metrics.
- Project capability: read metadata, observe changes, execute approved tasks.
- Agent capability: observe, instruct, start, pause, resume, or stop.
- Folder scope: explicit project roots and user-enabled coding directories.
- Time scope: active session, persistent project permission, or one-time action.

Administrative elevation must be exceptional, explicit, time-bounded, and auditable. Normal monitoring must not require administrator privileges.

## Project registration

1. User explicitly adds a Git repository or folder.
2. Connector resolves and canonicalizes the path.
3. Connector verifies the target remains inside the approved root.
4. User selects allowed capabilities.
5. Connector records project identity and local policy.
6. Auto-detected agents are offered for confirmation.

Symlinks, junctions, network paths, removable media, and nested repositories require explicit handling and must not silently escape the approved scope.

## Agent discovery

Agent discovery may use approved process metadata, command line, working directory, adapter registration, local session artifacts, or official hooks. Detection produces a candidate relationship, not immediate trust.

Ambiguous relationships are marked `unverified` and cannot receive remote instructions until confirmed.

## Evidence collection

Evidence is collected only within approved scope:

- Process state and exit code.
- Git branch, status, commit, and diff metadata.
- File-change metadata; file contents only when required and permitted locally.
- Command start, completion, exit code, duration, and redacted output.
- Test/build command result and artifact reference.
- Agent-reported events.
- CPU, RAM, network, battery, and available temperature signals.

The connector distinguishes observed, verified, reported, inferred, and conflicting evidence.

## Instruction flow

1. Receive an encrypted request.
2. Verify sender, device, project, task, expiry, nonce/idempotency key, and signature/authentication context.
3. Decrypt locally.
4. Evaluate permission, approval state, risk, and resource policy.
5. Reject ambiguous or stale targets.
6. Dispatch through the selected adapter.
7. Observe acknowledgement and resulting state.
8. Record audit event.
9. Generate and encrypt an updated report.

## Lifecycle controls

- **Start:** Requires connected device, approved project/agent, bounded instruction, and biometric/PIN approval.
- **Pause:** Prefer an adapter-supported safe boundary; otherwise report unsupported.
- **Resume:** Requires approval after reconnect, wake, recovery, or safety pause.
- **Safe stop:** Request supported graceful termination and verify final state.
- **Emergency Stop:** Attempt safe stop first unless immediate hardware/security risk requires force stop.
- **Force stop:** Terminate the scoped Windows process tree, mark degraded, and inspect resulting state.

No stop request is considered successful until the process/task state is observed.

## Resource safeguards

Each project has a safe default profile and optional Light, Normal, or Intensive profile. Limits cover maximum duration, CPU/RAM, network transfer, battery level, and temperature where reliable telemetry exists.

Default response to a limit is graceful pause, report, and wait for approval. Critical hardware-safety conditions may trigger protective stop. Unsupported telemetry must be shown as unavailable rather than assumed safe.

## Background and update behavior

- Connector starts with Windows using the least-privileged supported mechanism.
- User can pause, disable, repair, or uninstall it locally.
- Updates require integrity verification and a rollback strategy.
- A failed update must not leave uncontrolled agent processes.
- Connector version and adapter versions are visible in the PWA.

## Local storage

Store only what is required for device identity, project policy, adapter configuration, encrypted queues, local audit, and short-term recovery. Provider credentials use an OS-protected credential boundary. Logs have explicit retention and redaction.

## Acceptance criteria

- An approved test project is observable while an unapproved folder remains inaccessible.
- An ambiguous process is not automatically controlled.
- Reports identify evidence provenance.
- Secrets are redacted before transmission.
- Duplicate instructions do not execute twice.
- Reconnect restores status but never resumes work without approval.
- Emergency Stop returns an observed final state.
- Connector can be disabled locally.
- Revoked devices cannot exchange new messages.

---

# Spesifikasi Connector Windows — Bahasa Indonesia

## Tujuan

Connector Windows adalah batas eksekusi lokal tepercaya MindEdge. Ia mengamati proyek dan proses agent yang disetujui, membuat laporan berbasis bukti secara lokal, menegakkan kebijakan dan pengamanan sumber daya, serta bertukar pesan terenkripsi ujung ke ujung melalui relay.

## Tanggung jawab

- Daftarkan dan kenali perangkat Windows.
- Pasangkan ke satu akun pribadi terverifikasi melalui QR sekali pakai.
- Mulai otomatis di latar belakang namun dapat dinonaktifkan pengguna.
- Simpan daftar izin eksplisit proyek, folder, agent, dan kemampuan.
- Temukan proses agent yang didukung dan calon working directory dalam cakupan disetujui.
- Kumpulkan bukti proses, Git, perubahan berkas, perintah, tes, build, dan sumber daya.
- Normalkan event adapter menurut `ADAPTER_CONTRACT.md`.
- Buat laporan singkat secara lokal dan saring rahasia sebelum enkripsi/pengiriman.
- Terima instruksi terautentikasi dengan cakupan jelas.
- Mulai, jeda, lanjut, berhenti aman, atau berhenti paksa agent menurut kemampuan/kebijakan.
- Tegakkan batas durasi, CPU, RAM, jaringan, suhu, dan baterai.
- Simpan audit lokal dan sinkronkan data laporan terenkripsi.

## Bukan tanggung jawab

Memindai seluruh drive secara bawaan; mengunggah source code ke relay; menyimpan kata sandi/kredensial penyedia dalam log umum; memberi diri sendiri izin baru; melanjutkan pekerjaan otomatis setelah reconnect, wake, pemulihan, atau jeda keselamatan; menganggap output model sebagai otorisasi.

## Modul internal yang diusulkan

| Modul | Tanggung jawab |
|---|---|
| Device Identity | Materi kunci, pendaftaran, pairing, dan pencabutan perangkat |
| Policy Engine | Keputusan izin, persetujuan, risiko, dan sumber daya |
| Project Registry | Repository/folder disetujui dan profil per proyek |
| Agent Registry | Adapter terpasang/terdeteksi dan peta kemampuan |
| Process Observer | Penemuan proses berizin dan pengamatan siklus hidup |
| Evidence Collector | Bukti Git, berkas, perintah, tes, build, log, sumber daya |
| Report Generator | Ringkasan lokal berbasis bukti |
| Command Dispatcher | Instruksi tervalidasi dan kendali siklus hidup |
| Safety Controller | Jeda aman, Emergency Stop, fallback paksa |
| Secure Transport | Enkripsi, koneksi relay, percobaan ulang, dan cursor |
| Local Audit Store | Event keamanan lokal dan riwayat diagnostik |

Ini modul logis, tidak wajib menjadi proses terpisah.

## Model izin

Connector memakai hak minimum. Izin dibatasi kemampuan dan cakupan: perangkat (status, konfigurasi wake, metrik), proyek (metadata, perubahan, eksekusi tugas disetujui), agent (amati, instruksikan, mulai, jeda, lanjut, berhenti), folder (root proyek dan lokasi coding diaktifkan), serta waktu (sesi aktif, izin proyek permanen, atau tindakan sekali pakai). Hak administrator harus luar biasa, eksplisit, terbatas waktu, dan dapat diaudit; pemantauan normal tidak membutuhkannya.

## Pendaftaran proyek

1. Pengguna menambahkan repository Git atau folder secara eksplisit.
2. Connector menyelesaikan path kanonis.
3. Connector memeriksa target tetap dalam root disetujui.
4. Pengguna memilih kemampuan yang diizinkan.
5. Connector mencatat identitas proyek dan kebijakan lokal.
6. Agent terdeteksi otomatis ditawarkan untuk dikonfirmasi.

Symlink, junction, path jaringan, media lepas, dan repository bersarang memerlukan penanganan eksplisit dan tidak boleh keluar cakupan secara diam-diam.

## Penemuan agent

Penemuan boleh memakai metadata proses berizin, command line, working directory, pendaftaran adapter, artifak sesi lokal, atau hook resmi. Hasil deteksi adalah calon hubungan, bukan kepercayaan langsung. Hubungan ambigu berlabel `unverified` dan tidak dapat menerima instruksi jarak jauh sebelum dikonfirmasi.

## Pengumpulan bukti

Hanya dalam cakupan disetujui: state/exit code proses; branch, status, commit, metadata diff Git; metadata perubahan berkas (isi hanya bila perlu dan diizinkan lokal); awal/akhir/exit code/durasi/output disaring perintah; hasil tes/build dan referensi artifak; event yang dilaporkan agent; sinyal CPU, RAM, jaringan, baterai, dan suhu yang tersedia. Connector membedakan bukti diamati, terverifikasi, dilaporkan, disimpulkan, dan bertentangan.

## Alur instruksi

1. Terima permintaan terenkripsi.
2. Verifikasi pengirim, perangkat, proyek, tugas, kedaluwarsa, nonce/kunci idempotensi, serta konteks tanda tangan/autentikasi.
3. Dekripsi secara lokal.
4. Evaluasi izin, persetujuan, risiko, dan kebijakan sumber daya.
5. Tolak target ambigu atau kedaluwarsa.
6. Kirim melalui adapter terpilih.
7. Amati penerimaan dan state hasil.
8. Catat event audit.
9. Buat dan enkripsi laporan terbaru.

## Kendali siklus hidup

- **Mulai:** Perangkat terhubung, proyek/agent disetujui, instruksi berbatas, dan persetujuan biometrik/PIN.
- **Jeda:** Utamakan titik aman yang didukung adapter; bila tidak ada, nyatakan tidak didukung.
- **Lanjut:** Butuh persetujuan setelah reconnect, wake, pemulihan, atau jeda keselamatan.
- **Berhenti aman:** Minta terminasi normal yang didukung dan verifikasi state akhir.
- **Emergency Stop:** Coba berhenti aman dahulu kecuali bahaya perangkat keras/keamanan mendesak memerlukan paksa.
- **Berhenti paksa:** Hentikan pohon proses Windows berbatas, beri label degradasi, dan periksa state hasil.

Permintaan berhenti belum sukses sampai state proses/tugas teramati.

## Pengamanan sumber daya

Setiap proyek memiliki profil aman bawaan dan profil Light, Normal, atau Intensive opsional. Batas mencakup durasi, CPU/RAM, data jaringan, baterai, dan suhu bila telemetri dapat dipercaya. Respons bawaan adalah jeda normal, laporan, dan menunggu persetujuan. Bahaya perangkat keras kritis boleh memicu berhenti pelindung. Telemetri tidak didukung ditampilkan tidak tersedia, bukan diasumsikan aman.

## Perilaku latar belakang dan pembaruan

Connector dimaksudkan mulai bersama Windows melalui mekanisme hak minimum; pengguna dapat menjeda, menonaktifkan, memperbaiki, atau mencopot secara lokal; pembaruan perlu verifikasi integritas/rollback; kegagalan pembaruan tidak boleh meninggalkan agent tanpa kendali; versi connector/adapter terlihat di PWA. Sebagian adalah persyaratan yang belum diimplementasikan pada CLI saat ini.

## Penyimpanan lokal

Simpan hanya yang diperlukan bagi identitas perangkat, kebijakan proyek, konfigurasi adapter, antrean terenkripsi, audit lokal, dan pemulihan jangka pendek. Kredensial penyedia memakai batas penyimpanan terlindungi OS. Log memiliki masa simpan dan penyaringan jelas.

## Kriteria penerimaan

- Proyek uji disetujui dapat diamati dan folder tak disetujui tidak dapat diakses.
- Proses ambigu tidak otomatis dikendalikan.
- Laporan menunjukkan asal bukti.
- Rahasia disaring sebelum transmisi.
- Instruksi duplikat tidak berjalan dua kali.
- Reconnect memulihkan status tanpa melanjutkan pekerjaan otomatis.
- Emergency Stop menghasilkan state akhir teramati.
- Connector dapat dinonaktifkan lokal.
- Perangkat dicabut tidak dapat bertukar pesan baru.

