# Codex CLI adapter validation

Status: experimental evidence, **not a supported MindEdge adapter**.

On 2026-12-02, a controlled Windows probe used locally installed `codex-cli 0.171.0-alpha.13.2`. The command ran in a disposable directory with `exec --ephemeral --ignore-user-config --sandbox read-only --skip-git-repo-check --cd <temporary-directory> --json` and a bounded instruction to reply with one marker without tools or file edits. It exited with code 0 and emitted `thread.started`, `turn.started`, one `agent_message`, and `turn.completed` JSON events. The marker matched the instruction. No project repository was used for this probe.

The reproducible probe is `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-cli.ps1`. It ran successfully on 2026-12-02 with the version above, checks event order, one exact response, no command execution, exit code, time and event-size bounds, and removes the disposable directory. It emits only a capability summary; agent text is kept in memory for validation and never written to a repository file. It consumes a small Codex request when run. A passing probe does not grant MindEdge adapter support.

| Capability | Evidence for this version | MindEdge support |
| --- | --- | --- |
| Ordinary noninteractive instruction | One direct CLI probe completed | Not yet integrated |
| Structured output | `--json` produced JSON line events in the probe | Parsing and schema handling not implemented |
| Process pause/resume | Controlled disposable-directory test suspended the full Codex process tree and resumed only through the approval-gated lifecycle method | Experimental, version verified |
| Safe stop | Controlled test confirmed that this hidden noninteractive CLI exposes no graceful window-close path | Unsupported |
| Force-stop fallback | Controlled test stopped the Codex process tree after safe stop was rejected | Experimental, version verified |
| Progress, logs, test results | No collector validated against CLI events | Unsupported |

Run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-adapter.ps1` for the combined structured-output and Windows lifecycle probe. It uses only disposable directories. The lifecycle portion verifies whole-tree pause, approval-gated resume, honest unsupported safe-stop behavior, and force-stop fallback. This still does not capture Codex JSON into MindEdge reports or provide a supported production adapter, so autonomous use remains disabled.

---

# Validasi adapter Codex CLI — Bahasa Indonesia

Status: bukti eksperimental, **belum menjadi adapter MindEdge yang didukung**.

Pada 2026-12-02, pengujian terbatas di Windows memakai `codex-cli 0.171.0-alpha.13.2` yang terpasang secara lokal. Perintah dijalankan dalam direktori sementara dengan `exec --ephemeral --ignore-user-config --sandbox read-only --skip-git-repo-check --cd <direktori-sementara> --json` dan instruksi terbatas untuk menjawab satu penanda tanpa memakai tool atau mengubah berkas. Proses keluar dengan kode 0 dan menghasilkan event JSON `thread.started`, `turn.started`, satu `agent_message`, dan `turn.completed`. Jawabannya sesuai instruksi. Pengujian ini tidak memakai repository proyek.

Pengujian yang dapat diulang tersedia melalui `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-cli.ps1`. Skrip ini berhasil dijalankan pada 2026-12-02 dengan versi di atas; skrip memeriksa urutan event, satu jawaban tepat, tidak ada eksekusi perintah, kode keluar, batas waktu dan ukuran event, lalu menghapus direktori sementara. Keluaran hanya berupa ringkasan kemampuan; teks agent tetap di memori untuk validasi dan tidak ditulis ke berkas repository. Menjalankannya memakai satu permintaan Codex kecil. Hasil lulus belum berarti adapter MindEdge didukung.

| Kemampuan | Bukti untuk versi ini | Dukungan MindEdge |
| --- | --- | --- |
| Instruksi biasa tanpa interaksi | Satu pengujian CLI langsung berhasil | Belum terintegrasi |
| Keluaran terstruktur | `--json` menghasilkan baris event JSON | Parser dan validasi skema belum dibuat |
| Jeda/lanjut proses | Tes terkontrol pada direktori sementara menangguhkan seluruh process tree Codex dan hanya melanjutkannya melalui metode lifecycle dengan persetujuan | Eksperimental, terverifikasi untuk versi ini |
| Berhenti aman | Tes terkontrol memastikan CLI noninteraktif tersembunyi ini tidak menyediakan jalur penutupan window secara halus | Tidak didukung |
| Berhenti paksa sebagai fallback | Tes terkontrol menghentikan process tree Codex setelah safe stop ditolak | Eksperimental, terverifikasi untuk versi ini |
| Progres, log, hasil tes | Belum ada pengumpul yang divalidasi terhadap event CLI | Tidak didukung |

Jalankan `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-adapter.ps1` untuk pengujian gabungan keluaran terstruktur dan lifecycle Windows. Pengujian hanya memakai direktori sementara. Bagian lifecycle memverifikasi jeda seluruh process tree, resume dengan persetujuan, safe-stop yang jujur sebagai tidak didukung, dan fallback berhenti paksa. Pengujian ini belum menangkap JSON Codex ke laporan MindEdge atau menyediakan adapter produksi yang didukung, sehingga penggunaan otonom tetap dinonaktifkan.
