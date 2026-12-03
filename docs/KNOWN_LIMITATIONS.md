# Known limitations

MindEdge is a development MVP. Use disposable projects and test accounts while validating it.

- The generic allow-listed test agent works locally. The experimental Codex CLI adapter is version-verified for `codex-cli 0.171.0-alpha.13.2`; other versions fail closed until revalidated. It observes bounded lifecycle event metadata, not progress text, logs, agent messages, or command text. Safe stop is unsupported, while an explicitly approved force-stop fallback is available.
- The PWA shows encrypted reports and bounded controls, but the reported device state is a timestamped snapshot, not a guaranteed live agent state. The PWA install flow has not been verified on Android, iPhone, or iPad.
- A relay and Windows connector can exchange encrypted messages locally. Remote mobile access, TLS deployment, managed hosting parity, and disaster recovery have not been rehearsed.
- Telegram and WhatsApp generic alert adapters and account opt-in have local tests. Neither provider has been validated end to end with a live account. Notification delivery is best effort.
- CPU, duration, working-set RAM, and battery checks run locally. Network-use and temperature enforcement are unavailable; evidence reports them as unavailable.
- The connector has a per-user background task helper but no signed installer or verified update/rollback lifecycle.
- Memory is stored only in this browser. It does not sync, and it is lost if browser data is cleared or the passphrase is forgotten. Secret detection catches obvious credentials only. The vault has not been independently reviewed, and nothing reads memory to give advice yet.
- Pending pairing challenges are held in relay process memory even with PostgreSQL, so a relay restart cancels a pairing in progress.
- Independent cryptographic/application-security, accessibility, and privacy reviews have not been completed. Do not use this build for sensitive or production projects.

See the [open issues](OPEN_ISSUES.md) for acceptance criteria and the [pilot checklist](operations/PILOT_CHECKLIST.md) for validation steps.

---

# Keterbatasan yang diketahui — Bahasa Indonesia

MindEdge masih MVP pengembangan. Gunakan proyek sementara dan akun uji selama validasi.

- Agent uji generik yang diizinkan bekerja secara lokal. Adapter Codex CLI eksperimental telah diverifikasi untuk `codex-cli 0.171.0-alpha.13.2`; versi lain ditolak sampai divalidasi ulang. Adapter hanya mengamati metadata event lifecycle yang dibatasi, bukan teks progres, log, pesan agent, atau teks perintah. Safe stop tidak didukung, sedangkan fallback berhenti paksa tersedia setelah persetujuan eksplisit.
- PWA menampilkan laporan terenkripsi dan kontrol terbatas, tetapi status perangkat adalah ringkasan dengan cap waktu, bukan jaminan status agent langsung. Alur pemasangan PWA belum diverifikasi di Android, iPhone, atau iPad.
- Relay dan connector Windows dapat bertukar pesan terenkripsi secara lokal. Akses seluler jarak jauh, deployment TLS, kesetaraan hosting terkelola, dan pemulihan bencana belum diuji.
- Adapter peringatan umum Telegram dan WhatsApp serta persetujuan akun telah diuji secara lokal. Keduanya belum diuji menyeluruh dengan akun provider aktif. Pengiriman notifikasi bersifat upaya terbaik.
- Pemeriksaan CPU, durasi, RAM working-set, dan baterai berjalan secara lokal. Pembatasan penggunaan jaringan dan suhu belum tersedia; bukti menandainya sebagai tidak tersedia.
- Connector mempunyai bantuan tugas latar per pengguna tetapi belum memiliki installer bertanda tangan atau siklus update/rollback yang diverifikasi.
- Memori hanya tersimpan di browser ini, tidak tersinkron, dan hilang jika data browser dihapus atau frasa sandi terlupa. Deteksi rahasia hanya menangkap kredensial yang jelas. Brankas belum ditinjau independen, dan belum ada fitur yang membaca memori untuk memberi saran.
- Tantangan pairing yang sedang berjalan disimpan di memori proses relay walau memakai PostgreSQL, sehingga restart relay membatalkannya.
- Tinjauan kriptografi/keamanan aplikasi, aksesibilitas, dan privasi independen belum selesai. Jangan gunakan build ini untuk proyek sensitif atau produksi.

Lihat [issue terbuka](OPEN_ISSUES.md) untuk kriteria penerimaan dan [daftar periksa pilot](operations/PILOT_CHECKLIST.md) untuk langkah validasi.
