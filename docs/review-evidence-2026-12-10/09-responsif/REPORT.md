# 09 Responsif lintas route

Produksi `http://43.173.33.195:8080/` deployed `b2d6522`, diuji 10 Desember 2026. Repo lokal HEAD `ff6e250`, commit sesudah `b2d6522` hanya dokumen (6 berkas docs), jadi kode CSS produksi sama dengan `b2d6522`.

## Hasil ringkas

CLEAN untuk overflow halaman. 90 pengukuran (66 matriks utama + 24 keadaan formulir), selisih `scrollWidth - clientWidth` = 0 di semua baris. Tidak ada LUAR-HALAMAN. Tidak ada REGRESI terhadap baseline `b2d6522`.

Satu temuan P3 di dalam field input login pada 320px (placeholder tertimpa tombol "Tampilkan"). Halaman `/login` sendiri tetap BERSIH (Δ0).

## Metode persis

- Browser: agent-browser (Chrome via CDP), `set viewport <w> <h>` dengan scale 1 (devicePixelRatio 1). Lebar diukur adalah lebar CSS viewport.
- Lebar: 320, 360, 390, 428 (tinggi 844), 1280x800, dan 640x400 sebagai zoom 200% ekuivalen (1280 dibagi 2). Zoom asli lewat menu browser tidak dipakai. Label tabel memakai `640 (z200%)`.
- Akun QA produksi dari `.env.qa-test` (Observer A, Instruktur, Bidang Kader), sesi agent-browser terpisah per peran. `/` dan `/login` tanpa login.
- Tiap pengukuran: `document.documentElement.scrollWidth`, `clientWidth`, `scrollHeight`, daftar wadah `.table-wrap`/`.competency-matrix-scroll` (overflow-x terhitung, clientWidth, scrollWidth internal), breadcrumb `.breadcrumb`, dan elemen terluar yang melewati viewport (dibedakan di dalam wadah vs di luar wadah).
- Toleransi: selisih ≤1px dianggap BERSIH (pembulatan). Selisih terukur terbesar = 0.
- Status: BERSIH = Δ0 dan tidak ada elemen luar wadah melewati viewport. LUAR-WADAH = konten tabel melewati wadahnya sendiri (scroll internal), halaman tetap Δ0. LUAR-HALAMAN = Δ>1 atau elemen luar wadah melewati viewport.
- Keadaan formulir diukur terpisah karena keadaan default Evaluasi/Observasi/Penilaian hanya menampilkan pemilih. Jalur klik sama dengan HANDOVER: Evaluasi pilih kegiatan FEB lalu peserta pertama (Albian Nagata Putra Dhafiro); Observasi FEB, Pelatihan, Ke-IMM-an, Observasi Rubrik, kartu pertama (Fadilla Marta Kusuma) dibuka; Penilaian FEB, Pelatihan, Ke-IMM-an, Observasi (tampilan rubrik untuk Kader).
- Dua kali sesi browser jatuh ke `chrome-error://chromewebdata/` dan dua kali sesi login kedaluwarsa di tengah pengukuran. Baris tersebut dibuang dan diulang. Semua baris di tabel ini valid (URL produksi, h1 asli ter-render).

## Matriks utama (keadaan default, 11 route x 6 lebar)

Format sel: `scrollWidth/clientWidth Δselisih`. Semua sel berstatus BERSIH.

| Peran route | 320 | 360 | 390 | 428 | 1280 | 640 (z200%) |
|---|---|---|---|---|---|---|
| publik `/` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| publik `/login` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| instruktur `/dashboard` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| observer `/dashboard/observasi` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| kader `/dashboard/penilaian` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| instruktur `/dashboard/evaluasi` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| kader `/dashboard/laporan` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| observer `/dashboard/peserta` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| observer `/dashboard/kegiatan` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| instruktur `/dashboard/peringkat-peserta` | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |
| kader `/dashboard/kerangka` (route tabel berat tambahan) | 320/320 Δ0 | 360/360 Δ0 | 390/390 Δ0 | 428/428 Δ0 | 1280/1280 Δ0 | 640/640 Δ0 |

Total: 66 baris ukur, 66 BERSIH, 0 LUAR-HALAMAN.

## Matriks keadaan formulir (24 baris ukur)

| Keadaan | 320 | 360 | 390 | 428 | 1280 | 640 (z200%) |
|---|---|---|---|---|---|---|
| instruktur Evaluasi, peserta dipilih, form tampil | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 |
| observer Observasi, grid tampil, kartu tertutup | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 |
| observer Observasi, kartu pertama terbuka | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 |
| kader Penilaian, rubrik FEB/Pelatihan/Ke-IMM-an/Observasi tampil | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 | BERSIH Δ0 |

Nilai scrollWidth dan clientWidth pada 24 baris ini sama persis dengan lebar viewportnya (320/320, 360/360, 390/390, 428/428, 1280/1280, 640/640).

## Wadah tabel (luapan di dalam wadah, bukan temuan halaman)

| Route keadaan | Wadah | overflow-x | @320 client/scroll internal | @1280 client/scroll internal | Tepi kanan wadah @320 |
|---|---|---|---|---|---|
| observer Peserta | `.table-wrap` | auto | 262 / 1230 | 902 / 1230 | 292 (≤320) |
| kader Laporan (default) | `.competency-matrix-scroll` | auto | 262 / 950 | 902 / 950 | 292 |
| kader Kerangka | `.competency-matrix-scroll` | auto | 262 / 1971 | 902 / 1971 | 292 |
| instruktur Evaluasi form, tabel 1 | `.competency-matrix-scroll` | auto | 262 / 399 | 902 / 902 | 292 |
| instruktur Evaluasi form, tabel 2 | `.competency-matrix-scroll` | auto | 262 / 656 | 902 / 902 | 292 |
| instruktur Evaluasi form, tabel 3 | `.competency-matrix-scroll` | auto | 262 / 1215 | 902 / 1215 | 292 |

Semua wadah berstatus LUAR-WADAH-INTERNAL (konten lebih lebar dari wadah, digulir di dalam wadah sesuai rancangan). Tidak ada wadah yang melewati viewport. Halaman tetap Δ0 pada semua lebar.

Penyebab yang bekerja sesuai kode:

- `.table-wrap { overflow-x: auto; }` di `app/styles/primitives.css:338-343`.
- `.competency-matrix-scroll { max-width: 100%; overflow: auto; }` di `app/styles/views.css:2667-2672`, tabel `.competency-matrix { width: max-content; min-width: 100%; }` di `app/styles/views.css:2674-2677`.
- Petunjuk "Geser tabel →" pada ≤760px di `app/styles/responsive.css:395-402` (terlihat di `observer-peserta-320.png`).

## Breadcrumb topbar @320

| Route | Teks | scroll/client breadcrumb | overflow | text-overflow | Tepi kanan |
|---|---|---|---|---|---|
| `/dashboard` | Dashboard / Dashboard | 142/125 | hidden | ellipsis | 193 |
| `/dashboard/evaluasi` | Dashboard / Evaluasi Kolektif | 169/125 | hidden | ellipsis | 193 |
| `/dashboard/peringkat-peserta` | Dashboard / Peringkat Peserta | 177/125 | hidden | ellipsis | 193 |
| `/dashboard/kerangka` | Dashboard / Kerangka DAD | 158/125 | hidden | ellipsis | 193 |
| `/dashboard/laporan` | Dashboard / Laporan & Rapor | 172/125 | hidden | ellipsis | 193 |
| `/dashboard/penilaian` | Dashboard / Pengaturan Penilaian | 195/125 | hidden | ellipsis | 193 |
| `/dashboard/kegiatan` | Dashboard / Kegiatan DAD | 155/125 | hidden | ellipsis | 193 |
| `/dashboard/observasi` | Dashboard / Observasi | 137/125 | hidden | ellipsis | 193 |
| `/dashboard/peserta` | Dashboard / Peserta | 124/124 | hidden | ellipsis | 192 |
| `/` publik | Publik / Dashboard | 116/116 | hidden | ellipsis | 184 |

Breadcrumb terpotong ellipsis di dalam topbar, tidak meluber. Aturan: `.topbar-left { min-width: 0 }` dan `.breadcrumb { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }` pada ≤760px di `app/styles/responsive.css:65-74`. Screenshot 320px semua route memperlihatkan potongan "Evalua…", "Obser…", "Penga…", dan lain-lain.

## Kolom sticky @320

Diuji dengan menggeser wadah secara terprogram lalu membaca posisi kolom pertama.

| Route | Wadah client/scroll | scrollLeft sebelum/sesudah | `left` kolom pertama sebelum/sesudah | position terhitung |
|---|---|---|---|---|
| kader Kerangka | 262 / 1971 | 0 / 400 | 29 / 29 (tepi wadah 28) | sticky |
| instruktur Evaluasi form, tabel pertama | 262 / 399 | 0 / 137 (maksimum wadah) | 29 / 29 (tepi wadah 28) | sticky |

Kolom pertama tetap di tepi kiri wadah saat konten digeser. Aturan: `.competency-matrix th:first-child { position: sticky; left: 0; min-width: 170px; max-width: 200px; }` di `app/styles/views.css:2710-2720`. Bukti foto: `kader-kerangka-sticky-320.png` dan `instruktur-evaluasi-sticky-320.png` (nama aspek tetap terlihat di kiri, kolom lain bergeser di bawahnya).

## Tinggi formulir panjang (konteks lebar, `document.scrollHeight`)

| Route keadaan | @390 | @1280 |
|---|---|---|
| Observasi default (pemilih kegiatan) | 844 | 800 |
| Observasi grid tertutup (FEB/Pelatihan/Ke-IMM-an/Observasi Rubrik) | 3124 | 2854 |
| Observasi kartu pertama terbuka (Fadilla Marta Kusuma) | 5302 | 4300 |
| Evaluasi default (pemilih kegiatan) | 844 | 800 |
| Evaluasi form peserta tampil | 3478 | 2483 |
| Laporan default (kegiatan HKI terpilih) | 1925 | 1685 |
| Penilaian rubrik tampil (Kader, read-only) | 1808 | 1467 |

Nilai 844/800 pada keadaan default adalah `min-height: 100vh` kerangka aplikasi (`app/styles/shell.css:4` dan `shell.css:220-223`) saat isi lebih pendek dari viewport.

Perbandingan baseline HANDOVER `b2d6522`: Evaluasi form 2483 @1280 dan 3478 @390 sama persis dengan ukur sesi ini. Observasi tertutup 2871/3102 pada baseline, ukur sesi ini 2854/3124 (beda 17 sampai 22px). Observasi terbuka baseline 4278/5280, ukur sesi ini 4300/5302 (beda 22px). Overflow pada baseline dan ukur sesi ini sama-sama bersih.

Grid form yang menjaga lebar pada keadaan formulir:

- Evaluasi: `.evaluation-notes-grid` dua kolom `minmax(0, 1fr)` pada ≤980px (`app/styles/responsive.css:349-351`), satu kolom `minmax(0, 1fr)` pada ≤760px dengan tombol aksi boleh membungkus (`app/styles/responsive.css:354-366`), grid aksi tablet `repeat(2, minmax(0, 1fr))` (`app/styles/responsive.css:368-380`).
- Observasi: `.observation-cell` desktop `190px minmax(0, 1fr)` (`app/styles/views.css:1370-1376`), indikator dan sel satu kolom pada ≤760px (`app/styles/responsive.css:196-213`).
- Penilaian (daftar kegiatan): `.assessment-event-option { grid-template-columns: minmax(0, 1fr) 22px; }` pada ≤600px (`app/styles/responsive.css:270-284`).

## Temuan

### P3-01 Placeholder kata sandi tertimpa tombol "Tampilkan" pada 320px

- Route: `/login`, lebar 320px saja. Pada 360px ke atas teks placeholder berakhir sebelum tombol mulai, tidak ada tumpang tindih terlihat.
- Bukti: `publik-login-320.png`. Teks "Masukkan kata sandi" tertimpa kata "Tampilkan" pada potongan akhirnya.
- Ukur: input kata sandi selebar 210px @320 (55 sampai 265). Tombol `.password-toggle` selebar 80px menempati 124px dari tepi kiri input (179 sampai 259). Padding kanan input terhitung 12px.
- Sebab: `app/login/page.tsx:73-93` menaruh tombol absolut `.password-toggle` (`app/styles/views.css:3289-3303`, `right: 6px`) di atas input. Rancangan memberi padding kanan 104px di `.password-field input { padding-right: 104px; }` (`app/styles/views.css:3284-3287`), tetapi aturan itu kalah oleh `padding: 8px 12px` pada rantai `input:not(...):not(...):not(...):not(...)` di `app/styles/base.css:37-41`. Spesifisitas rantai :not() adalah (0,4,1), aturan padding 104px hanya (0,1,1). Hasil hitung browser: padding-right 12px.
- Status halaman: BERSIH (Δ0 di semua lebar). Ini tumpang tindih visual di dalam satu field, bukan luapan halaman. Bukan REGRESI responsif `b2d6522` (tidak terkait perbaikan grid form dan breadcrumb). Perbaikan kecil satu baris bila pemilik mau: naikkan spesifisitas aturan padding 104px, atau persingkat placeholder.
- Lintasan: subagent 06 (publik-login) dapat memakai temuan ini apa adanya.

Tidak ada temuan P1 atau P2.

## Uji ulang klaim baseline

Klaim HANDOVER `b2d6522`: overflow bersih 320 sampai 428px pada Evaluasi, Observasi, dan Penilaian sesudah perbaikan grid form `minmax(0,1fr)` dan breadcrumb ellipsis. Klaim audit 4 Desember: `scrollWidth = clientWidth` pada 320/360/390/428.

Hasil uji ulang sesi ini: TERKONFIRMASI. Ketiga route terukur pada keadaan formulirnya masing-masing dan pada keadaan default, semua Δ0 pada 320/360/390/428, 1280, dan 640 ekuivalen zoom 200%. Baseline tinggi Evaluasi cocok persis, tinggi Observasi beda paling banyak 22px.

## BELUM TERUJI

- Formulir edit Penilaian sebagai Admin Sistem. Akun Admin QA produksi tidak tersedia. Yang terukur adalah tampilan rubrik read-only untuk Bidang Kader ("Pengelolaan rubrik oleh Admin Sistem. Anda hanya dapat melihat rubrik"). Klaim bersih Penilaian untuk peran Admin tetap mengandalkan baseline lokal sesi sebelumnya.
- Zoom asli 200% lewat menu browser atau CDP page scale. Yang dipakai viewport efektif 640 CSS px.
- Emulasi perangkat sentuh dan user agent mobile. Hanya lebar CSS viewport yang diubah.
- Sidebar mobile dalam keadaan terbuka (tombol hamburger). Keadaan tertutup default yang terukur. Sidebar selebar 250px memang muat di 320px bila dibuka sebagai overlay, tetapi keadaan itu tidak diukur.
- Route tabel berat lain selain Kerangka (misalnya Pengguna dan Analitik). Tugas meminta satu route tambahan, yang diambil adalah Kerangka.

## Daftar screenshot

Sampel bersih @320 per route: `publik-home-320.png`, `publik-login-320.png`, `instruktur-dashboard-320.png`, `observer-observasi-320.png`, `kader-penilaian-320.png`, `instruktur-evaluasi-320.png`, `kader-laporan-320.png`, `observer-peserta-320.png`, `observer-kegiatan-320.png`, `instruktur-peringkat-peserta-320.png`, `kader-kerangka-320.png`.

Keadaan formulir @320: `instruktur-evaluasi-form-320.png`, `observer-observasi-grid-320.png` (grid tertutup), `observer-observasi-terbuka-320.png`, `kader-penilaian-form-320.png`.

Sticky @320: `kader-kerangka-sticky-320.png`, `instruktur-evaluasi-sticky-320.png`.

Tidak ada screenshot route bermasalah untuk overflow halaman karena tidak ada route yang meluber.
