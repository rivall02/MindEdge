# Technology Stack Evaluation

## Status

The technology stack is **TBD**. No framework, language, database, AI provider, cloud, or deployment platform is approved by this document.

## Decision sequence

Technology selection should occur only after:

1. The initial user and problem are selected.
2. The MVP workflow and supported platforms are defined.
3. Security and privacy requirements are prioritized.
4. The architecture and deployment model are narrowed.
5. Evaluation criteria and constraints are agreed upon.

## Evaluation criteria

### Product fit

- Supported platforms and required native capabilities
- Offline, local-first, and synchronization needs
- Accessibility and internationalization
- Developer and contributor experience

### Security and privacy

- Secure defaults and patch history
- Sandboxing and process isolation capabilities
- Credential and key management
- Authentication and authorization ecosystem
- Data ownership and self-hosting options

### Architecture and operations

- Modularity and testability
- Performance and resource use
- Distribution and updates
- Observability and debugging
- Backup, recovery, and migration
- Hosting and operational burden

### Open-source sustainability

- License compatibility
- Community health and maintenance
- Avoidance of vendor lock-in
- Availability of contributors and documentation
- Long-term migration cost

### AI and integration support

- Provider-neutral interfaces
- Streaming and tool-calling support
- Local model compatibility
- Structured output and evaluation tooling
- Reliable SDK/API maturity

## Categories to evaluate

- Primary languages and runtimes
- Web, desktop, mobile, and CLI frameworks
- API and real-time communication
- Local and hosted persistence
- Search, vector retrieval, and knowledge relationships
- Identity and device authentication
- Agent execution and sandboxing
- Workflow and scheduling
- AI provider adapters and local inference
- Testing, evaluation, observability, and security tooling
- Packaging, distribution, hosting, and updates

## Required outputs before approval

Each major choice should include candidate options, selection criteria, trade-offs, security implications, licensing, operational cost, proof-of-concept evidence when needed, migration risk, and founder approval.

## Explicit non-decisions

Mentioning OpenAI, Anthropic, Gemini, Ollama, Codex, Claude Code, Gemini CLI, or any framework does not approve it as a dependency. All support claims require verification against current APIs, SDKs, licenses, and product requirements.

## Current recommendation

Do not finalize the stack by preference or popularity. Select it after the validation plan produces evidence for the Windows connector, adapter contract, end-to-end encryption lifecycle, relay topology, and PWA approval flows. The selected stack must minimize irreversible decisions and preserve the ability to support managed and self-hosted relay deployments.

The first implementation should prefer a cohesive modular control plane and a separately permissioned Windows connector. Splitting the control plane into independently deployed services is not recommended unless validation demonstrates a clear need.

The concrete recommended direction and its alternatives are recorded in `TECH_STACK_RECOMMENDATION.md`. It remains evidence-gated by `VALIDATION_TEST_PLAN.md`.

---

# Evaluasi Tech Stack — Bahasa Indonesia

## Status saat dokumen dibuat

Tech stack masih **TBD**. Dokumen ini sendiri tidak menyetujui framework, bahasa, database, penyedia AI, cloud, atau platform deployment. Pilihan yang kemudian diimplementasikan perlu dinilai berdasarkan bukti terbaru.

## Urutan keputusan

Pemilihan teknologi dilakukan setelah:

1. Pengguna dan masalah awal dipilih.
2. Alur MVP dan platform dukungan ditentukan.
3. Persyaratan keamanan dan privasi diprioritaskan.
4. Arsitektur dan model deployment dipersempit.
5. Kriteria evaluasi dan batasan disepakati.

## Kriteria evaluasi

### Kesesuaian produk

- Platform dukungan dan kemampuan native yang dibutuhkan
- Kebutuhan offline, local-first, dan sinkronisasi
- Aksesibilitas dan internasionalisasi
- Pengalaman pengembang serta kontributor

### Keamanan dan privasi

- Bawaan aman dan riwayat patch
- Kemampuan sandbox dan isolasi proses
- Pengelolaan kredensial dan kunci
- Ekosistem autentikasi dan otorisasi
- Kepemilikan data dan opsi self-hosting

### Arsitektur dan operasi

- Modularitas dan kemudahan diuji
- Kinerja dan penggunaan sumber daya
- Distribusi dan pembaruan
- Observabilitas dan debugging
- Cadangan, pemulihan, dan migrasi
- Beban hosting dan operasi

### Keberlanjutan sumber terbuka

- Kompatibilitas lisensi
- Kesehatan dan pemeliharaan komunitas
- Menghindari ketergantungan satu vendor
- Ketersediaan kontributor dan dokumentasi
- Biaya migrasi jangka panjang

### Dukungan AI dan integrasi

- Antarmuka netral penyedia
- Dukungan streaming dan pemanggilan alat
- Kompatibilitas model lokal
- Output terstruktur dan alat evaluasi
- Kematangan SDK/API yang andal

## Kategori yang dievaluasi

- Bahasa utama dan runtime
- Framework web, desktop, mobile, dan CLI
- API dan komunikasi real time
- Penyimpanan lokal dan hosting
- Pencarian, retrieval vektor, dan hubungan pengetahuan
- Identitas serta autentikasi perangkat
- Eksekusi agent dan sandbox
- Alur kerja dan penjadwalan
- Adapter penyedia AI dan inferensi lokal
- Alat tes, evaluasi, observabilitas, dan keamanan
- Pengemasan, distribusi, hosting, dan pembaruan

## Keluaran yang diperlukan sebelum persetujuan

Setiap pilihan utama perlu memuat kandidat, kriteria, kompromi, dampak keamanan, lisensi, biaya operasional, bukti prototipe bila perlu, risiko migrasi, dan persetujuan pendiri.

## Hal yang secara eksplisit belum diputuskan

Penyebutan OpenAI, Anthropic, Gemini, Ollama, Codex, Claude Code, Gemini CLI, atau framework tidak otomatis menyetujuinya sebagai dependensi. Semua klaim dukungan perlu diverifikasi terhadap API, SDK, lisensi, dan kebutuhan produk terbaru.

## Rekomendasi saat itu

Jangan pilih stack hanya berdasarkan selera atau popularitas. Pilih setelah rencana validasi memberi bukti tentang Connector Windows, kontrak adapter, siklus enkripsi ujung ke ujung, topologi relay, dan persetujuan PWA. Stack terpilih harus meminimalkan keputusan yang sulit dibatalkan serta mendukung relay terkelola dan mandiri.

Implementasi pertama sebaiknya memakai control plane modular yang terpadu dengan Connector Windows berizin terpisah. Jangan pisah control plane menjadi layanan deployment mandiri tanpa kebutuhan yang terbukti.

Arah teknis konkret dan alternatifnya dicatat di `TECH_STACK_RECOMMENDATION.md`; gerbang buktinya ada di `VALIDATION_TEST_PLAN.md`.

