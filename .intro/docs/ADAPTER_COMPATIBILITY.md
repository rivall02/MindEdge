# Adapter Compatibility Matrix

## Status

This is a preliminary evidence-based matrix from official documentation review. It records what is documented, not what has been implemented or fully tested. A capability marked `API` describes a model/provider API; it does not automatically mean that a coding agent exposes the same lifecycle to MindEdge.

## Summary matrix

| Integration | Category | Streaming/events | Tool or function calls | Non-interactive/background path | Direct task lifecycle for MindEdge | Initial adapter direction |
|---|---|---:|---:|---:|---:|---|
| OpenAI API / Responses | Provider API | Documented | Documented | Application-managed | Not equivalent to a coding-agent session | API adapter |
| Anthropic Messages API | Provider API | Documented | Documented | Application-managed | Not equivalent to Claude Code CLI | API adapter |
| Gemini API / Interactions | Provider API | Documented | Documented | Documented in current API guidance | Not equivalent to Gemini CLI sessions | API adapter |
| Ollama API | Local provider API | Documented | Documented | Local application-managed | Depends on local runner | Local API adapter |
| Codex CLI/Desktop | Coding agent | Agent/process evidence required | Agent-specific | CLI/local/cloud paths exist | External lifecycle contract requires validation | Process/CLI adapter first |
| Claude Code CLI | Coding agent | CLI/session evidence required | Agent-specific | CLI/SDK path requires validation | External lifecycle contract requires validation | Process/CLI adapter first |
| Gemini CLI | Coding agent | Hooks and structured output documented | Tool/hook lifecycle documented | Headless/non-interactive documented | Requires controlled Windows validation | CLI/hooks adapter |
| Other agents | Third-party | Unknown | Unknown | Unknown | Unknown | Capability discovery only |

## Provider API findings

### OpenAI

The Responses API documents typed semantic streaming events and tool/function calling. The API is a strong candidate for a provider adapter, but it is not by itself an adapter for a local Codex CLI session. Local Codex observation and control require separate validation of the CLI or desktop process boundary.

Sources: [Responses overview](https://developers.openai.com/api/reference/responses/overview), [streaming responses](https://developers.openai.com/api/docs/guides/streaming-responses), and [Codex usage guidance](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).

### Anthropic

The Messages API documents SSE streaming, typed content-block events, and client-side tool use through `tool_use` and `tool_result` blocks. These capabilities support a provider adapter. They do not establish that Claude Code CLI exposes a stable external lifecycle API, so Claude Code requires a separate CLI/process validation track.

Sources: [streaming messages](https://docs.anthropic.com/en/api/messages-streaming) and [tool use with Claude](https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview).

### Gemini

The current Gemini Interactions API documents streaming steps and function-call events, including a follow-up flow for sending function results. This supports a provider adapter. Gemini CLI separately documents headless mode, structured JSON/stream-JSON output, session resume, hooks, approval modes, and sandboxing; these are useful adapter surfaces but must be tested on Windows.

Sources: [Gemini API documentation](https://ai.google.dev/gemini-api/docs), [streaming interactions](https://ai.google.dev/gemini-api/docs/streaming), [Gemini CLI documentation](https://github.com/google-gemini/gemini-cli/blob/main/docs/index.md), [CLI reference](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/cli-reference.md), and [hooks reference](https://github.com/google-gemini/gemini-cli/blob/main/docs/hooks/reference.md).

### Ollama

Ollama documents newline-delimited JSON streaming and tool calling through its local API. This supports a local provider adapter. Agent-level start, pause, resume, and stop semantics remain the responsibility of the local runner and must not be inferred from model API support.

Sources: [Ollama streaming](https://docs.ollama.com/api/streaming) and [Ollama tool calling](https://docs.ollama.com/capabilities/tool-calling).

## Coding-agent findings

### Codex

Official guidance documents Codex CLI, desktop, IDE, web, cloud tasks, agent view, usage information, and local/remote distinctions. It also states that remote access to a task running on the user's own computer depends on that computer and its access settings. MindEdge should therefore treat Codex as a process/CLI integration until an officially supported external lifecycle interface is verified.

### Claude Code

Anthropic's API documentation establishes the provider API contract, but provider API support must not be treated as proof that the Claude Code CLI exposes stable status, instruction, pause, resume, or stop interfaces. The adapter must begin with process/session observation and a controlled test of supported CLI behavior.

### Gemini CLI

The official repository documents non-interactive execution, JSON and streaming JSON output, session resume, hooks for lifecycle/tool events, approval modes, and sandboxing. This makes Gemini CLI the clearest candidate for an event-aware CLI adapter, subject to Windows validation and version compatibility.

## Capability policy

The first compatibility release must not claim every adapter has every capability. Each adapter publishes a capability map:

| Capability | Required for all adapters? | Policy |
|---|---:|---|
| Status | Yes | Must be observable or marked unavailable |
| Evidence collection | Yes | At least process/task evidence |
| Logs/errors | Yes | Must be redacted before relay |
| Instructions | MVP target | Must be scoped and auditable |
| Remote start | MVP target | Only when runner supports bounded start |
| Graceful pause | No | Explicitly report unsupported |
| Safe stop | Preferred | Verify final state |
| Force stop | Fallback | Windows process stop, visibly degraded |
| Tests/builds | No | Report only when evidence exists |
| Stream events | No | Polling is acceptable fallback |

## Initial validation set

Before broad adapter work, validate one representative from each category:

1. OpenAI Responses API.
2. Anthropic Messages API.
3. Gemini Interactions API.
4. Ollama local API.
5. Codex CLI on Windows.
6. Claude Code CLI on Windows.
7. Gemini CLI on Windows.

For each candidate, record version, authentication mode, supported commands, event surface, log format, lifecycle behavior, stop behavior, resource behavior, and licensing/terms constraints.

## Current conclusion

MindEdge can reasonably design a provider-neutral adapter layer now. It cannot honestly promise identical lifecycle capabilities across all agents yet. The safest initial architecture is capability negotiation plus evidence-based observation, with provider APIs and CLI processes treated as separate adapter families.

---

# Matriks Kompatibilitas Adapter — Bahasa Indonesia

## Status

Ini matriks awal berdasarkan tinjauan dokumentasi resmi saat dokumen dibuat. Ia mencatat hal yang terdokumentasi, bukan implementasi atau pengujian penuh. Label `API` menggambarkan API model/penyedia, bukan bukti bahwa agent coding memberi siklus hidup yang sama kepada MindEdge. Periksa dokumentasi penyedia terbaru sebelum implementasi.

## Matriks ringkas

| Integrasi | Kategori | Streaming/event | Pemanggilan alat/fungsi | Jalur non-interaktif/latar belakang | Siklus tugas langsung untuk MindEdge | Arah adapter awal |
|---|---|---|---|---|---|---|
| OpenAI API / Responses | API penyedia | Terdokumentasi | Terdokumentasi | Dikelola aplikasi | Tidak setara sesi agent coding | Adapter API |
| Anthropic Messages API | API penyedia | Terdokumentasi | Terdokumentasi | Dikelola aplikasi | Tidak setara Claude Code CLI | Adapter API |
| Gemini API / Interactions | API penyedia | Terdokumentasi | Terdokumentasi | Ada dalam panduan API saat itu | Tidak setara sesi Gemini CLI | Adapter API |
| Ollama API | API penyedia lokal | Terdokumentasi | Terdokumentasi | Dikelola aplikasi lokal | Bergantung pada runner lokal | Adapter API lokal |
| Codex CLI/Desktop | Agent coding | Butuh bukti proses/agent | Khusus agent | Ada jalur CLI/lokal/cloud | Kontrak eksternal perlu validasi | Adapter proses/CLI dulu |
| Claude Code CLI | Agent coding | Butuh bukti CLI/sesi | Khusus agent | Jalur CLI/SDK perlu validasi | Kontrak eksternal perlu validasi | Adapter proses/CLI dulu |
| Gemini CLI | Agent coding | Hooks/output terstruktur terdokumentasi | Siklus alat/hook terdokumentasi | Mode headless terdokumentasi | Perlu tes Windows terkontrol | Adapter CLI/hooks |
| Agent lain | Pihak ketiga | Tidak diketahui | Tidak diketahui | Tidak diketahui | Tidak diketahui | Penemuan kemampuan saja |

## Temuan API penyedia

### OpenAI

Responses API mendokumentasikan event streaming semantik bertipe dan pemanggilan alat/fungsi. Ini kandidat kuat adapter penyedia, tetapi bukan adapter untuk sesi Codex CLI lokal. Observasi/kendali Codex lokal membutuhkan validasi terpisah pada batas proses CLI atau desktop.

Sumber: [ikhtisar Responses](https://developers.openai.com/api/reference/responses/overview), [streaming Responses](https://developers.openai.com/api/docs/guides/streaming-responses), dan [panduan Codex](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).

### Anthropic

Messages API mendokumentasikan streaming SSE, event content block bertipe, dan penggunaan alat sisi klien melalui blok `tool_use`/`tool_result`. Ini mendukung adapter penyedia tetapi belum membuktikan antarmuka siklus hidup eksternal Claude Code CLI yang stabil; CLI/proses perlu validasi tersendiri.

Sumber: [streaming Messages](https://docs.anthropic.com/en/api/messages-streaming) dan [penggunaan alat Claude](https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview).

### Gemini

Gemini Interactions API pada saat tinjauan mendokumentasikan langkah streaming dan event pemanggilan fungsi, termasuk alur hasil fungsi. Gemini CLI secara terpisah mendokumentasikan mode headless, output JSON/stream-JSON, resume sesi, hooks, mode persetujuan, dan sandbox; semua itu calon permukaan adapter yang perlu tes Windows.

Sumber: [dokumentasi Gemini API](https://ai.google.dev/gemini-api/docs), [streaming](https://ai.google.dev/gemini-api/docs/streaming), [dokumentasi Gemini CLI](https://github.com/google-gemini/gemini-cli/blob/main/docs/index.md), [referensi CLI](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/cli-reference.md), dan [referensi hooks](https://github.com/google-gemini/gemini-cli/blob/main/docs/hooks/reference.md).

### Ollama

Ollama mendokumentasikan streaming JSON per baris dan pemanggilan alat melalui API lokal. Ini mendukung adapter penyedia lokal. Perilaku mulai/jeda/lanjut/berhenti pada tingkat agent tetap tanggung jawab runner lokal, tidak boleh disimpulkan dari API model.

Sumber: [streaming Ollama](https://docs.ollama.com/api/streaming) dan [pemanggilan alat Ollama](https://docs.ollama.com/capabilities/tool-calling).

## Temuan agent coding

### Codex

Panduan resmi pada saat tinjauan menjelaskan CLI, desktop, IDE, web, tugas cloud, tampilan agent, informasi penggunaan, dan perbedaan lokal/jarak jauh. Akses jarak jauh ke tugas di komputer pengguna tetap bergantung pada komputer serta pengaturan aksesnya. Karena itu Codex diperlakukan sebagai integrasi proses/CLI sampai antarmuka eksternal resmi untuk siklus hidupnya terverifikasi.

### Claude Code

Dokumentasi API Anthropic menetapkan kontrak API penyedia, bukan bukti bahwa Claude Code CLI menyediakan status, instruksi, jeda, lanjut, atau berhenti yang stabil untuk pihak luar. Adapter dimulai dari pengamatan proses/sesi dan tes perilaku CLI yang didukung.

### Gemini CLI

Repository resmi pada saat tinjauan mendokumentasikan eksekusi non-interaktif, output JSON/streaming JSON, resume sesi, hooks siklus alat, mode persetujuan, dan sandbox. Ini kandidat paling jelas untuk adapter CLI yang memahami event, dengan syarat tes Windows dan kompatibilitas versi.

## Kebijakan kemampuan

Rilis kompatibilitas pertama tidak boleh mengklaim setiap adapter memiliki semua kemampuan:

| Kemampuan | Wajib bagi semua? | Kebijakan |
|---|---|---|
| Status | Ya | Harus teramati atau ditandai tidak tersedia |
| Pengumpulan bukti | Ya | Sedikitnya bukti proses/tugas |
| Log/error | Ya | Disaring sebelum relay |
| Instruksi | Sasaran MVP | Berbatas dan dapat diaudit |
| Mulai jarak jauh | Sasaran MVP | Hanya jika runner mendukung mulai berbatas |
| Jeda normal | Tidak | Tandai tidak didukung bila demikian |
| Berhenti aman | Diutamakan | Verifikasi state akhir |
| Berhenti paksa | Fallback | Hentikan proses Windows, label degradasi |
| Tes/build | Tidak | Laporkan bila ada bukti |
| Stream event | Tidak | Polling boleh jadi fallback |

## Set validasi awal

Sebelum perluasan adapter, validasi satu wakil dari tiap kategori: OpenAI Responses API, Anthropic Messages API, Gemini Interactions API, Ollama API lokal, Codex CLI Windows, Claude Code CLI Windows, dan Gemini CLI Windows. Catat versi, autentikasi, perintah, permukaan event, format log, siklus hidup, perilaku berhenti/sumber daya, serta batas lisensi/syarat.

## Kesimpulan saat itu

MindEdge dapat merancang lapisan adapter netral penyedia, tetapi belum dapat menjanjikan siklus hidup identik pada semua agent. Arsitektur awal paling aman adalah negosiasi kemampuan dan observasi berbasis bukti, dengan API penyedia dan proses CLI sebagai keluarga adapter terpisah.

