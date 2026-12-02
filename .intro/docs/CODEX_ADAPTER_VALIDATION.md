# Codex CLI adapter validation

Status: experimental evidence, **not a supported MindEdge adapter**.

On 2026-12-02, a controlled Windows probe used locally installed `codex-cli 0.171.0-alpha.13.2`. The command ran in a disposable directory with `exec --ephemeral --ignore-user-config --sandbox read-only --skip-git-repo-check --cd <temporary-directory> --json` and a bounded instruction to reply with one marker without tools or file edits. It exited with code 0 and emitted `thread.started`, `turn.started`, one `agent_message`, and `turn.completed` JSON events. The marker matched the instruction. No project repository was used for this probe.

The reproducible probe is `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-cli.ps1`. It ran successfully on 2026-12-02 with the version above, checks event order, one exact response, no command execution, exit code, time and event-size bounds, and removes the disposable directory. It emits only a capability summary; agent text is kept in memory for validation and never written to a repository file. It consumes a small Codex request when run. A passing probe does not grant MindEdge adapter support.

| Capability | Evidence for this version | MindEdge support |
| --- | --- | --- |
| Ordinary noninteractive instruction | One direct CLI probe completed | Not yet integrated |
| Structured output | `--json` produced JSON line events in the probe | Parsing and schema handling not implemented |
| Process pause/resume | No controlled agent lifecycle test | Unsupported |
| Safe stop | No controlled agent lifecycle test | Unsupported |
| Force-stop fallback | Generic Windows process control exists, but not tested against this CLI version | Unverified |
| Progress, logs, test results | No collector validated against CLI events | Unsupported |

The generic executable adapter cannot be considered a Codex adapter: it does not capture or validate JSON output, identify CLI versions, negotiate capabilities, or prove that pausing/stopping the CLI controls child processes safely. A supported profile requires a versioned conformance suite, bounded event parsing and redaction, command/process-tree lifecycle tests, and explicit unsupported states. Do not enable autonomous use based on this probe alone.

---

# Validasi adapter Codex CLI — Bahasa Indonesia

Status: bukti eksperimental, **belum menjadi adapter MindEdge yang didukung**.

Pada 2026-12-02, pengujian terbatas di Windows memakai `codex-cli 0.171.0-alpha.13.2` yang terpasang secara lokal. Perintah dijalankan dalam direktori sementara dengan `exec --ephemeral --ignore-user-config --sandbox read-only --skip-git-repo-check --cd <direktori-sementara> --json` dan instruksi terbatas untuk menjawab satu penanda tanpa memakai tool atau mengubah berkas. Proses keluar dengan kode 0 dan menghasilkan event JSON `thread.started`, `turn.started`, satu `agent_message`, dan `turn.completed`. Jawabannya sesuai instruksi. Pengujian ini tidak memakai repository proyek.

Pengujian yang dapat diulang tersedia melalui `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-cli.ps1`. Skrip ini berhasil dijalankan pada 2026-12-02 dengan versi di atas; skrip memeriksa urutan event, satu jawaban tepat, tidak ada eksekusi perintah, kode keluar, batas waktu dan ukuran event, lalu menghapus direktori sementara. Keluaran hanya berupa ringkasan kemampuan; teks agent tetap di memori untuk validasi dan tidak ditulis ke berkas repository. Menjalankannya memakai satu permintaan Codex kecil. Hasil lulus belum berarti adapter MindEdge didukung.

| Kemampuan | Bukti untuk versi ini | Dukungan MindEdge |
| --- | --- | --- |
| Instruksi biasa tanpa interaksi | Satu pengujian CLI langsung berhasil | Belum terintegrasi |
| Keluaran terstruktur | `--json` menghasilkan baris event JSON | Parser dan validasi skema belum dibuat |
| Jeda/lanjut proses | Belum diuji pada siklus hidup agent | Tidak didukung |
| Berhenti aman | Belum diuji pada siklus hidup agent | Tidak didukung |
| Berhenti paksa sebagai fallback | Kontrol proses Windows generik ada, tetapi belum diuji untuk versi CLI ini | Belum terverifikasi |
| Progres, log, hasil tes | Belum ada pengumpul yang divalidasi terhadap event CLI | Tidak didukung |

Adapter executable generik belum dapat dianggap adapter Codex: adapter itu tidak menangkap atau memvalidasi keluaran JSON, mengenali versi CLI, menegosiasikan kemampuan, maupun membuktikan bahwa jeda/berhenti mengendalikan proses turunannya dengan aman. Profil yang didukung membutuhkan rangkaian tes kesesuaian per versi, parser event dengan batas ukuran dan redaksi, pengujian siklus hidup pohon proses, serta status tidak didukung yang eksplisit. Jangan mengaktifkan penggunaan otonom hanya berdasarkan pengujian ini.
