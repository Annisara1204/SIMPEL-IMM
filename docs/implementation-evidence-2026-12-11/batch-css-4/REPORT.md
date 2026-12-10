# Laporan Batch CSS-4: drift token

Baseline baru dari `2a34f51` di `baseline/` (9 permukaan lokal, computed termasuk tint shell, radius select, dan font kecil). Keputusan D4-1 sampai D4-6 di kontrak sebelum kode disentuh. Penggantian mekanis dilakukan skrip sekali pakai `tokenize.py` di folder ini, lalu diff dibaca baris per baris.

## Hasil hitung ulang

- Hex di luar tokens.css: 25 literal menjadi 1 tersisa yang tercatat sebagai pengecualian (`#241a1f14` pada bayangan kolom sticky, `views.css:2330`, keputusan D4-4). `#ffffff` 13 menjadi `var(--color-surface)`, `#e8b7c6` 6 dan `#fbe9ee` 5 menjadi token baru `--color-on-primary-muted` dan `--color-on-primary`.
- Radius px di luar token: 0 tersisa untuk nilai 4/6/7/8/9/10/12/14/999 (37 situs views + 2 primitives + 1 shell menjadi token padanan; 7px dan 9px lewat token baru `--radius-7`/`--radius-9`, 4px lewat `--radius-4`). Pengecualian tercatat: `border-radius: 2px` titik eyebrow shell (D4-3) dan `50%` untuk lingkaran.
- Font 9px/10px literal: 0 tersisa (20 situs menjadi `--font-size-9`/`--font-size-10`).
- `rgba(255,255,255,alpha)` di shell (11 situs) menjadi `rgb(from var(--color-surface) r g b / alpha)`. Chrome saat ini menserialkan hasil akhirnya sebagai `color(srgb 1 1 1 / alpha)`; kanal dan alpha sama persis, dan screenshot membuktikan tidak ada perbedaan visual. Diff computed yang tersisa tepat 24 entri serialisasi ini dan tidak ada yang lain.
- `background: white` satu situs menjadi `var(--color-surface)`.

Token baru bertambah 7 (53 menjadi 60), semuanya dengan nilai literal lama yang digantikan. Tidak ada nilai token lama yang berubah dan tidak ada warna yang diganti diam-diam.

## Gerbang

- Screenshot kesembilan permukaan: AE 0 piksel berbeda (hash berkas baseline sama dengan after).
- Computed: nol diff nilai; hanya serialisasi alpha di atas.
- `npm run check` exit 0 (153 tes, tanpa ubah assertion), `npm run build` exit 0.
- `lib/phase7-files.ts` tidak disentuh.

## Vonis pemeriksa independen

`verifier/REPORT.md`: Z1-Z7 semuanya TERBUKTI, termasuk tangkapan hidup pemeriksa yang cocok dengan bukti after dan hanya menyisakan pola serialisasi yang sama.

## Belum teruji

- Radius 4px pada `.rubric-selected-description` tidak hadir hidup pada tangkapan observasi sesi ini; tokenisasinya terbukti dari nilai token yang sama dan pola computed lain.
- Warna alpha selain yang terukur pada nav/tombol outline (border event-switch, latar switch) tidak tertangkap label kolektor; screenshot sidebar yang memuatnya identik piksel.

## Rollback

`git revert <hash commit Batch CSS-4>` (dicatat di HANDOVER).
