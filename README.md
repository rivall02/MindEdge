# MindEdge

> **Your mind. Your world. Connected.**

MindEdge is an open-source personal intelligence platform built around user control. Its first MVP connects a Windows project and agent to a browser PWA through an end-to-end encrypted relay.

## Current status

The local vertical slice works: account verification, device pairing, encrypted project reports, bounded instructions, idempotency, and an emergency stop against the supplied test agent. A visual PWA, Node.js relay, versioned contracts, and .NET 10 Windows connector are in this repository. This is a development MVP, not a production service. An experimental Codex CLI adapter is validated for one pinned version; other coding agents, remote mobile deployment, a production-signed installer, and independent security review remain open. Relay WebSocket updates have local tests but no mobile deployment validation.

**Start here:** [Try the MindEdge MVP locally](docs/TRY_MVP.md).

## Documentation

- [Product foundation](.intro/README.md)
- [MVP brief](.intro/docs/MVP_BRIEF.md)
- [Architecture](.intro/docs/ARCHITECTURE.md)
- [Threat model](.intro/docs/THREAT_MODEL.md)
- [Implementation plan](.intro/docs/IMPLEMENTATION_PLAN.md)
- [Product plan](docs/PRODUCT_PLAN.md)
- [Open issues](docs/OPEN_ISSUES.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md)
- [Relay](apps/relay/README.md) and [Windows connector](apps/windows-connector/README.md)

Contribution guidance is in [CONTRIBUTING.md](CONTRIBUTING.md); report vulnerabilities through [SECURITY.md](SECURITY.md). Licensed under Apache 2.0; see [LICENSE](LICENSE).

---

# MindEdge — Bahasa Indonesia

> **Pikiran Anda. Dunia Anda. Terhubung.**

MindEdge adalah platform kecerdasan pribadi sumber terbuka yang menempatkan kendali pada pengguna. MVP pertamanya menghubungkan proyek dan agent pada Windows ke PWA di browser melalui relay dengan enkripsi ujung ke ujung.

## Status saat ini

Alur lokal sudah berjalan: verifikasi akun, pairing perangkat, laporan proyek terenkripsi, instruksi dengan batasan, idempotensi, dan penghentian darurat pada agent uji yang disediakan. Repository ini berisi PWA visual, relay Node.js, kontrak berversi, dan connector Windows .NET 10. Ini masih MVP pengembangan, belum layanan produksi. Adapter Codex CLI eksperimental telah divalidasi untuk satu versi yang dikunci; agent coding lain, akses seluler jarak jauh, installer produksi bertanda tangan, dan audit keamanan independen masih terbuka. Pembaruan WebSocket relay telah diuji secara lokal tetapi belum divalidasi pada deployment seluler.

**Mulai di sini:** [Coba MVP MindEdge secara lokal](docs/TRY_MVP.md).

## Dokumentasi

- [Fondasi produk](.intro/README.md)
- [Ringkasan MVP](.intro/docs/MVP_BRIEF.md)
- [Arsitektur](.intro/docs/ARCHITECTURE.md)
- [Model ancaman](.intro/docs/THREAT_MODEL.md)
- [Rencana implementasi](.intro/docs/IMPLEMENTATION_PLAN.md)
- [Rencana produk](docs/PRODUCT_PLAN.md)
- [Issue terbuka](docs/OPEN_ISSUES.md)
- [Keterbatasan yang diketahui](docs/KNOWN_LIMITATIONS.md)
- [Relay](apps/relay/README.md) dan [Connector Windows](apps/windows-connector/README.md)

Panduan kontribusi ada di [CONTRIBUTING.md](CONTRIBUTING.md); laporkan celah keamanan melalui [SECURITY.md](SECURITY.md). Lisensi Apache 2.0 tersedia di [LICENSE](LICENSE).
