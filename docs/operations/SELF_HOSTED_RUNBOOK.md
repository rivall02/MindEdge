# Self-hosted relay operations

Status: documented procedure, **not yet rehearsed on a Docker host**. Do not treat this as managed-deployment parity evidence.

## Deployment

1. Copy `apps/relay/.env.example` to `apps/relay/.env`. Set a unique URL-safe `POSTGRES_PASSWORD`, the exact HTTPS `MINDEDGE_ALLOWED_ORIGIN`, and either the Resend settings (`RESEND_API_KEY`, `MINDEDGE_EMAIL_FROM`, `MINDEDGE_PUBLIC_APP_URL`, `RESEND_WEBHOOK_SECRET`) or an HTTPS `MINDEDGE_TOKEN_DELIVERY_URL`. Keep `.env` out of Git and limit file access to the operator.
2. Terminate TLS at a trusted reverse proxy. Forward only the relay's HTTP/WebSocket traffic to `127.0.0.1:8787`; preserve the `Upgrade` and `Connection` headers for `/v1/realtime`. Serve the PWA over HTTPS and set its relay address to the proxy's HTTPS URL. Never expose PostgreSQL port 5432 or the relay's plain HTTP port publicly.
3. From `apps/relay`, run `docker compose --env-file .env up -d --build`. Confirm `docker compose ps` and `https://<relay-host>/health` returns only `{"status":"ok"}`. Test account email verification and a fresh pairing before inviting users. A successful health response does not prove email, database recovery, or device reachability.

## Backup and restore (PowerShell)

Back up PostgreSQL using a consistent custom-format dump. Run these commands from `apps/relay` with the Compose stack running. Store the dump encrypted with access restricted to the operator; it contains account metadata, endpoint-token hashes, audit metadata, and encrypted project envelopes. Record the relay version and backup timestamp alongside it.

```powershell
docker compose --env-file .env exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/mindedge.dump'
$postgresContainer = docker compose --env-file .env ps -q postgres
docker cp "${postgresContainer}:/tmp/mindedge.dump" .\mindedge.dump
docker compose --env-file .env exec -T postgres rm -f /tmp/mindedge.dump
```

Restore only into a stopped, isolated relay with a matching or compatible schema version. Make a pre-restore backup first. Copy the chosen dump into the PostgreSQL container, restore the database, then start the relay and inspect migration/health logs. Re-pair affected clients if endpoint credentials were revoked after the backup. **These commands require a controlled rehearsal before production use.**

```powershell
docker compose --env-file .env stop relay
$postgresContainer = docker compose --env-file .env ps -q postgres
docker cp .\mindedge.dump "${postgresContainer}:/tmp/mindedge.dump"
docker compose --env-file .env exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists /tmp/mindedge.dump'
docker compose --env-file .env exec -T postgres rm -f /tmp/mindedge.dump
docker compose --env-file .env up -d relay
docker compose --env-file .env logs --tail=100 relay
```

## Retention, upgrade, and incident response

- Expired ciphertext is purged at startup and every `MINDEDGE_OPERATOR_HEALTH_INTERVAL_MS` (default five minutes), whether or not an operator webhook is configured. The public health route exposes no queue depth; the optional operator alert receives metadata only. Backup copies follow the operator's separate retention schedule. Account deletion and a verified backup deletion window are **not yet implemented**.
- Before upgrading, save a backup, record the currently deployed image and migration version, and test the new image against a restored copy. `docker compose --env-file .env up -d --build relay` applies migrations at startup. Rollback of a schema migration is **not established**; restoring the pre-upgrade database and image is the conservative recovery path.
- If a secret or device is compromised, stop exposed traffic, revoke the affected endpoint/account credentials, rotate relay/email/provider secrets, inspect metadata-only audit records, and re-pair. If availability fails, check database health, relay logs, and TLS/WebSocket proxy configuration. Never log or send plaintext reports, pairing secrets, or recovery tokens to the operator webhook.

---

# Operasi relay mandiri — Bahasa Indonesia

Status: prosedur tertulis, **belum dilatih pada host Docker**. Jangan anggap ini bukti kesetaraan dengan deployment terkelola.

## Deployment

1. Salin `apps/relay/.env.example` menjadi `apps/relay/.env`. Atur `POSTGRES_PASSWORD` yang unik dan aman untuk URL, `MINDEDGE_ALLOWED_ORIGIN` HTTPS yang tepat, serta pengaturan Resend (`RESEND_API_KEY`, `MINDEDGE_EMAIL_FROM`, `MINDEDGE_PUBLIC_APP_URL`, `RESEND_WEBHOOK_SECRET`) atau `MINDEDGE_TOKEN_DELIVERY_URL` HTTPS. Jangan masukkan `.env` ke Git dan batasi akses berkas.
2. Akhiri TLS pada reverse proxy tepercaya. Teruskan HTTP/WebSocket ke `127.0.0.1:8787`, termasuk header `Upgrade` dan `Connection` untuk `/v1/realtime`. Sajikan PWA melalui HTTPS dan gunakan alamat HTTPS proxy sebagai alamat relay. Jangan buka port PostgreSQL 5432 atau HTTP relay langsung ke publik.
3. Dari `apps/relay`, jalankan `docker compose --env-file .env up -d --build`. Periksa `docker compose ps` dan `https://<host-relay>/health` yang hanya mengembalikan `{"status":"ok"}`. Uji email verifikasi akun dan pairing baru sebelum digunakan. Status health tidak membuktikan email, pemulihan database, atau keterjangkauan perangkat.

## Pencadangan dan pemulihan (PowerShell)

Gunakan perintah PowerShell pada bagian Inggris untuk membuat dump PostgreSQL format custom dan memulihkannya. Jalankan dari `apps/relay`. Simpan dump dalam media terenkripsi dengan akses terbatas; dump berisi metadata akun, hash token endpoint, metadata audit, dan envelope proyek terenkripsi. Catat versi relay serta waktu cadangan. Sebelum pemulihan, hentikan relay dan buat cadangan kondisi terakhir. Pulihkan hanya pada skema yang cocok atau kompatibel, hidupkan relay, periksa log dan health, lalu pairing ulang jika kredensial endpoint telah dicabut setelah waktu cadangan. **Latihan pemulihan terkendali masih wajib dilakukan.**

## Retensi, pembaruan, dan insiden

- Ciphertext kedaluwarsa dibersihkan saat startup dan setiap `MINDEDGE_OPERATOR_HEALTH_INTERVAL_MS` (bawaan lima menit), termasuk tanpa webhook operator. Health publik tidak membuka jumlah antrean; pemberitahuan operator opsional hanya berisi metadata. Salinan cadangan memiliki jadwal retensi terpisah. Penghapusan akun dan jendela penghapusan cadangan yang teruji **belum dibuat**.
- Sebelum upgrade, simpan cadangan, catat image dan versi migrasi, lalu uji image baru pada salinan hasil pemulihan. `docker compose --env-file .env up -d --build relay` menerapkan migrasi saat startup. Rollback migrasi skema **belum tersedia**; pemulihan database dan image sebelum upgrade adalah jalur aman.
- Jika rahasia atau perangkat bocor, hentikan lalu lintas, cabut kredensial endpoint/akun, rotasi rahasia relay/email/provider, periksa audit metadata, lalu pairing ulang. Jika layanan gagal, periksa database, log relay, serta proxy TLS/WebSocket. Jangan catat atau kirim laporan plaintext, rahasia pairing, atau token pemulihan ke webhook operator.
