# Decision Log

## Purpose

This log separates established founder direction, proposals, assumptions, and open decisions. Add a dated decision record whenever the founder approves or changes a consequential product or architecture choice.

## Status vocabulary

- **Founder decision:** Established directly by the founder.
- **Approved:** Proposal explicitly accepted by the founder.
- **Proposed:** Recommended but not accepted.
- **Assumption:** Temporary premise requiring validation.
- **TBD:** Decision not yet made.
- **Superseded:** Replaced by a later decision.

## Established decisions

| ID | Decision | Status | Source |
|---|---|---|---|
| FD-001 | The project name is MindEdge. | Founder decision | Project initialization prompt |
| FD-002 | MindEdge is an open-source project intended for a global market. | Founder decision | Project initialization prompt |
| FD-003 | MindEdge is positioned as a Self-Evolving Personal Intelligence Platform, alternatively an AI-Powered Personal Operating System. | Founder decision | Project initialization prompt |
| FD-004 | The tagline is “Your mind. Your world. Connected.” | Founder decision | Project initialization prompt |
| FD-005 | CMMC—Connect, Merge, Manage, Control—is the core product philosophy. | Founder decision | Project initialization prompt |
| FD-006 | Continuous, evidence-based self-improvement is a fundamental capability. | Founder decision | Project initialization prompt |
| FD-007 | MindEdge covers both digital work and personal-life management. | Founder decision | Project initialization prompt |
| FD-008 | Users retain control of data, permissions, memory, devices, and sensitive actions. | Founder decision | Project initialization prompt |
| FD-009 | MindEdge must avoid permanent dependence on a single AI model or provider. | Founder decision | Project initialization prompt |
| FD-010 | The project is currently in Phase 0 and implementation requires founder approval. | Founder decision | Project initialization prompt |
| FD-011 | Foundational documentation is stored under `.intro` for the current stage. | Founder decision | Founder instruction, 2026-11-30 |
| FD-012 | The initial user is a student/developer managing multiple software projects on Windows who needs remote project awareness and control when away from the laptop. | Founder decision | MVP discovery, 2026-11-30 |
| FD-013 | The MVP focuses on project status/progress, logs/errors/test results, sending agent instructions, and Emergency Stop. | Founder decision | MVP discovery, 2026-11-30 |
| FD-014 | The primary MVP client is a PWA for Android, iPhone, and iPad; native mobile apps are later. | Founder decision | MVP discovery, 2026-11-30 |
| FD-015 | The MVP supports multiple Windows laptops/desktops and lets the user select a device and project. | Founder decision | MVP discovery, 2026-11-30 |
| FD-016 | The MVP uses a hybrid connection model with a relay between mobile clients and Windows devices. | Founder decision | MVP discovery, 2026-11-30 |
| FD-017 | Relay status, logs, and reports have a 7-day retention period; summaries are default and full logs are opt-in per project. | Founder decision | MVP discovery, 2026-11-30 |
| FD-018 | Automatic reconnect/wake may restore status but must wait for explicit approval before resuming an agent. | Founder decision | MVP discovery, 2026-11-30 |
| FD-019 | Initial agent start, reconnect/resume, and high-risk actions require biometric or PIN confirmation. | Founder decision | MVP discovery, 2026-11-30 |
| FD-020 | Device pairing uses an authenticated account plus QR verification. | Founder decision | MVP discovery, 2026-11-30 |
| FD-021 | WhatsApp and Telegram are optional, user-enabled reporting channels; the PWA remains primary. | Founder decision | MVP discovery, 2026-11-30 |
| FD-022 | Git repositories are prioritized, while manually added ordinary folders are also supported. | Founder decision | MVP discovery, 2026-11-30 |
| FD-023 | Agent–project relationships may be detected automatically but require user confirmation or correction when unclear. | Founder decision | MVP discovery, 2026-11-30 |
| FD-024 | Windows scanning is limited to registered projects and explicitly enabled coding folders; whole-drive scanning is not allowed. | Founder decision | MVP discovery, 2026-11-30 |
| FD-025 | MVP success means the user can quickly identify accurate project status remotely, understand important problems, send an instruction, and stop the agent when needed. | Founder decision | MVP discovery, 2026-11-30 |
| FD-026 | The MVP supports one personal account owner and their own devices/projects; multi-user collaboration is deferred. | Founder decision | MVP discovery, 2026-11-30 |
| FD-027 | Account recovery uses email and revokes all existing sessions and device connections, requiring re-pairing. | Founder decision | MVP discovery, 2026-11-30 |
| FD-028 | Normal login uses email and password, and email verification is required before pairing, project connection, or remote control. | Founder decision | MVP discovery, 2026-11-30 |
| FD-029 | MindEdge should support both a managed relay and a self-hosted relay. | Founder decision | MVP discovery, 2026-11-30 |
| FD-030 | Relay data uses end-to-end encryption; the user holds the recovery key, and encrypted history is unrecoverable if all trusted devices and the recovery key are lost. | Founder decision | MVP discovery, 2026-11-30 |
| FD-031 | WhatsApp and Telegram receive only short alerts; full reports and sensitive details remain in the PWA. | Founder decision | MVP discovery, 2026-11-30 |
| FD-032 | Reports are generated locally by the Windows connector and encrypted before relay storage or forwarding. | Founder decision | MVP discovery, 2026-11-30 |
| FD-033 | The Windows connector starts automatically in the background with minimum permissions and an approved project/folder scope. | Founder decision | MVP discovery, 2026-11-30 |
| FD-034 | The PWA may start a new agent in the background on a connected Windows device; the last-used agent may be the default, and initial start requires biometric/PIN approval. | Founder decision | MVP discovery, 2026-11-30 |
| FD-035 | Background execution uses safe defaults and configurable per-project profiles for duration, CPU/RAM, network, temperature, and battery limits. | Founder decision | MVP discovery, 2026-11-30 |
| FD-036 | When an execution limit is reached, the default is graceful pause, report, and wait for approval; critical hardware safety may require a protective stop. | Founder decision | MVP discovery, 2026-11-30 |
| FD-037 | The founder approved the MVP direction and proceeding to architecture and technical validation before implementation. | Founder decision | Founder approval, 2026-11-30 |
| FD-038 | MindEdge adopts the Apache License 2.0 for the repository foundation. | Founder-approved recommendation | Milestone 0, 2026-11-30 |
| FD-039 | The local repository uses `main` as its initial branch and founder-led governance during foundation and validation. | Founder-approved direction | Milestone 0, 2026-11-30 |

## Current proposals

| ID | Proposal | Status | Notes |
|---|---|---|---|
| PR-001 | Use the name Adaptive Intelligence Engine (AIE). | Proposed | Working name only |
| PR-002 | Organize the ecosystem as Core, Intelligence, Agent, Relay, Web, Desktop, Mobile, CLI, and SDK. | Proposed | Boundaries require MVP and architecture analysis |
| PR-003 | Prefer a modular monolith for the first implementation unless evidence justifies distributed services. | Proposed | Architecture guidance, not approval |
| PR-004 | Begin new or sensitive capabilities in reactive mode and expand autonomy progressively. | Proposed | Requires formal policy design |
| PR-005 | Use adaptive reporting: live/on-demand status, milestone reports, immediate important alerts, and quiet periods when stable. | Proposed | Exact report rules and thresholds remain to be specified |
| PR-006 | Use Apache-2.0 as the likely project license. | Recommended | Requires final founder/legal review |
| PR-007 | Use a modular monolith control plane plus a separately permissioned Windows connector for the first implementation. | Recommended | Avoid premature distributed-service complexity |
| PR-008 | Use three consecutive stable post-incident heartbeats before entering quiet mode, with backoff. | Recommended | Must be validated against notification fatigue |
| PR-009 | Validate the Windows connector, adapter contract, encryption lifecycle, relay, and PWA approval flows before broad implementation. | Recommended | Highest-risk-first validation |
| PR-010 | Use a provider-neutral capability contract and evidence-based report model for all adapters. | Recommended | Prevents provider-specific assumptions from leaking into the product model |
| PR-011 | Treat provider APIs and coding-agent CLIs as separate adapter families, using capability negotiation rather than assuming identical lifecycle support. | Recommended | Supported by the preliminary official-documentation review |
| PR-012 | Use C#/.NET for the Windows Connector and TypeScript for the PWA and modular relay/control plane, gated by a thin vertical validation. | Recommended | Best fit for Windows integration, shared web contracts, and self-hosting |
| PR-013 | Use PostgreSQL for metadata and short-retention ciphertext initially; avoid brokers, microservices, graph/vector databases, and orchestration platforms until measured need. | Recommended | Minimize early operational complexity |
| PR-014 | Use versioned JSON Schema as the initial cross-language contract format. | Recommended | Human-readable, language-neutral, and testable |
| PR-015 | Follow the phase order in `docs/PRODUCT_PLAN.md`: CMMC shell, trusted foundation, pilot, memory, intelligence, self-improvement, then further modules. | Approved (DR-002) | Running memory alongside the pilot changes the roadmap order |

## Open decisions

| ID | Decision needed | Why it matters | Status |
|---|---|---|---|
| OD-001 | Initial target user and primary problem | Determines MVP and validation approach | Decided for discovery; requires validation |
| OD-002 | MVP workflow, scope, exclusions, and metrics | Prevents building all modules at once | Scope direction decided; acceptance criteria and metrics TBD |
| OD-003 | License and governance model | Required for a credible open-source release | Apache-2.0 adopted; founder-led early governance defined |
| OD-004 | Primary client and supported platforms | Drives architecture and stack | PWA + Windows direction decided; native clients later |
| OD-005 | Local, self-hosted, managed, or hybrid deployment | Defines trust and operations | Hybrid direction decided; packaging and operations under validation |
| OD-006 | Identity, device trust, and permission model | Foundation for remote and autonomous actions | Account, QR pairing, email verification, biometric/PIN, and recovery rules defined; implementation under validation |
| OD-007 | Data ownership, synchronization, and retention design | Controls privacy and reliability | E2E encryption and 7-day relay retention defined; key lifecycle and sync protocol under validation |
| OD-008 | Memory storage, retrieval, and validation design | Core to adaptive intelligence | TBD |
| OD-009 | Agent sandbox and plugin capability model | Core security boundary | TBD |
| OD-010 | Technology stack | Must follow approved product and architecture requirements | TBD |
| OD-011 | Visual identity and detailed brand system | Needed before public presentation | TBD |
| OD-012 | Sustainable funding and operating model | Affects hosting, support, and governance | TBD |

## Decision record template

### DR-XXX — Decision title

- **Date:** YYYY-MM-DD
- **Status:** Proposed / Approved / Superseded
- **Owner:** Founder or named decision owner
- **Context:** What problem or constraint requires a decision?
- **Options considered:** What credible alternatives were evaluated?
- **Decision:** What was selected?
- **Rationale:** Why was it selected?
- **Consequences:** Benefits, costs, risks, and follow-up work.
- **Related documents:** Links to affected documentation.

### DR-002 — Phase order, local encrypted memory, and development dependency

- **Date:** 2026-12-03
- **Status:** Approved by delegation. The founder asked the agent to decide what is best and start work; the founder may revise any item.
- **Owner:** Founder
- **Context:** The build covered only the remote agent monitor, not the CMMC and memory concepts.
- **Options considered:** Pilot first as in the roadmap; memory alongside the foundation work. Memory in the relay; memory only on the client.
- **Decision:** Follow `docs/PRODUCT_PLAN.md`; build phase 4 memory before the pilot without changing the relay protocol. Store memory only in the browser, encrypted with a key derived from a user passphrase (PBKDF2-SHA-256, 600,000 iterations, AES-256-GCM). Add PGlite (Apache-2.0) as a relay development dependency. Keep the model provider undecided until phase 5, provider-neutral with a local model as the first candidate.
- **Rationale:** Memory is central to the product concept; client-only storage adds no new relay data.
- **Consequences:** Memory does not sync between devices and is lost if browser data is cleared or the passphrase is forgotten. The vault design needs to be included in the independent security review. OD-008 is only partly resolved.
- **Related documents:** `docs/PRODUCT_PLAN.md`, `docs/KNOWN_LIMITATIONS.md`, `docs/security-review/INDEPENDENT_SECURITY_REVIEW_BRIEF.md`.

### DR-001 — MVP direction and validation approval

- **Date:** 2026-11-30
- **Status:** Approved
- **Owner:** Founder
- **Context:** MindEdge requires a focused, safe first product direction before implementation.
- **Options considered:** Begin coding immediately; continue broad concept expansion; validate the approved MVP and highest-risk architecture first.
- **Decision:** Approve the current MVP direction and proceed with architecture and technical validation before implementation.
- **Rationale:** The MVP depends on high-risk capabilities including Windows background control, multi-agent adapters, end-to-end encryption, relay connectivity, and recovery behavior.
- **Consequences:** No production implementation or dependency installation begins until validation gates are satisfied. Technical recommendations may still be revised based on evidence.
- **Related documents:** `MVP_BRIEF.md`, `TECHNICAL_FEASIBILITY.md`, `ARCHITECTURE_VALIDATION_PLAN.md`.

---

# Catatan Keputusan — Bahasa Indonesia

## Tujuan

Catatan ini memisahkan arah yang ditetapkan pendiri, usulan, asumsi, dan keputusan terbuka. Tambahkan catatan bertanggal setiap kali pendiri menyetujui atau mengubah pilihan produk/arsitektur yang penting.

## Istilah status

- **Keputusan pendiri:** Ditetapkan langsung oleh pendiri.
- **Disetujui:** Usulan diterima secara eksplisit oleh pendiri.
- **Diusulkan:** Direkomendasikan tetapi belum diterima.
- **Asumsi:** Dasar sementara yang perlu divalidasi.
- **TBD:** Belum diputuskan.
- **Digantikan:** Keputusan telah diganti oleh keputusan berikutnya.

## Keputusan yang ditetapkan

| ID | Keputusan | Status | Sumber |
|---|---|---|---|
| FD-001 | Nama proyek adalah MindEdge. | Keputusan pendiri | Prompt inisialisasi |
| FD-002 | MindEdge adalah proyek sumber terbuka untuk pasar global. | Keputusan pendiri | Prompt inisialisasi |
| FD-003 | MindEdge diposisikan sebagai Self-Evolving Personal Intelligence Platform, atau AI-Powered Personal Operating System. | Keputusan pendiri | Prompt inisialisasi |
| FD-004 | Tagline adalah “Your mind. Your world. Connected.” | Keputusan pendiri | Prompt inisialisasi |
| FD-005 | CMMC—Connect, Merge, Manage, Control—adalah filosofi inti. | Keputusan pendiri | Prompt inisialisasi |
| FD-006 | Perbaikan diri berkelanjutan berbasis bukti adalah kemampuan mendasar. | Keputusan pendiri | Prompt inisialisasi |
| FD-007 | MindEdge mencakup pekerjaan digital dan pengelolaan kehidupan pribadi. | Keputusan pendiri | Prompt inisialisasi |
| FD-008 | Pengguna tetap mengendalikan data, izin, memori, perangkat, dan tindakan sensitif. | Keputusan pendiri | Prompt inisialisasi |
| FD-009 | MindEdge menghindari ketergantungan permanen pada satu model/penyedia AI. | Keputusan pendiri | Prompt inisialisasi |
| FD-010 | Pada saat inisialisasi, proyek berada di Fase 0 dan implementasi memerlukan izin pendiri. | Keputusan pendiri | Prompt inisialisasi |
| FD-011 | Dokumentasi fondasi disimpan dalam `.intro` pada tahap awal. | Keputusan pendiri | Instruksi pendiri, 2026-11-30 |
| FD-012 | Pengguna awal adalah mahasiswa/pengembang dengan beberapa proyek Windows yang membutuhkan pemantauan/kendali saat jauh dari laptop. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-013 | MVP berfokus pada status/progres proyek, log/error/hasil tes, instruksi agent, dan Emergency Stop. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-014 | Klien utama MVP adalah PWA Android/iPhone/iPad; aplikasi native menyusul. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-015 | MVP mendukung beberapa laptop/desktop Windows dan pemilihan perangkat/proyek. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-016 | MVP memakai koneksi hibrida dengan relay antara klien seluler dan Windows. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-017 | Status/log/laporan relay disimpan tujuh hari; ringkasan bawaan dan log lengkap opsional per proyek. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-018 | Reconnect/wake otomatis boleh memulihkan status, tetapi agent baru boleh lanjut setelah persetujuan eksplisit. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-019 | Mulai agent pertama, reconnect/lanjut, dan tindakan risiko tinggi perlu biometrik/PIN. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-020 | Pairing perangkat memakai akun terautentikasi dan verifikasi QR. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-021 | WhatsApp/Telegram adalah kanal pelaporan opsional yang diaktifkan pengguna; PWA tetap utama. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-022 | Repository Git didahulukan; folder biasa yang ditambahkan manual juga didukung. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-023 | Hubungan agent–proyek boleh dideteksi otomatis tetapi perlu konfirmasi/koreksi pengguna bila ambigu. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-024 | Pemindaian Windows dibatasi pada proyek terdaftar dan folder coding yang diaktifkan; tidak boleh seluruh drive. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-025 | MVP berhasil jika pengguna cepat mengetahui status proyek akurat dari jauh, memahami masalah penting, mengirim instruksi, dan menghentikan agent saat perlu. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-026 | MVP untuk satu pemilik akun dengan perangkat/proyek sendiri; kolaborasi multi-pengguna ditunda. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-027 | Pemulihan akun memakai email, mencabut sesi/koneksi perangkat, dan mewajibkan pairing ulang. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-028 | Login normal memakai email/kata sandi; verifikasi email wajib sebelum pairing, koneksi proyek, atau kontrol jarak jauh. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-029 | MindEdge mendukung relay terkelola dan relay mandiri. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-030 | Data relay terenkripsi ujung ke ujung; pengguna memegang kunci pemulihan; riwayat tidak dapat dipulihkan jika semua perangkat tepercaya dan kunci hilang. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-031 | WhatsApp/Telegram hanya menerima peringatan pendek; laporan lengkap/rincian sensitif tetap di PWA. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-032 | Connector Windows membuat laporan lokal dan mengenkripsinya sebelum relay. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-033 | Connector Windows mulai otomatis di latar belakang dengan izin minimum dan cakupan folder/proyek disetujui. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-034 | PWA boleh memulai agent baru di latar belakang pada Windows terhubung; agent terakhir boleh jadi bawaan; mulai awal perlu biometrik/PIN. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-035 | Eksekusi latar belakang memakai batas aman dan profil per proyek untuk durasi, CPU/RAM, jaringan, suhu, dan baterai. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-036 | Saat batas tercapai, bawaan adalah jeda aman, laporan, tunggu persetujuan; bahaya perangkat keras kritis boleh memerlukan berhenti pelindung. | Keputusan pendiri | Penemuan MVP, 2026-11-30 |
| FD-037 | Pendiri menyetujui arah MVP serta validasi arsitektur/teknis sebelum implementasi. | Keputusan pendiri | Persetujuan, 2026-11-30 |
| FD-038 | MindEdge mengadopsi Apache License 2.0 untuk fondasi repository. | Rekomendasi disetujui pendiri | Milestone 0, 2026-11-30 |
| FD-039 | Repository lokal memakai branch awal `main` dan tata kelola dipimpin pendiri saat fondasi/validasi. | Arah disetujui pendiri | Milestone 0, 2026-11-30 |

## Usulan saat catatan dibuat

| ID | Usulan | Status | Catatan |
|---|---|---|---|
| PR-001 | Pakai nama Adaptive Intelligence Engine (AIE). | Diusulkan | Nama kerja |
| PR-002 | Susun ekosistem Core, Intelligence, Agent, Relay, Web, Desktop, Mobile, CLI, SDK. | Diusulkan | Batas perlu analisis MVP/arsitektur |
| PR-003 | Utamakan monolit modular sampai kebutuhan layanan terdistribusi terbukti. | Diusulkan | Panduan arsitektur, bukan persetujuan |
| PR-004 | Mulai kemampuan baru/sensitif dalam mode reaktif dan perluas otonomi bertahap. | Diusulkan | Perlu desain kebijakan formal |
| PR-005 | Laporan adaptif: status langsung/permintaan, milestone, peringatan penting, dan periode tenang saat stabil. | Diusulkan | Aturan/ambang pasti belum ada |
| PR-006 | Gunakan Apache-2.0 untuk lisensi. | Direkomendasikan | Perlu tinjauan pendiri/hukum akhir |
| PR-007 | Control plane monolit modular plus Connector Windows berizin terpisah. | Direkomendasikan | Hindari kompleksitas layanan terdistribusi prematur |
| PR-008 | Tiga heartbeat stabil setelah insiden sebelum mode tenang dengan backoff. | Direkomendasikan | Validasi terhadap kelelahan notifikasi |
| PR-009 | Validasi connector, kontrak adapter, enkripsi, relay, dan persetujuan PWA sebelum implementasi luas. | Direkomendasikan | Risiko tertinggi dulu |
| PR-010 | Kontrak kemampuan netral penyedia dan laporan berbasis bukti untuk adapter. | Direkomendasikan | Cegah asumsi penyedia masuk model inti |
| PR-011 | Pisahkan adapter API penyedia dari CLI agent coding, gunakan negosiasi kemampuan. | Direkomendasikan | Tinjauan dokumentasi resmi awal |
| PR-012 | Gunakan C#/.NET untuk connector dan TypeScript untuk PWA/relay modular dengan gerbang validasi vertikal. | Direkomendasikan | Cocok untuk Windows, kontrak web, self-hosting |
| PR-013 | Gunakan PostgreSQL untuk metadata/ciphertext retensi singkat; tunda broker, microservice, graf/vektor, dan orkestrasi sampai terukur. | Direkomendasikan | Minimalkan kompleksitas operasi awal |
| PR-014 | Gunakan JSON Schema berversi sebagai kontrak lintas bahasa awal. | Direkomendasikan | Mudah dibaca, netral bahasa, dapat diuji |
| PR-015 | Ikuti urutan fase di `docs/PRODUCT_PLAN.md`: kerangka CMMC, fondasi tepercaya, pilot, memori, kecerdasan, perbaikan diri, lalu modul lain. | Disetujui (DR-002) | Memajukan memori sejajar pilot mengubah urutan roadmap |

## Keputusan yang masih terbuka saat catatan dibuat

| ID | Keputusan diperlukan | Alasan | Status |
|---|---|---|---|
| OD-001 | Pengguna sasaran dan masalah utama | Menentukan MVP/validasi | Dipilih untuk penemuan, perlu validasi |
| OD-002 | Alur/cakupan/pengecualian/metrik MVP | Cegah semua modul dibangun sekaligus | Arah dipilih; kriteria/metrik TBD |
| OD-003 | Lisensi dan tata kelola | Rilis sumber terbuka yang kredibel | Apache-2.0 diadopsi; tata kelola awal dipimpin pendiri |
| OD-004 | Klien utama/platform | Menentukan arsitektur/stack | PWA + Windows dipilih; native nanti |
| OD-005 | Deployment lokal/mandiri/terkelola/hibrida | Menentukan kepercayaan/operasi | Hibrida dipilih; pengemasan/operasi divalidasi |
| OD-006 | Identitas, kepercayaan perangkat, izin | Dasar tindakan jarak jauh/otonom | Akun, QR, email, biometrik/PIN, pemulihan ditetapkan; implementasi divalidasi |
| OD-007 | Kepemilikan, sinkronisasi, retensi data | Privasi/keandalan | E2EE dan tujuh hari ditetapkan; siklus kunci/sinkronisasi divalidasi |
| OD-008 | Penyimpanan/pengambilan/validasi memori | Inti kecerdasan adaptif | TBD |
| OD-009 | Sandbox agent dan model kemampuan plugin | Batas keamanan inti | TBD |
| OD-010 | Tech stack | Mengikuti produk/arsitektur | TBD saat dokumen dibuat |
| OD-011 | Identitas visual rinci | Presentasi publik | TBD saat dokumen dibuat |
| OD-012 | Pendanaan/operasi berkelanjutan | Hosting/dukungan/tata kelola | TBD |

## Templat catatan keputusan

### DR-XXX — Judul keputusan

- **Tanggal:** YYYY-MM-DD
- **Status:** Diusulkan / Disetujui / Digantikan
- **Pemilik:** Pendiri atau penanggung jawab bernama
- **Konteks:** Masalah atau batasan apa yang memerlukan keputusan?
- **Alternatif:** Pilihan masuk akal apa yang dinilai?
- **Keputusan:** Apa yang dipilih?
- **Alasan:** Mengapa dipilih?
- **Konsekuensi:** Manfaat, biaya, risiko, dan tindak lanjut.
- **Dokumen terkait:** Tautan dokumentasi terdampak.

### DR-001 — Persetujuan arah MVP dan validasi

- **Tanggal:** 2026-11-30
- **Status:** Disetujui
- **Pemilik:** Pendiri
- **Konteks:** MindEdge membutuhkan arah produk pertama yang fokus dan aman sebelum implementasi.
- **Alternatif:** Mulai coding segera; memperluas konsep terus; atau memvalidasi MVP terpilih dan arsitektur berisiko tertinggi dahulu.
- **Keputusan:** Setujui arah MVP dan lanjut ke validasi arsitektur/teknis sebelum implementasi.
- **Alasan:** MVP bergantung pada kendali Windows di latar belakang, adapter banyak agent, E2EE, relay, dan pemulihan yang berisiko tinggi.
- **Konsekuensi:** Tidak ada implementasi produksi atau instalasi dependensi sampai gerbang validasi terpenuhi; rekomendasi teknis dapat berubah mengikuti bukti.
- **Dokumen terkait:** `MVP_BRIEF.md`, `TECHNICAL_FEASIBILITY.md`, `ARCHITECTURE_VALIDATION_PLAN.md`.

