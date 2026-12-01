# Agent Adapter Contract & Evidence Schema

## Purpose

This document defines the provider-neutral contract that MindEdge adapters should follow. It allows Codex, Claude Code, Gemini CLI, local agents, and other supported tools to expose a consistent monitoring and control experience without pretending that every tool has the same capabilities.

This is a specification only. It does not approve a protocol, SDK, language, or implementation library.

## Adapter responsibilities

An adapter translates between MindEdge and one agent/provider. It must:

- Identify the provider and agent implementation.
- Establish and report its connection state.
- Bind a task to an approved Windows device and project.
- Normalize observable events and evidence.
- Expose supported capabilities honestly.
- Validate instruction and control requests before execution.
- Report unsupported, unavailable, denied, and failed operations distinctly.
- Never expand permissions beyond the connector policy.

## Core identities

Every adapter operation must be scoped to:

- `account_id`
- `device_id`
- `project_id`
- `agent_id`
- `task_id`
- `adapter_id`

An operation with an ambiguous device, project, or task target must be rejected rather than guessed.

## Capability model

Adapters advertise capabilities rather than inheriting assumptions:

- `observe_status`
- `observe_progress`
- `observe_logs`
- `observe_errors`
- `observe_tests`
- `observe_builds`
- `send_instruction`
- `start_task`
- `pause_task`
- `resume_task`
- `safe_stop`
- `force_stop_fallback`
- `stream_events`
- `read_project_evidence`

Each capability has a state:

- **Supported:** Verified for the current adapter and environment.
- **Unsupported:** The agent cannot provide it.
- **Unavailable:** It may be supported but is currently disconnected or misconfigured.
- **Denied:** The user or policy has not granted permission.
- **Degraded:** A fallback is being used.

The UI must distinguish these states. An unsupported progress API must not appear as zero progress.

## Normalized task state

The adapter should map provider-specific state to one of:

- `discovered`
- `ready`
- `starting`
- `running`
- `waiting_for_input`
- `paused`
- `stopping`
- `stopped`
- `completed`
- `failed`
- `interrupted`
- `unknown`

State transitions must include a timestamp, source, reason, and task identity.

## Event envelope

Every normalized event should contain:

```text
event_id
event_type
occurred_at
received_at
account_id
device_id
project_id
agent_id
task_id
adapter_id
sequence_or_cursor
severity
source
payload
evidence_refs
```

Recommended event types:

- `connection_changed`
- `task_started`
- `task_state_changed`
- `progress_observed`
- `instruction_received`
- `command_started`
- `command_completed`
- `file_changed`
- `commit_created`
- `test_completed`
- `build_completed`
- `warning_detected`
- `error_detected`
- `approval_required`
- `limit_reached`
- `stop_requested`
- `stop_completed`
- `stop_failed`
- `task_completed`

Events are observations, not authorization. The policy layer must decide whether an action is allowed.

## Evidence schema

Evidence supports trustworthy reports. Each evidence item should include:

- `evidence_id`
- `kind`: process, log, command, file_change, git, test, build, network, resource, user_input, agent_report
- `observed_at`
- `source`
- `scope`
- `summary`
- `content_reference` or redacted content
- `verification_state`: observed, verified, reported, inferred, conflicting
- `confidence` where inference is involved
- `sensitivity`
- `integrity_reference` where available

### Evidence rules

- **Observed:** Directly measured or read from a trusted local source.
- **Verified:** Observed and checked against a reproducible result, such as a test exit code.
- **Reported:** Claimed by the agent but not independently verified.
- **Inferred:** Derived from multiple observations and clearly labeled.
- **Conflicting:** Sources disagree and the report must not silently choose one.

Agent text saying “done” is `reported` unless supported by evidence such as a successful command, test, build, or observable state change.

## Progress model

Progress is evidence-based and does not require a percentage. An adapter may report:

- Current state.
- Current activity.
- Completed milestones.
- Changed files.
- Completed commands.
- Test/build results.
- Last meaningful event.
- Blocking condition.

A percentage may be shown only when the agent supplies a defined, meaningful, and verifiable basis for it.

## Instruction contract

An instruction request must include:

- Target device, project, agent, and task or new-task intent.
- User-authenticated session.
- Instruction text.
- Requested capabilities.
- Policy context.
- Risk classification.
- Idempotency key.
- Created time and expiry.

The adapter must return one of:

- `accepted`
- `queued`
- `rejected_policy`
- `rejected_invalid_target`
- `rejected_unsupported`
- `requires_approval`
- `failed_to_deliver`

## Start, pause, resume, and stop

### Start

Starting a task requires an approved project, an available device, a selected adapter, a bounded instruction, and initial-start biometric/PIN approval.

### Pause

A graceful pause should allow the agent to finish a safe boundary and then report the paused state. If unavailable, the adapter must report that pause is unsupported.

### Resume

Resume after reconnect, wake, or a safety limit always requires explicit user approval. Resume must reference the original task and its last known state.

### Safe stop

The adapter should request the agent's supported graceful stop and verify the resulting process/task state.

### Force stop

If safe stop is unavailable or fails, MindEdge may use the Windows process force-stop fallback. The result must be labeled `degraded`, record the affected process, and warn that work may be incomplete or unsaved.

Emergency Stop must produce a final observable state: stopped, stop_failed, or unknown. It must never report success merely because a request was sent.

## Report generation contract

The Windows connector creates reports locally from normalized events and evidence. A report should contain:

- Current state.
- Completed work.
- Current work.
- Recent changes.
- Verification results.
- Errors and warnings.
- Required user action.
- Next expected update.
- Evidence references.
- Confidence and limitations.

The report generator must separate:

- What was observed.
- What the agent claimed.
- What MindEdge inferred.
- What remains unknown.

## Security requirements

- Adapter credentials remain in the approved local credential boundary.
- Secrets must be redacted before events or evidence leave Windows.
- Adapter input and output are untrusted data.
- Tool arguments are validated outside the model.
- Every action is scoped to an approved device and project.
- Adapter installation and updates require integrity verification.
- Unsupported capabilities cannot silently fall back to broader permissions.

## Compatibility matrix template

| Adapter | Observe | Logs | Tests | Start | Instruction | Safe stop | Force stop | Stream | Status |
|---|---|---|---|---|---|---|---|---|---|
| Provider/agent TBD | TBD | TBD | TBD | TBD | TBD | TBD | Windows fallback | TBD | Unverified |

The matrix must be completed from verified provider documentation or controlled tests. Names alone do not establish compatibility.

## Contract validation criteria

The contract is ready for implementation planning when:

- One adapter can produce normalized events and evidence.
- Unsupported capabilities are represented honestly.
- Reports distinguish verified results from agent claims.
- Instruction targets cannot be ambiguous.
- Emergency Stop returns an observable result.
- Force-stop fallback is auditable and visibly degraded.
- Secrets are redacted before relay transmission.
- The same PWA status model can render different adapter capabilities.

---

# Kontrak Adapter Agent dan Skema Bukti — Bahasa Indonesia

## Tujuan

Dokumen ini menentukan kontrak netral penyedia untuk adapter MindEdge. Codex, Claude Code, Gemini CLI, agent lokal, dan alat lain dapat memberi pengalaman pemantauan/kendali konsisten tanpa berpura-pura memiliki kemampuan sama. Ini spesifikasi, bukan persetujuan protokol, SDK, bahasa, atau pustaka implementasi.

## Tanggung jawab adapter

Adapter menerjemahkan antara MindEdge dan satu agent/penyedia. Ia harus mengenali penyedia/implementasi agent; menetapkan dan melaporkan state koneksi; mengikat tugas pada perangkat Windows dan proyek disetujui; menormalkan event/bukti; mengungkap kemampuan secara jujur; memvalidasi instruksi/kontrol sebelum eksekusi; membedakan operasi tidak didukung, tidak tersedia, ditolak, dan gagal; serta tidak pernah memperluas izin melampaui kebijakan connector.

## Identitas inti

Setiap operasi dibatasi oleh `account_id`, `device_id`, `project_id`, `agent_id`, `task_id`, dan `adapter_id`. Target perangkat, proyek, atau tugas yang ambigu harus ditolak, bukan ditebak.

## Model kemampuan

Adapter mengumumkan kemampuan, bukan mewarisi asumsi: `observe_status`, `observe_progress`, `observe_logs`, `observe_errors`, `observe_tests`, `observe_builds`, `send_instruction`, `start_task`, `pause_task`, `resume_task`, `safe_stop`, `force_stop_fallback`, `stream_events`, `read_project_evidence`.

Setiap kemampuan memiliki state:

- **Supported:** Terverifikasi untuk adapter dan lingkungan saat ini.
- **Unsupported:** Agent tidak menyediakannya.
- **Unavailable:** Mungkin didukung, tetapi sedang terputus atau salah konfigurasi.
- **Denied:** Pengguna atau kebijakan belum mengizinkannya.
- **Degraded:** Fallback sedang digunakan.

UI harus membedakannya. API progres yang tidak didukung tidak boleh ditampilkan sebagai progres nol.

## State tugas seragam

Petakan state khusus penyedia ke `discovered`, `ready`, `starting`, `running`, `waiting_for_input`, `paused`, `stopping`, `stopped`, `completed`, `failed`, `interrupted`, atau `unknown`. Setiap perpindahan mencatat waktu, sumber, alasan, dan identitas tugas.

## Envelope event

Setiap event seragam sebaiknya memuat `event_id`, `event_type`, `occurred_at`, `received_at`, `account_id`, `device_id`, `project_id`, `agent_id`, `task_id`, `adapter_id`, `sequence_or_cursor`, `severity`, `source`, `payload`, dan `evidence_refs`.

Jenis event yang direkomendasikan: `connection_changed`, `task_started`, `task_state_changed`, `progress_observed`, `instruction_received`, `command_started`, `command_completed`, `file_changed`, `commit_created`, `test_completed`, `build_completed`, `warning_detected`, `error_detected`, `approval_required`, `limit_reached`, `stop_requested`, `stop_completed`, `stop_failed`, dan `task_completed`.

Event adalah pengamatan, bukan otorisasi; lapisan kebijakan memutuskan apakah tindakan boleh dilakukan.

## Skema bukti

Setiap item bukti memuat `evidence_id`; `kind` berupa process/log/command/file_change/git/test/build/network/resource/user_input/agent_report; `observed_at`; `source`; `scope`; `summary`; referensi konten atau konten yang disaring; `verification_state`; `confidence` untuk inferensi; `sensitivity`; dan `integrity_reference` bila tersedia.

### Aturan bukti

- **Observed:** Diukur atau dibaca langsung dari sumber lokal tepercaya.
- **Verified:** Diamati dan diperiksa melalui hasil yang dapat direproduksi, misalnya exit code tes.
- **Reported:** Diklaim agent tanpa verifikasi mandiri.
- **Inferred:** Disimpulkan dari beberapa pengamatan dan diberi label jelas.
- **Conflicting:** Sumber berbeda pendapat; laporan tidak memilih satu secara diam-diam.

Teks agent “selesai” berstatus `reported` kecuali ada bukti seperti perintah/tes/build berhasil atau state berubah.

## Model progres

Progres berdasarkan bukti dan tidak harus persentase. Adapter dapat melaporkan state/aktivitas saat ini, milestone selesai, berkas berubah, perintah selesai, hasil tes/build, event bermakna terakhir, dan hambatan. Persentase hanya ditampilkan jika ada dasar jelas, bermakna, dan dapat diverifikasi.

## Kontrak instruksi

Permintaan instruksi memuat perangkat/proyek/agent dan tugas atau maksud tugas baru, sesi pengguna terautentikasi, teks instruksi, kemampuan diminta, konteks kebijakan, tingkat risiko, kunci idempotensi, waktu pembuatan, dan kedaluwarsa.

Adapter mengembalikan `accepted`, `queued`, `rejected_policy`, `rejected_invalid_target`, `rejected_unsupported`, `requires_approval`, atau `failed_to_deliver`.

## Mulai, jeda, lanjut, dan berhenti

### Mulai

Memulai tugas memerlukan proyek disetujui, perangkat tersedia, adapter terpilih, instruksi berbatas, dan persetujuan biometrik/PIN awal.

### Jeda

Jeda normal memberi agent kesempatan mencapai titik aman dan melaporkan state paused. Jika tidak tersedia, adapter harus menyatakan pause tidak didukung.

### Lanjut

Lanjut setelah reconnect, wake, atau batas keselamatan selalu memerlukan persetujuan eksplisit dan merujuk tugas serta state terakhirnya.

### Berhenti aman

Adapter meminta mekanisme berhenti normal yang didukung agent lalu memverifikasi state proses/tugas.

### Berhenti paksa

Jika berhenti aman tidak tersedia/gagal, MindEdge boleh memakai fallback penghentian proses Windows. Hasil berlabel `degraded`, mencatat proses terdampak, dan memperingatkan pekerjaan mungkin belum lengkap/tersimpan. Emergency Stop harus menghasilkan state teramati: stopped, stop_failed, atau unknown; pengiriman permintaan saja bukan sukses.

## Kontrak pembuatan laporan

Connector Windows membuat laporan lokal dari event dan bukti seragam. Laporan memuat state, pekerjaan selesai/sedang berjalan, perubahan terbaru, hasil verifikasi, error/peringatan, tindakan pengguna, pembaruan berikutnya, referensi bukti, tingkat keyakinan, dan batasan. Generator memisahkan apa yang diamati, diklaim agent, disimpulkan MindEdge, dan belum diketahui.

## Persyaratan keamanan

- Kredensial adapter tetap dalam batas kredensial lokal yang disetujui.
- Rahasia disaring sebelum event/bukti meninggalkan Windows.
- Input/output adapter adalah data tidak tepercaya.
- Argumen alat divalidasi di luar model.
- Setiap tindakan terbatas pada perangkat/proyek disetujui.
- Instalasi/pembaruan adapter memerlukan verifikasi integritas.
- Kemampuan tidak didukung tidak diam-diam memakai izin lebih luas.

## Templat matriks kompatibilitas

| Adapter | Pengamatan | Log | Tes | Mulai | Instruksi | Berhenti aman | Paksa | Stream | Status |
|---|---|---|---|---|---|---|---|---|---|
| Penyedia/agent TBD | TBD | TBD | TBD | TBD | TBD | TBD | Fallback Windows | TBD | Belum diverifikasi |

Matriks harus diisi dari dokumentasi penyedia yang terverifikasi atau tes terkontrol; nama saja tidak membuktikan kompatibilitas.

## Kriteria validasi kontrak

Kontrak siap untuk perencanaan implementasi ketika satu adapter menghasilkan event/bukti seragam, kemampuan tidak didukung dinyatakan jujur, laporan membedakan hasil terverifikasi dari klaim agent, target instruksi tidak ambigu, Emergency Stop menghasilkan hasil teramati, fallback paksa dapat diaudit dan berlabel degradasi, rahasia disaring sebelum relay, serta satu model status PWA dapat menampilkan kemampuan adapter berbeda.

