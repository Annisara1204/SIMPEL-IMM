# Laporan pemeriksa independen — Batch CSS-5

Pemeriksa membuka ulang kode sekarang, bukti di `batch-css-5/baseline/` dan `batch-css-5/after/`, lalu menjalankan aplikasi lokal sendiri di `http://localhost:3100` (server dimatikan lagi sesudah dipakai). Tidak ada kredensial yang dicetak di laporan ini. Satu-satunya berkas yang ditulis pemeriksa adalah laporan ini.

## Vonis per klaim

| Klaim | Vonis | Bukti yang diperiksa sendiri |
|---|---|---|
| R1 Konsolidasi: 10 blok `@media`, `max-width:760px` tepat 1, dari 27 blok | TERBUKTI | `grep -c "@media" app/styles/responsive.css` = 10. Urutan baris 4, 14, 29, 43, 50, 302, 311, 321, 340, 347 = 1100, 980, rentang 761–980, 900, 760, 680, 640, 600, 390, 320. Yang lama dari `git show 5878487:app/styles/responsive.css` = 27 blok. Blok 760 hanya di baris 50. Komentar kepala baris 1–2 sesuai urutan nyata: rentang 761–980 memang sebelum 760, dan `prefers-reduced-motion` tidak ada lagi di berkas ini. |
| R2 Preservasi aturan: hanya blok `prefers-reduced-motion` hilang | TERBUKTI | Skrip pembanding pemeriksa sendiri (multiset selector + deklarasi + konteks media, urutan deklarasi dijaga): lama 81 ruleset, sekarang 80. Hilang tepat 1: `*, *::before, *::after` dengan `transition-duration:0.01ms !important` dan `animation-duration:0.01ms !important` di dalam `@media (prefers-reduced-motion: reduce)`. Bertambah 0, berubah 0. Blok yang sama persis (teks identik) masih ada di `app/styles/base.css:112-119`. |
| R3 Urutan kritis | TERBUKTI | Urutan berkas: `.content` padding 760 di baris 119–121 sebelum blok 390 di baris 340–345; `.evaluation-notes-grid` di blok 980 baris 24–26 dan di blok 760 baris 261–264 (sesudah 980). Rentang 761–980 (baris 29) dan blok 760 (baris 50) tidak tumpang tindih: lebar 761–980 tidak termasuk ≤760. Probe hidup di halaman evaluasi: lebar 390 padding `.content` 12px (blok 390 menang), lebar 760 padding 16px dan `.evaluation-notes-grid` 1 kolom 696px (blok 760 menang atas 980), lebar 761/800/980 grid tetap 2 kolom. |
| R4 Identitas lima lebar | TERBUKTI | `compare5.py` dijalankan ulang: `TOTAL DIFF: 0` untuk 20 pasangan (publik, dashboard, evaluasi di 320/360/390/428/1280; observasi di 320/390/1280; penilaian di 390/1280). `compare -metric AE` kesembilan screenshot baseline vs after = 0 semua, cocok dengan `pixel-diff.txt`. Tangkap hidup pemeriksa sendiri: publik dan dashboard pada 390 dan 1280, computed selisih 0 dari baseline dan screenshot AE = 0 untuk keempatnya. |
| R5 Overflow nol | TERBUKTI | Dari semua JSON computed baseline dan after: `scrollWidth - clientWidth` = 0 pada 20 berkas baseline dan 20 berkas after, termasuk 15 berkas pada lebar 320–428 di tiap sisi. Tangkap hidup publik pada 320: `scrollWidth` 320, `clientWidth` 320, selisih 0 (computed juga selisih 0 dari baseline). |
| R6 Cakupan perubahan | TERBUKTI | `git diff 5878487 --name-only` untuk berkas terlacak hanya `app/styles/responsive.css` dan `docs/implementation-evidence-2026-12-11/batch-css-1/CONTRACT.md` (tambahan bagian D5). Berkas baru yang belum terlacak hanya di dalam `batch-css-5/`. Diff `app/styles/shell.css` = 0 baris (blok `@media` di baris 237, 289, 296 tetap ada). Diff `lib/phase7-files.ts` dan `tests/` = 0 baris. |
| R7 Gerbang | TERBUKTI | Server 3100 dimatikan dulu (`curl` ke `http://localhost:3100/` gagal/000), lalu `npm run check` exit 0: typecheck, lint, format:check lulus, tes 153 lulus dan 0 gagal (17 + 23 + 61 + 52). `npm run build` sesudahnya exit 0. |

## Hal yang belum teruji

- Lebar tablet lain selain sampel computed tidak punya baseline/after: tidak ada computed atau screenshot pada 600, 640, 680, 900, 1100 untuk kelima permukaan. Probe R3 hanya memeriksa `.content` dan `.evaluation-notes-grid` pada 390, 760, 761, 800, 980, 981.
- Screenshot hanya ada pada 390 dan 1280 (9 gambar). Lebar 320, 360, 428 hanya diuji lewat computed, bukan gambar.
- Permukaan route lain selain publik, dashboard, evaluasi, observasi, penilaian tidak ditangkap. Misalnya kegiatan, pengguna, laporan, profil, dan pengaturan tidak ada di bukti batch ini.
- Efek visual `prefers-reduced-motion` tidak dijalankan dengan emulasi gerak dikurangi. Buktinya hanya teks bloknya identik di `base.css` dan tidak ada ruleset lain yang berubah.
- Overflow yang diukur hanya `documentElement scrollWidth - clientWidth` pada halaman penuh. Gulir mendatar di dalam komponen seperti `table-wrap` tidak diukur oleh bukti ini.
- Tangkap hidup pemeriksa memakai Chrome dan server dev lokal. Browser/engine lain dan perangkat nyata tidak diuji.

## Kesimpulan

Batch CSS-5 boleh selesai: ketujuh klaim terbukti pada bukti dan tangkap hidup yang diperiksa ulang, dengan batasan cakupan seperti tertulis di atas.
