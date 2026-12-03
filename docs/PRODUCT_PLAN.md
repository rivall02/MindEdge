# Rencana MindEdge: dari MVP sampai selesai

Status: **Disetujui lewat delegasi** (DR-002 di `.intro/docs/DECISION_LOG.md`). Disusun 2026-12-03. Pendiri dapat mengubah urutan kapan saja.

## Mengapa rencana ini ada

`.intro` mendefinisikan MindEdge sebagai platform kecerdasan pribadi dengan filosofi CMMC, enam area produk, memori transparan, dan siklus perbaikan diri. Yang sudah dibangun baru MVP pertamanya: pemantauan dan kendali agent dari jarak jauh. Rencana ini menutup selisih itu secara bertahap, sesuai `ROADMAP.md` (jangan membangun semua modul sekaligus).

## Peta konsep terhadap keadaan sekarang

| Konsep di `.intro` | Keadaan |
|---|---|
| Connect: perangkat, proyek, agent | Sebagian. Pairing, relay, connector Windows, adapter Codex eksperimental |
| Merge: konteks gabungan dengan asal-usul | Awal. Linimasa laporan lintas proyek pada satu perangkat |
| Manage: proyek, pengetahuan, produktivitas, personal, keuangan | Hanya proyek |
| Control: izin, persetujuan, audit, hapus, ekspor | Sebagian. Persetujuan, pemulihan, notifikasi. Izin, ekspor, dan hapus belum punya UI |
| Memory System | Awal. Terenkripsi di browser: usul, setujui, koreksi, arsipkan, hapus, ekspor. Belum ada sinkronisasi |
| Adaptive Intelligence Engine | Belum ada |
| Self-Improvement | Belum ada |

## Fase

Setiap fase selesai hanya bila kriteria keluarnya terbukti lewat tes atau pengukuran. Gerbang mutu di `IMPLEMENTATION_PLAN.md` berlaku untuk semua fase.

| Fase | Isi | Kriteria keluar | Butuh pendiri |
|---|---|---|---|
| 1. Kerangka CMMC | Navigasi Manage, Merge, Connect, Control; Emergency Stop selalu terjangkau; linimasa lintas proyek | Tes desktop dan mobile lulus; pendiri menerima tampilannya | Tinjauan tampilan |
| 2. Fondasi tepercaya | Tes PostgreSQL asli, CI, sinkronisasi dokumen, izin proyek dan hapus/ekspor di Control | CI hijau; relay lulus pada PostgreSQL asli | Persetujuan dependensi dan CI |
| 3. Pilot MVP | Deployment TLS, uji ponsel Android/iOS, issue #7, #8, #10, #12, #13, audit keamanan #1 | Definisi sukses MVP terukur pada perangkat nyata; temuan audit ditangani | Hosting, sertifikat, auditor, biaya |
| 4. Memori | Memori dengan jenis, asal, keyakinan, cakupan, retensi; usul, setujui, koreksi, hapus, ekspor; terenkripsi di sisi klien; menolak rahasia | Pengguna bisa melihat mengapa tiap memori ada, mengoreksi, dan menghapusnya; relay tidak membaca isinya | Keputusan OD-008 |
| 5. Kecerdasan reaktif | Adapter model netral penyedia (termasuk lokal), perakitan konteks, saran bersumber; kebijakan deterministik di luar model | Tiap saran menunjukkan sumbernya; tidak ada aksi tanpa persetujuan | Pilihan penyedia pertama, kebijakan data |
| 6. Perbaikan diri | Evaluasi hasil, umpan balik, memori kesalahan, prosedur tervalidasi | Penurunan kesalahan berulang terukur terhadap baseline | Metrik dan ambang |
| 7. Manage diperluas | Productivity (tugas, jadwal), lalu Knowledge, lalu Personal; satu modul per siklus | Tiap modul memakai konteks bersama dan izinnya sendiri | Urutan modul |
| 8. Finance dan Automation | Pencatatan keuangan tanpa eksekusi transaksi; workflow terjadwal; plugin dengan deklarasi izin | Model ancaman khusus disetujui | Cakupan dan regulasi |
| 9. Rilis sumber terbuka | Setup yang dapat direproduksi, rilis bertanda tangan, batasan transparan | Kontributor baru bisa menjalankan dari nol | Keputusan rilis |

## Kemajuan per 2026-12-03

| Fase | Keadaan |
|---|---|
| 1 | Dibangun; menunggu tinjauan tampilan oleh pendiri |
| 2 | Sebagian. Tes mesin PostgreSQL asli (PGlite) lulus dan menemukan satu bug pendaftaran bersamaan yang sudah diperbaiki. Alur CI sudah ditulis tetapi **belum pernah berjalan** karena belum di-push. Belum ada UI izin proyek |
| 4 | Fondasi dibangun. Belum: pengaturan retensi di UI, nonaktifkan per jenis, penandaan konflik, tingkat sensitivitas di UI, sinkronisasi |

## Keputusan yang dibutuhkan

1. Izin push agar CI berjalan.
2. Hosting, sertifikat penandatanganan, dan auditor untuk fase 3.
3. Penyedia model pertama untuk fase 5. Kandidat awal: model lokal.

## Bukti fase 1 (2026-12-03)

- Dibangun di `apps/pwa`; tes Playwright desktop dan mobile 6/6 lulus, termasuk axe tanpa temuan serius pada keempat tampilan.
- Diperiksa visual hanya dalam mode pratinjau tanpa data. Linimasa dengan laporan nyata belum diperiksa visual.
- Belum diuji pada ponsel fisik. Pendiri belum menerima tampilannya.

---

# English summary

Phase order approved by delegation (DR-002): (1) CMMC shell, (2) trusted foundation: real PostgreSQL tests, CI, doc sync, (3) MVP pilot and independent security review, (4) transparent memory, (5) reactive provider-agnostic intelligence, (6) measured self-improvement, (7) Productivity, Knowledge, Personal, (8) Finance and Automation, (9) open-source release. Phase 1 and the phase 4 foundation are built; the CI workflow has not run yet.
