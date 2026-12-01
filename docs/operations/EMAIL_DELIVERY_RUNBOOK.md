# Email Delivery Runbook

MindEdge uses Resend for production verification and recovery email. These messages contain only account-security copy and a one-time token link; they never contain project names, reports, instructions, or agent output.

## Configuration

1. Verify the sending domain with Resend and create a restricted production API key.
2. Set `RESEND_API_KEY`, `MINDEDGE_EMAIL_FROM`, and the HTTPS PWA origin in `MINDEDGE_PUBLIC_APP_URL`.
3. Create a Resend webhook for `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.failed`, and `email.suppressed` at `https://<relay>/v1/email-events/resend`.
4. Store its `whsec_` signing secret in `RESEND_WEBHOOK_SECRET`.
5. Keep `MINDEDGE_ALLOW_DEVELOPMENT_OUTBOX=false`. A publicly bound relay refuses to start with the development outbox unless this unsafe override is explicit.

Verification links expire after 30 minutes. Recovery links expire after 15 minutes, are single-use, and completing recovery revokes all account sessions and paired endpoint credentials.

## Delivery and outage behavior

Submission uses one idempotency key per token. Network failures, HTTP 408/429/5xx, and Resend concurrent-idempotency conflicts are retried up to three total attempts with bounded exponential delay. Permanent rejection fails immediately. A failed account request returns an error; the raw provider response, recipient address, API key, and one-time token are never written to audit metadata.

Monitor these metadata-only audit events: `email_delivery_attempt`, `email_delivery_retry`, `email_delivery_sent`, `email_delivery_delivered`, `email_delivery_delayed`, `email_delivery_bounced`, and `email_delivery_failed`. Alert on sustained failed/bounced/delayed rates and provider webhook silence. Provider event signatures are checked against the exact raw body and rejected when forged or more than five minutes old.

During a provider outage, preserve the audit trail, confirm provider status, and restore delivery before asking users to repeat account-security actions. Rotate an exposed API key or webhook secret in the provider first, update the relay secret, restart the relay, then verify a new registration and recovery flow. Existing links remain governed by the relay's one-time token expiry.

## Deployment verification

Use a test account on the deployed HTTPS PWA and relay:

1. Register and open the verification link from the delivered message.
2. Sign in, pair a disposable connector endpoint, and confirm both endpoint credentials work.
3. Request recovery and confirm the response is identical for a known and an unknown address.
4. Open the recovery link, change the password, and confirm the old session and both paired endpoint credentials are rejected.
5. Sign in with the new password and pair the connector again.
6. Confirm sent/delivered metadata appears without the recipient address, token, or project content.

The automated relay suite covers this sequence with a provider-shaped transport. A real provider/domain smoke test is still required for each deployment environment.

---

# Runbook Pengiriman Email — Bahasa Indonesia

MindEdge memakai Resend untuk email verifikasi dan pemulihan produksi. Pesan hanya berisi informasi keamanan akun dan tautan token sekali pakai; nama proyek, laporan, instruksi, atau keluaran agent tidak pernah disertakan.

## Konfigurasi

1. Verifikasi domain pengirim di Resend dan buat API key produksi dengan akses terbatas.
2. Atur `RESEND_API_KEY`, `MINDEDGE_EMAIL_FROM`, dan origin PWA HTTPS di `MINDEDGE_PUBLIC_APP_URL`.
3. Buat webhook Resend untuk `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.failed`, dan `email.suppressed` ke `https://<relay>/v1/email-events/resend`.
4. Simpan secret penandatanganan `whsec_` di `RESEND_WEBHOOK_SECRET`.
5. Pertahankan `MINDEDGE_ALLOW_DEVELOPMENT_OUTBOX=false`. Relay yang dibuka ke jaringan publik menolak berjalan dengan outbox pengembangan kecuali override tidak aman ini diaktifkan secara eksplisit.

Tautan verifikasi berlaku 30 menit. Tautan pemulihan berlaku 15 menit, hanya dapat dipakai sekali, dan penyelesaian pemulihan mencabut seluruh sesi akun serta kredensial endpoint terhubung.

## Perilaku pengiriman dan gangguan

Setiap token memakai satu kunci idempotensi. Kegagalan jaringan, HTTP 408/429/5xx, dan konflik idempotensi serentak Resend dicoba ulang hingga total tiga percobaan dengan jeda eksponensial terbatas. Penolakan permanen langsung gagal. Permintaan akun yang gagal menghasilkan error; respons mentah provider, alamat penerima, API key, dan token sekali pakai tidak pernah ditulis ke metadata audit.

Pantau event audit tanpa data sensitif berikut: `email_delivery_attempt`, `email_delivery_retry`, `email_delivery_sent`, `email_delivery_delivered`, `email_delivery_delayed`, `email_delivery_bounced`, dan `email_delivery_failed`. Buat peringatan untuk peningkatan gagal/bounce/tertunda yang berkelanjutan dan webhook provider yang berhenti. Tanda tangan event diverifikasi terhadap raw body persis dan ditolak bila dipalsukan atau berumur lebih dari lima menit.

Saat provider mengalami gangguan, pertahankan audit, periksa status provider, dan pulihkan pengiriman sebelum meminta pengguna mengulangi tindakan keamanan akun. Jika API key atau secret webhook bocor, rotasi terlebih dahulu di provider, perbarui secret relay, mulai ulang relay, lalu uji registrasi dan pemulihan baru. Tautan lama tetap tunduk pada kedaluwarsa token sekali pakai di relay.

## Verifikasi deployment

Gunakan akun uji pada PWA dan relay HTTPS yang telah di-deploy:

1. Daftar lalu buka tautan verifikasi dari pesan yang diterima.
2. Masuk, hubungkan endpoint connector sementara, dan pastikan kedua kredensial endpoint bekerja.
3. Minta pemulihan dan pastikan respons untuk alamat yang dikenal maupun tidak dikenal identik.
4. Buka tautan pemulihan, ubah kata sandi, lalu pastikan sesi lama serta kedua kredensial endpoint ditolak.
5. Masuk dengan kata sandi baru dan hubungkan ulang connector.
6. Pastikan metadata terkirim/diterima terlihat tanpa alamat penerima, token, atau konten proyek.

Suite otomatis relay mencakup urutan tersebut dengan transport yang menyerupai provider. Smoke test pada provider/domain nyata tetap wajib untuk setiap lingkungan deployment.
