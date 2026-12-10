# Laporan Batch CSS-5: konsolidasi responsive.css (P3-24)

Baseline baru dari `5878487` di `baseline/`: computed pada 320/360/390/428/1280 untuk publik, dashboard, dan evaluasi, observasi pada 320/390/1280, penilaian pada 390/1280, plus screenshot 390/1280 untuk kelima permukaan. Keputusan D5-1 sampai D5-5 di kontrak sebelum kode disentuh.

## Perubahan

`app/styles/responsive.css` ditulis ulang terkonsolidasi: 27 blok `@media` menjadi 10 (1100, 980 gabungan, rentang 761-980, 900, 760 tunggal, 680, 640, 600 gabungan, 390, 320). Empat belas blok `max-width: 760px` yang tersisa sebelum batch (yang lain sudah hilang lewat penghapusan aturan pada batch sebelumnya) menjadi satu blok dengan urutan aturan internal yang sama persis. Blok `prefers-reduced-motion` kembar dihapus dari responsive.css; sumber tunggalnya tetap `base.css:112-119`.

Pembuktian preservasi oleh skrip pembanding multiset ruleset (selector + deklarasi, konteks media diabaikan untuk urutan): 81 ruleset lama menjadi 80, hilang tepat satu (blok reduced-motion responsive), bertambah dan berubah nol. Urutan kritis dijaga: padding `.content` 760 sebelum blok 390, grid evaluasi 760 sesudah blok 980, dan blok rentang 761-980 tidak tumpang tindih dengan 760.

## Bukti

- Computed: `compare5.py` atas 20 pasangan baseline/after pada lima lebar menghasilkan TOTAL DIFF 0.
- Screenshot: kesembilan pasangan 390/1280 AE 0 piksel.
- Overflow: `scrollWidth - clientWidth = 0` pada semua computed 320-428 sebelum dan sesudah.
- Blok `@media` di shell.css (860px, toggle 760px, ciut 761px) tidak disentuh, sesuai D5-4.

## Gerbang

- `npm run check` exit 0: 153 tes pass, 0 fail, tidak ada assertion berubah.
- `npm run build` exit 0.
- `lib/phase7-files.ts` tidak disentuh.

## Vonis pemeriksa independen

`verifier/REPORT.md`: R1-R7 semuanya TERBUKTI, termasuk probe hidup pemeriksa pada lebar 390/760/761/800/980 di halaman evaluasi dan tangkapan hidup publik/dashboard yang identik dengan baseline.

## Belum teruji

- Lebar tablet lain selain sampel computed (761/800/980 hanya diprobe pemeriksa pada satu permukaan), screenshot hanya pada 390/1280.
- Route selain lima permukaan yang diukur; gulir di dalam komponen; emulasi runtime `prefers-reduced-motion` (kesamaan teks bloknya diverifikasi, perilakunya tidak diemulasi di browser pada batch ini).

## Rollback

`git revert <hash commit Batch CSS-5>` (dicatat di HANDOVER) memulihkan responsive.css 27 blok sekaligus. Tidak ada perubahan data.
