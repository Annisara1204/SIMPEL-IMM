# Laporan Batch CSS-1: hapus CSS mati-pasti

Batch pertama dari urutan perbaikan styling pasca-audit 11 Desember 2026. Satu batch, satu commit lokal. Belum di-deploy, belum di-push, menunggu persetujuan untuk batch berikutnya.

## Bekukan baseline

- HEAD sebelum batch: `fc1edce` (terverifikasi `git rev-parse --short HEAD`), working tree bersih.
- Bahan mentah dibaca ulang: urutan cascade `app/globals.css:4-9` dan keenam berkas `app/styles/`.
- Inventaris ulang mandiri: `inventory/inventory.py` (sekali pakai, bukan infrastruktur permanen, tanpa dependency baru). Hasil sebelum: 318 kelas terdefinisi unik, 303 token className unik, 6 kandidat mati-pasti. Kelas dinamis yang dikecualikan dan tetap hidup: `.badge--*` dari `statusBadgeClass` (`lib/badge-class.ts:8-31`), `.score-category.*`, `.heat-*`, `.schedule-dot.*`.
- Bukti sebelum di `baseline/`: screenshot lokal publik dan login (1280x800, 390x844, login 428 dan computed 320/360/428), matriks computed style elemen nyata termasuk keadaan hover tombol Masuk, focus input email, dan Tab ke skip-link (top 12px, outline 2px solid), overflow horizontal 0 pada 320-428. Referensi produksi read-only: dashboard Observer dan laporan Instruktur (laporan 1280 scrollHeight 4.924px, sama dengan pengukuran audit #7).
- Kontrak maksud ke implementasi kanonik ke varian diizinkan: `CONTRACT.md`, ditulis sebelum kode disentuh.

## Perubahan (hanya penghapusan)

Net -55 baris di 4 berkas, 1 insertion, 56 deletions:

| Berkas | Dihapus |
|---|---|
| `app/styles/primitives.css` | Blok `.btn--block` (4 baris) |
| `app/styles/shell.css` | Blok `.safe-pill` dan `.safe-pill i` (19 baris) |
| `app/styles/responsive.css` | Selector `.safe-pill` dari grup `.profile-text`; selector `.notice-actions .link` dan `.monitor-row .link` dari grup tautan tabel (grup hidupnya tetap) |
| `app/styles/views.css` | `.report-row`, `.report-icon`, `.report-row > div`, `.report-row strong`; selector `.report-row small` dari grup `.privacy-note` (aturan `.privacy-note` tetap) |

Nama kelas yang hilang dari CSS sesudah: tepat 7 (`btn--block`, `link`, `monitor-row`, `notice-actions`, `report-icon`, `report-row`, `safe-pill`). Inventaris sesudah: 311 kelas terdefinisi, `dead_candidates` kosong. Kelas dinamis di atas tidak tersentuh.

Tidak masuk batch ini, sebagai keputusan terpisah: cabang simulasi `components/simulated-panels.tsx` dan blok CSS pendukungnya di `views.css:1-390`. Bukti keterjangkauannya dari kode ada di `inventory/simulated-reachability.md`: keenam peran yang diizinkan (`app/dashboard/page.tsx:29-36`) selalu terisi `phase7Home` kecuali komisariat, yang punya cabangnya sendiri (`:117-140`, `:335-415`). Kelasnya terhitung hidup oleh inventaris token karena komponennya masih ada di repo, jadi penghapusannya tidak boleh diam-diam.

## Perubahan computed style

- Disengaja: **tidak ada.** Batch ini dirancang nol perubahan visual.
- Tidak disengaja: **tidak ada.** Bukti: screenshot sesudah 0 piksel berbeda pada 5 pasang lokal (`compare -metric AE` semuanya `0 (0)`, login 1280 byte-identical), dan `compare.py` atas matriks computed sebelum/sesudah menghasilkan TOTAL DIFF 0 pada 10 berkas termasuk hover, focus, dan Tab skip-link. Gate keras batch ini terpenuhi pada permukaan yang terukur.

## Gerbang

- `npm run check` exit 0: typecheck, lint, format:check, tes 17 + 23 + 61 + 52 = 153 pass, 0 fail. Tidak ada assertion tes yang berubah; tidak ada berkas tes yang disentuh.
- `npm run build` exit 0.
- Overflow horizontal: `scrollWidth - clientWidth = 0` pada login 320/360/390/428 dan publik 390 sebelum dan sesudah (nilai sama di kedua matriks).
- PDF: `lib/phase7-files.ts` tidak disentuh (diff kosong). Baris baseline `2173c721...` di `docs/baseline-pdf-sha256.csv` tidak berubah.

## Vonis pemeriksa independen

`verifier/REPORT.md`: V1-V8 TERBUKTI, dengan satu batas pada V5. Dashboard sesudah pada lokal TIDAK BISA DIVERIFIKASI karena login akun lokal stack ini gagal untuk kredensial yang tersedia (implementer dan pemeriksa sama-sama tidak mengukur dashboard lokal sesudah). Untuk dashboard Observer dan laporan Instruktur produksi, ketujuh selector mati terbukti 0 elemen di DOM, jadi penghapusan tidak bisa mengubah computed pada permukaan itu secara konstruksi.

## Belum teruji apa adanya

- Dashboard sesudah pada lokal (login lokal gagal untuk akun yang tersedia di sesi ini).
- Route/peran/viewport lain pada keadaan sesudah tidak diukur satu per satu.
- Produksi sesudah deploy: belum ada, batch ini belum di-deploy.
- Hash ulang PDF tidak dijalankan; hanya dibuktikan kode PDF tidak berubah.
- Hover/focus selain tombol Masuk login, input email, dan skip-link tidak diukur pada batch ini.

## Rollback

`git revert <hash commit Batch CSS-1>` membatalkan bersih (hash dicatat di akhir HANDOVER sesi ini), atau kembalikan empat berkas CSS dari `fc1edce`. Tidak ada perubahan data.
