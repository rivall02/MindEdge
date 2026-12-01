# Contributing to MindEdge

MindEdge is currently in foundation and validation. Contributions should focus on documentation quality, threat analysis, contract design, validation tooling, and narrowly approved milestones.

## Before contributing

1. Read `AGENTS.md` and `.intro/AGENTS.md`.
2. Read the relevant product and technical specifications.
3. Check the decision log before treating a recommendation as approved.
4. Discuss broad architecture, dependency, protocol, security, or scope changes before implementation.

## Change expectations

- Keep changes focused and reviewable.
- Add or update tests when behavior changes.
- Document security and privacy impact.
- Preserve backward compatibility or describe migration requirements.
- Never commit credentials, personal data, generated secrets, or private logs.
- Avoid unrelated formatting or refactoring.

## Commit guidance

Use clear, imperative summaries. Explain why a change exists, the evidence used, and any remaining limitations.

## Pull request checklist

- Scope matches an approved milestone.
- Relevant tests or validation evidence are included.
- Documentation is updated.
- Security/privacy impact is described.
- No secrets or sensitive data are present.
- New dependencies include license and maintenance review.
- Rollback or recovery is described for consequential changes.

## Architecture decisions

Consequential technical decisions require an ADR in `docs/adr/` and an update to `.intro/docs/DECISION_LOG.md` after approval.

---

# Berkontribusi ke MindEdge — Bahasa Indonesia

MindEdge sedang berada pada tahap fondasi dan validasi. Kontribusi sebaiknya berfokus pada mutu dokumentasi, analisis ancaman, rancangan kontrak, alat validasi, dan milestone yang disetujui secara terbatas.

## Sebelum berkontribusi

1. Baca `AGENTS.md` dan `.intro/AGENTS.md`.
2. Baca spesifikasi produk dan teknis yang relevan.
3. Periksa catatan keputusan sebelum menganggap rekomendasi sebagai keputusan yang disetujui.
4. Diskusikan perubahan besar pada arsitektur, dependensi, protokol, keamanan, atau cakupan sebelum implementasi.

## Harapan untuk perubahan

- Buat perubahan yang fokus dan mudah ditinjau.
- Tambah atau perbarui tes ketika perilaku berubah.
- Dokumentasikan dampak keamanan dan privasi.
- Pertahankan kompatibilitas lama atau jelaskan kebutuhan migrasi.
- Jangan commit kredensial, data pribadi, rahasia yang dihasilkan, atau log privat.
- Hindari perubahan format atau refactor yang tidak terkait.

## Panduan commit

Gunakan ringkasan yang jelas dengan kata kerja langsung. Jelaskan alasan perubahan, bukti yang dipakai, dan batasan yang tersisa.

## Daftar periksa pull request

- Cakupan sesuai milestone yang disetujui.
- Tes atau bukti validasi yang relevan disertakan.
- Dokumentasi diperbarui.
- Dampak keamanan dan privasi dijelaskan.
- Tidak ada rahasia atau data sensitif.
- Dependensi baru ditinjau lisensi dan pemeliharaannya.
- Pembatalan atau pemulihan dijelaskan untuk perubahan yang berdampak besar.

## Keputusan arsitektur

Keputusan teknis yang berdampak besar memerlukan ADR di `docs/adr/` dan pembaruan `.intro/docs/DECISION_LOG.md` setelah disetujui.

