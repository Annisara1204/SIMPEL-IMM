# Rencana perapian visual dan UI/UX IMM Observer

**Dibuat:** 4 Desember 2026
**Status:** diterapkan 4 Desember 2026; verifikasi di bagian 10
**Mockup:** `/tmp/opencode/imm-ui-design-preview.html`
**Screenshot mockup:** `/tmp/opencode/imm-ui-design-preview.png`

Dokumen ini menggabungkan hasil peninjauan kode, hasil render browser, dan review terhadap mockup. Tujuannya menjadi satu acuan sebelum kode aplikasi diubah.

## 1. Ringkasan

Tampilan aplikasi saat ini sudah memakai token maroon, `AppShell`, `.btn`, `.badge`, `.panel`, dan beberapa pola yang rapi. Masalahnya bukan desain yang berantakan, melainkan pola yang dibuat berulang per halaman, beberapa aturan CSS yang saling menimpa, aksi berat tanpa konfirmasi, serta data yang tersembunyi atau ditampilkan dengan nilai yang keliru.

Arah yang diusulkan: **Lembar Kader Utilitarian**. Hierarki editorial lembar kerja panitia dipadukan dengan tabel data yang padat dan jujur. Maroon dominan, kertas hangat, hijau hanya untuk status sukses.

DFII:

| Dimensi | Skor |
|---|---:|
| Aesthetic Impact | 4 |
| Context Fit | 5 |
| Implementation Feasibility | 5 |
| Performance Safety | 4 |
| Consistency Risk | 3 |

**DFII = 15** (Excellent). Risiko konsistensi 3 karena banyak gaya ditulis per halaman; ini ditekan oleh Batch 1.

**Differentiation anchor:** pita bagian bernomor (`1 · Rekap penilaian`), garis maroon di margin, dan tabel ledger dengan pill status. Tanpa logo pun halaman tetap dikenali.

## 2. Bukti peninjauan

### Cakupan kode

Dengan `find` di direktori proyek:

- `app`: 63 berkas `.tsx`/`.ts`/`.css`/`.svg` — 23 halaman, 2 layout, 7 CSS, 1 ikon, 4 layar error/loading, 2 route handler, 17 berkas aksi/helper halaman, 7 komponen khusus halaman.
- `components`: 25 berkas `.tsx`.
- `lib`: 52 berkas `.ts` — 49 di root dan 3 klien Supabase.

Sembilan subagent membaca seluruh berkas tersebut. Empat subagent lain mereview mockup dengan riset web wajib lewat 9Router. Satu subagent gagal karena batas pemakaian lalu dijalankan ulang dengan ruang lingkup penuh.

### Build dan render

- `npm ci --include=dev`: 377 paket.
- `npm run build`: `Compiled successfully`, 28 route, exit 0.
- `npm run dev -- -p 3000` dijalankan; halaman balas 200.
- Supabase lokal dinyalakan; `/auth/v1/settings` balas 200.
- Satu akun QA lokal dibuat dengan peran `admin_system`. Kata sandi tidak disimpan di dokumen ini atau di repo.
- 23 halaman disapu di browser; console tanpa error; `scrollWidth = clientWidth` di 1280 px dan 390 px.

Catatan: Next dev memblokir resource JavaScript dari `127.0.0.1`. Gunakan `http://localhost:3000`.

### Pengukuran tinggi halaman (baseline)

| Halaman | Tinggi |
|---|---:|
| Evaluasi kegiatan | 3.794 px |
| Detail evaluasi peserta | 2.557 px |
| Laporan & Rapor | 2.097 px |
| Peserta | 3.765 px |
| Kerangka | 10.174 px |
| Dashboard ponsel 390 px | 1.522 px |
| Laporan ponsel 390 px | 2.483 px |

Enam textarea naratif di detail evaluasi terukur 293 × 92 px. Halaman evaluasi kegiatan memuat tabel 35 peserta lalu 35 tautan peserta yang sama.

## 3. Design system snapshot

- **Font**: Manrope untuk judul, DM Sans untuk isi dan tabel. Sudah ada di aplikasi; tidak menambah font atau dependency. Angka memakai `font-variant-numeric: tabular-nums`.
- **Warna**: token maroon existing. `--scrim` yang bernuansa hijau diubah ke netral atau maroon gelap. Hijau hanya sukses/selesai.
- **Ruang**: skala 4 px, 8/12/16/24/32. Satu lebar maksimal 1240 px. Kartu 20 px. Tabel 14 px dengan `th` 12 px dan tinggi baris 40 px.
- **Gerak**: satu animasi masuk banner 150 ms dan hover yang bermakna. `prefers-reduced-motion` tetap dihormati.

### Pemetaan token mockup ke aplikasi

Mockup mendefinisikan token paralel. Jangan menyalin nilainya; alias ke token aplikasi:

```css
--maroon:var(--color-primary);
--maroon-dark:var(--color-primary-dark);
--maroon-soft:var(--color-primary-soft);
--maroon-wash:var(--color-primary-wash);
--paper:var(--color-surface-soft);
--surface:var(--color-surface);
--ink:var(--ink-strong);
--muted:var(--color-label);
--border:var(--color-border-input);
--border-soft:var(--color-border);
--green:var(--color-success);
--amber:var(--color-warning);
```

Radius 12 px memakai `var(--radius-xl)`. Spacing tetap memakai px seperti `views.css`; token spasi baru hanya dibuat bila ada pemakai ketiga.

## 4. Temuan gabungan dan solusi

### A. Aksi berat dan konfirmasi (P1)

| Temuan | Bukti | Solusi |
|---|---|---|
| Finalisasi semua evaluasi tanpa konfirmasi | `app/dashboard/evaluasi/page.tsx:1419` | Bungkus `ConfirmFormAction`; pesan menyebut jumlah evaluasi dari data |
| Terbit hasil administrasi tanpa konfirmasi | `app/dashboard/seleksi-komisariat/page.tsx:258` | `ConfirmFormAction` berisi jumlah keputusan |
| Terbit rapor di pratinjau tanpa konfirmasi | `components/phase7-report-workspace.tsx:1283` | `ConfirmSubmitButton`, samakan dengan tombol di tabel |
| Kirim pengajuan tanpa konfirmasi | `components/submission-card.tsx:284` | `ConfirmFormAction`: "Profil terkunci sampai Observer meninjau" |
| Hapus peserta permanen tanpa konfirmasi | `app/dashboard/peserta/page.tsx:335` | Samakan dengan `archiveEvent` di `kegiatan/page.tsx:236` |
| Kunci pengajuan dan hapus aturan tanpa konfirmasi | `seleksi-komisariat/page.tsx:160`, `pengaturan-pengingat/page.tsx:176` | `ConfirmFormAction` |

`ConfirmFormAction` sudah memfokus tombol Batal, menutup dengan Escape, dan mengembalikan fokus ke tombol submit (`components/confirm-form-action.tsx:24-39`). Tidak perlu komponen baru.

### B. CSS dasar dan fokus (P1/P2)

- `views.css:505`, `:2839`, `responsive.css:20`: `box-shadow` menggandakan offset karena token sudah memuatnya. Pakai `var(--shadow-md)` langsung.
- `views.css:577`, `:2038`: `:focus` memakai `--color-primary-focus` transparan dan mengalahkan fokus solid di `base.css:40`. Ganti ke `:focus-visible` dengan warna solid.
- `views.css:3027`: aturan `.btn` menimpa transisi di `primitives.css`.
- `tokens.css:69`: `--scrim` hijau, padahal hijau hanya sukses.
- `responsive.css`: font dobol di breakpoint 760/390; `@media` 900 px bocor ke `views.css:1216`.
- Cincin fokus maroon hanya 1,40:1 di header gelap mockup. Tambah `.spec :focus-visible{outline-color:#fff}`.

### C. Bahasa status, badge, dan label (P2)

- Teks mentah `Draft/Submitted/Finalized/Provisional/Published` muncul di `phase7-report-table.tsx`, `phase7-dashboard-home.tsx`, dan workspace laporan.
- `finalized` berarti "Selesai" di pengajuan dan "Final" di rapor. Bedakan menurut domain.
- "Direncanakan" lawan "Terencana"; "Superadmin" lawan "Admin Sistem".
- Kelas `badge live`/`next` tidak ada di CSS; yang ada `.badge--*` dan `.schedule-dot.live`.
- `lib/report-status.ts:10`, `decision-labels.ts:10`, `stage-labels.ts:22`, `submission-status.ts:14` mengembalikan nilai tak dikenal apa adanya. Kembalikan "Status belum dikenal".
- `lib/badge-class.ts`: `finalized` biru info, `active` hijau, `live` warna sama dengan `rejected`. Sesuaikan.
- `lib/readiness-notices.ts:59`: `limit = 3` dan pemanggil produksi tidak mengirim nilai sendiri, jadi aturan keempat terpotong.

### D. Kerapian halaman dan tabel (P1/P2)

- `laporan`: teks `Belum finalCoverage belum tersedia` menempel. Filter berdesakan. Tabel 11 px dan kolom kanan terpotong. Tombol "Unduh PDF laporan kegiatan" abu tanpa alasan. `?published=1` memicu unduh otomatis saat halaman dimuat ulang.
- `evaluasi`: daftar 35 tautan peserta menggandakan tabel 35 peserta. Jadikan pemilih yang lipat.
- Enam textarea naratif 293 × 92 px diubah ke dua kolom dengan `min-height:130px`.
- `import-review-table.tsx:56`: semua baris dirender sekaligus. Kelompokkan "cocok otomatis" dan "perlu pilih manual".
- `impor-tes/import-wizard.tsx:95`: `handleFile` tidak memanggil `reset()`, jadi hasil tinjauan berkas lama bisa disimpan dengan berkas baru.
- `kerangka`: 10.174 px dan 32 tabel. `<details>` ditutup default.
- Navigasi mengulang "Kegiatan DAD" dua kali. Sisakan satu pemilih kegiatan; sisanya masuk `<details>` "Lainnya".

### E. Ponsel dan aksesibilitas (P1/P2)

- Frame ponsel mockup hanya menampilkan 4 dari 9 metrik dan menyembunyikan notice kedua. Tambah `<details>Lihat 5 metrik lainnya</details>` dan penanda pengingat berikutnya.
- Tabel 6 kolom belum diuji di 390 px. Tambah frame 04b dan ukur di 320/360/390/428 px serta zoom 200%.
- Sticky first column rapuh: `border-collapse:collapse` membuat border berkedip, tidak ada bayangan tepi, header tidak sticky, wadah gulir tidak bisa fokus. Lihat CSS di bagian implementasi.
- Target sentuh: tautan aksi 11–12 px dan burger 20 × 14 px berupa `<span>`. Minimum 24 × 24 px, nyaman 44 × 44 px di ponsel.
- Banner jangan dibuat `position:fixed` di ponsel. Pertahankan alur dokumen atau `sticky` disertai `scroll-padding-top`.
- `app-shell.tsx:266`: target skip-link tanpa `tabIndex={-1}`.
- `readiness-notices.tsx`: `sessionStorage` dibaca saat render awal, berisiko hydration mismatch. Pindah ke `useEffect`.
- `observer-notes.tsx`: autosave memaksa `online:true` tanpa draf lokal.
- `assessment-rating-cell.tsx` dan `observer-notes.tsx`: input `disabled` saat autosave membuat fokus hilang. Pakai `aria-busy` atau `readOnly`.

### F. Kebenaran data dan privasi (P1)

- `lib/auto-competency.ts:69` dan `lib/participant-summary.ts:47`: snapshot tanpa `finalized_at` ikut dirangkum dan ditandai final.
- `lib/report-snapshot-dto.ts:46-75` dipanggil di `laporan/page.tsx:121` sebelum pengecekan `canViewPrivate` di baris 134. Field privat ikut ke halaman yang boleh dibuka Bidang Kader.
- `lib/phase7-files.ts:545`: `item.value ?? 0` menjadikan aspek tanpa nilai sebagai nol.
- `lib/phase7-files.ts:652,727,1775,1809`: skor 0–100 memakai `toFixed(0)` di beberapa tempat, sementara aturan proyek satu angka desimal.
- `lib/dashboard-results.ts:85`: nilai dari `observations` tanpa filter status kiriman.
- `lib/phase7-home.ts:104`: `?? 0` saat RPC gagal; tampilkan "—".
- `lib/evaluation-autofill.ts:85,91,119`: teks menyimpulkan "tidak ada nilai rendah" atau "tidak ada moderasi" dari data yang sebenarnya kosong. Bedakan dengan "belum ada nilai".
- `components/observation-participant-card.tsx:99`: pratinjau Admin Sistem selalu "Belum ada penilaian Anda".
- `app/dashboard/page.tsx:226`: footer "Seluruh data bersifat simulasi" tampil juga saat memakai snapshot nyata.
- `app/dashboard/profil/page.tsx:67`: teks mengatakan data pribadi bisa dilihat Admin Sistem, padahal blueprint membatasi hanya pemilik.

### G. Khusus mockup

- Sistem token paralel: alias ke token aplikasi seperti di bagian 3.
- `.pill--success` 4,39:1 di bawah 4,5:1. `.btn--blocked` 3,03:1. Gunakan token sukses/ink.
- `@font-face` menulis `font-weight:100 900`; Manrope hanya 200–800, DM Sans 100–1000, aplikasi memuat 400–800 dan 400–700.
- Heading mockup 28 px, aplikasi 34 px 800. Samakan.
- `.frame-note` memakai hex hardcode; ganti token warning.
- `href="#"` pada "Tutup" dan tautan lain. Pakai tombol atau `href` nyata.
- Panel konfirmasi inline statis; pakai `ConfirmFormAction`.
- Tombol terblokir perlu `BlockedActionButton`, bukan hanya `aria-disabled`.

## 5. Keputusan yang masih perlu pemilik

1. **Ukuran teks tabel**: reviewer mobile menerima 13 px, reviewer UX meminta 14 px dengan `th` 12 px. Rekomendasi: 14 px / 12 px, lalu uji zoom 200%.
2. **Enam textarea**: dua kolom 130 px atau lipat empat field. Rekomendasi: dua kolom dulu, ukur tinggi dan klik, baru lipat bila masih panjang.
3. **Batch F**: menyentuh kebenaran data dan privasi, bukan sekadar gaya. Perlu persetujuan terpisah sebelum dikerjakan.

## 6. Rencana implementasi

### Batch 0 — Fondasi CSS

Berkas: `tokens.css`, `base.css`, `primitives.css`, `views.css`, `responsive.css`.

- Perbaiki bayangan, fokus, transisi `.btn`, `--scrim`, aturan dobol, dan `@media` bocor.
- Tambah `.btn--blocked` di `primitives.css` (dua pemakai, tidak melanggar aturan helper sekali pakai).
- Verifikasi: `npm run check`, `npm run build`, bandingkan computed style dan screenshot 1280 × 800 serta 390 × 844.

### Batch 1 — Bahasa dan pola bersama

Berkas: `lib/report-status.ts`, `decision-labels.ts`, `stage-labels.ts`, `submission-status.ts`, `badge-class.ts`, `views.css`.

- Fallback "Status belum dikenal", bedakan makna `finalized`, perbaiki warna badge.
- Pakai kelas yang sudah ada: `.badge` + `statusBadgeClass()`, `.users-metrics-grid`, `.section-heading`, `<details>`, `.report-export-groups`.
- Tidak membuat komponen TSX baru. `PageHeader`/`EmptyState` dibatalkan karena pola CSS yang ada sudah cukup.
- Verifikasi: `npm run check`, tes badge/status, screenshot per halaman.

### Batch 2 — Konfirmasi aksi berat

Berkas: enam lokasi di bagian 4A.

- Pakai `ConfirmFormAction`/`ConfirmSubmitButton` yang sudah ada.
- Verifikasi: klik tiap tombol, dialog muncul, Escape menutup, fokus kembali, `npm run check`.

### Batch 3 — Kerapian data

Berkas: `laporan/page.tsx`, `phase7-report-table.tsx`, `views.css`, `evaluasi/page.tsx`, `evaluation-decision-form.tsx`, `import-wizard.tsx`, `kerangka/page.tsx`.

- Perbaiki teks dan filter Laporan, 14 px / 12 px, sticky yang benar, ekspor berlabel, hapus unduh otomatis.
- Lipat daftar peserta, textarea dua kolom, `reset()` di `handleFile`, `<details>` tertutup di Kerangka.
- CSS sticky yang diusulkan:

```css
.table-scroll{overflow:auto;max-height:70vh;scroll-padding-left:170px}
.table{border-collapse:separate;border-spacing:0;min-width:720px}
.table :is(th,td):first-child{position:sticky;left:0;z-index:1;
  background:var(--surface);box-shadow:2px 0 4px #241a1f14}
.table thead th{position:sticky;top:0;z-index:2;background:var(--maroon-wash)}
.table thead th:first-child{z-index:3}
.table-scroll :focus-visible{outline-offset:-2px}
```

- Tambahkan `role="region"`, `aria-label`, `tabindex="0"` pada wadah gulir.
- Pindahkan checkbox ke kolom terakhir di `phase7-report-table.tsx:112`; Peserta menjadi `<th scope="row">`.
- Verifikasi: ukur tinggi sebelum/sesudah, `npm run check`, `npm run build`, browser 1280 × 800 dan 390 × 844, zoom 200%.

### Batch 4 — Kebenaran data dan privasi

Berkas: `auto-competency.ts`, `participant-summary.ts`, `report-snapshot-dto.ts`, `laporan/page.tsx`, `phase7-files.ts`, `dashboard-results.ts`, `phase7-home.ts`, `evaluation-autofill.ts`, `observation-participant-card.tsx`, `dashboard/page.tsx`, `profil/page.tsx`.

- Pisahkan DTO rekap untuk Bidang Kader, saring snapshot tanpa `finalized_at`, jangan hitung nilai null sebagai nol, samakan pembulatan satu desimal.
- Perbaiki teks yang menyesatkan dan footer simulasi.
- Verifikasi: `npm run check`, tes `participant-summary`, `report-snapshot-dto`, `phase7-files`, dan uji akses lintas role.
- **Perlu persetujuan terpisah.**

### Batch 5 — Responsif dan aksesibilitas

Berkas: `app-shell.tsx`, `readiness-notices.tsx`, `responsive.css`, `assessment-rating-cell.tsx`, `observer-notes.tsx`, `submission-controls.tsx`.

- `tabIndex={-1}` pada target skip-link, `useEffect` untuk `sessionStorage`, `aria-live` autosave, target sentuh 24/44 px, tabel bisa digulir keyboard, banner tidak menutup fokus.
- Verifikasi: Tab masuk/keluar wadah tabel, fokus tidak tertutup kolom sticky, `npm run check`, browser 320/360/390/428 px.

## 7. Kriteria penerimaan

- `npm run check` exit 0 dan `npm run build` exit 0 di setiap batch.
- Console browser tanpa error.
- Tidak ada luapan horizontal di luar wadah tabel pada 320–428 px.
- Kontras teks minimal 4,5:1; status tidak hanya dibedakan warna.
- Semua aksi berat meminta konfirmasi; tombol belum tersedia menjelaskan alasan saat diklik.
- Tinggi halaman turun atau tetap, jumlah klik untuk tiga tugas utama tidak bertambah:
  1. Observer mengisi satu indikator.
  2. Koordinator finalisasi dan terbit rapor.
  3. Admin mengubah aturan pengingat.
- Tidak ada perubahan data produksi; pengujian memakai akun QA lokal.

## 8. Referensi web

Riset memakai 9Router di `http://localhost:20128` dengan model `tavily`.

- NN/g — Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure
- NN/g — Data Tables: https://www.nngroup.com/articles/data-tables
- NN/g — Empty States: https://www.nngroup.com/articles/empty-state-interface-design
- NN/g — Confirmation Dialogs: https://www.nngroup.com/articles/confirmation-dialog
- NN/g — Mobile Tables: https://www.nngroup.com/articles/mobile-tables
- W3C ARIA — Button pattern: https://www.w3.org/WAI/ARIA/apg/patterns/button
- WCAG 2.5.8 Target Size: https://accessibility.build/wcag/2-5-8
- WCAG 2.4.7 Focus Visible: https://wcagc.com/blog/how-to-fix-focus-visible
- WCAG colour contrast: https://www.accessibilityassistant.com/blog/accessibility-insights/wcag-2-colour-contrast-accessibility-guidelines
- Accessible Data Interfaces — Responsive tables: https://www.accessible-data-interfaces.com/accessible-data-tables-grid-systems/responsive-data-tables
- CSS-Tricks — Sticky header and first column: https://css-tricks.com/a-table-with-both-a-sticky-header-and-a-sticky-first-column
- TetraLogical — Focus in view: https://tetralogical.com/blog/2023/06/08/focus-in-view
- zeroheight — Tokens vs CSS custom properties: https://zeroheight.com/learn/tokens-vs-css-custom-properties-whats-the-difference
- MDN — @font-face font-weight: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face/font-weight
- MDN — Variable fonts: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Fonts/Variable_fonts

## 9. Batasan

- Peninjauan kode bersifat statis; sebagian temuan perlu uji interaksi langsung.
- Mockup adalah rancangan, bukan aplikasi yang berjalan.
- Satu akun QA lokal sudah dibuat untuk pengujian. Kata sandi tidak ditulis di repo.
- Belum ada uji pembaca layar penuh dan belum ada uji perangkat fisik.
- Server produksi tidak disentuh. Rilis tetap keputusan pemilik.

## 10. Catatan implementasi

Semua batch 0–5 diterapkan di salinan kerja Linux. Tidak ada perubahan produksi.

### Hasil verifikasi

- `npm run check` exit 0: 14 + 23 + 55 + 40 = 132 tes lolos, 0 error lint, 0 warning.
- `npm run build` exit 0, `Compiled successfully`.
- Browser dengan akun QA lokal: dialog konfirmasi aturan pengingat muncul, Escape menutupnya, console tanpa error.
- Halaman Evaluasi kegiatan 3.794 → 2.014 px. Detail peserta 2.557 → 2.561 px (hampir sama) setelah textarea dua kolom dipadukan dengan lipatan empat field lanjutan.
- Teks tabel menjadi `Belum final · Coverage belum tersedia`.
- Laporan tidak lagi mengunduh PDF otomatis dari `?published=1`.
- `scrollWidth = clientWidth` pada 320, 360, 390, dan 428 px.

### Penyesuaian dari rancangan

- Jumlah evaluasi yang dikunci tidak disisipkan pada pesan konfirmasi finalisasi massal karena jumlah "yang siap" tidak tersedia tanpa kueri baru. Pesan menyebut kegiatan dan konsekuensinya.
- Snapshot tetap menyimpan dua angka desimal sesuai `BLUEPRINT.md`; yang diubah adalah tampilan PDF menjadi satu angka desimal.
- Enam textarea tetap enam kolom isi, tetapi empat field lanjutan dilipat agar tinggi halaman tidak bertambah.
- Footer "data simulasi" hanya tampil saat pakai panel simulasi, bukan saat data berasal dari snapshot.

### Assertion test yang sengaja diubah

Perilaku baru diwajibkan, bukan bug yang ditutup:

- `tests/badge-class.test.ts`: `active` dan `live` netral, `finalized` berbeda menurut domain.
- `tests/ui-helpers.test.ts`: status tak dikenal jadi "Status belum dikenal", `finalized` pengajuan jadi "Pengajuan selesai".
- `tests/evaluation-autofill.test.ts`: teks status "Belum ada catatan moderasi" dan "Belum ada nilai indikator".
- `tests/phase7-files.test.ts`: angka grafik dan perubahan satu angka desimal.
- `tests/participant-summary.test.ts` dan `tests/report-snapshot-dto.test.ts`: tes baru untuk snapshot draft dan DTO rekap privat.
