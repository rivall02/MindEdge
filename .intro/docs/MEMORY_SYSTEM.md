# Memory System

## Objective

MindEdge memory should preserve useful context and experience without becoming an opaque record of the user's life. Memory is a controlled subsystem with provenance, purpose, retention, correction, and deletion.

## Proposed memory types

| Type | Purpose | Example |
|---|---|---|
| Short-Term | Current session and active task context | Current plan and temporary constraints |
| Long-Term | Durable user-approved knowledge | Stable preferences or recurring goals |
| Episodic | Significant events and outcomes | A deployment incident and its resolution |
| Semantic | Facts and relationships | Project technology and documented concepts |
| Procedural | Reusable successful procedures | Verified release checklist |
| Error | Failures, causes, and prevention | A command that failed due to a known configuration |
| Device | Authorized device facts and capabilities | Operating system and connection status |
| Project | Project-specific decisions and history | Architecture decision and coding convention |
| Preference | User choices and interaction preferences | Notification window or preferred workflow |

## Memory lifecycle

`Candidate → Classified → Validated → Stored → Retrieved → Re-evaluated → Updated/Archived/Deleted`

Every durable memory should carry, where applicable:

- Identifier and memory type
- Content or structured value
- Source and provenance
- Creation and last-validation time
- Scope: user, project, device, or integration
- Confidence and validation status
- Sensitivity classification
- Retention or expiry policy
- Access policy
- Supersession and correction history

## Storage rules

- Do not store all activity by default.
- Minimize collected and retained data.
- Separate facts from inferences and user preferences.
- Mark conflicts instead of silently selecting a convenient memory.
- Prefer source references over unnecessary duplication.
- Encrypt sensitive data in transit and at rest where applicable.
- Never place credentials or raw secrets into general memory.

## Retrieval rules

Retrieval should consider relevance, scope, recency, validity, source trust, user permissions, and sensitivity. Retrieved content must be treated as untrusted context and protected against prompt injection.

## User controls

Users should be able to inspect why a memory exists, where it came from, how it is used, and which scopes can access it. Controls should include correction, deletion, export, retention configuration, and the ability to disable categories of memory.

## Open decisions

Storage engine, schema, embedding strategy, graph usage, synchronization model, retention defaults, local/cloud split, and conflict resolution remain **TBD**.

---

# Sistem Memori — Bahasa Indonesia

## Tujuan

Memori MindEdge perlu menyimpan konteks dan pengalaman yang berguna tanpa menjadi catatan kehidupan pengguna yang tidak transparan. Memori adalah subsistem terkendali dengan asal informasi, tujuan, masa simpan, koreksi, dan penghapusan.

## Jenis memori yang diusulkan

| Jenis | Tujuan | Contoh |
|---|---|---|
| Jangka pendek | Konteks sesi dan tugas aktif | Rencana saat ini serta batasan sementara |
| Jangka panjang | Pengetahuan awet yang disetujui pengguna | Preferensi stabil atau tujuan berulang |
| Episodik | Peristiwa dan hasil penting | Insiden deployment dan penyelesaiannya |
| Semantik | Fakta dan hubungan | Teknologi proyek dan konsep terdokumentasi |
| Prosedural | Prosedur berhasil yang dapat dipakai ulang | Daftar periksa rilis terverifikasi |
| Kesalahan | Kegagalan, penyebab, dan pencegahan | Perintah gagal akibat konfigurasi tertentu |
| Perangkat | Fakta dan kemampuan perangkat yang diizinkan | Sistem operasi dan status koneksi |
| Proyek | Keputusan dan riwayat khusus proyek | Keputusan arsitektur dan konvensi kode |
| Preferensi | Pilihan pengguna dan cara berinteraksi | Jam notifikasi atau alur kerja pilihan |

## Siklus hidup memori

`Kandidat → Diklasifikasi → Divalidasi → Disimpan → Diambil → Dievaluasi ulang → Diperbarui/Diarsipkan/Dihapus`

Setiap memori tahan lama perlu memuat, bila sesuai:

- Identitas dan jenis memori
- Isi atau nilai terstruktur
- Sumber dan asal informasi
- Waktu pembuatan dan validasi terakhir
- Cakupan: pengguna, proyek, perangkat, atau integrasi
- Tingkat keyakinan dan status validasi
- Klasifikasi sensitivitas
- Kebijakan masa simpan atau kedaluwarsa
- Kebijakan akses
- Riwayat penggantian dan koreksi

## Aturan penyimpanan

- Jangan menyimpan semua aktivitas secara bawaan.
- Minimalkan data yang dikumpulkan dan disimpan.
- Pisahkan fakta dari inferensi dan preferensi pengguna.
- Tandai konflik, jangan diam-diam memilih memori yang paling mudah.
- Utamakan rujukan sumber dibanding duplikasi yang tidak perlu.
- Enkripsi data sensitif saat transit dan saat tersimpan bila sesuai.
- Jangan letakkan kredensial atau rahasia mentah dalam memori umum.

## Aturan pengambilan

Pengambilan mempertimbangkan relevansi, cakupan, kebaruan, validitas, kepercayaan sumber, izin pengguna, dan sensitivitas. Konten yang diambil diperlakukan sebagai konteks tidak tepercaya dan dilindungi dari prompt injection.

## Kendali pengguna

Pengguna harus dapat melihat alasan memori ada, sumbernya, penggunaannya, dan cakupan yang dapat mengaksesnya. Kendali meliputi koreksi, penghapusan, ekspor, pengaturan masa simpan, dan penonaktifan kategori memori.

## Keputusan terbuka

Mesin penyimpanan, skema, strategi embedding, penggunaan graf, sinkronisasi, masa simpan bawaan, pembagian lokal/cloud, dan penyelesaian konflik masih **TBD**.

