# ADR 0001 — Hybrid local execution and encrypted relay

- **Date:** 2026-11-30
- **Status:** Accepted for validation

## Context

MindEdge must let a personal user monitor and control agents on Windows devices from a mobile PWA without uploading project execution or plaintext reports to a central service.

## Decision

Use a hybrid architecture:

- Projects and agents execute locally on Windows.
- A least-privileged Windows Connector observes and controls approved scope.
- A managed or self-hosted relay routes and retains end-to-end encrypted messages.
- A PWA decrypts reports and sends authenticated instructions.

## Alternatives considered

- Fully local: insufficient for reliable out-of-network access.
- Fully hosted execution: conflicts with the initial local-device problem and data-control goals.
- Plaintext managed relay: simpler processing but violates the approved privacy boundary.

## Consequences

- Key lifecycle, device pairing, revocation, and recovery become core architecture concerns.
- Relay-side plaintext search and report generation are unavailable.
- Windows Connector security is critical.
- Managed and self-hosted relays require protocol parity.

## Validation

Follow `.intro/docs/VALIDATION_TEST_PLAN.md` before production implementation.

---

# ADR 0001 — Eksekusi lokal hibrida dan relay terenkripsi — Bahasa Indonesia

- **Tanggal:** 2026-11-30
- **Status:** Diterima untuk validasi

## Konteks

MindEdge harus memungkinkan pengguna pribadi memantau dan mengendalikan agent pada perangkat Windows melalui PWA seluler tanpa mengunggah eksekusi proyek atau laporan plaintext ke layanan pusat.

## Keputusan

Gunakan arsitektur hibrida:

- Proyek dan agent berjalan secara lokal di Windows.
- Connector Windows dengan hak akses minimum mengamati dan mengendalikan cakupan yang telah disetujui.
- Relay terkelola atau dihosting sendiri meneruskan dan menyimpan sementara pesan terenkripsi ujung ke ujung.
- PWA mendekripsi laporan dan mengirim instruksi terautentikasi.

## Alternatif yang dipertimbangkan

- Sepenuhnya lokal: kurang memadai untuk akses yang andal dari luar jaringan.
- Eksekusi sepenuhnya di hosting: bertentangan dengan masalah awal pada perangkat lokal dan tujuan kendali data.
- Relay terkelola dengan plaintext: lebih sederhana diproses, tetapi melanggar batas privasi yang disetujui.

## Konsekuensi

- Siklus hidup kunci, pairing perangkat, pencabutan, dan pemulihan menjadi perhatian inti arsitektur.
- Pencarian plaintext dan pembuatan laporan di sisi relay tidak tersedia.
- Keamanan Connector Windows sangat penting.
- Relay terkelola dan yang dihosting sendiri harus setara secara protokol.

## Validasi

Ikuti `.intro/docs/VALIDATION_TEST_PLAN.md` sebelum implementasi produksi.

