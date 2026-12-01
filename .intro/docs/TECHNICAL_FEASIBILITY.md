# Technical Feasibility & Risk Assessment

## Purpose

This document evaluates whether the current MVP direction is technically realistic before implementation. It identifies the riskiest assumptions and defines validation work. It does not select a final technology stack and does not authorize production development.

## Current MVP topology

```text
Mobile PWA
    ⇅ authenticated, encrypted communication
Managed or self-hosted relay
    ⇅ end-to-end encrypted transport
Windows connector
    ⇅ local permissions and process observation
Projects, Git repositories, folders, and AI agents
```

## Highest-risk assumptions

| ID | Assumption | Risk | Why it matters |
|---|---|---|---|
| R-01 | Different AI agents can expose enough observable state for a common adapter contract. | High | Some agents may not expose structured progress, events, pause, or safe stop. |
| R-02 | A Windows connector can observe approved processes and projects without excessive permissions. | High | Overly broad permissions would violate privacy and least privilege. |
| R-03 | Force-stopping an unsupported agent is sufficiently safe as a fallback. | High | Abrupt termination can leave partial work, locks, or inconsistent state. |
| R-04 | End-to-end encryption can coexist with seven-day retention, PWA access, and user recovery. | High | Key ownership, device enrollment, rotation, and recovery must be designed together. |
| R-05 | A relay can support both managed and self-hosted deployments without behavior divergence. | Medium | Packaging, upgrades, compatibility, and operations can become a second product. |
| R-06 | Remote wake/reconnect is sufficiently available across Windows and network configurations. | High | Wake behavior depends on hardware, power state, network, and router support. |
| R-07 | A PWA can provide the required notification and biometric/PIN experience across mobile browsers. | Medium | Browser and operating-system capabilities vary; native apps may eventually be needed. |
| R-08 | Local report generation can produce accurate, concise summaries from heterogeneous evidence. | Medium | Incomplete or misleading reports would undermine user trust. |
| R-09 | Background resource controls can be measured and enforced safely. | Medium | CPU, memory, temperature, battery, and network telemetry differ by device. |
| R-10 | Multi-device and multi-project targeting can remain understandable for one user. | Medium | Incorrect targeting is a safety and usability risk. |

## Validation priorities

### 1. Windows connector proof of concept

Validate, without broad system access:

- Background startup and disablement.
- Explicit project/folder allow-list.
- Detection of selected processes and working directories.
- Collection of Git, test, build, and process evidence.
- Local report generation.
- Capability-scoped command execution.
- Safe pause and force-stop behavior.
- Resource and hardware-safety signals.
- Connector identity, pairing, revocation, and audit events.

**Pass condition:** The connector can observe and control an approved test project while demonstrating that an unapproved folder and process remain inaccessible.

### 2. Adapter contract validation

Define a provider-neutral event and capability model before implementing many adapters. Each adapter must report:

- Supported capabilities.
- Connection state.
- Task identity and project scope.
- Events and timestamps.
- Logs and errors.
- Evidence references.
- Safe-stop status.
- Unsupported or unavailable operations.

Test one representative agent from each integration category before claiming broad support. Do not assume that similarly named tools have equivalent APIs or permissions.

**Pass condition:** The PWA can render one consistent status model while accurately displaying capability differences.

### 3. Encryption and relay validation

Validate the complete lifecycle:

1. Generate or enroll user encryption keys.
2. Pair a Windows connector and a PWA client.
3. Create a report locally.
4. Encrypt before relay transmission.
5. Store and retrieve ciphertext through the relay.
6. Decrypt only on a trusted user client.
7. Expire data after seven days.
8. Revoke a device.
9. Recover the account through email.
10. Re-pair devices without silently restoring old trust.
11. Restore encrypted history only when the user supplies the recovery key.

**Pass condition:** Relay inspection cannot reveal report contents, and device revocation prevents further access.

### 4. Connectivity and wake validation

Test separately:

- Online laptop with stable connection.
- Temporary network loss.
- Windows locked.
- Windows sleep with supported wake configuration.
- Windows powered off.
- Connector process stopped.
- Relay unavailable.

**Pass condition:** The user always sees an honest state, and reconnect never resumes an agent without explicit approval.

### 5. PWA and approval validation

Validate:

- Login and verified email.
- QR pairing.
- Multi-device and multi-project selection.
- PWA installation and launch from the home screen.
- Status refresh and on-demand reports.
- Initial-start approval.
- Reconnect/resume approval.
- High-risk action approval.
- Emergency Stop acknowledgement.
- Mobile browser limitations and fallback messaging.

**Pass condition:** A user can identify the correct project and act safely without needing a remote desktop session.

## Recommended validation order

1. Define the adapter contract and evidence schema.
2. Validate the Windows connector permission and process model.
3. Validate local report generation and resource safeguards.
4. Validate the end-to-end key and revocation lifecycle.
5. Validate the relay protocol with a minimal test client.
6. Validate PWA flows and approval states.
7. Validate one representative agent per integration category.
8. Reassess scope, risks, and implementation readiness.

## Technical decisions intentionally deferred

- Programming languages and frameworks.
- Database and event-store technology.
- Relay hosting provider.
- Encryption libraries and key hierarchy implementation.
- Windows service versus startup process implementation.
- Wake-on-LAN and power-management mechanism.
- Agent-specific APIs and SDKs.
- PWA framework and notification implementation.
- Exact resource-limit thresholds.

Each decision requires evidence, security review, licensing review, and compatibility with the MVP brief.

## Go/no-go criteria for implementation

Do not begin full MVP implementation until:

- The Windows permission boundary is demonstrated.
- The adapter contract handles unsupported capabilities honestly.
- Emergency Stop behavior is defined and testable.
- End-to-end key lifecycle and recovery behavior are documented.
- Relay revocation and retention are testable.
- Offline, sleep, reconnect, and wake states are represented accurately.
- The PWA can distinguish status, recommendation, approval, and execution.
- The founder approves the implementation scope and technical direction.

## Main recommendation

Start with narrow validation prototypes around the Windows connector, adapter contract, and encryption lifecycle. These areas carry the greatest risk and should be validated before UI polish, broad provider support, or full module expansion.

---

# Kelayakan Teknis dan Penilaian Risiko — Bahasa Indonesia

## Tujuan

Dokumen ini menilai apakah arah MVP realistis secara teknis sebelum implementasi, mengenali asumsi paling berisiko, dan menentukan validasi. Ia tidak memilih tech stack final atau memberi izin pengembangan produksi.

## Topologi MVP

`PWA seluler ⇄ komunikasi terenkripsi terautentikasi ⇄ relay terkelola/mandiri ⇄ transport terenkripsi ujung ke ujung ⇄ Connector Windows ⇄ izin lokal/observasi proses ⇄ proyek, repository Git, folder, dan agent AI`.

## Asumsi paling berisiko

| ID | Asumsi | Risiko | Alasan |
|---|---|---|---|
| R-01 | Agent AI berbeda memberi state teramati yang cukup bagi kontrak adapter bersama | Tinggi | Sebagian tidak menyediakan progres/event/jeda/berhenti aman terstruktur |
| R-02 | Connector mengamati proyek/proses disetujui tanpa izin berlebihan | Tinggi | Izin luas melanggar privasi dan hak minimum |
| R-03 | Berhenti paksa agent tak didukung cukup aman sebagai fallback | Tinggi | Terminasi mendadak dapat meninggalkan pekerjaan/lock/state parsial |
| R-04 | Enkripsi ujung ke ujung cocok dengan retensi tujuh hari, akses PWA, dan pemulihan | Tinggi | Kepemilikan kunci, pendaftaran, rotasi, serta pemulihan saling terkait |
| R-05 | Relay terkelola/mandiri dapat setara | Sedang | Pengemasan, upgrade, kompatibilitas, dan operasi dapat menjadi produk kedua |
| R-06 | Wake/reconnect jarak jauh cukup tersedia di berbagai Windows/jaringan | Tinggi | Bergantung pada perangkat keras, daya, jaringan, dan router |
| R-07 | PWA memberi notifikasi dan biometrik/PIN yang diperlukan pada browser mobile | Sedang | Kemampuan browser/OS berbeda; aplikasi native mungkin diperlukan kelak |
| R-08 | Laporan lokal akurat dan singkat dari bukti beragam | Sedang | Laporan keliru mengurangi kepercayaan |
| R-09 | Batas sumber daya latar belakang dapat diukur dan ditegakkan | Sedang | Telemetri CPU, RAM, suhu, baterai, dan jaringan berbeda tiap perangkat |
| R-10 | Banyak perangkat/proyek tetap mudah ditargetkan oleh satu pengguna | Sedang | Salah target berisiko bagi keselamatan dan kegunaan |

## Prioritas validasi

### 1. Bukti konsep Connector Windows

Tanpa akses sistem luas, validasi startup/penonaktifan latar belakang; daftar izin folder/proyek; deteksi proses dan working directory terpilih; bukti Git/tes/build/proses; laporan lokal; perintah berbatas kemampuan; jeda aman/berhenti paksa; sinyal sumber daya/perangkat keras; identitas/pairing/pencabutan/audit connector.

**Lulus:** Connector mengamati dan mengendalikan proyek uji disetujui sambil membuktikan folder/proses lain tidak dapat diakses.

### 2. Kontrak adapter

Tentukan model event/kemampuan netral penyedia sebelum banyak adapter. Setiap adapter melaporkan kemampuan, koneksi, identitas tugas/cakupan proyek, event/waktu, log/error, referensi bukti, status berhenti aman, dan operasi tidak didukung/tidak tersedia. Uji wakil setiap kategori sebelum mengklaim dukungan luas; nama alat serupa bukan bukti API/izin setara.

**Lulus:** PWA menampilkan satu model status konsisten beserta perbedaan kemampuan yang akurat.

### 3. Enkripsi dan relay

Validasi urutan lengkap: buat/daftarkan kunci pengguna; pasangkan connector/PWA; buat laporan lokal; enkripsi sebelum relay; simpan/ambil ciphertext; dekripsi hanya pada klien tepercaya; kedaluwarsa tujuh hari; cabut perangkat; pulihkan akun melalui email; pairing ulang tanpa memulihkan kepercayaan lama diam-diam; pulihkan riwayat hanya dengan kunci pemulihan pengguna.

**Lulus:** Pemeriksaan relay tidak membuka laporan dan pencabutan perangkat mencegah akses berikutnya.

### 4. Konektivitas dan wake

Uji laptop online, jaringan hilang sementara, Windows terkunci, tidur dengan wake didukung, mati, connector berhenti, dan relay tidak tersedia.

**Lulus:** State selalu jujur dan reconnect tidak melanjutkan agent tanpa persetujuan.

### 5. PWA dan persetujuan

Validasi login/email, pairing QR, pilihan banyak perangkat/proyek, instalasi dari home screen, refresh/laporan atas permintaan, persetujuan mulai/reconnect/risiko tinggi, penerimaan Emergency Stop, dan batas/fallback browser seluler.

**Lulus:** Pengguna mengenali proyek benar dan bertindak aman tanpa remote desktop.

## Urutan validasi yang direkomendasikan

1. Kontrak adapter dan skema bukti.
2. Model izin/proses connector.
3. Laporan lokal dan guard sumber daya.
4. Siklus kunci dan pencabutan ujung ke ujung.
5. Protokol relay dengan klien uji minimal.
6. Alur PWA dan state persetujuan.
7. Satu agent wakil tiap kategori.
8. Nilai ulang cakupan, risiko, dan kesiapan implementasi.

## Keputusan teknis yang sengaja ditunda saat itu

Bahasa/framework, database/event store, penyedia hosting relay, pustaka enkripsi/hierarki kunci, layanan Windows versus proses startup, mekanisme Wake-on-LAN, API/SDK agent, framework/notifikasi PWA, dan ambang sumber daya pasti. Setiap keputusan memerlukan bukti, tinjauan keamanan/lisensi, dan kecocokan brief MVP.

## Kriteria lanjut/tidak lanjut implementasi

Jangan mulai MVP penuh sebelum batas izin Windows terbukti, kontrak adapter jujur soal kemampuan, Emergency Stop dapat diuji, siklus kunci/pemulihan terdokumentasi, pencabutan/retensi relay dapat diuji, state offline/tidur/reconnect/wake akurat, PWA membedakan status/saran/persetujuan/eksekusi, dan pendiri menyetujui cakupan serta arah teknis.

## Rekomendasi utama

Mulai dengan prototipe validasi sempit untuk Connector Windows, kontrak adapter, dan siklus enkripsi. Ketiganya paling berisiko dan perlu divalidasi sebelum polesan UI, dukungan penyedia luas, atau perluasan modul.

