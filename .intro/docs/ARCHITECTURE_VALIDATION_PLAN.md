# Architecture & Technical Validation Plan

## Approval status

The founder has approved the current MVP direction and the recommendation to validate architecture and technical feasibility before implementation.

## Objective

Select an evidence-backed architecture and technical direction for the approved MVP without prematurely committing to a framework, provider, hosting vendor, or production dependency.

## Approved product boundary

The validation must support the MVP defined in `MVP_BRIEF.md`:

- One personal account owner.
- Multiple Windows devices and projects.
- Mobile PWA as the primary client.
- Windows background connector.
- Managed and self-hosted relay options.
- End-to-end encrypted reports and logs.
- Basic adapters for multiple agents/providers.
- Remote monitoring, instruction, remote start, Emergency Stop, reconnect, and approval controls.

## Validation workstreams

### A. Windows connector

Validate background startup, allow-listed folder and process scope, device identity, QR pairing, agent discovery, Git/folder evidence collection, local report generation, safe pause, force-stop, resource signals, and update/rollback considerations.

**Deliverable:** connector capability and permission boundary report.

### B. Agent adapter contract

Define a normalized model for agent identity, task identity, project scope, lifecycle state, events, logs, errors, test/build evidence, start/instruction/pause/resume/stop capabilities, and unsupported capability reporting.

**Deliverable:** adapter contract proposal and compatibility matrix.

### C. Relay and encryption

Validate device enrollment and revocation, end-to-end key creation, user-held recovery key, encrypted report upload/retrieval, seven-day retention, managed/self-hosted compatibility, account-recovery revocation, and relay inability to read report content.

**Deliverable:** data-flow diagram, key lifecycle, and threat review.

### D. PWA and approval model

Validate email/password login, verified email, QR pairing, device/project selection, PWA installation, status display, adaptive reports, initial-start approval, reconnect/resume approval, high-risk approval, Emergency Stop, and mobile-browser limitations.

**Deliverable:** interaction state model and acceptance criteria.

### E. Connectivity and recovery

Validate online, connector-stopped, network-loss, locked, sleeping, wake-supported, powered-off, relay-unavailable, account-recovery, and device-revocation states.

**Deliverable:** connection state machine and recovery behavior matrix.

### F. Stack evaluation

Compare candidates only after the preceding constraints are clear. Evaluate Windows integration, PWA support, real-time communication, encryption/key management, persistence, adapter extensibility, testing, observability, managed/self-hosted distribution, licensing, and contributor experience.

**Deliverable:** scored technology options with trade-offs and recommendation.

## Recommended sequence

1. Freeze the MVP capability and evidence vocabulary.
2. Define the adapter contract.
3. Validate the Windows permission and process model.
4. Validate the encryption/key lifecycle.
5. Define relay and connection state behavior.
6. Validate PWA interaction and approval states.
7. Compare technical stack candidates.
8. Produce an implementation-ready architecture proposal.

## Architecture decision gates

Do not begin production implementation until the following are approved:

- Connector permission boundary.
- Adapter contract and initial adapter set.
- Encryption and recovery lifecycle.
- Relay managed/self-hosted boundary.
- Connection and reconnect state machine.
- Emergency Stop behavior.
- PWA approval model.
- Initial technology stack and license compatibility.

## Current non-goals

- Building the full application.
- Supporting every agent implementation in production immediately.
- Selecting a cloud provider by convenience.
- Adding Personal, Finance, Knowledge, or broad Automation modules to the first build.
- Optimizing features that have not passed feasibility validation.

---

# Rencana Validasi Arsitektur dan Teknis — Bahasa Indonesia

## Status persetujuan

Pendiri menyetujui arah MVP saat ini dan rekomendasi untuk memvalidasi arsitektur serta kelayakan teknis sebelum implementasi.

## Tujuan

Pilih arsitektur dan arah teknis berbasis bukti bagi MVP tanpa terlalu cepat menetapkan framework, penyedia, vendor hosting, atau dependensi produksi.

## Batas produk yang disetujui

Validasi harus mendukung MVP dalam `MVP_BRIEF.md`:

- Satu pemilik akun pribadi.
- Beberapa perangkat Windows dan proyek.
- PWA seluler sebagai klien utama.
- Connector Windows di latar belakang.
- Pilihan relay terkelola dan yang dihosting sendiri.
- Laporan dan log terenkripsi ujung ke ujung.
- Adapter dasar untuk beberapa agent/penyedia.
- Pemantauan jarak jauh, instruksi, mulai jarak jauh, Emergency Stop, reconnect, dan kontrol persetujuan.

## Jalur validasi

### A. Connector Windows

Validasi startup latar belakang, cakupan folder dan proses dalam daftar izin, identitas perangkat, pairing QR, penemuan agent, pengumpulan bukti Git/folder, laporan lokal, jeda aman, berhenti paksa, sinyal sumber daya, serta pembaruan/rollback.

**Hasil:** laporan kemampuan connector dan batas izin.

### B. Kontrak adapter agent

Definisikan model seragam untuk identitas agent/tugas, cakupan proyek, state siklus hidup, peristiwa, log, kesalahan, bukti tes/build, kemampuan mulai/instruksi/jeda/lanjut/berhenti, dan pelaporan kemampuan yang tidak didukung.

**Hasil:** usulan kontrak adapter dan matriks kompatibilitas.

### C. Relay dan enkripsi

Validasi pendaftaran/pencabutan perangkat, pembuatan kunci ujung ke ujung, kunci pemulihan milik pengguna, unggah/ambil laporan terenkripsi, retensi tujuh hari, kompatibilitas terkelola/mandiri, pencabutan saat pemulihan akun, dan ketidakmampuan relay membaca isi laporan.

**Hasil:** diagram aliran data, siklus hidup kunci, dan tinjauan ancaman.

### D. PWA dan model persetujuan

Validasi login email/kata sandi, email terverifikasi, pairing QR, pemilihan perangkat/proyek, instalasi PWA, status, laporan adaptif, persetujuan saat mulai, persetujuan reconnect/lanjut, persetujuan risiko tinggi, Emergency Stop, dan batasan browser seluler.

**Hasil:** model state interaksi dan kriteria penerimaan.

### E. Konektivitas dan pemulihan

Validasi state online, connector berhenti, jaringan hilang, terkunci, tidur, wake didukung, mati, relay tidak tersedia, pemulihan akun, dan pencabutan perangkat.

**Hasil:** state machine koneksi dan matriks perilaku pemulihan.

### F. Evaluasi stack

Bandingkan kandidat setelah batasan di atas jelas. Nilai integrasi Windows, dukungan PWA, real time, enkripsi/kunci, penyimpanan, ekstensi adapter, tes, observabilitas, distribusi terkelola/mandiri, lisensi, serta pengalaman kontributor.

**Hasil:** opsi teknologi yang diberi skor, kompromi, dan rekomendasi.

## Urutan yang direkomendasikan

1. Bekukan istilah kemampuan dan bukti MVP.
2. Definisikan kontrak adapter.
3. Validasi model izin/proses Windows.
4. Validasi siklus enkripsi dan kunci.
5. Definisikan perilaku relay serta state koneksi.
6. Validasi interaksi dan persetujuan PWA.
7. Bandingkan kandidat stack.
8. Buat usulan arsitektur siap implementasi.

## Gerbang keputusan arsitektur

Jangan mulai implementasi produksi sebelum hal berikut disetujui: batas izin connector; kontrak dan set adapter awal; siklus enkripsi/pemulihan; batas relay terkelola/mandiri; state reconnect; perilaku Emergency Stop; model persetujuan PWA; stack awal dan kompatibilitas lisensi.

## Hal di luar sasaran saat itu

- Membangun aplikasi lengkap.
- Mendukung semua jenis agent langsung dalam produksi.
- Memilih penyedia cloud hanya karena mudah.
- Memasukkan modul Personal, Finance, Knowledge, atau Automation luas ke build pertama.
- Mengoptimalkan fitur yang belum lulus validasi kelayakan.

