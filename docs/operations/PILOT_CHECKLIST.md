# MindEdge pilot checklist

Status: preparation only. No supported-device pilot or independent accessibility/privacy review has been completed.

Automated Chrome coverage now checks the access screen and preview dashboard at desktop and 375 px mobile viewports, including axe serious/critical findings, keyboard focus, overflow, install help, bilingual copy, and reduced motion. Physical mobile platforms and assistive technologies remain required below.

## Test setup

- Record Windows version, connector build, relay build and hosting mode, browser/PWA version, phone/tablet model and OS, and network type. Exclude account identifiers, pairing codes, tokens, project text, and report plaintext from shared evidence.
- Pair at least two Windows devices and two projects. Confirm device/project selection and that an offline cached report belongs to the selected endpoint and displays its original timestamp.
- Use a safe disposable project and test agent. Leave production projects and personal data out of the pilot.

## Measurements and pass conditions

| Scenario | Measure | Pass condition |
| --- | --- | --- |
| Attention report | Time from connector report creation to visible PWA update on each mobile platform | User understands the event within 30 seconds on a healthy connection; record median and worst observed time |
| Reconnect | Disconnect/reconnect Wi-Fi and relay separately; record missing, duplicate, or delayed reports | Inbox reconciliation restores all unexpired reports without replaying a control action |
| Offline | Open cached report with relay unavailable; restart the PWA | Cached ciphertext is readable only while the in-memory paired key remains; stale data is visibly timestamped |
| Resource impact | Windows CPU/RAM, network bytes, temperature telemetry availability, laptop battery drain over a representative session | Record measured impact and unavailable telemetry; do not claim thresholds enforced when telemetry is unavailable |
| Failure recovery | Restart connector/relay, expire a control request, revoke an endpoint, interrupt email delivery | No silent agent resume or unauthorized control; report/receipt state remains honest |
| Accessibility | Keyboard-only navigation, screen reader labels, 200% zoom, narrow Android/iPhone viewport, reduced motion, install prompt | All primary actions reachable and understandable; no clipped controls or forced motion |
| Privacy | Inspect relay database/logs, browser storage, provider notification payloads, backups | No plaintext project reports, instructions, tokens, or pairing secrets in relay logs/notifications |

Record raw timings, device/network conditions, failed cases, and remediation links. Repeat failed scenarios after fixes. The local vertical-slice test on 2026-12-02 measured **908 ms** for connector report generation, encrypted relay delivery, and read/decrypt on one Windows host. It excludes phone network, browser rendering, and user comprehension, so it does not satisfy the pilot's 30-second target.

The current [known limitations](../KNOWN_LIMITATIONS.md), [support process](../../SUPPORT.md), and [private vulnerability reporting route](../../SECURITY.md) are published. An independent security review and supported-device pilot remain pending.

---

# Daftar periksa pilot MindEdge — Bahasa Indonesia

Status: persiapan saja. Pilot perangkat yang didukung dan tinjauan aksesibilitas/privasi independen belum dilakukan.

Cakupan Chrome otomatis kini memeriksa layar akses dan dashboard pratinjau pada viewport desktop dan mobile 375 px, termasuk temuan axe serius/kritis, fokus keyboard, overflow, bantuan pemasangan, teks dua bahasa, dan pengurangan animasi. Platform mobile dan teknologi bantu nyata tetap harus diuji sesuai daftar di bawah.

## Persiapan

- Catat versi Windows, build connector, build relay dan model hosting, versi browser/PWA, model serta OS ponsel/tablet, dan jenis jaringan. Jangan sertakan identitas akun, kode pairing, token, teks proyek, atau laporan plaintext dalam bukti yang dibagikan.
- Pasangkan sedikitnya dua perangkat Windows dan dua proyek. Periksa pemilihan perangkat/proyek serta laporan offline yang harus berasal dari endpoint terpilih dan menampilkan waktu aslinya.
- Gunakan proyek sementara yang aman dan agent uji. Jangan memakai proyek produksi atau data pribadi.

## Pengukuran dan kriteria

| Skenario | Ukur | Kriteria lulus |
| --- | --- | --- |
| Laporan perhatian | Waktu dari pembuatan laporan connector hingga PWA mobile berubah | Pengguna memahami peristiwa dalam 30 detik pada koneksi sehat; catat median dan waktu terburuk |
| Sambungan ulang | Putus/sambungkan Wi-Fi dan relay; catat laporan hilang, ganda, atau terlambat | Rekonsiliasi inbox mengembalikan semua laporan yang belum kedaluwarsa tanpa mengulang tindakan kontrol |
| Offline | Buka laporan cache saat relay mati; mulai ulang PWA | Ciphertext cache hanya terbaca selama kunci pasangan masih di memori; data lama bertanda waktu jelas |
| Dampak sumber daya | CPU/RAM Windows, byte jaringan, ketersediaan suhu, dan pengurangan baterai dalam sesi representatif | Catat dampak terukur dan telemetri yang tidak tersedia; jangan mengklaim ambang ditegakkan saat telemetri tidak tersedia |
| Pemulihan kegagalan | Mulai ulang connector/relay, kedaluwarsakan perintah, cabut endpoint, putus pengiriman email | Agent tidak lanjut diam-diam atau dikendalikan tanpa izin; status laporan/tanda terima jujur |
| Aksesibilitas | Navigasi keyboard, label pembaca layar, zoom 200%, layar Android/iPhone sempit, gerakan dikurangi, prompt instalasi | Semua tindakan utama dapat dicapai dan dipahami; kontrol tidak terpotong dan animasi tidak dipaksakan |
| Privasi | Periksa database/log relay, storage browser, payload notifikasi provider, dan cadangan | Tidak ada laporan proyek, instruksi, token, atau rahasia pairing plaintext di log/notifikasi relay |

Catat waktu mentah, kondisi perangkat/jaringan, kasus gagal, dan tautan perbaikan. Ulangi skenario yang gagal setelah diperbaiki. Tes vertical slice lokal pada 2026-12-02 mengukur **908 ms** untuk pembuatan laporan connector, pengiriman terenkripsi lewat relay, dan baca/dekripsi pada satu host Windows. Angka itu belum mencakup jaringan ponsel, render browser, atau pemahaman pengguna, sehingga belum memenuhi target pilot 30 detik.

[Keterbatasan yang diketahui](../KNOWN_LIMITATIONS.md), [proses dukungan](../../SUPPORT.md), dan [jalur pelaporan kerentanan privat](../../SECURITY.md) kini telah dipublikasikan. Tinjauan keamanan independen dan pilot perangkat yang didukung masih tertunda.
