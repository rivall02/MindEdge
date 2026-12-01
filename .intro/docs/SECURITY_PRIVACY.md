# Security and Privacy

## Principles

MindEdge applies security and privacy by design. User ownership, explicit consent, least privilege, transparency, and recoverability are mandatory product qualities.

## Security objectives

- Protect confidentiality, integrity, and availability of user data and connected systems.
- Ensure actions are attributable to an authenticated actor or authorized automation.
- Prevent intelligence, plugins, and retrieved content from bypassing policy.
- Limit the impact of compromised credentials, integrations, devices, or agents.
- Provide auditability and recovery for consequential actions.

## Trust boundaries

Potential boundaries include user clients, local devices, remote devices, relay infrastructure, cloud services, AI providers, plugins, third-party integrations, memory stores, and execution sandboxes. Exact deployment boundaries remain **TBD**.

## Required controls

### Identity and access

- Strong user and device authentication
- Least-privilege authorization
- Capability-scoped and revocable tokens
- Session visibility and termination
- Step-up authentication for sensitive actions
- Separation between reading, proposing, approving, and executing

### Data protection

- Encryption in transit and at rest where applicable
- Secure credential storage and rotation
- Data minimization and sensitivity classification
- Configurable retention, export, and deletion
- Backup, integrity verification, and recovery
- Clear provider data-sharing boundaries

### Execution safety

- Sandboxed execution where feasible
- Explicit tool capability declarations
- Human approval for sensitive actions
- Allow/deny policies, limits, and timeouts
- Idempotency or confirmation for repeat-sensitive operations
- Rollback or recovery paths where technically possible

### AI and agent safety

- Treat model output and retrieved content as untrusted
- Defend against direct and indirect prompt injection
- Keep authorization outside model reasoning
- Validate tool arguments and outputs
- Avoid exposing secrets in prompts, logs, or memory
- Constrain autonomous behavior by policy and measurable limits

### Audit and monitoring

- Record security-relevant access and actions
- Protect audit records from unauthorized modification
- Show users what happened, by whom, and under which permission
- Detect suspicious permission, device, and automation behavior
- Define incident response and notification procedures

## Privacy requirements

- Consent must be specific, understandable, and revocable.
- Collection must be limited to a stated purpose.
- Inferred data must be distinguished from user-provided facts.
- Memories must be inspectable and correctable.
- Private data must not become model-training data without explicit, informed authorization and verified provider terms.
- Proactive intelligence must not become continuous surveillance.

## High-risk actions

Financial transactions, credential changes, permission expansion, destructive file operations, deployment, publication, system configuration, external communication, and physical-device control require dedicated policies and appropriate approvals.

## Remote access constraints

Remote access requires an available, authenticated, and connected device or a supported relay. MindEdge must not promise control of offline systems. Connection state, requested capability, and approval state should be visible to the user.

## Founder-directed MVP controls

- Device pairing requires an authenticated MindEdge account and QR-based pairing confirmation.
- Multiple Windows devices require distinct identity and permission boundaries.
- Automatic reconnect or wake attempts must not automatically resume an agent.
- Agent start, resume after reconnect/wake, and high-risk actions require biometric or PIN confirmation.
- Emergency Stop is mandatory and must be scoped clearly to the selected device, project, or agent.
- Relay retention for status, reports, and logs is limited to 7 days.
- Summary reporting is the default; full logs require explicit per-project activation.
- Secrets, credentials, and tokens must be redacted and excluded from relay storage.
- WhatsApp and Telegram may receive only short alerts; full reports and sensitive project details remain in the protected PWA flow.
- The Windows connector runs with minimum required permissions and is limited to approved projects, agents, and folders.
- Remote agent start is allowed only on an available, authenticated, connected Windows device and requires initial-start approval.
- Background execution must enforce duration, CPU/RAM, network, temperature, and battery safeguards with user-visible limits.
- Account recovery uses a time-limited email recovery flow.
- Email verification is required before device pairing, project connection, or remote control is enabled.
- Successful account recovery revokes all active sessions and device connections.
- Devices must be paired again after account recovery, and the user must establish new local PIN/biometric approval state.
- End-to-end encryption keys are recoverable only through a user-held recovery key.
- If all trusted devices and the recovery key are lost, encrypted historical relay data is intentionally unrecoverable.

## Threats to evaluate

- Account and device takeover
- Token or credential theft
- Malicious plugins and supply-chain compromise
- Prompt injection and memory poisoning
- Cross-user or cross-project data leakage
- Relay impersonation and man-in-the-middle attacks
- Unauthorized autonomous action
- Destructive or repeated actions
- Audit tampering
- Data exfiltration through AI providers or integrations
- Inference of sensitive personal information

Formal threat modeling, regulatory scope, security standards, incident response ownership, and assurance targets remain **TBD**.

---

# Keamanan dan Privasi — Bahasa Indonesia

## Prinsip

MindEdge menerapkan keamanan dan privasi sejak desain. Kepemilikan pengguna, persetujuan eksplisit, hak akses minimum, transparansi, dan kemampuan pemulihan adalah kualitas produk wajib.

## Tujuan keamanan

- Lindungi kerahasiaan, integritas, dan ketersediaan data pengguna serta sistem terhubung.
- Pastikan tindakan dapat dikaitkan dengan aktor terautentikasi atau otomatisasi yang diizinkan.
- Cegah lapisan kecerdasan, plugin, dan konten yang diambil melewati kebijakan.
- Batasi dampak kredensial, integrasi, perangkat, atau agent yang disusupi.
- Sediakan audit dan pemulihan bagi tindakan yang berdampak.

## Batas kepercayaan

Batas potensial meliputi klien pengguna, perangkat lokal/jarak jauh, infrastruktur relay, layanan cloud, penyedia AI, plugin, integrasi pihak ketiga, penyimpanan memori, dan sandbox eksekusi. Rincian deployment saat dokumen dibuat masih **TBD**.

## Kendali yang diperlukan

### Identitas dan akses

- Autentikasi pengguna dan perangkat yang kuat
- Otorisasi dengan hak akses minimum
- Token berbatas kemampuan dan dapat dicabut
- Visibilitas serta penghentian sesi
- Autentikasi tambahan untuk tindakan sensitif
- Pemisahan antara membaca, mengusulkan, menyetujui, dan menjalankan

### Perlindungan data

- Enkripsi saat transit dan tersimpan bila sesuai
- Penyimpanan dan rotasi kredensial yang aman
- Minimisasi data dan klasifikasi sensitivitas
- Masa simpan, ekspor, dan penghapusan yang dapat diatur
- Cadangan, verifikasi integritas, dan pemulihan
- Batas pembagian data ke penyedia yang jelas

### Keselamatan eksekusi

- Sandbox bila memungkinkan
- Deklarasi kemampuan alat yang eksplisit
- Persetujuan manusia untuk tindakan sensitif
- Kebijakan izin/tolak, batas, dan timeout
- Idempotensi atau konfirmasi untuk operasi sensitif terhadap pengulangan
- Jalur rollback atau pemulihan bila secara teknis mungkin

### Keselamatan AI dan agent

- Perlakukan output model dan konten yang diambil sebagai tidak tepercaya.
- Lindungi dari prompt injection langsung maupun tidak langsung.
- Jaga otorisasi di luar penalaran model.
- Validasi argumen dan keluaran alat.
- Hindari rahasia dalam prompt, log, atau memori.
- Batasi otonomi melalui kebijakan dan batas yang terukur.

### Audit dan pemantauan

- Catat akses dan tindakan yang relevan bagi keamanan.
- Lindungi catatan audit dari perubahan tanpa izin.
- Tunjukkan kepada pengguna apa yang terjadi, siapa pelakunya, dan izin yang dipakai.
- Deteksi perilaku izin, perangkat, dan otomatisasi yang mencurigakan.
- Tentukan respons insiden dan prosedur notifikasi.

## Persyaratan privasi

- Persetujuan harus spesifik, mudah dipahami, dan dapat dicabut.
- Pengumpulan dibatasi pada tujuan yang dinyatakan.
- Bedakan data hasil inferensi dari fakta yang diberikan pengguna.
- Memori dapat diperiksa dan dikoreksi.
- Data privat tidak boleh menjadi data pelatihan model tanpa izin yang eksplisit, dipahami, dan sesuai syarat penyedia yang diverifikasi.
- Kecerdasan proaktif tidak boleh berubah menjadi pengawasan terus-menerus.

## Tindakan berisiko tinggi

Transaksi keuangan, perubahan kredensial, perluasan izin, operasi berkas destruktif, deployment, publikasi, konfigurasi sistem, komunikasi eksternal, dan kendali perangkat fisik memerlukan kebijakan khusus serta persetujuan yang sesuai.

## Batas akses jarak jauh

Akses jarak jauh memerlukan perangkat yang tersedia, terautentikasi, dan terhubung atau relay yang didukung. MindEdge tidak boleh menjanjikan kendali sistem offline. Status koneksi, kemampuan yang diminta, dan status persetujuan harus terlihat oleh pengguna.

## Kendali MVP dari pendiri

- Pairing perangkat membutuhkan akun MindEdge terautentikasi dan konfirmasi QR.
- Beberapa perangkat Windows memerlukan identitas dan batas izin berbeda.
- Reconnect atau upaya wake otomatis tidak melanjutkan agent secara otomatis.
- Agent mulai, lanjut setelah reconnect/wake, dan tindakan berisiko tinggi memerlukan konfirmasi biometrik/PIN.
- Emergency Stop wajib tersedia dan cakupannya jelas untuk perangkat, proyek, atau agent terpilih.
- Status, laporan, dan log di relay disimpan maksimal tujuh hari.
- Ringkasan laporan adalah bawaan; log lengkap diaktifkan eksplisit per proyek.
- Rahasia, kredensial, dan token harus disaring dan tidak disimpan sebagai konten relay.
- WhatsApp/Telegram hanya boleh menerima peringatan singkat; laporan lengkap dan rincian sensitif tetap di alur PWA terlindungi.
- Connector Windows memakai izin minimum dan dibatasi ke proyek, agent, serta folder yang disetujui.
- Agent hanya boleh dimulai jarak jauh pada Windows yang tersedia, terautentikasi, dan terhubung dengan persetujuan awal.
- Eksekusi latar belakang harus membatasi durasi, CPU/RAM, jaringan, suhu, dan baterai secara terlihat.
- Pemulihan akun memakai email dengan waktu terbatas.
- Email harus terverifikasi sebelum pairing, koneksi proyek, atau kendali jarak jauh.
- Pemulihan akun berhasil mencabut semua sesi dan koneksi perangkat.
- Perangkat dipasangkan lagi setelah pemulihan akun; state persetujuan PIN/biometrik lokal dibuat ulang.
- Kunci enkripsi ujung ke ujung hanya dipulihkan melalui kunci pemulihan milik pengguna.
- Jika semua perangkat tepercaya dan kunci pemulihan hilang, data historis terenkripsi tidak dapat dipulihkan.

## Ancaman yang perlu dinilai

Pengambilalihan akun/perangkat, pencurian token/kredensial, plugin berbahaya dan rantai pasok, prompt injection dan racun memori, kebocoran lintas pengguna/proyek, penyamaran relay dan serangan man-in-the-middle, tindakan otonom tanpa izin, tindakan destruktif/berulang, perubahan audit, eksfiltrasi melalui penyedia AI/integrasi, serta inferensi data pribadi sensitif.

Model ancaman formal, cakupan regulasi, standar keamanan, kepemilikan respons insiden, dan target jaminan pada saat dokumen dibuat masih **TBD**. Lihat model ancaman terbaru dan temuan SEC-05 sebelum menggunakan kontrol berisiko tinggi.

