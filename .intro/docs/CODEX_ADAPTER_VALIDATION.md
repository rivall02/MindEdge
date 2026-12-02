# Codex CLI adapter validation

Status: **experimental supported profile** for exactly `codex-cli 0.171.0-alpha.13.2`; other versions fail closed until revalidated.

On 2026-12-02, controlled Windows validation used the locally installed version above. The command ran only in disposable directories with `exec --ephemeral --ignore-user-config --sandbox read-only --skip-git-repo-check --json` and bounded instructions. No project repository was used by the validation.

The reproducible full validation is `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-adapter.ps1`. It runs both the direct JSON contract probe and the real MindEdge adapter profile. It checks ordinary instruction delivery, version negotiation, bounded structured metadata, full-process-tree pause, approval-gated resume, honest safe-stop rejection, force-stop fallback, exit state, and cleanup. It consumes small Codex requests when run.

| Capability | Evidence for this version | MindEdge support |
| --- | --- | --- |
| Ordinary noninteractive instruction | Direct probe and MindEdge profile completed | Experimental, version verified |
| Structured output | Allow-listed JSON events are reduced to bounded counts; message and command text are discarded | Experimental metadata only |
| Process pause/resume | MindEdge suspended the full Codex process tree and resumed only through the approval-gated lifecycle method | Experimental, version verified |
| Safe stop | Controlled test confirmed that this hidden noninteractive CLI exposes no graceful window-close path | Unsupported |
| Force-stop fallback | Controlled test stopped the Codex process tree after safe stop was rejected | Experimental, version verified |
| Progress, logs, agent/command text | Deliberately not collected or persisted | Unsupported |
| Version negotiation | `codex --version` is checked during configuration | Exact validated version only; unknown versions fail closed |

Configure a registered project with `configure-codex <project-id> <path-to-codex.exe>`. The connector starts `codex exec` with an ephemeral session, read-only sandbox, ignored user configuration, noninteractive JSON output, and a project-scoped working directory. Reports expose only adapter identity, validated CLI version, task state, and bounded event/command counts. This is not a production-security claim and does not enable unattended resume.

---

# Validasi adapter Codex CLI — Bahasa Indonesia

Status: **profil dukungan eksperimental** khusus `codex-cli 0.171.0-alpha.13.2`; versi lain ditolak sampai divalidasi ulang.

Pada 2026-12-02, validasi terkontrol di Windows memakai versi lokal di atas. Perintah hanya dijalankan dalam direktori sementara dengan `exec --ephemeral --ignore-user-config --sandbox read-only --skip-git-repo-check --json` dan instruksi terbatas. Validasi tidak memakai repository proyek.

Validasi lengkap yang dapat diulang tersedia melalui `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-codex-adapter.ps1`. Skrip menjalankan probe kontrak JSON langsung dan profil adapter MindEdge asli. Skrip memeriksa pengiriman instruksi biasa, negosiasi versi, metadata terstruktur yang dibatasi, jeda seluruh process tree, resume dengan persetujuan, penolakan safe stop secara jujur, fallback berhenti paksa, status keluar, dan pembersihan. Menjalankannya memakai beberapa permintaan Codex kecil.

| Kemampuan | Bukti untuk versi ini | Dukungan MindEdge |
| --- | --- | --- |
| Instruksi biasa tanpa interaksi | Probe langsung dan profil MindEdge berhasil | Eksperimental, terverifikasi untuk versi ini |
| Keluaran terstruktur | Event JSON dalam daftar izin direduksi menjadi hitungan terbatas; teks pesan dan perintah dibuang | Eksperimental, metadata saja |
| Jeda/lanjut proses | MindEdge menangguhkan seluruh process tree Codex dan hanya melanjutkannya melalui metode lifecycle dengan persetujuan | Eksperimental, terverifikasi untuk versi ini |
| Berhenti aman | Tes memastikan CLI noninteraktif tersembunyi ini tidak menyediakan jalur penutupan window secara halus | Tidak didukung |
| Berhenti paksa sebagai fallback | Tes menghentikan process tree Codex setelah safe stop ditolak | Eksperimental, terverifikasi untuk versi ini |
| Progres, log, teks agent/perintah | Sengaja tidak dikumpulkan atau disimpan | Tidak didukung |
| Negosiasi versi | `codex --version` diperiksa saat konfigurasi | Hanya versi tervalidasi; versi asing ditolak |

Konfigurasikan proyek terdaftar dengan `configure-codex <project-id> <path-ke-codex.exe>`. Connector menjalankan `codex exec` dengan sesi sementara, sandbox read-only, konfigurasi pengguna diabaikan, keluaran JSON noninteraktif, dan working directory yang dibatasi ke proyek. Laporan hanya menampilkan identitas adapter, versi CLI tervalidasi, status tugas, serta hitungan event/perintah yang dibatasi. Ini bukan klaim keamanan produksi dan tidak mengaktifkan resume tanpa pengawasan.
