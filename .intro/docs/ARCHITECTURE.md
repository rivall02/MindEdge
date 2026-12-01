# Architecture

## Status

No architecture is approved. This document records requirements, constraints, and a proposed logical model for evaluation.

## Architecture drivers

- User-controlled permissions and data
- Modular product areas
- Provider-agnostic AI and integrations
- Secure local and remote execution
- Cross-platform clients where feasible
- Transparent memory and context
- Extensible open-source ecosystem
- Observable, recoverable behavior
- Practical local-first operation

## Proposed logical layers

1. **Experience layer:** Web, desktop, mobile, and CLI clients.
2. **Application layer:** Product workflows for Workspace, Personal, Knowledge, Productivity, Finance, and Automation.
3. **Intelligence layer:** Context assembly, memory, retrieval, planning, model routing, and evaluation.
4. **Policy layer:** Identity, authorization, consent, risk checks, approvals, and audit.
5. **Execution layer:** Agents, tools, workflows, sandboxes, and device operations.
6. **Integration layer:** Provider adapters, plugins, and external service connectors.
7. **Data layer:** Domain data, memory, configuration, audit records, synchronization, and backups.
8. **Connectivity layer:** Authenticated communication and optional relay for remote devices.

These are logical responsibilities, not a requirement for separate deployable services.

## Architectural principles

- Start with the smallest architecture that supports the validated MVP.
- Prefer a modular monolith unless independent deployment is justified by evidence.
- Keep authorization deterministic and outside model control.
- Use explicit contracts between domains and provider adapters.
- Separate plans and recommendations from execution.
- Design sensitive operations around approval, audit, idempotency, and recovery.
- Keep memory provenance and policy metadata alongside stored knowledge.
- Avoid centralizing data that can remain safely authoritative at its source.
- Support offline or degraded operation only where the selected client and data model make it practical.

## Candidate core boundaries

- Identity and Access
- Device and Connection Management
- Projects and Workspace
- Personal and Productivity
- Knowledge and Memory
- Finance
- Automation and Agents
- Policy and Approval
- Audit and Evaluation
- Integration Registry

Final bounded contexts depend on the MVP and domain analysis.

## Data and synchronization concerns

- Source of truth per data type
- Local versus hosted storage
- Conflict detection and resolution
- Encryption and key ownership
- Retention and deletion propagation
- Backup and restore
- Schema and protocol versioning
- Audit immutability

## Deployment possibilities

- Fully local
- Local client with hosted coordination
- Self-hosted server
- Managed cloud service
- Hybrid local/relay/cloud

No deployment model is approved. The choice must follow the target user, MVP workflow, threat model, operational capacity, and sustainable open-source strategy.

## Founder-directed MVP shape

The current discovery direction favors a hybrid topology:

```text
Mobile PWA  ⇄  Secure relay  ⇄  Windows connector  ⇄  Project / AI agent
```

- The Windows connector is the local execution boundary.
- The relay provides authenticated remote communication and short-lived or retained reporting data according to policy.
- The PWA is the primary monitoring and control interface.
- Multiple Windows devices and projects must be addressable without ambiguity.
- A reconnect may restore read-only status first; resuming an agent requires explicit user approval.
- Emergency Stop must be available as a high-priority control.

The topology is a founder-directed MVP requirement, while the protocols, hosting model, cryptographic design, and deployment details remain **TBD**.

The deployment direction supports both a MindEdge-managed relay and a self-hosted relay. The managed option prioritizes ease of use; the self-hosted option prioritizes user control and privacy. The exact packaging, operational requirements, upgrade path, and compatibility contract remain **TBD**.

## Encryption direction

The founder-directed privacy model favors end-to-end encryption for relay data. Windows and trusted user clients hold the ability to decrypt status, reports, and logs; the relay should not be able to read their contents. A user-held recovery key is required for recovery of encrypted history. Losing all trusted devices and the recovery key means encrypted historical data cannot be restored.

Reports should be assembled locally by the Windows connector from observable agent, process, project, Git, log, and test evidence. The connector encrypts the report before sending it to the relay. The relay stores or forwards ciphertext; the PWA decrypts it for the authenticated user.

## Architecture decisions still required

- MVP boundary and primary client
- Identity and device trust model
- Local/cloud responsibility split
- Communication and synchronization protocols
- Agent sandbox model
- Plugin capability model
- Persistence and memory architecture
- Provider adapter contracts
- Observability and audit design
- Distribution, update, and recovery strategy

The detailed validation-ready specifications now live in:

- `WINDOWS_CONNECTOR_SPEC.md`
- `RELAY_ENCRYPTION_SPEC.md`
- `CONNECTION_STATE_MACHINE.md`
- `PWA_APPROVAL_FLOW.md`
- `THREAT_MODEL.md`
- `TECH_STACK_RECOMMENDATION.md`
- `VALIDATION_TEST_PLAN.md`
- `IMPLEMENTATION_PLAN.md`

---

# Arsitektur — Bahasa Indonesia

## Status saat dokumen dibuat

Belum ada arsitektur final yang disetujui pada saat penulisan awal. Dokumen ini mencatat kebutuhan, batasan, dan model logis usulan untuk dievaluasi.

## Pendorong arsitektur

- Izin dan data di bawah kendali pengguna
- Bidang produk modular
- AI dan integrasi netral penyedia
- Eksekusi lokal/jarak jauh yang aman
- Klien lintas platform bila memungkinkan
- Memori dan konteks transparan
- Ekosistem sumber terbuka yang dapat diperluas
- Perilaku yang dapat diamati dan dipulihkan
- Operasi local-first yang praktis

## Lapisan logis yang diusulkan

1. **Pengalaman:** Klien web, desktop, mobile, dan CLI.
2. **Aplikasi:** Alur produk Workspace, Personal, Knowledge, Productivity, Finance, dan Automation.
3. **Kecerdasan:** Penyusunan konteks, memori, retrieval, perencanaan, pemilihan model, dan evaluasi.
4. **Kebijakan:** Identitas, otorisasi, persetujuan, pemeriksaan risiko, approval, dan audit.
5. **Eksekusi:** Agent, alat, alur kerja, sandbox, dan operasi perangkat.
6. **Integrasi:** Adapter penyedia, plugin, dan connector layanan eksternal.
7. **Data:** Data domain, memori, konfigurasi, audit, sinkronisasi, dan cadangan.
8. **Konektivitas:** Komunikasi terautentikasi dan relay opsional untuk perangkat jarak jauh.

Ini tanggung jawab logis, bukan kewajiban membuat layanan deployment terpisah.

## Prinsip arsitektur

- Mulai dari arsitektur terkecil yang mendukung MVP tervalidasi.
- Utamakan monolit modular kecuali deployment mandiri terbukti diperlukan.
- Jaga otorisasi deterministik di luar kendali model.
- Pakai kontrak eksplisit antar domain dan adapter penyedia.
- Pisahkan rencana/rekomendasi dari eksekusi.
- Rancang operasi sensitif dengan persetujuan, audit, idempotensi, dan pemulihan.
- Simpan asal memori dan metadata kebijakan bersama pengetahuan.
- Hindari memusatkan data yang dapat tetap otoritatif di sumbernya.
- Dukung keadaan offline atau terdegradasi hanya bila praktis bagi klien dan model data.

## Kandidat batas komponen inti

Identitas dan Akses; Perangkat dan Koneksi; Proyek dan Workspace; Personal dan Productivity; Knowledge dan Memory; Finance; Automation dan Agents; Kebijakan dan Persetujuan; Audit dan Evaluasi; serta Registri Integrasi. Batas akhir mengikuti analisis domain dan MVP.

## Persoalan data dan sinkronisasi

Sumber kebenaran per jenis data, penyimpanan lokal versus hosting, deteksi/penyelesaian konflik, enkripsi dan kepemilikan kunci, penyebaran penghapusan, cadangan/pemulihan, versi skema/protokol, dan ketetapan audit.

## Kemungkinan deployment

Sepenuhnya lokal; klien lokal dengan koordinasi hosting; server mandiri; layanan cloud terkelola; atau hibrida lokal/relay/cloud. Pilihan mengikuti pengguna sasaran, alur MVP, model ancaman, kapasitas operasi, dan strategi sumber terbuka yang berkelanjutan.

## Bentuk MVP arahan pendiri

`PWA seluler ⇄ Relay aman ⇄ Connector Windows ⇄ Proyek / agent AI`

- Connector Windows adalah batas eksekusi lokal.
- Relay menyediakan komunikasi jarak jauh terautentikasi serta penyimpanan laporan sesuai kebijakan.
- PWA adalah antarmuka utama pemantauan dan kendali.
- Beberapa perangkat Windows dan proyek harus dapat ditargetkan tanpa ambigu.
- Reconnect dapat memulihkan status baca saja terlebih dahulu; melanjutkan agent butuh persetujuan eksplisit.
- Emergency Stop harus tersedia sebagai kontrol prioritas tinggi.

Topologi hibrida merupakan kebutuhan MVP dari pendiri. Pada saat dokumen awal dibuat, protokol, hosting, kriptografi, dan deployment masih **TBD**. Arah deployment mendukung relay terkelola dan mandiri: yang pertama menekankan kemudahan, yang kedua kendali dan privasi. Pengemasan, operasi, upgrade, dan kontrak kompatibilitas memerlukan validasi lanjut.

## Arah enkripsi

Model privasi pendiri mengutamakan enkripsi ujung ke ujung untuk data relay. Windows dan klien pengguna tepercaya dapat mendekripsi status, laporan, dan log; relay tidak dapat membaca isinya. Kunci pemulihan yang dipegang pengguna diperlukan untuk memulihkan riwayat terenkripsi. Jika semua perangkat tepercaya dan kunci itu hilang, data historis terenkripsi tidak dapat dipulihkan.

Connector Windows menyusun laporan lokal dari bukti agent, proses, proyek, Git, log, dan tes yang dapat diamati, lalu mengenkripsinya sebelum dikirim. Relay menyimpan/meneruskan ciphertext; PWA mendekripsinya untuk pengguna terautentikasi.

## Keputusan arsitektur yang masih diperlukan saat itu

Batas MVP/klien utama; identitas dan kepercayaan perangkat; pembagian tanggung jawab lokal/cloud; protokol komunikasi/sinkronisasi; sandbox agent; model kemampuan plugin; penyimpanan/memori; kontrak adapter; observabilitas/audit; serta distribusi, pembaruan, dan pemulihan.

Spesifikasi rinci ada di `WINDOWS_CONNECTOR_SPEC.md`, `RELAY_ENCRYPTION_SPEC.md`, `CONNECTION_STATE_MACHINE.md`, `PWA_APPROVAL_FLOW.md`, `THREAT_MODEL.md`, `TECH_STACK_RECOMMENDATION.md`, `VALIDATION_TEST_PLAN.md`, dan `IMPLEMENTATION_PLAN.md`.

