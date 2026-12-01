# PWA & Approval Flow Specification

## Purpose

The PWA is the primary mobile experience for Android, iPhone, and iPad. It provides fast status awareness and bounded control without reproducing a full remote desktop.

## Primary navigation

- Account and security
- Devices
- Projects
- Active agents/tasks
- Reports and alerts
- Approvals
- Audit and recovery

## Core status screen

Within the target 30-second awareness window, show:

- Selected device and project.
- Live/degraded/offline state and last confirmed time.
- Agent and task state.
- Completed work.
- Current work.
- Verification evidence.
- Errors or blocked conditions.
- Required user action.
- Next expected update.
- Emergency Stop.

## Authentication flows

### Registration and login

- Email/password account.
- Verified email required before pairing or remote control.
- Rate limiting and session management.
- Password reset through time-limited email recovery.

### Device pairing

- User is authenticated.
- Windows displays a one-time QR payload.
- PWA scans and shows device identity.
- User confirms on both endpoints.
- Pairing completion is auditable.

### Step-up approval

Biometric/PIN confirmation is required for:

- Initial remote agent start.
- Resume after reconnect or wake.
- High-risk actions.

Ordinary instructions in an already approved active session use direct interaction unless risk or policy requires step-up approval.

## Action risk levels

| Level | Examples | Default treatment |
|---|---|---|
| Low | Read status, request report | No step-up |
| Medium | Send ordinary scoped instruction | Active-session confirmation |
| High | Start/resume agent, broad file change, shell/system operation | Biometric/PIN |
| Critical | Permission expansion, credential change, destructive/system action | Explicit step-up plus clear consequence; may be disallowed |

Risk classification is policy-driven and cannot be decided solely by the model.

## Remote-start flow

1. Select device.
2. Select project.
3. Select or accept last-used agent.
4. Enter bounded initial instruction.
5. Show essential target and resource profile.
6. Perform biometric/PIN approval.
7. Send expiring idempotent start request.
8. Show acknowledgement, then observed task state.

## Instruction flow

Ordinary instructions prioritize speed. The current device, project, and agent context remains visible. MindEdge validates the target and displays delivery/acceptance state without forcing a lengthy confirmation form for every message.

## Emergency Stop flow

- Always visible for an active task.
- Clearly identifies target device/project/agent.
- Sends high-priority stop request.
- Displays requested, stopping, stopped, stop failed, or unknown.
- Shows whether graceful or forced termination occurred.
- Provides post-stop state and recovery guidance.

## Reports and notifications

- Live status in PWA.
- On-demand report.
- Milestone report.
- Immediate important alert.
- Adaptive heartbeat after incidents.
- Quiet mode after three stable heartbeats or verified recovery.
- WhatsApp/Telegram generic alerts only.

## Offline behavior

The PWA may show decrypted cached reports. It cannot claim live control when the connector is unavailable. Actions that cannot be delivered remain blocked rather than silently queued, except explicitly safe, expiring requests defined by policy.

## Recovery behavior

- Email recovery revokes all sessions and devices.
- PWA requires login and device re-pairing.
- Encrypted history requires the user-held recovery key.
- Missing recovery key is explained before the recovery action completes.

## Accessibility and usability requirements

- Status cannot rely on color alone.
- High-risk actions use plain-language consequences.
- Touch targets and typography support mobile use.
- Loading, empty, degraded, offline, denied, and error states are explicit.
- Device/project identity remains visible during control actions.
- Destructive or irreversible actions are visually distinct.

## Acceptance criteria

- A user can identify project health within 30 seconds.
- The selected target is unambiguous.
- Start/resume/high-risk actions require step-up approval.
- Emergency Stop shows observed outcome.
- Offline state never appears controllable.
- Sensitive content never appears in external messaging alerts.

---

# Spesifikasi PWA dan Alur Persetujuan — Bahasa Indonesia

## Tujuan

PWA adalah pengalaman seluler utama untuk Android, iPhone, dan iPad. Ia memberikan pemahaman status dengan cepat dan kendali terbatas tanpa menjadi remote desktop penuh.

## Navigasi utama

Akun/keamanan; perangkat; proyek; agent/tugas aktif; laporan/peringatan; persetujuan; audit/pemulihan.

## Layar status inti

Dalam target 30 detik, tampilkan perangkat dan proyek terpilih; state langsung/terdegradasi/offline dan waktu konfirmasi; state agent/tugas; pekerjaan selesai dan sedang berjalan; bukti verifikasi; error/hambatan; tindakan pengguna yang diperlukan; pembaruan berikutnya; serta Emergency Stop.

## Alur autentikasi

### Pendaftaran dan login

Akun email/kata sandi; verifikasi email sebelum pairing atau kendali jarak jauh; pembatasan permintaan dan pengelolaan sesi; reset kata sandi melalui email terbatas waktu.

### Pairing perangkat

Pengguna terautentikasi. Windows menampilkan QR sekali pakai. PWA memindai dan menampilkan identitas perangkat. Pengguna mengonfirmasi pada kedua endpoint. Penyelesaian pairing dapat diaudit.

### Persetujuan tambahan

Konfirmasi biometrik/PIN diperlukan untuk mulai menjalankan agent jarak jauh pertama kali, melanjutkan setelah reconnect/wake, dan tindakan berisiko tinggi. Instruksi biasa dalam sesi aktif yang telah disetujui memakai interaksi langsung kecuali risiko/kebijakan memerlukan step-up. Implementasi saat ini belum memverifikasi bukti WebAuthn secara kriptografis pada penerima; lihat SEC-05.

## Tingkat risiko tindakan

| Tingkat | Contoh | Perlakuan bawaan |
|---|---|---|
| Rendah | Baca status, minta laporan | Tanpa step-up |
| Sedang | Instruksi biasa dengan cakupan jelas | Konfirmasi sesi aktif |
| Tinggi | Mulai/lanjut agent, perubahan berkas luas, operasi shell/sistem | Biometrik/PIN |
| Kritis | Perluasan izin, perubahan kredensial, tindakan destruktif/sistem | Step-up eksplisit dan akibat yang jelas; bisa dilarang |

Klasifikasi risiko ditentukan kebijakan, bukan model sendiri.

## Alur mulai jarak jauh

1. Pilih perangkat.
2. Pilih proyek.
3. Pilih agent atau terima yang terakhir digunakan.
4. Masukkan instruksi awal berbatas.
5. Tampilkan target dan profil sumber daya yang penting.
6. Minta persetujuan biometrik/PIN.
7. Kirim permintaan mulai yang kedaluwarsa dan idempoten.
8. Tampilkan penerimaan, lalu state tugas yang diamati.

## Alur instruksi

Instruksi biasa mengutamakan kecepatan. Perangkat, proyek, dan agent tetap terlihat. MindEdge memvalidasi target dan menampilkan status pengiriman/penerimaan tanpa formulir konfirmasi panjang pada setiap pesan.

## Alur Emergency Stop

Selalu terlihat untuk tugas aktif; target perangkat/proyek/agent jelas; kirim berhenti prioritas tinggi; tampilkan diminta, sedang berhenti, berhenti, gagal, atau tidak diketahui; bedakan penghentian normal/paksa; sediakan state setelah berhenti dan panduan pemulihan.

## Laporan dan notifikasi

Status langsung di PWA, laporan atas permintaan, laporan milestone, peringatan penting segera, heartbeat adaptif setelah insiden, mode tenang setelah tiga heartbeat stabil atau pemulihan terverifikasi, dan hanya peringatan umum di WhatsApp/Telegram. Ini persyaratan produk; periksa implementasi terkini sebelum menganggap semua tersedia.

## Perilaku offline

PWA boleh menampilkan laporan cache yang didekripsi. Ia tidak boleh mengklaim kendali langsung saat connector tidak tersedia. Tindakan yang tidak dapat dikirim diblokir, bukan diam-diam diantrekan, kecuali permintaan aman dan kedaluwarsa yang didefinisikan kebijakan.

## Perilaku pemulihan

Pemulihan email mencabut semua sesi/perangkat. PWA meminta login dan pairing ulang. Riwayat terenkripsi membutuhkan kunci pemulihan milik pengguna; kehilangan kunci dijelaskan sebelum pemulihan selesai.

## Aksesibilitas dan kegunaan

Status tidak hanya memakai warna; tindakan risiko tinggi menjelaskan akibatnya secara sederhana; target sentuh dan tipografi cocok untuk seluler; state loading, kosong, terdegradasi, offline, ditolak, dan error jelas; identitas perangkat/proyek tetap terlihat saat kontrol; tindakan destruktif/irreversibel dibedakan secara visual.

## Kriteria penerimaan

- Pengguna memahami kesehatan proyek dalam 30 detik.
- Target terpilih tidak ambigu.
- Mulai/lanjut/tindakan risiko tinggi memerlukan step-up yang tervalidasi.
- Emergency Stop menunjukkan hasil teramati.
- State offline tidak tampak dapat dikendalikan.
- Konten sensitif tidak muncul di notifikasi eksternal.

