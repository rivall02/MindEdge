# ADR 0002: JSON Schema as the canonical protocol contract

- **Status:** Accepted for technical validation
- **Date:** 2026-11-30

## Context

MindEdge must exchange the same identity, event, evidence, instruction, approval, report, and encrypted-envelope shapes across TypeScript clients/services and a future C# Windows connector. Ambiguous targets and plaintext relay payloads are security failures.

## Decision

Use versioned JSON Schema Draft 2020-12 as the language-neutral source of truth. Protocol `1.0` messages carry an explicit `contract_kind` and `protocol_version`. Fixtures are divided into values every implementation must accept and unsafe values every implementation must reject.

TypeScript interfaces improve editor and compiler feedback but do not replace runtime schema validation. The future C# connector must consume the same schema and fixture corpus.

## Consequences

- PWA, relay, connector, and adapters share one wire contract.
- Unknown fields are rejected in protocol `1.0` to avoid silent interpretation drift.
- Schema changes require fixture updates and compatibility review.
- Node and .NET 10 compatibility gates validate the same fixture corpus; Milestone 1 can close for protocol `1.0`.

---

# ADR 0002: JSON Schema sebagai kontrak protokol utama — Bahasa Indonesia

- **Status:** Diterima untuk validasi teknis
- **Tanggal:** 2026-11-30

## Konteks

MindEdge harus mempertukarkan bentuk identitas, peristiwa, bukti, instruksi, persetujuan, laporan, dan envelope terenkripsi yang sama antara klien/layanan TypeScript dan Connector Windows C#. Target yang ambigu serta payload relay plaintext adalah kegagalan keamanan.

## Keputusan

Gunakan JSON Schema Draft 2020-12 berversi sebagai sumber kebenaran yang netral terhadap bahasa. Pesan protokol `1.0` membawa `contract_kind` dan `protocol_version` secara eksplisit. Fixture dipisah menjadi nilai yang wajib diterima setiap implementasi dan nilai tidak aman yang wajib ditolak.

Antarmuka TypeScript membantu editor dan compiler, tetapi tidak menggantikan validasi skema saat runtime. Connector C# harus memakai skema dan kumpulan fixture yang sama.

## Konsekuensi

- PWA, relay, connector, dan adapter berbagi satu kontrak di jaringan.
- Field yang tidak dikenal ditolak dalam protokol `1.0` untuk menghindari perbedaan interpretasi diam-diam.
- Perubahan skema memerlukan pembaruan fixture dan tinjauan kompatibilitas.
- Gerbang kompatibilitas Node dan .NET 10 memvalidasi fixture yang sama; Milestone 1 dapat ditutup untuk protokol `1.0`.
