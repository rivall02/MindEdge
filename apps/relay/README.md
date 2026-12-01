# MindEdge Relay

The relay routes opaque encrypted envelopes between authenticated endpoints. It validates protocol `1.0`, rejects plaintext and replayed message IDs, limits request bodies to 256 KiB, and applies message retention. It cannot decrypt project content.

The local default uses atomic JSON files. Set `DATABASE_URL` for PostgreSQL migrations and durable accounts, ciphertext, audit events, and rate-limit windows. Set `MINDEDGE_OPERATOR_ALERT_WEBHOOK` to receive metadata-only health snapshots, queue depth, expiry purge counts, and abuse alerts; alert delivery failures never block encrypted traffic. This path has automated tests but no production deployment or backup/restore validation. Pairing challenges still live in process memory. The relay also supports generic notification and wake webhooks; neither is a confirmed device wake or a finished WhatsApp/Telegram adapter.

For production account email, configure `RESEND_API_KEY`, `MINDEDGE_EMAIL_FROM`, and an HTTPS `MINDEDGE_PUBLIC_APP_URL`. Configure the Resend webhook signing secret in `RESEND_WEBHOOK_SECRET` and send delivery events to `POST /v1/email-events/resend`. MindEdge retries transient submission failures up to three times with an idempotency key and records metadata-only attempt, retry, sent, delivered, delayed, bounced, and failed events. Verification links expire after 30 minutes; recovery links expire after 15 minutes and recovery revokes sessions and paired endpoints. See [Email delivery runbook](../../docs/operations/EMAIL_DELIVERY_RUNBOOK.md).

For a reproducible local run with the PWA and Windows connector, follow [Try the MindEdge MVP locally](../../docs/TRY_MVP.md). The required CORS setting is `MINDEDGE_ALLOWED_ORIGIN=http://localhost:5173` for that guide. Keep development token outbox files private. TLS termination is required for access beyond the local machine.

---

# Relay MindEdge — Bahasa Indonesia

Relay meneruskan envelope terenkripsi yang tidak dapat dibaca antar endpoint terautentikasi. Relay memvalidasi protokol `1.0`, menolak plaintext dan ID pesan yang dipakai ulang, membatasi isi permintaan hingga 256 KiB, serta menerapkan masa simpan pesan. Relay tidak dapat mendekripsi isi proyek.

Secara bawaan, percobaan lokal memakai berkas JSON atomik. Atur `DATABASE_URL` untuk menggunakan migrasi PostgreSQL serta penyimpanan persisten bagi akun, ciphertext, peristiwa audit, dan jendela pembatasan permintaan. Atur `MINDEDGE_OPERATOR_ALERT_WEBHOOK` untuk menerima ringkasan kesehatan, kedalaman antrean, jumlah data kedaluwarsa yang dibersihkan, dan peringatan penyalahgunaan tanpa konten sensitif; kegagalan webhook tidak memblokir lalu lintas terenkripsi. Jalur ini memiliki tes otomatis, tetapi deployment produksi serta pencadangan/pemulihan belum divalidasi. Tantangan pairing masih tersimpan di memori proses. Relay juga mendukung webhook notifikasi dan wake generik; keduanya bukan bukti perangkat berhasil menyala atau adapter WhatsApp/Telegram yang selesai.

Untuk email akun produksi, atur `RESEND_API_KEY`, `MINDEDGE_EMAIL_FROM`, dan `MINDEDGE_PUBLIC_APP_URL` yang memakai HTTPS. Simpan secret penandatanganan webhook Resend di `RESEND_WEBHOOK_SECRET`, lalu arahkan event pengiriman ke `POST /v1/email-events/resend`. MindEdge mencoba ulang kegagalan pengiriman sementara hingga tiga kali dengan kunci idempotensi dan mencatat event percobaan, pengulangan, terkirim, diterima, tertunda, bounce, serta gagal tanpa alamat email atau token. Tautan verifikasi berlaku 30 menit; tautan pemulihan berlaku 15 menit dan pemulihan mencabut sesi serta endpoint terhubung. Lihat [runbook pengiriman email](../../docs/operations/EMAIL_DELIVERY_RUNBOOK.md).

Untuk menjalankan PWA dan connector Windows secara lokal, ikuti [Coba MVP MindEdge secara lokal](../../docs/TRY_MVP.md). Panduan itu memerlukan `MINDEDGE_ALLOWED_ORIGIN=http://localhost:5173`. Jaga kerahasiaan berkas kotak keluar token pengembangan. Akses dari luar komputer lokal memerlukan terminasi TLS.
