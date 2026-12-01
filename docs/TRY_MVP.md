# Try the MindEdge MVP locally

This guide exercises the verified local path on one Windows computer: account, email verification, pairing, encrypted project report, and a test agent. Use a disposable test account and project. Real Codex/Claude/Gemini adapters and remote mobile deployment are not validated yet.

## Requirements

- Windows 10/11, .NET SDK 10, Node.js 22 or newer, npm, and Git.
- PowerShell terminals. Run all commands from the repository root.
- A browser on the same computer. The PWA uses `http://localhost:5173`; the relay uses `http://127.0.0.1:8787`.

## Build and verify

```powershell
npm.cmd ci
npm.cmd run build:all
npm.cmd run test:e2e
```

The E2E test must end with `PASS: cross-runtime encrypted pairing, report, instruction, idempotency, and emergency stop`. It uses a temporary project and connector identity under `.mindedge/` and removes them after the test. It does not configure your personal connector.

## Start the relay (terminal 1)

```powershell
$env:MINDEDGE_RELAY_DATA = Join-Path (Get-Location) '.mindedge\relay'
$env:MINDEDGE_ALLOWED_ORIGIN = 'http://localhost:5173'
node apps/relay/dist/run.js
```

Keep this terminal open. Check `http://127.0.0.1:8787/health` for `{"status":"ok","queue_depth":0}`. Without `DATABASE_URL`, the relay uses local JSON files for this trial. The development token outbox is `.mindedge/relay/development-token-outbox.jsonl`; it contains one-time verification and recovery secrets. Never commit or share it.

## Start the PWA (terminal 2)

```powershell
npm.cmd run dev --workspace @mindedge/pwa -- --host localhost
```

The PWA now stops with a clear error if port 5173 is occupied. Stop the process using that port, then restart the PWA. If you are using an already running PWA on another port (for example 5174), restart the relay with `MINDEDGE_ALLOWED_ORIGIN` set to the exact PWA origin (for example `http://localhost:5174`). `localhost` and `127.0.0.1` are different browser origins. A mismatch can appear as “The relay could not be reached” even while `/health` works.

The **EN / ID** switch is available on the sign-in, pairing, and dashboard screens. It changes interface guidance without reloading the page and remembers only the language preference. The dashboard explains the local trial and shows report-backed data; it does not display simulated progress or activity. A language change does not translate arbitrary project data supplied by an external agent.

Open `http://localhost:5173`. Leave the relay address at `http://127.0.0.1:8787` and create an account with a password of at least 12 characters. Read the last `verification` token from the outbox in terminal 3:

```powershell
Get-Content .mindedge/relay/development-token-outbox.jsonl -Tail 1
```

Open `http://localhost:5173/?verify=PASTE_TOKEN_HERE`, click **Verify email**, then sign in. The token expires after 30 minutes. Avoid placing this URL in a shared browser history.

## Pair the Windows connector (terminal 3)

```powershell
$connector = 'apps/windows-connector/src/MindEdge.Connector/bin/Debug/net10.0/MindEdge.Connector.dll'
$env:MINDEDGE_STATE_DIR = Join-Path (Get-Location) '.mindedge\connector'
dotnet $connector pair-start http://127.0.0.1:8787
```

Copy `pairing_code` from the output into the PWA pairing form and click **Review and pair**. The code must contain a literal `&secret=` after the pairing ID. If you are using an older connector build that displays `\u0026secret=`, start a fresh pairing and copy the decoded value directly to the clipboard instead:

```powershell
dotnet $connector pair-start http://127.0.0.1:8787 | ConvertFrom-Json | Select-Object -ExpandProperty pairing_code | Set-Clipboard
```

Paste into the PWA, then clear the clipboard after pairing. While the PWA waits, run:

```powershell
dotnet $connector pair-confirm
```

Finish both steps within five minutes. The connector stores its identity under `.mindedge/connector`; protected secrets use Windows DPAPI for the current user. The PWA keeps its pairing key only in memory, so refreshing or closing the tab requires pairing again.

## Send your first project report

Use a Git repository you own. To try the current MindEdge repository:

```powershell
$project = (Get-Location).Path
dotnet $connector register-project my-project $project
dotnet $connector send-report my-project
```

The PWA checks the encrypted inbox every 15 seconds. Look for the report timestamp and project status. `send-report` is manual in this build; the connector's `run` command polls for controls but does not create periodic reports.

## Try the test agent

```powershell
$agent = (Resolve-Path 'apps/windows-connector/tests/MindEdge.Connector.TestAgent/bin/Debug/net10.0/MindEdge.Connector.TestAgent.exe').Path
dotnet $connector configure-adapter my-project adapter_test $agent
dotnet $connector send-report my-project
dotnet $connector run
```

Keep `run` open in terminal 3. The PWA will show the adapter on its next report. Enter a bounded test task under **Start a test agent**, then click **Approve and start**. Starting a process, including through the legacy `send_instruction` capability, requires biometric/PIN approval. Sending follow-up text to an already running agent is not implemented. The current WebAuthn step-up is experimental and has not had independent security review. Use only the supplied test agent, not an unattended real coding agent.

## Known limits

- This is a local trial on one Windows computer. A phone cannot reach the computer through `127.0.0.1`. Mobile access requires a reachable HTTPS relay and PWA with correct CORS and a secure browser context.
- The default JSON relay is for local testing. PostgreSQL mode requires a separately installed PostgreSQL server and `DATABASE_URL`; managed deployment and restore have not been validated.
- Email delivery uses the local outbox unless a webhook is configured. Do not use it for a public service.
- Pairing state is currently in relay memory and is lost on relay restart. The PWA stores no persistent pairing key.
- Navigation and several dashboard cards still use prototype content. Treat only reports from a paired endpoint as live evidence.
- There is no production installer, official Codex/Claude adapter, WebSocket, or WhatsApp/Telegram integration yet.
- This pre-release build changed the encrypted-envelope AAD to authenticate `message_id`. Reports created before that change cannot be decrypted by the new build; start this trial with fresh local state.

---

# Coba MVP MindEdge secara lokal — Bahasa Indonesia

Panduan ini menguji alur yang sudah diverifikasi pada satu komputer Windows: akun, verifikasi email, pairing, laporan proyek terenkripsi, dan agent uji. Gunakan akun serta proyek percobaan. Adapter Codex/Claude/Gemini asli dan deployment jarak jauh ke ponsel belum divalidasi.

## Persyaratan

- Windows 10/11, .NET SDK 10, Node.js 22 atau lebih baru, npm, dan Git.
- Terminal PowerShell. Jalankan semua perintah dari root repository.
- Browser pada komputer yang sama. PWA memakai `http://localhost:5173`; relay memakai `http://127.0.0.1:8787`.

## Build dan verifikasi

```powershell
npm.cmd ci
npm.cmd run build:all
npm.cmd run test:e2e
```

Tes E2E harus berakhir dengan `PASS: cross-runtime encrypted pairing, report, instruction, idempotency, and emergency stop`. Tes membuat proyek dan identitas connector sementara di `.mindedge/`, lalu menghapusnya. Konfigurasi connector pribadi Anda tidak berubah.

## Jalankan relay (terminal 1)

```powershell
$env:MINDEDGE_RELAY_DATA = Join-Path (Get-Location) '.mindedge\relay'
$env:MINDEDGE_ALLOWED_ORIGIN = 'http://localhost:5173'
node apps/relay/dist/run.js
```

Biarkan terminal ini terbuka. Buka `http://127.0.0.1:8787/health`; hasilnya berisi `{"status":"ok","queue_depth":0}`. Tanpa `DATABASE_URL`, relay menggunakan berkas JSON lokal untuk percobaan ini. Kotak keluar token pengembangan ada di `.mindedge/relay/development-token-outbox.jsonl`. Berkas itu berisi token verifikasi dan pemulihan sekali pakai; jangan commit atau bagikan.

## Jalankan PWA (terminal 2)

```powershell
npm.cmd run dev --workspace @mindedge/pwa -- --host localhost
```

Sekarang PWA akan berhenti dengan pesan yang jelas jika port 5173 sedang dipakai. Hentikan proses yang memakai port tersebut, lalu jalankan ulang PWA. Jika Anda sudah membuka PWA pada port lain (misalnya 5174), jalankan ulang relay dengan `MINDEDGE_ALLOWED_ORIGIN` sesuai origin PWA yang tepat (misalnya `http://localhost:5174`). `localhost` dan `127.0.0.1` adalah origin browser yang berbeda. Jika origin tidak cocok, pesan “The relay could not be reached” dapat muncul walaupun `/health` berfungsi.

Tombol **EN / ID** tersedia di halaman masuk, pairing, dan dashboard. Tombol ini mengganti petunjuk antarmuka tanpa memuat ulang halaman dan hanya menyimpan pilihan bahasa. Dashboard menjelaskan percobaan lokal serta menampilkan data dari laporan; progres dan aktivitas contoh tidak ditampilkan. Mengganti bahasa tidak menerjemahkan sembarang data proyek dari agent eksternal.

Buka `http://localhost:5173`. Biarkan alamat relay `http://127.0.0.1:8787`, lalu buat akun dengan kata sandi minimal 12 karakter. Baca token `verification` terakhir di terminal 3:

```powershell
Get-Content .mindedge/relay/development-token-outbox.jsonl -Tail 1
```

Buka `http://localhost:5173/?verify=TEMPEL_TOKEN_DI_SINI`, klik **Verify email**, lalu masuk. Token berlaku 30 menit. Hindari menyimpan URL ini di riwayat browser bersama.

## Hubungkan connector Windows (terminal 3)

```powershell
$connector = 'apps/windows-connector/src/MindEdge.Connector/bin/Debug/net10.0/MindEdge.Connector.dll'
$env:MINDEDGE_STATE_DIR = Join-Path (Get-Location) '.mindedge\connector'
dotnet $connector pair-start http://127.0.0.1:8787
```

Salin `pairing_code` dari output ke formulir pairing PWA dan klik **Review and pair**. Kode harus berisi `&secret=` secara langsung setelah ID pairing. Jika build connector lama menampilkan `\u0026secret=`, mulai pairing baru dan salin nilai yang sudah didekode langsung ke clipboard:

```powershell
dotnet $connector pair-start http://127.0.0.1:8787 | ConvertFrom-Json | Select-Object -ExpandProperty pairing_code | Set-Clipboard
```

Tempel ke PWA, lalu kosongkan clipboard setelah pairing. Selagi PWA menunggu, jalankan:

```powershell
dotnet $connector pair-confirm
```

Selesaikan kedua langkah dalam lima menit. Connector menyimpan identitas di `.mindedge/connector`; rahasia dilindungi Windows DPAPI milik pengguna saat ini. PWA menyimpan kunci pairing hanya di memori, jadi setelah tab dimuat ulang atau ditutup Anda harus melakukan pairing lagi.

## Kirim laporan proyek pertama

Gunakan repository Git milik Anda. Untuk mencoba repository MindEdge ini:

```powershell
$project = (Get-Location).Path
dotnet $connector register-project my-project $project
dotnet $connector send-report my-project
```

PWA memeriksa kotak masuk terenkripsi setiap 15 detik. Lihat waktu laporan dan status proyek. Pada build ini `send-report` masih dijalankan manual; perintah `run` pada connector memeriksa kontrol, tetapi belum membuat laporan berkala.

## Coba agent uji

```powershell
$agent = (Resolve-Path 'apps/windows-connector/tests/MindEdge.Connector.TestAgent/bin/Debug/net10.0/MindEdge.Connector.TestAgent.exe').Path
dotnet $connector configure-adapter my-project adapter_test $agent
dotnet $connector send-report my-project
dotnet $connector run
```

Biarkan `run` terbuka di terminal 3. Adapter akan muncul di PWA setelah laporan berikutnya. Tulis tugas uji yang terbatas di bagian **Start a test agent**, lalu klik **Approve and start**. Memulai proses, termasuk melalui kemampuan lama `send_instruction`, memerlukan persetujuan biometrik/PIN. Mengirim instruksi lanjutan ke agent yang sudah berjalan belum diimplementasikan. Mekanisme WebAuthn saat ini masih eksperimental dan belum diaudit secara independen. Gunakan hanya agent uji yang disediakan, bukan agent coding sungguhan tanpa pengawasan.

## Batasan saat ini

- Ini percobaan lokal pada satu komputer Windows. Ponsel tidak dapat mengakses komputer melalui `127.0.0.1`. Akses seluler memerlukan relay dan PWA yang dapat dijangkau melalui HTTPS, CORS yang sesuai, dan konteks browser aman.
- Relay JSON bawaan hanya untuk tes lokal. Mode PostgreSQL memerlukan server PostgreSQL terpisah dan `DATABASE_URL`; deployment terkelola serta pemulihan cadangan belum divalidasi.
- Pengiriman email memakai kotak keluar lokal kecuali webhook dikonfigurasi. Jangan gunakan untuk layanan publik.
- Status pairing masih berada dalam memori relay dan hilang saat relay dimulai ulang. PWA tidak menyimpan kunci pairing secara permanen.
- Navigasi dan beberapa kartu dashboard masih berisi konten prototipe. Anggap hanya laporan dari endpoint yang telah dipasangkan sebagai bukti langsung.
- Installer produksi, adapter resmi Codex/Claude, WebSocket, dan integrasi WhatsApp/Telegram belum tersedia.
- Build pra-rilis ini mengubah AAD envelope terenkripsi agar `message_id` ikut diautentikasi. Laporan dari build sebelumnya tidak dapat didekripsi oleh build baru; mulai percobaan ini dengan state lokal baru.
