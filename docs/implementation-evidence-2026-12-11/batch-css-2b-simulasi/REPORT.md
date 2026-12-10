# Laporan Batch CSS-2B: hapus cabang simulasi dashboard

Keputusan terpisah dari Batch CSS-1, dikerjakan hanya sesudah bukti keterjangkauan dibaca ulang dari kode pada `8959b87` dan `68f03bc` (dan disetujui pemeriksa independen CSS-1 V6). Baseline baru dibekukan dari `68f03bc` di `baseline/`: screenshot dan computed dashboard lokal Observer B, Vice MoT, Kader, dan Komisariat. Keempatnya terbukti tidak memuat teks simulasi apa pun sebelum perubahan.

## Perubahan

| Berkas | Perubahan |
|---|---|
| `components/simulated-panels.tsx` | Dihapus seluruhnya (391 baris). Satu-satunya pemakai adalah cabang dashboard yang dibuktikan tidak terjangkau. |
| `app/dashboard/page.tsx` | Impor `DashboardContent` dihapus; cabang else simulasi menjadi `: null`; span footer "Seluruh data pada fase ini bersifat simulasi" dihapus (syaratnya keadaan yang sama-sama tidak terjangkau). Cabang komisariat tidak berubah satu baris pun. |
| `app/styles/views.css` | Blok dengan kelas yang hanya dipakai komponen terhapus dihapus (assigned-*, activity-*, schedule-*, participant-score, development-note, config-row, public-event, instructor-row, date-chip, mini-bar mandiri); selektor berkelompok dibedah menjaga kelas hidup (`.privacy-note`, `.user-role-list`, `.instructor-photo` dipertahankan). |
| `app/styles/primitives.css` | `.mini-bar` dikeluarkan dari grup `.bar-track` (`.bar-track` hidup tetap). |
| `app/styles/responsive.css` | Aturan assigned/activity/schedule/participant-score pada blok 760px dihapus; aturan `.role-grid`, `.metric-row`, `.role-heading` pada blok yang sama dipertahankan. |

Inventaris: sebelum 311 kelas terdefinisi dan 16 kandidat mati sesudah komponen dihapus; sesudah pembersihan CSS 292 kelas, kandidat mati 0. Kelas yang sengaja dipertahankan karena hidup di tempat lain: antara lain `.role-grid`, `.public-grid`, `.metric-row`, `.data-caption`, `.temporary-pill`, `.user-role-list`, `.instructor-photo`, `.privacy-note`, `.role-heading`.

## Bukti

Identitas total pada permukaan yang disentuh: screenshot 0 piksel berbeda (MD5 identik) untuk dashboard Observer (1280 dan 390), Vice MoT, Kader, dan Komisariat; `compare2b.py` TOTAL DIFF computed 0 untuk kelimanya. Perubahan computed disengaja: tidak ada. Tidak disengaja: tidak ada.

## Gerbang

- `npm run check` exit 0: 153 tes pass, 0 fail, tidak ada assertion atau berkas tes berubah.
- `npm run build` exit 0.
- `lib/phase7-files.ts` tidak disentuh.

## Vonis pemeriksa independen

`verifier/REPORT.md`: X1-X6 TERBUKTI, dengan koreksi rumusan yang dicatat benar: cabang komisariat memang terjangkau untuk peran komisariat dan dipertahankan utuh; yang tidak terjangkau adalah cabang simulasi dan syarat footernya. Pemeriksa juga menangkap ulang dashboard keempat peran dari build-nya sendiri dan mendapat MD5 identik dengan baseline.

## Belum teruji

- Peran admin_system dan peserta pada dashboard lokal sesi ini (tidak ada akun lokal yang dipakai untuk keduanya pada batch ini); perlindungan mereka adalah bukti kode yang sama untuk keenam peran, bukan tangkapan hidup.
- Route selain dashboard: tidak disentuh batch ini.
- Produksi sesudah deploy: belum ada.

## Rollback

`git revert <hash commit Batch CSS-2B>` (dicatat di HANDOVER) memulihkan komponen, cabang, dan CSS sekaligus. Tidak ada perubahan data.
