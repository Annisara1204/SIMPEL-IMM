# Laporan Batch CSS-2: cascade tombol terblokir

Batch kedua pasca-audit. Baseline baru dibekukan dari commit Batch CSS-1 (`8959b87`), bukan memakai ulang bukti CSS-1. Celah ukur V5 CSS-1 ditutup pada batch ini: kata sandi akun QA lokal di-reset hanya di Supabase lokal data simulasi memakai kunci `QA_LOCAL_*` di `.env.qa-test` (nilai tidak dicetak di laporan mana pun), dan login lokal terbukti bekerja lewat `http://localhost:3100` (origin `127.0.0.1` memblokir HMR dev sehingga hidrasi gagal; itu sebab lama login lokal gagal).

## Keputusan di kontrak sebelum kode disentuh

Lihat D2-1 sampai D2-4 di `batch-css-1/CONTRACT.md`: urutan dan spesifisitas rancangan tanpa `!important`, kelas kondisional di workspace, rambatan blocked hanya ke situs yang terukur lokal pada batch ini.

## Perubahan

| Berkas | Perubahan |
|---|---|
| `app/styles/primitives.css` | `.btn--blocked` dipindah sesudah `.btn--primary` dan hovernya; selector menjadi `.btn--blocked, .btn--primary.btn--blocked`; ditambah penjaga `.btn--primary.btn--blocked:not(:disabled):hover` dengan latar wash yang sama. Nilai warna tidak berubah, tidak ada `!important`. |
| `components/phase7-report-workspace.tsx:1367` | Kelas `btn--blocked` kondisional mengikuti kondisi `blocked` yang sama (`busy \|\| !finalized.length`); keadaan aktif kembali ke `btn btn--primary` murni. |
| `components/evaluation-decision-form.tsx:219` | Tombol Finalisasi mendapat `btn--blocked` kondisional mengikuti `blocked` yang sama. |

## Bukti computed (lokal, Vice MoT)

Disengaja (satu-satunya diff computed): tombol PDF kegiatan di Laporan dan tombol Finalisasi di Evaluasi kini berlatar wash `rgb(251,246,248)`, teks label `rgb(98,89,93)`, border kuat `rgb(201,181,190)`, `cursor: not-allowed`, pada keadaan normal, hover, dan sesudah klik; `aria-disabled` tetap dan klik tetap membuka alasan (notice terverifikasi muncul). Kontras teks terblokir 6,32:1 (di atas 4,5:1), dihitung dari nilai terhitung. Lebar tombol Finalisasi +2px karena border yang kini tampil.

Tidak disengaja: **tidak ada.** `compare2.py` atas 8 pasang computed hanya memuat properti di atas pada dua elemen itu (43 entri). Regresi bersih: Simpan draf tetap maroon dan hover primary-dark; tombol Setujui tetap disabled surface-tint; tombol Excel outline aktif/disabled tidak berubah. Screenshot tergulung ke tombol berbeda hanya pada area tombol; screenshot tak tergulung 0 piksel berbeda.

## Gerbang

- `npm run check` exit 0 sesudah perapihan format: tes 153 pass, 0 fail, tidak ada assertion berubah. Pemeriksa independen mencatat putaran pertamanya gagal hanya pada `format:check` untuk `compare-result.json` yang tertimpa format skrip; berkas itu dirapikan dengan prettier dan check diulang exit 0.
- `npm run build` exit 0.
- Overflow: Laporan dan Evaluasi 1280/390 `scrollWidth == clientWidth` sebelum dan sesudah.
- PDF: `lib/phase7-files.ts` tidak disentuh.

## Vonis pemeriksa independen

`verifier/REPORT.md`: W1-W6 TERBUKTI. W7 berisi catatan proses format di atas; substansi gerbangnya (tes terpisah exit 0 153 pass, build exit 0, diff tests kosong) terbukti. Keadaan aktif tombol PDF kegiatan pada data lokal tidak terukur hidup (data simulasi lokal tidak punya snapshot final untuk tombol itu menjadi aktif); kondisionalnya terbukti dari kode dan keadaan blocked-nya terbukti hidup. Situs tunda D2-3 tidak berubah pada batch ini.

## Belum teruji

- Keadaan aktif (tidak blocked) tombol PDF kegiatan dan Finalisasi pada data hidup; hanya terbukti dari kode.
- Klik tombol Finalisasi evaluasi (akan mengirim form bila tidak blocked; tidak dilakukan).
- Situs D2-3 yang ditunda ke Batch CSS-3.
- Produksi sesudah deploy: belum ada.

## Rollback

`git revert <hash commit Batch CSS-2>` (dicatat di HANDOVER), atau kembalikan `app/styles/primitives.css` dan dua berkas TSX dari `8959b87`.
