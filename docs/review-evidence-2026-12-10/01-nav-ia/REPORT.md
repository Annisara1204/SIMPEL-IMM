# Subagent 01 — Arsitektur informasi dan konsistensi nama (menu = h1 = breadcrumb)

Tanggal uji: 10 Desember 2026. Produksi: `http://43.173.33.195:8080/` (commit deploy `b2d6522`).
Repo lokal diperiksa pada HEAD `ff6e250` (tiga commit dokumen di atas `b2d6522`, tanpa perubahan kode navigasi).
Lingkup hanya navigasi: `lib/navigation.ts`, `menuByRole` di `components/app-shell.tsx`, `navHref`/`breadcrumbLabel`/`isActiveNav`, label menu per peran, h1 setiap halaman, breadcrumb topbar, keadaan aktif menu, dan uji 1 klik dari dashboard. Alur tugas Observasi, isi dashboard, dan detail aksesibilitas tidak dinilai di sini.

Acuan wajib yang dibaca: `BLUEPRINT.md` keputusan 10 Desember 2026 (satu nama di menu = judul halaman = breadcrumb, istilah IMM kanonik tetap, warna maroon tetap), dan `HANDOVER.md` sesi 10 Desember 2026 teratas soal deploy `b2d6522`. Klaim lama dari handover itu diuji ulang dari kode dan browser, bukan disalin.

## Metode dan batas

- Kode dibaca penuh: `lib/navigation.ts` (152 baris), `components/app-shell.tsx` (304 baris), semua `page.tsx` lewat grep `<h1>`, plus `components/home-hero.tsx`, `app/styles/tokens.css`.
- Browser: `agent-browser` (Chrome headless), sesi terpisah per peran, viewport 1280x800, 390x844, dan satu sampel 640x400.
- Mode baca saja. Tidak ada tombol Kirim, Simpan, Finalisasi, Terbitkan, Batalkan terbit, Setujui, atau Hapus yang diklik. Tidak ada data yang diubah.
- Login hanya memakai profil vault yang sudah ada di mesin ini. Tidak ada kredensial yang dikarang.
  - Admin: profil `imm-prod` (akun Admin produksi yang sama yang dipakai sesi QA sebelumnya, dipakai baca saja).
  - Observer: profil lama `imm-obs-dev` ditolak produksi, lalu profil `imm-observer-b-lokal` (QA Prod Observer B) berhasil.
  - Instruktur: profil lama `imm-ins-dev` dan `dev-instruktur` ditolak produksi, lalu profil produksi `rev05-instruktur` (QA Prod Instruktur MoT) berhasil.
  - Bidang Kader: profil `rev05-kader` (QA Prod Kader) berhasil.
  - Komisariat: profil `imm-kom-dev` dan `imm-kom-local` keduanya ditolak produksi. Tidak ada profil produksi Komisariat di vault, jadi rute Komisariat belum teruji di browser (lihat BELUM TERUJI).
- Satu klik keliru terjadi saat uji Instruktur: ref region pengingat di dashboard terklik (bukan tombol). URL dan isi tidak berubah, diverifikasi dengan eval sesudahnya. Uji klik yang benar diulang dengan ref yang benar.
- Sesi Kader sempat berakhir di tengah (`/login?reason=session`), lalu login ulang dan hasil yang sama terkonfirmasi.

## Tabel 21 destinasi

Sumber label dan href: `lib/navigation.ts:25-127`. Fungsi: `navHref` baris 129-134, `isActiveNav` baris 137-140, `breadcrumbLabel` baris 143-152. Susunan menu per peran: `components/app-shell.tsx:44-134`, ditambah otomatis Profil Instruktur dan Profil saya di baris 154-162 untuk semua peran non-publik.

Peran disingkat: Pub = Pengunjung Publik, A = Admin Sistem, BK = Bidang Kader, O = Observer, I = Instruktur, K = Komisariat, P = Peserta.

Kolom breadcrumb adalah teks dari `breadcrumbLabel(href)` di `lib/navigation.ts`, yang untuk 19 destinasi dalam berasal dari label di `navDestinations` (baris 146-149) dan untuk `/` dan `/dashboard` dari pengecualian baris 144-145. Di layar breadcrumb selalu dirender sebagai "Dashboard / <label>" untuk halaman internal (`components/app-shell.tsx:271-275`), dan "Publik / Dashboard" untuk portal publik.

| # | href | Label menu (peran) | h1 aktual (file:baris) | Breadcrumb | Status |
|---|------|--------------------|------------------------|------------|--------|
| 1 | `/` | Dashboard (Pub), `lib/navigation.ts:30` | Informasi DAD IMM Kota Bandung, `components/home-hero.tsx:6,29` lewat `app/page.tsx:66` | Dashboard (`lib/navigation.ts:144`) | Browser: cocok menu/breadcrumb, **h1 beda** (F-02) |
| 2 | `/dashboard` | Dashboard (A, BK, O, I, K, P), `lib/navigation.ts:32-35` | Per peran: A "Ringkasan sistem", BK "Pantau proses kaderisasi", O "Kegiatan dan jadwal observasi", I "Rekap hasil penilaian", K "Kegiatan komisariat Anda", P "Perkembangan Anda", `components/home-hero.tsx:7-12,29` lewat `app/dashboard/page.tsx:195` | Dashboard (`lib/navigation.ts:145`), tampil "Dashboard / Dashboard" | Browser A/O/I/BK: **h1 beda, breadcrumb ganda** (F-02, F-03). K dan P kode saja |
| 3 | `/dashboard/pengguna` | Pengguna (A), `:36` | Pengguna, `app/dashboard/pengguna/page.tsx:79` | Pengguna | Browser A cocok |
| 4 | `/dashboard/pengaturan-pengingat` | Pengaturan Pengingat (A), `:38-40` | Pengaturan Pengingat, `app/dashboard/pengaturan-pengingat/page.tsx:61` | Pengaturan Pengingat | Browser A cocok |
| 5 | `/dashboard/komisariat` | Komisariat (A), `:43-45` | Komisariat, `app/dashboard/komisariat/page.tsx:60` | Komisariat | Browser A cocok. Beda dengan peran Komisariat pada baris 17 |
| 6 | `/dashboard/kegiatan` | Kegiatan DAD (A, O), `:48-50` | Kegiatan DAD, `app/dashboard/kegiatan/page.tsx:95` | Kegiatan DAD | Browser A, O cocok |
| 7 | `/dashboard/peserta` | Peserta (A, O), `:53-55` | Peserta, `app/dashboard/peserta/page.tsx:97` | Peserta | Browser A, O cocok |
| 8 | `/dashboard/penilaian` | Pengaturan Penilaian (A, BK), `:58-60` | Pengaturan Penilaian, `app/dashboard/penilaian/page.tsx:199` | Pengaturan Penilaian | Browser A, BK cocok |
| 9 | `/dashboard/kerangka` | Kerangka DAD (A, BK, O, I), `:63-65` | Cabang utama: `{framework.name}` dari basis data, `app/dashboard/kerangka/page.tsx:228`. Di produksi nilainya "Kerangka Kompetensi Darul Arqam Dasar IMM". Cabang cadangan baris 44 dan 66: "Kerangka DAD" | Kerangka DAD | Browser A, BK, O, I: **h1 cabang utama beda** (F-01) |
| 10 | `/dashboard/seleksi-komisariat` | Seleksi Komisariat (A, O), `:68-70` | Seleksi Komisariat, `app/dashboard/seleksi-komisariat/page.tsx:94` | Seleksi Komisariat | Browser A, O cocok |
| 11 | `/dashboard/evaluasi` | Evaluasi Kolektif (A, BK, I), `:73-75` | Evaluasi Kolektif, `app/dashboard/evaluasi/page.tsx:564` | Evaluasi Kolektif | Browser A, BK, I cocok |
| 12 | `/dashboard/analitik` | Analitik & Rekap (A, BK), `:78-80` | Analitik & Rekap, `app/dashboard/analitik/page.tsx:106` | Analitik & Rekap | Browser A, BK cocok |
| 13 | `/dashboard/analisis-bukti` | Analisis Bukti (A), `:83-85` | Analisis Bukti, `app/dashboard/analisis-bukti/page.tsx:297` | Analisis Bukti | Browser A cocok |
| 14 | `/dashboard/peringkat-peserta` | Peringkat Peserta (A, O, I), `:88-90` | Peringkat Peserta, `app/dashboard/peringkat-peserta/page.tsx:166` | Peringkat Peserta | Browser A, O, I cocok |
| 15 | `/dashboard/laporan` | Laporan & Rapor (A, BK, I, P), `:93-95` | Staf: Laporan & Rapor, `components/phase7-report-workspace.tsx:945` (cabang tanpa kegiatan di `app/dashboard/laporan/page.tsx:108` teksnya sama). Varian Peserta: `components/phase7-report-workspace.tsx:895` teks sama bila rapor belum terbit, dan baris 916 berisi nama peserta bila rapor sudah terbit | Laporan & Rapor | Browser A, BK, I cocok. Peserta belum teruji (ditunda, lihat BELUM TERUJI) |
| 16 | `/dashboard/impor-tes` | Impor Hasil Tes (A), `:98-100` | Impor Hasil Tes, `app/dashboard/impor-tes/page.tsx:54` | Impor Hasil Tes | Browser A cocok |
| 17 | `/dashboard/pengajuan` | Pengajuan Peserta (K), `:103-105` | Pengajuan Peserta, `app/dashboard/pengajuan/page.tsx:112` | Pengajuan Peserta | **Belum teruji browser** (tidak ada login Komisariat produksi). Kode dan replika cocok |
| 18 | `/dashboard/observasi` | Observasi (A, O, I), `:108-110` | Observasi, `app/dashboard/observasi/page.tsx:276` | Observasi | Browser A, O, I cocok |
| 19 | `/dashboard/profil-peserta` | Profil Peserta (I), `:113-115` | Profil Peserta, `app/dashboard/profil-peserta/page.tsx:80` | Profil Peserta | Browser I cocok |
| 20 | `/dashboard/profil-instruktur` | Profil Instruktur (semua non-publik), `:118-120` | Profil Instruktur, `app/dashboard/profil-instruktur/page.tsx:51` | Profil Instruktur | Browser A, O, I, BK cocok |
| 21 | `/dashboard/profil` | Profil saya (semua non-publik), `:123-125` | Profil saya, `app/dashboard/profil/page.tsx:65` | Profil saya | Browser A, O, I, BK cocok |

Hasil hitungan dari kode (replika `navDestinations` + `menuByRole` + ketiga fungsi, dijalankan terpisah dari browser):

- 21 destinasi, 21 href unik. Dua destinasi berbagi label "Dashboard" (`/` untuk Pub dan `/dashboard` untuk internal), dibedakan oleh argumen peran di `navHref` (`lib/navigation.ts:129-134`).
- Semua label di `menuByRole` ter-resolve ke href untuk perannya masing-masing. Tidak ada item menu yatim.
- Sebaliknya, semua pasangan (label, peran) di `navDestinations` muncul di menu peran itu. Tidak ada destinasi yatim.
- `breadcrumbLabel(href)` sama dengan label menu untuk 21 dari 21 destinasi.
- Tepat satu menu aktif untuk setiap halaman bila dihitung dari `isActiveNav`. Tidak ada halaman yang menyalakan dua menu, misalnya `/dashboard/profil-peserta` tidak menyalakan Profil saya (`/dashboard/profil`), sesuai `tests/ui-helpers.test.ts:37-40`.
- Ada 20 berkas `page.tsx` di `app/dashboard/` (1 dashboard + 19 subrute). Tidak ada rute bersarang di bawah destinasi, jadi jalur fallback segmen terakhir di `breadcrumbLabel` baris 150-151 tidak dipakai rute nyata mana pun.

## Bukti klik 1 klik dari dashboard

Semua uji desktop 1280x800 dilakukan dengan klik nyata pada link sidebar dari `/dashboard`, lalu URL, h1, breadcrumb, dan daftar `.nav-link.active` dibaca dari DOM.

| Peran | Target | Hasil klik nyata | Bukti (URL, h1, breadcrumb, aktif) |
|-------|--------|------------------|-------------------------------------|
| Admin Sistem | Pengaturan Penilaian | **1 klik** (link di grup PENILAIAN yang selalu terbuka) | `/dashboard/penilaian`, h1 "Pengaturan Penilaian", "Dashboard / Pengaturan Penilaian", aktif ["Pengaturan Penilaian"] |
| Observer | Observasi | **1 klik** | `/dashboard/observasi`, h1 "Observasi", "Dashboard / Observasi", aktif ["Observasi"] |
| Instruktur (MoT) | Evaluasi Kolektif | **1 klik** | `/dashboard/evaluasi`, h1 "Evaluasi Kolektif", "Dashboard / Evaluasi Kolektif", aktif ["Evaluasi Kolektif"] |
| Instruktur (MoT) | Laporan & Rapor | **1 klik** dari `/dashboard` | `/dashboard/laporan`, h1 "Laporan & Rapor", "Dashboard / Laporan & Rapor", aktif ["Laporan & Rapor"] |
| Bidang Kader | Laporan & Rapor | **1 klik** | `/dashboard/laporan`, h1 "Laporan & Rapor", "Dashboard / Laporan & Rapor", aktif ["Laporan & Rapor"] |

Catatan hitungan klik yang jujur di luar desktop:

- Di 390x844 (Admin dan Instruktur), sidebar berupa drawer. Dari dashboard perlu 2 aksi: buka menu (tombol "Buka menu") lalu klik item. Sesudah klik item, drawer tertutup sendiri dan halaman tujuan aktif tepat satu.
- Item di grup PENGATURAN & MASTER (Pengguna, Komisariat, Pengaturan Pengingat) perlu 2 aksi dari dashboard desktop: buka ringkasan grup, lalu klik item. Ini pola yang disengaja sejak perbaikan 5 Desember, dan item yang jarang dipakai itu tidak termasuk daftar wajib 1 klik. Pengaturan Penilaian sendiri sudah pindah ke grup PENILAIAN sehingga tetap 1 klik.
- Grup PENGATURAN & MASTER terbuka otomatis saat salah satu halamannya aktif, dan tertutup lagi setelah pindah ke halaman luar grup. Terverifikasi dua arah dengan klik link nyata (`details.open` true di `/dashboard/pengguna`, false sesudah klik Dashboard).

## Temuan kandidat

### F-01 (P2, REGRESI-b2d6522) — h1 Kerangka DAD beda nama dengan menu dan breadcrumb di cabang utama

- Route: `/dashboard/kerangka`. Peran: Admin Sistem, Bidang Kader, Observer, Instruktur (semua peran yang punya menu itu). Viewport: 1280x800 (DOM sama di 390).
- Langkah reproduksi: login sebagai salah satu peran itu, buka dashboard, klik Kerangka DAD di sidebar.
- Hasil terukur di browser produksi: menu "Kerangka DAD", breadcrumb "Dashboard / Kerangka DAD", tetapi h1 "Kerangka Kompetensi Darul Arqam Dasar IMM". Di halaman yang sama eyebrow di atas h1 tertulis "KERANGKA DAD", jadi satu halaman menampilkan dua nama untuk modul yang sama.
- Penyebab di kode: commit `b2d6522` mengubah dua h1 cadangan menjadi "Kerangka DAD" (`app/dashboard/kerangka/page.tsx:44` dan `:66`), tetapi cabang utama yang tampil di produksi memakai nama dari basis data pada baris 228 (`<h1>{framework.name}</h1>`) dan tidak diubah. Klaim commit itu sendiri adalah "Judul halaman dan breadcrumb disamakan dengan label menu", jadi ini perbaikan yang tidak lengkap pada commit yang sama, bukan temuan lama yang sudah tertutup.
- Dampak: aturan satu nama (menu = h1 = breadcrumb) dilanggar di satu modul utama untuk empat peran. Pengguna yang mencari teks judul lengkap di halaman tidak menemukan nama menu, dan sebaliknya.
- Bukti: `admin-kerangka-1280x800.png`; sapuan browser keempat peran mencatat h1 yang sama persis "Kerangka Kompetensi Darul Arqam Dasar IMM" dengan breadcrumb "Dashboard / Kerangka DAD".

### F-02 (P3) — h1 Dashboard tidak sama dengan label menu "Dashboard" di semua peran, termasuk publik

- Route: `/` dan `/dashboard`. Peran: semua. Viewport: 1280x800 dan 390x844 (teks sama).
- Langkah reproduksi: buka `/` tanpa login, atau login peran apa pun dan buka `/dashboard`.
- Hasil terukur: label menu dan breadcrumb sama-sama "Dashboard", tetapi h1 selalu lain:
  - Publik `/`: "Informasi DAD IMM Kota Bandung".
  - Admin `/dashboard`: "Ringkasan sistem".
  - Bidang Kader: "Pantau proses kaderisasi".
  - Observer: "Kegiatan dan jadwal observasi".
  - Instruktur: "Rekap hasil penilaian".
  - Komisariat dan Peserta: hanya dari kode, masing-masing "Kegiatan komisariat Anda" dan "Perkembangan Anda" (`components/home-hero.tsx:11-12`).
- Penyebab di kode: `components/home-hero.tsx:5-13` memetakan judul hero per peran, dan baris 29 menampilkannya sebagai satu-satunya h1. Tidak ada cabang yang menulis "Dashboard" sebagai h1.
- Dampak: kecil untuk tugas, karena label "Dashboard" tetap ada di menu dan breadcrumb dan eyebrow halaman selalu "DASHBOARD KEGIATAN" atau "PORTAL PUBLIK". Temuan ini dicatat karena tugas review meminta string yang sama persis di ketiganya, dan pada rute ini ketiganya tidak sama.
- Bukti: `publik-home-1280x800.png`, `admin-dashboard-1280x800.png`, `observer-dashboard-1280x800.png`, `instruktur-dashboard-1280x800.png`, `kader-dashboard-1280x800.png`, `admin-dashboard-390x844.png`, `instruktur-dashboard-390x844.png`.

### F-03 (P3) — Breadcrumb di /dashboard menjadi ganda: "Dashboard / Dashboard"

- Route: `/dashboard` untuk semua peran internal. Viewport: 1280x800 dan 390x844.
- Langkah reproduksi: login peran internal mana pun, buka `/dashboard`, lihat topbar.
- Hasil terukur: topbar berbunyi "Dashboard / Dashboard" di keenam tangkapan peran dan di mobile.
- Penyebab di kode: awalan breadcrumb ditulis tetap "Dashboard" untuk semua halaman internal (`components/app-shell.tsx:272`), lalu nilai dari `breadcrumbLabel` untuk `/dashboard` juga "Dashboard" (`lib/navigation.ts:145`, diubah dari "Ringkasan" oleh `b2d6522`). Pada `/` publik kombinasinya "Publik / Dashboard" (`components/app-shell.tsx:272-274`).
- Dampak: kosmetik. Di semua halaman lain breadcrumb terbaca wajar ("Dashboard / Observasi" dan seterusnya), hanya halaman rumah yang menggandakan kata yang sama.
- Bukti: `admin-dashboard-1280x800.png`, `instruktur-dashboard-1280x800.png`, `admin-dashboard-390x844.png` (topbar selalu terlihat).

### F-04 (P3) — Sidebar Admin: grup INFORMASI dan AKUN berada di bawah fold 800px dan harus digulir

- Route: semua halaman internal sebagai Admin Sistem (18 item menu, terbanyak). Viewport: 1280x800 dan drawer 390x844.
- Langkah reproduksi: login Admin pada 1280x800, lihat sidebar tanpa menggulir.
- Hasil terukur: tinggi isi sidebar 955px terhadap tinggi klien 800px dengan grup master tertutup (overflow-y auto, bisa digulir). Item "Profil Instruktur" berada pada rect 781-817px sehingga terpotong tepi bawah layar, dan "Profil saya" pada 845-881px sehingga sepenuhnya di bawah fold. Di drawer 390x844 tinggi isi 967px terhadap 844px, dengan pola hamparan yang sama. Modul wajib 1 klik tidak terkena: Pengaturan Penilaian berada pada 391-427px, terlihat jelas.
- Penyebab di kode: susunan grup dan urutan item di `components/app-shell.tsx:46-87` dan 154-162 menghasilkan 18 item untuk Admin. Ini keadaan yang sama dengan sidebar panjang yang sudah diakui sejak 5 Desember; dicatat di sini hanya sebagai pengukuran baru pada deploy `b2d6522`, bukan laporan ulang masalah lama.
- Dampak: kecil. Dua item akun tidak terlihat sekilas di layar 800px, tetapi sidebar bisa digulir dan semua modul kerja utama terlihat.
- Bukti: `admin-dashboard-1280x800.png` (label INFORMASI di tepi bawah, Profil Instruktur terpotong), `admin-dashboard-menu-390x844.png`, pengukuran rect di atas.

### F-05 (DUGAAN, P3) — Menu Evaluasi Kolektif dan Laporan & Rapor selalu tampil untuk Instruktur, tetapi tujuan memantulkan subrole non-moderator

- Route: `/dashboard/evaluasi` dan `/dashboard/laporan`. Peran terduga: Instruktur subrole IoT dan Vice IoT. Viewport: belum teruji.
- Dasar dugaan dari kode (tidak direproduksi di browser, tidak ada akun QA subrole itu): `menuByRole.instruktur` selalu memuat Evaluasi Kolektif dan Laporan & Rapor (`components/app-shell.tsx:113-121`) karena `AppShell` hanya menerima peran, bukan subrole. Halaman Evaluasi memantulkan Instruktur non-moderator yang membuka suatu kegiatan ke `/dashboard?reason=akses` (`app/dashboard/evaluasi/page.tsx:118-122`). Halaman Laporan memantulkan Instruktur yang bukan pengelola kegiatan terpilih ke tempat yang sama (`app/dashboard/laporan/page.tsx:112-114`). Moderator hanya empat posisi di `lib/phase7-home.ts:52-57` (mot, vice_mot, master_observer, vice_observer), jadi IoT dan Vice IoT berada di luarnya, selaras dengan keputusan blueprint bahwa IoT tidak melihat rekap penilaian.
- Dampak bila benar: klik menu berhasil (1 klik) tetapi pengguna mendarat kembali di dashboard dengan pemberitahuan "Rekap penilaian tidak tersedia untuk subrole ini..." (`app/dashboard/page.tsx:198-202`), bukan di modul yang dijanjikan label menu. Jalur Observasi tetap terbuka untuk subrole itu.
- Bukti: belum ada screenshot. Perlu akun QA IoT di produksi untuk mengonfirmasi.
- Catatan: temuan ini tidak berlaku untuk akun Instruktur MoT yang diuji di sini. Uji 1 klik untuk Evaluasi Kolektif dan Laporan & Rapor lulus pada MoT (lihat tabel bukti klik).

Tidak ada temuan P1. Tidak ada item menu yang mati, tidak ada menu yang tidak ter-resolve, dan tidak ada halaman wajib yang tidak dapat ditemukan dalam 1 klik desktop untuk peran yang diuji.

## DIPERIKSA-BERSIH

Masing-masing butir menyebut bukti yang terukur, bukan klaim kosong.

- **21 href unik dan 0 item menu tidak ter-resolve (kode + browser).** Replika kode atas ketiga fungsi navigasi: 21 destinasi, 21 href unik, 0 mismatch menu ke href, 0 mismatch breadcrumb ke label menu, tepat satu aktif per halaman. Sapuan browser mengonfirmasi jumlah item per peran: Publik 1, Admin 18, Bidang Kader 8, Observer 9, Instruktur 9. Setiap halaman yang disapu mencatatkan tepat satu h1.
- **Menu aktif tepat satu di semua halaman yang disapu (45 kombinasi peran-halaman).** Admin 18 halaman, Observer 9, Instruktur 9, Bidang Kader 8, Publik 1. Pada tiap halaman daftar `.nav-link.active` berisi satu item yang href-nya sama dengan halaman yang sedang dibuka, dengan `aria-current="page"` (`components/app-shell.tsx:210-212`). Rute berkueri `/dashboard/laporan?eventId=48880b89-de78-4e72-a82b-e2bb89f74fbd` sebagai Instruktur juga tepat satu aktif ("Laporan & Rapor") karena `usePathname` tidak membawa kueri.
- **Konsistensi nama menu = h1 = breadcrumb bersih untuk 17 dari 21 destinasi di browser**, yaitu semua kecuali `/`, `/dashboard`, dan `/dashboard/kerangka` (tiga temuan di atas). Pada ke-17 destinasi itu string menu, string h1, dan segmen terakhir breadcrumb sama persis, dikonfirmasi per peran pada sapuan browser.
- **Urutan grup seragam mengikuti alur yang diklaim `b2d6522`.** Dari DOM: Admin MENU UTAMA, KEGIATAN, PENILAIAN, LAPORAN, PENGATURAN & MASTER, INFORMASI, AKUN. Observer dan Instruktur memakai urutan yang sama tanpa PENGATURAN & MASTER. Bidang Kader: MENU UTAMA, PENILAIAN, LAPORAN, INFORMASI, AKUN. Publik hanya MENU UTAMA. Urutan relatif keenam grup tidak pernah berubah antarperan.
- **Uji 1 klik lulus** untuk kelima pasangan yang diminta (tabel bukti klik di atas), semua pada 1280x800 dengan klik link sidebar yang sebenarnya dari `/dashboard`.
- **Grup master Admin berperilaku benar.** Tertutup di dashboard, terbuka otomatis di halaman Pengguna/Komisariat/Pengaturan Pengingat, dan tertutup lagi sesudah pindah keluar grup lewat klik link internal (`details.open` terukur true lalu false). Sumber: `components/app-shell.tsx:226-237`.
- **Saat loading navigasi, breadcrumb sudah berubah tetapi h1 masih "Memuat…"**, lalu h1 asli muncul. Keadaan sesaat dari `app/dashboard/loading.tsx:4` yang teramati saat klik pertama Admin. Setelah tunggu selesai, h1, breadcrumb, dan aktif ketiganya cocok. Dicatat sebagai observasi, bukan temuan.
- **Warna brand maroon utuh di semua peran.** Nilai terhitung `--color-primary` = `#8b1e3f` dan `--color-primary-dark` = `#64142d` pada Publik, Admin, Observer, Instruktur, dan Bidang Kader. Gradien sidebar terhitung `linear-gradient(rgb(139, 30, 63), rgb(100, 20, 45))` untuk keempat peran internal yang diuji. Token sumber: `app/styles/tokens.css:6-7`. Tidak ada pelanggaran brand biru dari batch yang sudah dikoreksi.
- **Label kanonik IMM tetap.** Menu dan topbar menampilkan "Admin Sistem", "Observer", "Peserta", dan peran-peran lain persis seperti `roleLabels` di `lib/navigation.ts:4-12`. Nama modul hasil `b2d6522` (Evaluasi Kolektif, Analisis Bukti, Profil Instruktur, Pengguna, Komisariat, Kerangka DAD sebagai label menu, Laporan & Rapor, Pengajuan Peserta) tampil apa adanya di sidebar semua peran terkait.
- **Sidebar Instruktur muat tepat di 390x844.** Tinggi isi 844px sama dengan tinggi klien 844px, semua 9 item terlihat dalam drawer tanpa gulir (`instruktur-dashboard-menu-390x844.png`). Sidebar Admin yang tidak muat penuh dicatat terpisah sebagai F-04.
- **Breadcrumb mobile 390px tidak tertimpa avatar untuk label panjang.** Pada `/dashboard/penilaian` sebagai Admin: breadcrumb persegi  x=68 width=195 right=263, `scrollWidth == clientWidth == 195` dengan `text-overflow: ellipsis`, avatar mulai tepat di x=263. Teks penuh "Dashboard / Pengaturan Penilaian" muat persis tanpa tumpang tindih (`admin-penilaian-390x844.png`).
- **Sampel zoom 200% bersih.** Ctrl++ dari keyboard tidak mengubah viewport headless (innerWidth dan devicePixelRatio tetap 1280 dan 1 setelah dua kali tekan), jadi dipakai padanan CSS 640x400 (setengah dari 1280x800) pada `/dashboard/evaluasi` sebagai Instruktur: h1 "Evaluasi Kolektif", breadcrumb lengkap "Dashboard / Evaluasi Kolektif" selebar 169px dengan scrollWidth sama dengan clientWidth, tepat satu menu aktif, sidebar beralih ke mode drawer dengan tombol buka menu (`instruktur-evaluasi-640x400-zoom200.png`).
- **Rute tidak dikenal tidak memiliki menu aktif ganda.** `/dashboard/zzz-tidak-ada` dan `/zzz-tidak-ada` menampilkan h1 "Halaman tidak ditemukan" tanpa sidebar dan tanpa breadcrumb, aktif 0. Jalur fallback breadcrumb untuk segmen asing (`lib/navigation.ts:150-151`) tidak tercapai karena halaman 404 dirender di luar shell.

## BELUM TERUJI

- **Komisariat di browser (rute `/dashboard/pengajuan`, dashboard Komisariat, menu Pengajuan Peserta).** Alasan: vault lokal hanya berisi profil Komisariat untuk tumpukan lokal (`imm-kom-dev`, `imm-kom-local`), dan keduanya ditolak halaman login produksi dengan pesan "Email atau kata sandi tidak cocok, atau akun belum aktif." Tidak ada kredensial produksi Komisariat yang tersedia dan tidak ada yang dikarang. Baris 2 dan 17 pada tabel untuk peran Komisariat hanya berbasis kode dan replika fungsi.
- **Peserta di browser (rute `/dashboard` dan `/dashboard/laporan` varian nama peserta pada `components/phase7-report-workspace.tsx:916`).** Alasan: akun dan rapor Peserta memang ditunda sampai ada domain/TLS (keputusan blueprint 24 November dan 10 Desember), dan tidak ada profil vault Peserta. Varian h1 berisi nama peserta itu tercatat dari kode saja dan tidak dijadikan temuan teruji.
- **Subrole Instruktur selain MoT (IoT, Vice IoT, Vice MoT, Master Observer, Vice Observer) di browser.** Akun QA produksi yang tersedia hanya MoT. Perilaku subrole lain hanya dibaca dari kode, dan F-05 ditulis sebagai DUGAAN karena itu.
- **Akun Observer A produksi (`imm-obs-dev`).** Profil vault `imm-obs-dev` berisi kata sandi tumpukan lokal dan ditolak produksi. Pengujian Observer dilakukan dengan akun QA Prod Observer B yang tersedia. Nama menu dan h1 Observer A tidak diuji, tetapi kode menu Observer tidak bergantung pada akunnya.
- **Zoom browser 200% yang sebenarnya pada layar fisik.** Padanan viewport CSS 640x400 dipakai sebagai gantinya (lihat DIPERIKSA-BERSIH). Hasilnya tidak menggantikan uji zoom nyata di Chrome desktop pengguna.

## Inventaris screenshot

Semua berkas berada di `docs/review-evidence-2026-12-10/01-nav-ia/` dengan nama `<peran>-<route>-<viewport>.png`:

- `publik-home-1280x800.png` — F-02 varian publik.
- `admin-dashboard-1280x800.png` — F-02, F-03, F-04 pada satu layar.
- `admin-kerangka-1280x800.png` — F-01 (eyebrow, h1, breadcrumb, menu aktif terlihat sekaligus).
- `admin-pengguna-1280x800.png` — grup master terbuka otomatis pada halaman aktif.
- `admin-dashboard-390x844.png` — topbar mobile dan breadcrumb ganda F-03.
- `admin-dashboard-menu-390x844.png` — drawer mobile Admin, INFORMASI terpotong di bawah.
- `admin-penilaian-390x844.png` — breadcrumb panjang di 390px tanpa tumpang tindih terukur.
- `observer-dashboard-1280x800.png`, `observer-observasi-1280x800.png` — dashboard dan hasil klik Observasi.
- `instruktur-dashboard-1280x800.png` — F-02 dan F-03 varian Instruktur.
- `instruktur-evaluasi-1280x800.png`, `instruktur-laporan-1280x800.png` — hasil dua uji 1 klik Instruktur.
- `instruktur-dashboard-390x844.png`, `instruktur-dashboard-menu-390x844.png` — mobile Instruktur dan drawer yang muat penuh.
- `instruktur-evaluasi-640x400-zoom200.png` — sampel zoom 200% (padanan 640x400).
- `kader-dashboard-1280x800.png`, `kader-laporan-1280x800.png` — Bidang Kader dan hasil uji 1 klik Laporan & Rapor.

Sesi browser ditutup sesudah semua tangkapan, dan tidak ada file kode aplikasi yang diubah dalam review ini.
