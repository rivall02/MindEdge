# @mindedge/contracts

Canonical, language-neutral contracts for MindEdge protocol version `1.0`.

## Rules

- `schema/protocol.schema.json` is the source of truth.
- Every message carries `contract_kind` and `protocol_version`.
- Commands identify account, device, project, agent, task, and adapter explicitly.
- Relay envelopes contain ciphertext and routing metadata only.
- Fixtures under `fixtures/valid` must pass in every supported language.
- Fixtures under `fixtures/invalid` must fail in every supported language.

## Validation gate

Run `npm test` in this package for TypeScript/Node validation. Run `npm run test:dotnet` from the repository root for the .NET 10 compatibility gate against the same fixture corpus. The C# gate exits non-zero if any valid fixture is rejected or any unsafe fixture is accepted.

---

# @mindedge/contracts — Bahasa Indonesia

Kontrak utama yang netral terhadap bahasa untuk protokol MindEdge versi `1.0`.

## Aturan

- `schema/protocol.schema.json` adalah sumber kebenaran.
- Setiap pesan membawa `contract_kind` dan `protocol_version`.
- Perintah menyebut akun, perangkat, proyek, agent, tugas, dan adapter secara eksplisit.
- Envelope relay hanya berisi ciphertext dan metadata perutean.
- Fixture di `fixtures/valid` harus lolos di setiap bahasa yang didukung.
- Fixture di `fixtures/invalid` harus gagal di setiap bahasa yang didukung.

## Gerbang validasi

Jalankan `npm test` di paket ini untuk validasi TypeScript/Node. Jalankan `npm run test:dotnet` dari root repository untuk gerbang kompatibilitas .NET 10 dengan kumpulan fixture yang sama. Gerbang C# keluar dengan kode non-nol jika fixture valid ditolak atau fixture tidak aman diterima.
