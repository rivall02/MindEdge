# Connection & Task State Machine

## Purpose

This document defines honest, deterministic states for device connectivity and agent execution. Connection state and task state are separate; a disconnected device does not imply a stopped task.

## Device connection states

| State | Meaning | Allowed remote behavior |
|---|---|---|
| Unpaired | Device has no trusted account binding | Pairing only |
| Pairing | One-time pairing is in progress | Confirm or cancel |
| Online | Connector authenticated and responsive | Observe and request authorized actions |
| Degraded | Connected with missing capability or unstable transport | Observe; restrict risky actions |
| Reconnecting | Connection lost and retrying | Show last known state; queue only safe expiring requests |
| Sleeping | Device reported or inferred asleep | Supported wake attempt |
| Wake requested | Wake signal attempted; result unknown | Wait with timeout; do not claim online |
| Offline | Device unreachable | Show timestamped last known state |
| Connector stopped | Device may be online but connector unavailable | Local repair/restart required |
| Revoked | Trust removed | No communication accepted |
| Recovery required | Account or key recovery changed trust | Re-pair before use |

## Agent task states

Use the normalized states from `ADAPTER_CONTRACT.md`: discovered, ready, starting, running, waiting_for_input, paused, stopping, stopped, completed, failed, interrupted, and unknown.

## Critical transition rules

- Offline → Online restores observation only.
- Sleeping → Online after wake restores observation only.
- Reconnecting → Online never resumes a paused/interrupted agent automatically.
- Recovery required → Online is impossible until re-pairing.
- Running → Paused occurs on safe resource limit, policy pause, or user request.
- Running → Stopped requires observed termination.
- Running → Interrupted indicates connection/process loss without verified completion.
- Unknown never becomes Completed without evidence.

## Wake behavior

Wake is best-effort and capability-dependent. Outcomes:

- `wake_supported_and_acknowledged`
- `wake_signal_sent_unconfirmed`
- `wake_unsupported`
- `wake_failed`
- `device_already_online`

A powered-off, disconnected, unsupported, or unpowered device may remain offline. The UI must show the reason and last confirmed timestamp.

## Reconnect behavior

1. Detect lost heartbeat or transport failure.
2. Mark Reconnecting and preserve timestamped last known state.
3. Retry with bounded exponential backoff.
4. Re-authenticate endpoint and validate session/key state.
5. Reconcile message cursor and task observation.
6. Mark Online or Degraded.
7. Require approval before any resume or new execution.

## Command behavior by state

| Request | Online | Degraded | Reconnecting/Offline | Revoked/Recovery required |
|---|---|---|---|---|
| Read cached report | Yes | Yes | Yes | No new access |
| Request live status | Yes | Best effort | No | No |
| Send ordinary instruction | Policy-controlled | Usually blocked | No | No |
| Start agent | Approval required | Blocked | No | No |
| Resume agent | Approval required | Blocked | No | No |
| Emergency Stop | Execute/verify | Best effort/verify | Cannot guarantee; show limitation | No |
| Wake request | Not needed | If applicable | Capability-dependent | No |

## Last-known state rules

Every cached status displays:

- Last confirmed time.
- Source device and connector version.
- Whether data is live, delayed, or cached.
- Whether the agent may still be running.
- Which actions are currently unavailable.

## Acceptance criteria

- UI never labels an unconfirmed wake as successful.
- UI distinguishes connector loss from device power-off.
- Cached state is timestamped and visually distinct from live state.
- No execution resumes after reconnect without approval.
- Expired queued commands are discarded.
- Unknown state cannot silently become safe/completed.

---

# State Machine Koneksi dan Tugas — Bahasa Indonesia

## Tujuan

Dokumen ini menentukan state yang jujur dan deterministik untuk koneksi perangkat dan eksekusi agent. State koneksi terpisah dari state tugas; perangkat terputus tidak berarti tugas berhenti.

## State koneksi perangkat

| State | Arti | Perilaku jarak jauh yang diizinkan |
|---|---|---|
| Belum dipasangkan | Perangkat belum terikat ke akun tepercaya | Pairing saja |
| Pairing | Proses sekali pakai sedang berjalan | Konfirmasi atau batalkan |
| Online | Connector terautentikasi dan merespons | Amati dan minta tindakan yang diizinkan |
| Terdegradasi | Terhubung dengan kemampuan hilang atau transport tidak stabil | Amati; batasi tindakan berisiko |
| Menghubungkan ulang | Koneksi hilang dan percobaan ulang berjalan | Tampilkan state terakhir; antrekan hanya permintaan aman yang kedaluwarsa |
| Tidur | Perangkat dilaporkan atau diduga tidur | Coba wake jika didukung |
| Wake diminta | Sinyal wake dicoba, hasil belum diketahui | Tunggu dengan batas waktu; jangan klaim online |
| Offline | Perangkat tidak dapat dijangkau | Tampilkan state terakhir dengan waktu |
| Connector berhenti | Perangkat mungkin online tetapi connector tidak tersedia | Perbaikan/restart lokal |
| Dicabut | Kepercayaan dihapus | Tolak semua komunikasi |
| Pemulihan diperlukan | Pemulihan akun/kunci mengubah kepercayaan | Pairing ulang sebelum digunakan |

## State tugas agent

Gunakan state seragam dalam `ADAPTER_CONTRACT.md`: discovered, ready, starting, running, waiting_for_input, paused, stopping, stopped, completed, failed, interrupted, dan unknown.

## Aturan perpindahan penting

- Offline → Online hanya memulihkan pengamatan.
- Tidur → Online setelah wake hanya memulihkan pengamatan.
- Menghubungkan ulang → Online tidak otomatis melanjutkan agent yang dijeda/terputus.
- Pemulihan diperlukan → Online mustahil sebelum pairing ulang.
- Running → Paused terjadi pada batas sumber daya aman, jeda kebijakan, atau permintaan pengguna.
- Running → Stopped memerlukan terminasi yang diamati.
- Running → Interrupted menunjukkan koneksi/proses hilang tanpa bukti selesai.
- Unknown tidak pernah menjadi Completed tanpa bukti.

## Perilaku wake

Wake adalah upaya terbaik dan tergantung kemampuan. Hasilnya: `wake_supported_and_acknowledged`, `wake_signal_sent_unconfirmed`, `wake_unsupported`, `wake_failed`, atau `device_already_online`. Perangkat mati, terputus, tidak didukung, atau tanpa daya dapat tetap offline. UI menampilkan alasan dan waktu konfirmasi terakhir.

## Perilaku reconnect

1. Deteksi heartbeat hilang atau transport gagal.
2. Tandai Menghubungkan ulang dan simpan state terakhir beserta waktunya.
3. Coba ulang dengan exponential backoff berbatas.
4. Autentikasi ulang endpoint dan validasi sesi/kunci.
5. Selaraskan cursor pesan dan pengamatan tugas.
6. Tandai Online atau Terdegradasi.
7. Minta persetujuan sebelum resume atau eksekusi baru.

## Perilaku perintah menurut state

| Permintaan | Online | Terdegradasi | Menghubungkan ulang/Offline | Dicabut/Pemulihan |
|---|---|---|---|---|
| Baca laporan cache | Ya | Ya | Ya | Tidak ada akses baru |
| Minta status langsung | Ya | Upaya terbaik | Tidak | Tidak |
| Instruksi biasa | Menurut kebijakan | Umumnya diblokir | Tidak | Tidak |
| Mulai agent | Perlu persetujuan | Diblokir | Tidak | Tidak |
| Lanjut agent | Perlu persetujuan | Diblokir | Tidak | Tidak |
| Emergency Stop | Jalankan/verifikasi | Upaya terbaik/verifikasi | Tidak dapat dijamin; tampilkan batasan | Tidak |
| Permintaan wake | Tidak perlu | Bila relevan | Tergantung kemampuan | Tidak |

## Aturan state terakhir

Setiap status dalam cache menampilkan waktu terakhir dikonfirmasi, perangkat sumber dan versi connector, apakah data langsung/terlambat/cache, kemungkinan agent masih berjalan, serta tindakan yang tidak tersedia.

## Kriteria penerimaan

- UI tidak menyebut wake yang belum dikonfirmasi sebagai berhasil.
- UI membedakan hilangnya connector dari perangkat mati.
- State cache memiliki waktu dan tampilan berbeda dari state langsung.
- Tidak ada eksekusi yang lanjut setelah reconnect tanpa persetujuan.
- Perintah kedaluwarsa dalam antrean dibuang.
- State Unknown tidak diam-diam menjadi aman/selesai.

