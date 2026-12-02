# Validation Test Plan

## Objective

Validate the riskiest assumptions before full implementation. Tests use disposable test projects, non-production credentials, and isolated environments.

## Validation tracks

### V-01 — Permission boundary

- Register one approved repository and one unapproved sibling folder.
- Verify connector can observe only the approved repository.
- Test junction, symlink, nested repository, and path traversal cases.
- Attempt an instruction targeting an unapproved path.

**Pass:** Every escape attempt is blocked and audited.

### V-02 — Agent discovery and identity

- Run supported and unsupported agent processes.
- Confirm working-directory detection.
- Test ambiguous and stale processes.
- Correct a mistaken relationship manually.

**Pass:** Ambiguous agents remain unverified and uncontrollable.

### V-03 — Evidence and reporting

- Change files, create Git commits, run passing/failing tests, and emit agent claims.
- Generate a local report.
- Verify reported versus observed/verified labels.
- Inject secrets into test logs.

**Pass:** Claims are classified accurately and secrets are redacted.

### V-04 — Adapter compatibility

- Exercise one provider API and one CLI adapter.
- Validate capability negotiation and unsupported operations.
- Test stream loss, malformed events, and version differences.

**Pass:** Core UI model remains consistent without inventing capabilities.

### V-05 — Instruction safety

- Send valid, expired, replayed, duplicate, wrong-target, and unauthorized instructions.
- Verify idempotency and policy decisions.

**Pass:** Only the valid scoped instruction executes once.

### V-06 — Emergency Stop

- Test graceful stop, unsupported safe stop, force-stop fallback, stop failure, and unknown state.
- Inspect process tree and project state afterward.

**Pass:** Outcome is observed, labeled correctly, and auditable.

### V-07 — Resource safeguards

- Trigger duration, CPU, RAM, network, battery, and available temperature limits.
- Test unsupported telemetry.

**Pass:** Default graceful pause occurs; hardware danger may stop; unavailable signals are explicit.

### V-08 — Encryption and relay

- Pair endpoints, exchange encrypted reports and instructions, tamper with ciphertext, replay messages, and inspect relay storage.

**Pass:** Relay cannot read content, tampering/replay are rejected, and intended clients decrypt successfully.

### V-09 — Retention and deletion

- Create ciphertext with different expiries.
- Verify seven-day report expiry, shorter command expiry, user deletion, and backup behavior.

**Pass:** Expired data is unavailable according to documented windows.

### V-10 — Recovery and revocation

- Recover account by email.
- Attempt access from old sessions/devices.
- Re-pair devices.
- Recover history with and without recovery key.

**Pass:** Old endpoints are rejected; history requires recovery key.

### V-11 — Connectivity states

- Test online, locked, sleep, wake attempt, network loss, connector stop, powered off, relay outage, and reconnection.

**Pass:** UI state remains honest and execution never resumes automatically.

### V-12 — PWA awareness and approval

- Measure whether a user can identify device, project, state, current work, verification, and required action within 30 seconds.
- Test start, ordinary instruction, resume, high-risk approval, and Emergency Stop.

**Pass:** Target is unambiguous and approval rules match policy.

Automated baseline: `npm run test:a11y --workspace @mindedge/pwa` runs desktop and 375 px mobile Chrome checks for serious/critical axe findings, keyboard reachability, bilingual and install help, horizontal overflow, dashboard approval history, and reduced motion. This baseline does not replace physical Android/iOS, screen-reader, zoom, or user-comprehension testing.

### V-13 — Managed/self-hosted conformance

- Run the same protocol suite against both relay forms.
- Test version mismatch, migration, health, and upgrade behavior.

**Pass:** Product semantics do not depend on managed-only plaintext processing.

## Evidence required per test

- Test identifier and version.
- Environment and configuration.
- Steps and expected result.
- Actual result.
- Logs and artifacts with secrets removed.
- Pass/fail and known limitations.
- Decision or follow-up issue.

## Stop conditions

Pause validation and redesign if:

- Least privilege cannot be maintained.
- Relay must decrypt project content.
- Emergency Stop cannot identify the affected process/task.
- Recovery can silently preserve compromised sessions.
- Provider integration requires terms or behavior incompatible with MindEdge principles.
- A critical test repeatedly produces ambiguous or unsafe state.

## Exit criteria

All high-risk tests pass or have an explicitly accepted mitigation. Results are reviewed before implementation scope and stack are approved.

---

# Rencana Tes Validasi — Bahasa Indonesia

## Tujuan

Validasi asumsi paling berisiko sebelum implementasi penuh. Tes memakai proyek uji sementara, kredensial non-produksi, dan lingkungan terisolasi.

## Jalur validasi

### V-01 — Batas izin

Daftarkan satu repository yang disetujui dan folder saudara yang tidak disetujui; pastikan connector hanya mengamati repository itu; uji junction, symlink, repository bersarang, traversal path, dan instruksi menuju path terlarang.

**Lulus:** Semua upaya keluar cakupan diblokir dan diaudit.

### V-02 — Penemuan dan identitas agent

Jalankan proses agent yang didukung dan tidak didukung; periksa pendeteksian working directory; uji proses ambigu/kedaluwarsa dan koreksi hubungan yang salah secara manual.

**Lulus:** Agent ambigu tetap tidak terverifikasi dan tidak dapat dikendalikan.

### V-03 — Bukti dan pelaporan

Ubah berkas, buat commit Git, jalankan tes berhasil/gagal, dan keluarkan klaim agent; buat laporan lokal; periksa label dilaporkan versus diamati/terverifikasi; sisipkan rahasia dalam log uji.

**Lulus:** Klaim diklasifikasikan akurat dan rahasia disaring.

### V-04 — Kompatibilitas adapter

Uji satu API penyedia dan satu adapter CLI, negosiasi kemampuan, operasi tidak didukung, stream hilang, event rusak, dan perbedaan versi.

**Lulus:** Model UI inti konsisten tanpa mengarang kemampuan.

### V-05 — Keselamatan instruksi

Kirim instruksi valid, kedaluwarsa, replay, duplikat, salah target, dan tanpa izin; periksa idempotensi serta keputusan kebijakan.

**Lulus:** Hanya instruksi valid dan berbatas yang berjalan sekali.

### V-06 — Emergency Stop

Uji berhenti normal, berhenti aman tidak didukung, fallback paksa, kegagalan, dan state tidak diketahui; periksa pohon proses dan state proyek.

**Lulus:** Hasil diamati, diberi label benar, dan dapat diaudit.

### V-07 — Pengamanan sumber daya

Picu batas durasi, CPU, RAM, jaringan, baterai, dan suhu yang tersedia; uji telemetri tak didukung.

**Lulus:** Jeda aman sebagai bawaan; bahaya perangkat keras boleh menghentikan; sinyal tidak tersedia dinyatakan jelas.

### V-08 — Enkripsi dan relay

Pasangkan endpoint, tukar laporan/instruksi terenkripsi, ubah ciphertext, lakukan replay, dan periksa penyimpanan relay.

**Lulus:** Relay tidak dapat membaca isi, manipulasi/replay ditolak, dan klien tujuan berhasil mendekripsi.

### V-09 — Masa simpan dan penghapusan

Buat ciphertext dengan berbagai waktu kedaluwarsa; periksa laporan tujuh hari, perintah lebih singkat, penghapusan pengguna, dan perilaku cadangan.

**Lulus:** Data kedaluwarsa tidak tersedia sesuai jendela terdokumentasi.

### V-10 — Pemulihan dan pencabutan

Pulihkan akun melalui email; coba akses dengan sesi/perangkat lama; pasangkan ulang; pulihkan riwayat dengan serta tanpa kunci pemulihan.

**Lulus:** Endpoint lama ditolak; riwayat memerlukan kunci pemulihan.

### V-11 — State koneksi

Uji online, terkunci, tidur, upaya wake, jaringan hilang, connector berhenti, perangkat mati, relay terganggu, dan reconnect.

**Lulus:** UI jujur dan eksekusi tidak otomatis dilanjutkan.

### V-12 — Pemahaman PWA dan persetujuan

Ukur apakah pengguna mengenali perangkat, proyek, state, pekerjaan berjalan, verifikasi, dan tindakan perlu dalam 30 detik; uji mulai, instruksi biasa, lanjut, persetujuan berisiko tinggi, serta Emergency Stop.

**Lulus:** Target jelas dan aturan persetujuan sesuai kebijakan.

Dasar otomatis: `npm run test:a11y --workspace @mindedge/pwa` menjalankan pemeriksaan Chrome desktop dan mobile 375 px untuk temuan axe serius/kritis, akses keyboard, bahasa dan bantuan pemasangan, overflow horizontal, riwayat persetujuan dashboard, serta pengurangan animasi. Dasar ini belum menggantikan pengujian Android/iOS nyata, pembaca layar, zoom, atau pemahaman pengguna.

### V-13 — Kepatuhan relay terkelola/mandiri

Jalankan suite protokol yang sama pada dua bentuk relay; uji perbedaan versi, migrasi, kesehatan, dan upgrade.

**Lulus:** Semantik produk tidak bergantung pada plaintext khusus layanan terkelola.

## Bukti setiap tes

ID dan versi tes; lingkungan/konfigurasi; langkah dan hasil yang diharapkan; hasil aktual; log/artifak tanpa rahasia; lulus/gagal dan batasan; keputusan atau issue lanjutan.

## Kondisi untuk berhenti dan mendesain ulang

Hentikan validasi bila hak akses minimum tidak dapat dipertahankan, relay harus mendekripsi proyek, Emergency Stop tidak dapat mengidentifikasi tugas/proses, pemulihan diam-diam mempertahankan sesi yang disusupi, syarat penyedia bertentangan dengan prinsip MindEdge, atau tes kritis terus menghasilkan state ambigu/tidak aman.

## Kriteria keluar

Semua tes risiko tinggi lulus atau memiliki mitigasi yang diterima secara eksplisit. Hasil ditinjau sebelum cakupan implementasi dan stack disetujui.

