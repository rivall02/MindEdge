# MindEdge Windows Connector

Development connector for .NET 10 on Windows. The local encrypted account, pairing, report, and test-agent path is verified by `npm run test:e2e`. Follow [Try the MindEdge MVP locally](../../docs/TRY_MVP.md) to run it yourself.

The current implementation covers the V-01 permission-boundary baseline and local state foundation:

- explicit in-memory project allow-list;
- canonical absolute paths;
- rejection of drive roots and network paths;
- rejection of traversal outside an approved project;
- rejection of unapproved capabilities and unknown projects;
- reparse-point checks before observation.
- persistent non-secret device identity;
- versioned project registry persisted through atomic JSON writes;
- fail-closed handling for malformed or unsupported local state.
- scoped Git metadata snapshots with branch, commit, and staged/unstaged counts;
- shell-free Git invocation with timeout and bounded output checks.
- bounded file metadata observation that excludes common dependency/build directories;
- process observation only after explicit user-confirmed PID binding;
- protocol `1.0` local report generation validated against the canonical schema.
- bounded local secret redaction for common tokens, credentials, bearer headers, private keys, and connection strings.

It is currently a CLI, not an installed Windows service. Pairing keys, endpoint trust, and enrolled recovery-key material use Windows DPAPI. Recovery enrollment arrives only inside the paired end-to-end encrypted channel. Once enrolled, every report also receives a recovery-key-encrypted copy addressed to the account recovery vault; the relay never receives the plaintext key or report. The `run` command listens on an authenticated, one-time-ticket WebSocket for inbox availability and fetches ciphertext over the authenticated HTTP inbox. On disconnect it reconciles the inbox before waiting, then uses bounded polling while retrying realtime. Reconnect never resumes an agent. An experimental Codex CLI profile is validated for `codex-cli 0.171.0-alpha.13.2`; Claude/Gemini adapters and production packaging are not validated.

Commands:

- `identity`
- `register-project <id> <absolute-path>`
- `list-projects`
- `observe-git <id>`
- `report <id>`
- `validate-project <absolute-path>`
- `pair-start <relay-url>` and `pair-confirm`
- `send-report <project-id>`
- `configure-adapter <project-id> <adapter-id> <exe-path> [prefix-args...]`
- `configure-codex <project-id> <codex.exe>`
- `poll-once` and `run`
- `disable` to delete local DPAPI pairing/recovery keys; it does not claim remote revocation

Set `MINDEDGE_STATE_DIR` to override the default `%LocalAppData%\MindEdge\Connector` state directory.

`configure-codex` verifies the executable's version response and stores an explicit capability profile before granting it to that project. The profile launches `codex exec` in ephemeral, read-only, noninteractive JSON mode. MindEdge records only bounded event counts, task state, CLI version, and command-execution counts; it never persists Codex message or command text. Ordinary instructions, whole-process-tree pause, approval-gated resume, and force-stop fallback are verified for the version above. Progress text, logs, and safe stop are explicitly unsupported.

Run `npm run test:connector` from the repository root.

Resource profiles can be changed per project and adapter with `configure-limits <project> <adapter> <minutes> <ram-bytes> <battery-percent> <cpu-percent> <network-bytes> <temperature-celsius>`. While `run` is active, an independent five-second guard checks running tasks even when the realtime inbox is idle or the relay is unavailable. The connector samples CPU and memory, pauses a breached task, and queues a ciphertext-only safety report with observed evidence and an explicit approval requirement. Delivery and generic attention are retried from the atomic local outbox while `run` is active; confirmed stages are not resent. A report that fails before encryption/queueing still needs a recovery path. Process network usage and hardware temperature currently report `unavailable`; their configured thresholds are not enforced until supported telemetry is integrated and validated.

After a guard report reaches the relay, the connector submits a separate empty attention trigger. The relay sends a generic external alert only if that account opted in to a configured channel. The trigger contains no report, project, or instruction content.

The release scripts require a trusted Authenticode publisher certificate. `scripts/package-release.ps1 -Version <semver> -CertificateThumbprint <thumbprint>` publishes and signs a self-contained Windows executable, a publisher manifest that binds its SHA-256 hash and version, and the lifecycle scripts. `scripts/install-release.ps1 -SourceDirectory <release/payload>` verifies that every artifact has the same trusted publisher before installing a versioned per-user copy with a limited scheduled task. Repeat with another version for upgrade; point the installer at an earlier signed payload for rollback, or use `-Repair` for the same version. `scripts/disable-connector.ps1 -ConnectorExe <installed exe>` stops the task, revokes both paired endpoint credentials at the relay, then deletes local pairing/recovery keys. `scripts/uninstall-release.ps1 -ConnectorExe <installed exe> -RemoveVersions` revokes first and removes startup and installed versions; preserving trust requires an explicit `-KeepTrust`. If the relay is unreachable, revocation fails before uninstall so it can be retried. No production publisher certificate or signed artifact is included in this repository.

---

# Connector Windows MindEdge — Bahasa Indonesia

Connector pengembangan ini menggunakan .NET 10 pada Windows. Alur lokal untuk akun terenkripsi, pairing, laporan, dan agent uji telah diverifikasi dengan `npm run test:e2e`. Ikuti [Coba MVP MindEdge secara lokal](../../docs/TRY_MVP.md) untuk menjalankannya sendiri.

Kemampuan yang tersedia:

- Daftar izin proyek di memori, path absolut kanonis, serta penolakan drive root, path jaringan, dan traversal keluar proyek.
- Pemeriksaan reparse point, kemampuan yang tidak disetujui, dan proyek yang tidak dikenal sebelum observasi.
- Identitas perangkat non-rahasia yang disimpan, registry proyek berversi melalui penulisan JSON atomik, dan penolakan state lokal yang rusak.
- Snapshot Git dengan branch, commit, serta jumlah perubahan staged/unstaged; pemanggilan Git tanpa shell dengan batas waktu dan output.
- Observasi metadata berkas yang dibatasi, observasi proses setelah PID dikaitkan secara eksplisit, dan laporan protokol `1.0` yang divalidasi terhadap skema.
- Penyaringan rahasia lokal untuk token, kredensial, bearer header, private key, dan connection string yang umum.

Saat ini connector berupa CLI, belum layanan Windows terpasang. Kunci pairing, kepercayaan endpoint, dan material kunci pemulihan yang didaftarkan dilindungi Windows DPAPI. Pendaftaran kunci pemulihan hanya masuk melalui kanal endpoint yang terenkripsi ujung ke ujung. Setelah aktif, setiap laporan juga memiliki salinan yang dienkripsi dengan kunci pemulihan dan ditujukan ke vault akun; relay tidak menerima kunci atau laporan plaintext. Perintah `run` mendengarkan WebSocket bertiket sekali pakai untuk sinyal ketersediaan inbox, lalu mengambil ciphertext melalui inbox HTTP terautentikasi. Saat koneksi putus, connector menyelaraskan inbox sebelum menunggu, lalu memakai polling berbatas sambil mencoba realtime kembali. Reconnect tidak pernah melanjutkan agent otomatis. Profil Codex CLI eksperimental telah divalidasi untuk `codex-cli 0.171.0-alpha.13.2`; adapter Claude/Gemini dan paket produksi belum divalidasi.

Perintah:

- `identity`
- `register-project <id> <absolute-path>`
- `list-projects`
- `observe-git <id>`
- `report <id>`
- `validate-project <absolute-path>`
- `pair-start <relay-url>` dan `pair-confirm`
- `send-report <project-id>`
- `configure-adapter <project-id> <adapter-id> <exe-path> [prefix-args...]`
- `configure-codex <project-id> <codex.exe>`
- `poll-once` dan `run`

Atur `MINDEDGE_STATE_DIR` untuk mengganti direktori state bawaan `%LocalAppData%\MindEdge\Connector`. Jalankan `npm run test:connector` dari root repository.

`configure-codex` memverifikasi respons versi executable dan menyimpan profil kemampuan eksplisit sebelum memberikan izin pada proyek tersebut. Profil menjalankan `codex exec` dalam mode sementara, read-only, noninteraktif, dan JSON. MindEdge hanya mencatat jumlah event yang dibatasi, status tugas, versi CLI, dan jumlah eksekusi perintah; teks pesan atau perintah Codex tidak pernah disimpan. Instruksi biasa, jeda seluruh process tree, resume dengan persetujuan, dan fallback berhenti paksa telah diverifikasi untuk versi di atas. Teks progres, log, dan safe stop dinyatakan tidak didukung.

Profil sumber daya per proyek dan adapter dapat diatur dengan `configure-limits <proyek> <adapter> <menit> <ram-byte> <persen-baterai> <persen-cpu> <byte-jaringan> <suhu-celsius>`. Saat `run` aktif, guard terpisah memeriksa tugas berjalan setiap lima detik, termasuk ketika inbox realtime sepi atau relay tidak tersedia. Connector mengukur CPU dan memori, menjeda tugas saat batas terlampaui, lalu mengantrekan laporan keselamatan yang hanya berisi ciphertext, bukti, dan kebutuhan persetujuan eksplisit. Pengiriman laporan dan perhatian umum dicoba ulang dari outbox lokal atomik selama `run` aktif; tahap yang telah dikonfirmasi tidak dikirim ulang. Laporan yang gagal sebelum dienkripsi/diantrekan masih memerlukan jalur pemulihan. Penggunaan jaringan per proses dan suhu perangkat saat ini ditandai `unavailable`; ambang tersebut belum ditegakkan sampai telemetrinya terintegrasi dan tervalidasi.

Setelah laporan guard diterima relay, connector mengirim pemicu perhatian terpisah dengan isi kosong. Relay mengirim peringatan eksternal umum hanya jika akun itu mengaktifkan kanal yang tersedia. Pemicu tidak memuat isi laporan, proyek, atau instruksi.

Rilis bertanda tangan membutuhkan sertifikat Authenticode tepercaya milik penerbit. Jalankan `scripts/package-release.ps1 -Version <semver> -CertificateThumbprint <thumbprint>` pada mesin rilis yang memiliki sertifikat; hasilnya mencakup executable, manifest bertanda tangan yang mengikat hash SHA-256 dan versi, serta skrip lifecycle dengan penerbit yang sama. Pengguna memasang payload lewat `install-release.ps1 -SourceDirectory <payload>`. Instalasi per pengguna memakai Scheduled Task dengan `RunLevel Limited`; versi sebelumnya tetap tersedia untuk rollback. Repair memakai switch `-Repair`. Untuk menonaktifkan, jalankan `disable-connector.ps1 -ConnectorExe <path>`. Untuk mencopot dan menghapus versi terpasang, jalankan `uninstall-release.ps1 -ConnectorExe <path> -RemoveVersions`; mempertahankan trust memerlukan `-KeepTrust` secara eksplisit. Jika relay tidak terjangkau, pencabutan gagal sebelum uninstall agar dapat dicoba ulang. Hapus state hanya dengan `-DeleteState` setelah ekspor atau keputusan pemulihan.
