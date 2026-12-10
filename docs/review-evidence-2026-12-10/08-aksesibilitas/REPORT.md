# 08 — Review Aksesibilitas Lintas Route (2026-12-10)

Target produksi `http://43.173.33.195:8080/` (deploy `b2d6522`). Repo lokal HEAD `ff6e250`; `git diff b2d6522 HEAD` pada `app/styles`, `app-shell.tsx`, observasi, evaluasi, laporan, login kosong (commit sesudahnya hanya dokumen), jadi kode yang dikutip sama dengan produksi.

Metode: baca kode CSS/komponen, lalu uji browser Chrome (Playwright Python, executable `/usr/bin/google-chrome` karena browser bawaan Playwright tidak terpasang) dengan Tab nyata, screenshot jeda fokus, `getBoundingClientRect`, dan warna terkomputasi. Akun QA produksi dari `.env.qa-test`: Observer A, Instruktur, dan Bidang Kader. Sifatnya baca-saja: hanya login, navigasi menu/pemilihan kegiatan-tahap-materi-jenis-peserta, membuka `<details>`, dan tombol burger. Tidak ada pengetikan pada bidang autosave, tidak ada Kirim/Terbitkan/Unduh yang diklik. Kata sandi tidak ditulis di laporan ini.

Route/peran yang terakses: publik `/` (tanpa login), `/login`, dashboard Observer, Observasi Observer (kegiatan FEB, tahap Pelatihan, materi pertama, jenis pertama, kartu peserta pertama dibuka), Evaluasi Kolektif Instruktur (kegiatan FEB, formulir peserta pertama), Laporan & Rapor Instruktur dan Kader, Pengaturan Penilaian Kader sampai daftar tahap.

## Ringkasan temuan

| ID | Prioritas | Temuan | Bukti utama |
|---|---|---|---|
| A11Y-01 | P1 | Fokus keyboard tidak terlihat di atas maroon (sidebar/topbar) | `fokus-dashboard-1280.png`, `fokus-publik-1280.png`, `fokus-dashboard-390.png` |
| A11Y-02 | P1 | Drawer mobile: fokus tidak masuk menu sesudah burger ditekan | Urutan Tab mobile di bawah; `fokus-burger-menu-terbuka-dashboard-390.png` |
| A11Y-03 | P2 | Mayoritas wadah tabel gulir tanpa `tabindex`/`role`/`aria-label` | Atribut runtime Laporan/Evaluasi; daftar lokasi kode di bawah |
| A11Y-04 | P2 | Observasi: 281 `role=status`, pengumuman autosave ganda | Hitungan DOM runtime; `assessment-rating-cell.tsx:378` + `:110` |
| A11Y-05 | P2 | Target mandiri < 24 px: checkbox laporan 13 px, link peserta 18 px, summary generik Evaluasi 17 px, dll. | Tabel target sentuh terukur |
| A11Y-06 | P3 | Target utama 24–43 px (< 44 px nyaman): nav 36 px, Keluar 34 px, select 38–40 px, PDF 25,6 px | Tabel target sentuh terukur |
| A11Y-07 | P3 | `/login` tanpa skip-link (konsistensi; risikonya kecil karena tidak ada blok navigasi berulang) | `app/login/page.tsx:43-48` |
| A11Y-08 | P3 | Sesudah skip-link, garis fokus membingkai seluruh `<main>` | `fokus-dashboard-setelah-skip-link-1280.png` |
| A11Y-09 | P3 | Konflik autosave men-`disabled` kontrol yang sedang fokus (kode; runtime belum teruji) | `assessment-rating-cell.tsx:327,351`; `observer-notes.tsx:305` |
| A11Y-10 | P3 | Border input 1,45–1,66:1 terhadap latar (batas komponen < 3:1) | Hex `tokens.css:25`; hitungan di tabel kontras |

Jumlah: **10 temuan (2 P1, 3 P2, 5 P3)**.

Rasio teks terburuk yang terhitung: **4,52:1** (`--color-subtle #746b70` di `--canvas #f3eff1`, dari hex token) — lulus 4,5:1 tetapi tipis. Terburuk dari warna terkomputasi runtime adalah placeholder **4,61:1**. Semua teks normal yang diukur lulus 4,5:1. Yang gagal kontras adalah non-teks: indikator fokus maroon di atas maroon **1,0:1** (A11Y-01) dan border input (A11Y-10).

## A11Y-01 (P1) — Fokus keyboard tidak terlihat di atas maroon

Satu aturan fokus untuk semua controls ada di `app/styles/base.css:77-86`: `outline: 2px solid var(--color-primary)` dengan offset 2 px. `--color-primary` adalah `#8b1e3f` (`app/styles/tokens.css:6`). Sidebar memakai gradien `#8b1e3f → #64142d` (`app/styles/shell.css:11`) dan topbar gradien yang sama (`shell.css:230`). Tidak ada override fokus terang untuk sidebar/topbar: pencarian `:focus-visible` di seluruh CSS hanya menemukan `base.css:77-86`, `views.css:592`, `views.css:2145`, `views.css:2722`.

Bukti runtime:

- Tab nyata di publik dan di dashboard Observer: elemen fokus punya `outlineColor rgb(139, 30, 63)`, `2px solid`, offset 2 px — persis warna awal gradien maroon. Rasio indikator terhadap latar terdekat: 1,0:1 di ujung terang, 1,4:1 di ujung gelap (`#8b1e3f` lawan `#64142d`).
- `fokus-dashboard-1280.png` (Tab ke-2, link "Dashboard" aktif): tidak ada garis fokus yang terlihat di sekitar link; yang terlihat hanya latar pil untuk halaman aktif (`shell.css:180-184`), yang menandai halaman aktif, bukan fokus. Link nonaktif yang difokuskan (Tab ke-3 "Kegiatan DAD" pada urutan Tab dashboard) tidak punya perubahan visual lain.
- `fokus-publik-1280.png`: sama, link Dashboard publik terfokus tanpa cincin terlihat.
- `fokus-dashboard-390.png`: tombol burger terfokus (44×44 px, `aria-label="Buka menu"`) tanpa cincin terlihat di topbar maroon. Berlaku juga untuk tombol tutup mobile di dalam sidebar (runtime: `outlineColor` sama, `mobile-close` pada urutan Tab sesudah menu dibuka), tombol "Keluar" di topbar, dan `<summary>` grup master sidebar (`shell.css:130-138`, hanya menu Admin).

Dampak: pengguna keyboard (termasuk pengguna sakelar/switch) tidak bisa melihat posisinya selama melewati seluruh navigasi utama di semua route AppShell (publik dan semua dashboard). Ini menyentuh WCAG 2.4.7 Focus Visible dan 1.4.11 Non-text Contrast (indikator fokus butuh 3:1 terhadap warna bersebelahan). Di atas latar terang (`/login`, panel putih, select Observasi) cincin yang sama terlihat jelas — lihat `fokus-login-1280.png` dan `fokus-select-observasi-1280.png`. Arah perbaikan (di luar lingkup review ini, tidak ada kode yang diubah): outline terang khusus di dalam `.sidebar` dan `.topbar`, misalnya putih 2 px.

Catatan regresi terhadap klaim Batch 5: klaim "`:focus-visible` solid mengganti `:focus` transparan lama" benar untuk latar terang, tetapi tidak menyelesaikan latar maroon — pixel-nya yang sama dengan latar membuat perbaikan itu tidak terlihat di sidebar/topbar.

## A11Y-02 (P1) — Drawer mobile: fokus tidak pindah ke menu

Komponen: `components/app-shell.tsx:264-270` tombol `.mobile-menu` hanya `aria-label="Buka menu"`, tanpa `aria-expanded` dan tanpa `aria-controls`. Pembukaan hanya `setMobileOpen(true)` (`:147` state, `:266` onClick). Di seluruh `app-shell.tsx` tidak ada penangan tombol Escape dan tidak ada pemindahan fokus. `.scrim` (`app-shell.tsx:254-260`) adalah `<button>` penutup yang ikut masuk urutan Tab.

Uji Tab nyata pada 390×844 (Observer, setelah login segar):

1. Tab 1: skip-link. Tab 2: burger (fokus tetap di burger; cincinnya tidak terlihat, A11Y-01).
2. Enter: sidebar mendapat kelas `sidebar-open` (runtime terkonfirmasi), fokus **tetap di burger**. `aria-expanded` tetap `null` sesudah dibuka dan label tetap "Buka menu".
3. Tab berikutnya berturut-turut: "Keluar" (di belakang scrim) → "Buka penilaian →" (konten utama di belakang drawer) → BODY → skip-link → tombol tutup mobile → link nav pertama. Jadi isi di belakang drawer tetap bisa di-Tab, dan menu baru tercapai sesudah satu putaran penuh.
4. Escape: sidebar tetap terbuka (kelas tidak berubah), fokus tidak berubah. Tidak ada handler Escape di berkas itu.

Penyebab urutan: `<aside>` sidebar berada sebelum topbar dalam DOM (`app-shell.tsx:170-253` sebelum `:261-297`), jadi Tab maju dari burger selalu menuju header/konten, bukan ke drawer. Ini menyentuh WCAG 2.4.3 Focus Order dan membuat navigasi mobile dengan keyboard/sakelar harus berputar penuh untuk setiap kali membuka menu. Screenshot keadaan terbuka: `fokus-burger-menu-terbuka-dashboard-390.png`.

## A11Y-03 (P2) — Wadah tabel gulir kebanyakan tanpa tabindex/role/label

Pola benar hanya ada di dua tempat: tabel status rapor Laporan (`components/phase7-report-table.tsx:109-114`: `role="region"`, `aria-label="Tabel status rapor peserta"`, `tabIndex={0}`) dan matriks pemetaan Kerangka (`components/competency-material-mapping.tsx:164-169`). Runtime Laporan membentuk pola itu: wadah #2 punya `tabindex="0"`, `role="region"`, dan label; Tab nyata mencapainya (screenshot `fokus-tabel-laporan-tabindex0-1280.png`, garis maroon terlihat di tepi kanan wadah yang tinggi). Sebaliknya, kelas generik `.table-wrap` (`primitives.css:338-343`) hanya berisi `overflow-x: auto` tanpa atribut apa pun.

Lokasi tanpa `tabindex`/`role`/`aria-label` (kode, `grep`):

- Evaluasi: `app/dashboard/evaluasi/page.tsx:657,707,858,896,944,1000` (enam `<div className="competency-matrix-scroll">`)
- Laporan workspace: `components/phase7-report-workspace.tsx:1071,1127,1173`
- Beranda dashboard: `components/phase7-dashboard-home.tsx:196`
- Semua `.table-wrap`: `app/dashboard/peserta/page.tsx:215`, `pengguna/page.tsx:153,278`, `analisis-bukti/page.tsx:367`, `analitik/page.tsx:155`, `peringkat-peserta/page.tsx:229`, `komisariat/page.tsx:92`, `pengaturan-pengingat/page.tsx:82`, `impor-tes/page.tsx:78`, `components/submission-card.tsx:157`, `components/import-review-table.tsx:59`.

Bukti runtime: Laporan Instruktur memiliki 3 wadah; wadah #0 "Peta kompetensi peserta" `scrollWidth 1333 > clientWidth 902` dengan `tabindex/role/aria-label = null`. Tab nyata di Chrome **memang** mendarat di wadah itu pada Tab ke-17 (Chrome menjadikan div yang bisa digulir sebagai fokus sekuensial; `tabIndex` properti −1, atribut tidak ada), dengan cincin bawaan browser `1px auto rgb(16,16,16)` — bukan aturan 2 px maroon dari `base.css:83`, karena selektor `[tabindex]` mensyaratkan atribut yang tidak ada. Sesudahnya Tab ke-18 adalah tombol "Unduh semua rapor (1) (ZIP)", jadi keluar dari wadah itu terbukti di Chrome. Evaluasi Instruktur sesudah memilih kegiatan: wadah matriks `scrollWidth 1520 > 902` tanpa atribut; pada formulir peserta wadah ketiga `1215 > 902` tanpa atribut (dua wadah lain pas lebar di 1280 px). Petunjuk visual "Geser tabel →" hanya ada pada ≤760 px (`responsive.css:395-402`) dan tidak membantu keyboard.

Penilaian jujur: di Chrome wadah yang bisa digulir tetap bisa menerima fokus Tab, jadi ini bukan "tidak bisa digulir sama sekali dengan keyboard" di Chrome. Kelemahannya: tanpa peran/nama aksesibel, perilaku berbeda antar-browser (lintas browser belum teruji), dan cincin fokus tidak konsisten. Tabel dengan tautan/tombol di dalamnya (Laporan utama, Peserta, Pengguna) tetap tercapai lewat Tab ke kontrol isi; yang hanya berisi angka (matriks Evaluasi dan pratinjau Laporan) bergantung penuh pada perilaku bawaan browser. Perbaikan yang sudah terbukti polanya di dua tempat di atas tinggal disalin.

## A11Y-04 (P2) — Observasi: 281 wilayah status dan pengumuman ganda

Runtime pada halaman Observasi yang sudah terisi (FEB/Training/materi pertama/jenis pertama), **sebelum** kartu peserta mana pun dibuka:

- `[aria-live]` eksplisit: 1 (wilayah global `components/autosave-status-region.tsx:11`, dipasang sekali di `app/dashboard/observasi/page.tsx:551`)
- `[role=status]`: **281**
- `[aria-busy]`: **280**
- Sel penilaian: 105 (35 peserta × 3 indikator pada materi sampel ini), textarea bukti 105.

Sumbernya per sel/catatan: setiap sel penilaian punya `<small role="status">` sendiri (`app/dashboard/observasi/assessment-rating-cell.tsx:378-380`) **dan** mengirim pengumuman global lewat `announceSave` (`:105-111`); setiap editor catatan punya `<small role="status" aria-busy>` (`app/dashboard/observasi/observer-notes.tsx:310-315`) **dan** juga `announceSave` (`:115-121`). Jadi satu perubahan status simpan menghasilkan teks yang berubah pada wilayah lokal sel **dan** pesan pada wilayah global — berpotensi diumumkan dua kali oleh pembaca layar. Komponen `AssessmentRealtime` juga memakai announcer yang sama (`app/dashboard/observasi/assessment-realtime.tsx:6`).

Bagian yang sudah benar (CLEAN parsial): saat pending, textarea menjadi `readOnly` bukan `disabled` (`assessment-rating-cell.tsx:352`, `observer-notes.tsx:306`), wadah sel membawa `aria-busy={pending}` (`assessment-rating-cell.tsx:313-316`), dan status konflik memakai `role="alert"` (`:425-426`). Pada potret runtime sel pertama: `aria-busy="false"`, select dan textarea tidak disabled saat idle. Yang belum teruji: perilaku pengumuman aktual pada pembaca layar (lihat BELUM TERUJI) — klaim ganda ini didasarkan pada kode + hitungan DOM, bukan pada bunyi pembaca layar.

## A11Y-05 (P2) — Target mandiri < 24 px

Semua angka dari `getBoundingClientRect` (tinggi × lebar, bukan hanya tinggi bila disebut). Ambang yang dipakai sesuai tugas: < 24 px ditandai gagal minimum WCAG 2.5.8; 24–43 px ditandai di bawah 44 px nyaman pada A11Y-06. Pengecualian resmi WCAG (inline di dalam kalimat, spacing) dicatat apa adanya di baris terkait; jarak antar-target tidak diukur terpisah, jadi baris yang mungkin tertolong pengecualian spacing ditandai.

| Route (peran, viewport) | Target | Ukuran terukur | < 24? | Catatan |
|---|---|---|---|---|
| Laporan (Instruktur, 1280) | Checkbox pilih rapor (header + 35 baris) | 13 × 13 px | Ya | Tidak ada CSS ukuran checkbox (input checkbox dikecualikan dari gaya di `base.css:23-25`). Pengecualian spacing mungkin berlaku (jarak antar-baris besar) — belum diukur pusat-ke-pusat. |
| Laporan (Instruktur/Kader, 1280) | Link nama peserta di `<th scope="row">` | ±140 × 18 px (29 link) | Ya | `phase7-report-table.tsx:161-167`. Aturan mobile `.table td a` 44 px (`responsive.css:385-390`) tidak mencakup `<th>` ini maupun kelas `.competency-matrix`. |
| Evaluasi (Instruktur, formulir peserta, 1280) | Summary generik "Rincian indikator…", "Catatan lanjutan…", "Riwayat snapshot final" | 904 × 17 px (3 buah) | Ya | CSS summary generik hanya warna/font (`views.css:711-716`), tanpa `min-height`. Hanya tiga summary panel baru yang diberi 44 px (`views.css:1060-1072`). |
| Evaluasi (Instruktur, 1280) | Link materi pada formulir | tinggi 18 px (5 link) | Ya | Link daftar materi pada formulir peserta pertama. |
| Dashboard Observer (1280) | "Buka penilaian →" (`.btn--quiet`) | 107 × 17 px | Ya di desktop | `primitives.css:76-83` `min-height: 0; padding: 0`. Pada mobile menjadi 44 px (`responsive.css:403-408`, terukur Tab: 110 × 44). |
| Login (1280 dan 390) | "← Kembali ke informasi publik" | 440 × 18 px | Ya | `views.css:504-511` tanpa min-height. Target mandiri, bukan inline. |
| Login | Link catatan kaki "mengajukan akun permanen" | 164 × 16 px | Ya, dengan catatan | Inline di dalam paragraf catatan kaki `app/login/page.tsx:103-109` — pengecualian inline WCAG 2.5.8 kemungkinan berlaku. |
| Sidebar (semua route AppShell, hanya menu Admin) | Summary grup "PENGATURAN & MASTER" | belum terukur (perkiraan ±20 px) | Diduga | Kode `shell.css:130-138` padding 4 px dan font 10 px (`:121-128`). Tidak ada akun Admin QA produksi untuk mengukur (lihat BELUM TERUJI). |

## A11Y-06 (P3) — Target utama 24–43 px (di bawah 44 px)

| Route | Target | Terukur | Standar kode |
|---|---|---|---|
| Semua dashboard/publik | Link navigasi `.nav-link` (9 per menu Observer) | 221 × 36 px | `shell.css:160` `min-height: 36px` — termasuk di drawer mobile (terukur 36 px pada menu terbuka 390 px) |
| Semua dashboard | Tombol "Keluar" `.signout-button` | 63 × 34 px | `shell.css:424` `height: 34px` |
| Umum | `.btn` biasa | min-height 38 px | `primitives.css:23` |
| Laporan | Tombol "PDF" per baris | tinggi 25,6 px | Tanpa kelas `.btn` pada tombol itu (`phase7-report-table.tsx:194-218`) |
| Laporan/Evaluasi | Select filter | 40 px | `base.css:40` `min-height: 40px` |
| Observasi | Select penilaian per sel | 190 × 38 px | Terukur; di bawah min-height umum 40 px pada konteks selnya |
| Observasi | Summary peserta | 874 × 36 px | `views.css:1271-1281` padding 6 px vertikal |
| Observasi | Summary anchor/catatan dalam sel | tinggi 29 px | `views.css:2236-2246` tanpa min-height |
| Login | Tombol "Tampilkan" kata sandi | 80 × 28 px | `views.css:3289-3303` `min-height: 0`, padding 6 px |

Yang sudah 44 px dan terukur: skip-link 136 × 44 (`base.css:95`), input dan tombol Masuk login 44 px (`views.css:583,599`), burger dan tombol tutup mobile 44 × 44 (`responsive.css:30-31,57-58`), tiga summary panel baru di Penilaian/Evaluasi (`views.css:1065`; summary "Moderasi" Evaluasi terukur 44 px), `.btn--quiet`/`.btn--sm` pada ≤760 px (`responsive.css:405`), link aksi `.table td a` pada ≤760 px (`responsive.css:388`), textarea bukti Observasi 332 × 68 px.

## A11Y-07 (P3) — Login tanpa skip-link

`/login` tidak memakai `AppShell` (`app/login/page.tsx:44` `<main className="login-page">` langsung), jadi tidak ada skip-link. Urutan Tab-nya tetap logis: kembali → email → kata sandi → Tampilkan → Masuk → link daftar. Karena halaman ini tidak punya blok navigasi berulang yang harus dilewati, ini dicatat sebagai ketidakkonsistenan tingkat rendah, bukan kegagalan bypass yang tegas. Pola yang sama terlihat di `/daftar` dari jejak Tab (link kembali, nama, email, kirim) — tidak diuji khusus.

## A11Y-08 (P3) — Garis fokus raksasa pada `<main>` sesudah skip-link

Skip-link berfungsi penuh (lihat hasil Tab di bawah), tetapi `<main id="main-content" tabIndex={-1}>` (`app-shell.tsx:298`) juga cocok dengan `[tabindex]:focus-visible` (`base.css:83`). Sesudah Enter pada skip-link, seluruh kotak konten utama digarisbawahi maroon sampai setinggi halaman (`fokus-dashboard-setelah-skip-link-1280.png` memperlihatkan garis bawahnya; tinggi elemen terukur 558 px pada dashboard sampel). Di halaman panjang (Observasi), sebagian besar garis berada di luar layar. Fokus tetap terlihat secara teknis, tetapi bingkai sebesar halaman mudah disalahartikan sebagai batas halaman. Pola umum untuk target skip-link adalah menekan outline pada target itu saja.

## A11Y-09 (P3) — Risiko hilang fokus saat konflik autosave (kode saja)

Saat pending, fokus aman: textarea `readOnly={pending}` (`assessment-rating-cell.tsx:352`, `observer-notes.tsx:306`). Saat konflik muncul, kontrol yang sedang difokuskan menjadi `disabled`: select dan textarea penilaian (`assessment-rating-cell.tsx:327,351`), textarea catatan (`observer-notes.tsx:305` `disabled={locked || !!conflict}`). Konflik dapat datang dari perangkat lain (`assessment-rating-cell.tsx:183-185`) — pada saat itu elemen yang disabled kehilangan fokus ke `<body>`. Kejadian ini tidak dipicu dalam review karena akan berarti menulis data; statusnya **belum teruji runtime**, didasarkan pada kode. Catatan terkait: select penilaian tetap aktif selama pending (disabled hanya untuk readOnly/locked/conflict, `:327`), sementara textarea readOnly — perilaku busy tidak seragam antara kedua kontrol dalam sel yang sama.

## A11Y-10 (P3) — Border input di bawah 3:1

Border input `--color-border-input #d2c6cb` (`tokens.css:25`, dipakai `base.css:27`): 1,66:1 terhadap putih dan 1,45:1 terhadap canvas `#f3eff1`. Keadaan hover memakai `--color-primary-line #bc8799` (`tokens.css:10`): 2,97:1 terhadap putih, 2,61:1 terhadap canvas. Batas komponen yang penting untuk mengidentifikasi kolom isian berada di bawah 3:1 (WCAG 1.4.11). Mitigasi yang sudah ada: setiap kolom punya label teks di atasnya dan isian putih di atas canvas, serta fokus mengganti border+outline maroon yang kontrasnya cukup di latar terang. Dicatat P3, bukan P1/P2.

## Tabel kontras terhitung (WCAG, teks normal minimal 4,5:1)

Rasio dihitung sendiri dari warna terkomputasi browser (kolom "Sumber: computed") atau dari hex token/CSS (kolom "Sumber: hex", berkas:baris). Gradien dilaporkan sebagai rentang kedua ujungnya.

| Pasangan | Teks | Latar | Rasio | Lulus 4,5:1? | Sumber |
|---|---|---|---|---|---|
| Teks body di canvas | `#302a2d` | `#f3eff1` | 12,33:1 | Ya | computed (body, semua halaman) |
| Teks muted di panel putih ("Hanya hasil…", 13 px) | `#6f5a64` | `#ffffff` | 6,32:1 | Ya | computed, publik |
| Teks muted di canvas (footer, 12 px) | `#6f5a64` | `#f3eff1` | 5,55:1 | Ya | computed, publik |
| Teks subtle di canvas (notice kosong, 13 px) | `#746b70` | `#f3eff1` | 4,52:1 | Ya, tipis | hex `tokens.css:38` + `:22`; dipakai `primitives.css:233` |
| Placeholder (Chrome default) | `#757575` | `#ffffff` | 4,61:1 | Ya, tipis | computed `::placeholder` (login & Observasi). Tidak ada aturan `::placeholder` di repo (grep: 0) |
| Teks tombol primary ("Masuk"/`.btn--primary`) | `#ffffff` | `#8b1e3f` | 8,92:1 | Ya | computed (login) |
| Link di panel (`.period-button`) | `#64142d` | `#ffffff` | 12,50:1 | Ya | computed, publik |
| Link aksi `.btn--quiet` | `#8b1e3f` | `#ffffff` | 8,92:1 | Ya | computed, dashboard |
| Link nama peserta di tabel Laporan | `#0000ee` (biru default browser) | `#ffffff` | 9,40:1 | Ya | computed, `<th>` laporan. Warnanya biru default, bukan token brand — konsistennya bukan soal kontras. |
| Badge Published | `#25734a` | `#edf7f0` | 5,28:1 | Ya | computed, Laporan |
| Badge Provisional/Sementara | `#785514` | `#fff5e8` | 6,27:1 | Ya | hex `tokens.css:46-47`; teks "Sementara" terkonfirmasi runtime |
| Badge Final/Finalized | `#315476` | `#eaf0f7` | 6,88:1 | Ya | hex `tokens.css:51-52`; teks "Final" terkonfirmasi runtime |
| Badge sukses/Disetujui | `#3e7c57` | `#edf7f0` | 4,54:1 | Ya, tipis | hex `tokens.css:41-44` + `primitives.css:169-172`. Runtime belum teruji (route Analisis Bukti khusus Admin) |
| Badge warning/Ditolak | `#8a5a1d` | `#fff5e8` | 5,47:1 | Ya | hex `tokens.css:45-47` |
| Badge netral ("Penilaian individu…", "Terencana") | `#6f5a64` | `#efe9ec` | 5,28:1 | Ya | computed, Observasi/Penilaian Kader |
| Teks summary peserta Observasi | `#301c24` | `#ffffff` | 15,94:1 | Ya | computed, Observasi |
| Teks summary anchor/catatan | `#8b1e3f` | `#faf7f8` | 8,37:1 | Ya | computed, Observasi; warna `views.css:2244` |
| Teks summary panel Penilaian/Evaluasi (assignment/moderasi/picker) | `#301c24` | `#ffffff` | 15,94:1 | Ya | hex/CSS `views.css:1068`. Tinggi 44 px terukur untuk "Moderasi" Evaluasi; panel Penilaian khusus Admin belum teruji runtime |
| Status simpan Observasi (12 px) | `#6f5a64` | `#ffffff` | 6,32:1 | Ya | computed, Observasi |
| Label nilai Observasi | `#51454a` | `#ffffff` | 9,13:1 | Ya | computed, Observasi |
| Teks kecil "Bobot 20%" pada header matriks (11 px) | `#6f5a64` | `#f6f1f3` | 5,66:1 | Ya | computed, Laporan/Evaluasi |
| Link navigasi nonaktif di sidebar | `#fbe9ee` | gradien `#8b1e3f → #64142d` | 7,64–10,71:1 | Ya | computed, mobile "Kegiatan DAD" |
| Link aktif / nama brand / breadcrumb tebal | `#ffffff` | gradien yang sama | 8,92–12,50:1 | Ya | computed |
| Teks kecil sidebar/topbar (`#e8b7c6`, 10–11 px) | `#e8b7c6` | gradien yang sama | 5,10–7,16:1 | Ya | computed; terendah dari pindaian teks per elemen |
| Breadcrumb topbar biasa | `#fbe9ee` | gradien topbar | 7,64–10,71:1 | Ya | computed |
| Indikator fokus di atas maroon (non-teks) | `#8b1e3f` (outline) | `#8b1e3f` / `#64142d` | 1,0–1,4:1 | **Tidak** (butuh 3:1) | computed outline + hex gradien — A11Y-01 |
| Border input (non-teks) | `#d2c6cb` | putih / canvas | 1,66 / 1,45:1 | **Tidak** (butuh 3:1) | hex `tokens.css:25` — A11Y-10 |

Pindaian tambahan: semua elemen teks daun (leaf) yang terlihat pada publik, login, dan Laporan Instruktur dihitung rasionya dari warna terkomputasi; yang terendah adalah teks kecil sidebar 5,10:1. Tidak ditemukan teks normal di bawah 4,5:1 pada ketiga halaman itu. Ukuran font kecil (mis. `.data-caption` 9 px, `.tag` 9 px dengan rasio hex 7,85:1) bukan kegagalan kontras menurut WCAG, meski terbaca kecil — dicatat sebagai konteks saja.

## Hasil uji Tab dan skip-link per halaman

| Halaman (peran, viewport) | Skip-link | Urutan Tab teramati (nyata) | Fokus terlihat? |
|---|---|---|---|
| `/` publik (1280) | Tab ke-1 tampil 136 × 44; Enter memindahkan fokus ke `<main id="main-content">` (`fokus-skip-link-publik-1280.png`, `fokus-publik-setelah-skip-link-1280.png`) | skip-link → Dashboard → "Login pengguna →" → berputar ke skip-link | Di konten terang ya; di link sidebar tidak (A11Y-01, `fokus-publik-1280.png`) |
| `/login` (1280) | Tidak ada (A11Y-07) | Kembali → Email → Kata sandi → Tampilkan (`aria-pressed` + `aria-label` benar, `app/login/page.tsx:81-93`) → Masuk → link catatan kaki | Ya, `fokus-login-1280.png` (outline ganda maroon pada input email) |
| `/dashboard` Observer (1280) | Tab ke-1 tampil; Enter → `<main>` fokus (`fokus-skip-link-dashboard-1280.png`, `fokus-dashboard-setelah-skip-link-1280.png`) | skip-link → 9 link sidebar sesuai urutan visual → "Keluar" → "Buka penilaian →" | Di sidebar tidak (A11Y-01); di konten ya |
| `/dashboard` Observer (390) | Tab ke-1 tampil | skip-link → burger → Keluar → konten; sesudah burger Enter: Keluar → konten → putaran → skip-link → tutup → nav (A11Y-02) | Burger dan link nav tidak terlihat cincinnya (`fokus-dashboard-390.png`) |
| `/dashboard/observasi` Observer (1280) | Sama seperti dashboard (shell yang sama) | Dari summary kartu yang dibuka, Tab berikutnya langsung ke select penilaian pertama; cincin 2 px maroon terlihat (`fokus-select-observasi-1280.png`). Urutan penuh dari atas halaman tidak dicatat per elemen — mengikuti shell + kontrol kegiatan/tahap/materi/jenis, bukan diuji utuh | Ya untuk select; di sidebar tidak |
| `/dashboard/evaluasi` Instruktur (1280) | Sama seperti dashboard | **Belum teruji** Tab penuh. Yang teruji: wadah matriks tanpa atribut (A11Y-03), summary dan target formulir peserta (A11Y-05/06), badge berteks | — |
| `/dashboard/laporan` Instruktur (1280) | Sama seperti dashboard | Pencarian Tab: wadah matriks #0 (tanpa tabindex) tercapai pada Tab ke-17, Tab ke-18 ke tombol Unduh ZIP; wadah `tabindex=0` tercapai sesudahnya (`fokus-tabel-laporan-tabindex0-1280.png`) | Wadah #0: cincin bawaan Chrome 1 px hitam terlihat; wadah tabindex=0: garis maroon di tepi wadah |
| `/dashboard/penilaian` Kader (1280) | Sama seperti dashboard | **Belum teruji** Tab penuh; yang teruji adalah target opsi kegiatan (78 px) dan badge. Panel assignment khusus Admin (`canManageRubric`, `penilaian/page.tsx:463`) tidak tercapai oleh Kader | — |

Status tidak hanya warna — CLEAN: semua badge yang terambil selalu berisi teks ("Diterbitkan", "Sementara", "Final" pada Laporan; "Penilaian individu · belum difinalisasi" dan "Realtime tersambung" pada Observasi; "AKSES BERDASARKAN PENUGASAN" pada awal Observasi). Sel matriks panas (heat) selalu berisi angka atau "—", bukan warna saja, dan keputusan tampil sebagai teks ("Lulus", "Tidak Lulus", "Perlu Pembahasan Lanjutan"). Titik dekoratif `event-dot` (`shell.css:88-94`) selalu berdampingan dengan teks "KEGIATAN AKTIF / Kegiatan DAD".

Prefers-reduced-motion — CLEAN (runtime): konteks browser dengan emulasi `reduced_motion='reduce'` menghasilkan `matchMedia` benar dan `transitionDuration`/`animationDuration` terkomputasi `1e-05s` (0,01 ms) pada body, tombol/link, `.nav-link`, dan sidebar. Aturannya ada dua salinan: `base.css:107-114` dan `responsive.css:428-435`. Screenshot `reduced-motion-publik-1280.png`.

## CLEAN berbukti

- Skip-link pada semua route AppShell: elemen pertama yang bisa difokuskan, target `<main tabindex={-1}>` benar (`app-shell.tsx:167-169,298`), Enter memindahkan fokus nyata (bukan hanya gulir) pada publik dan dashboard, tinggi 44 px (`base.css:88-105`).
- Urutan fokus logis pada publik, login, dan dashboard desktop (DOM mengikuti urutan visual untuk halaman-halaman sampel itu).
- Fokus terlihat jelas di atas latar terang: input login (`views.css:592-595` + screenshot), select Observasi (screenshot), summary panel.
- Kontras teks: semua pasangan teks normal yang terukur lulus 4,5:1 (tabel di atas), termasuk teks di tombol primary maroon (8,92:1) dan teks summary peserta (15,94:1) — diukur ulang dari computed style sesi ini, bukan menyalin klaim lama.
- `prefers-reduced-motion` dihormati pada runtime (emulasi), bukan hanya di CSS.
- Autosave saat pending tidak menghilangkan fokus: textarea `readOnly` (bukan `disabled`) pada penilaian dan catatan; `aria-busy` pada wadah; satu wilayah global `sr-only` ada (meski pengumuman ganda pada A11Y-04).
- Badge status selalu berteks; nilai matriks selalu berangka/teks.
- Target 44 px yang sudah benar dan terukur: skip-link, input+tombol login, burger+tutup mobile, summary "Moderasi" Evaluasi, textarea bukti Observasi (68 px), tombol/link kecil pada ≤760 px lewat `responsive.css` (daftar pada A11Y-06).
- Dua wadah tabel berpola benar (Laporan utama dan matriks Kerangka) membuktikan pola perbaikannya sudah ada di basis kode.

## BELUM TERUJI (alasan jujur)

- **Pembaca layar penuh** (JAWS/NVDA/VoiceOver): tidak tersedia di lingkungan ini. Klaim A11Y-04 (pengumuman ganda) dan tidak adanya nama aksesibel pada wadah tabel didasarkan pada kode + hitungan DOM, belum pada perilaku bunyi pembaca layar.
- **Penilaian sebagai Admin**: tidak ada akun Admin QA produksi (sesuai HANDOVER), dan Kader hanya lihat (`penilaian/page.tsx:463` panel assignment mensyaratkan `canManageRubric`). Tinggi summary assignment/picker Penilaian dan badge sukses Analisis Bukti hanya bukti kode/hex.
- **Tab penuh pada Evaluasi dan Penilaian**: hanya sebagian (wadah, summary, target) yang terukur; urutan Tab menyeluruh formulir peserta Evaluasi dan halaman Penilaian belum dicatat.
- **Viewport mobile untuk Laporan/Evaluasi**: target dan wadah tabel hanya terukur pada 1280 px; perilaku 390 px untuk kedua route itu didasarkan pada kode `responsive.css`, bukan pengukuran runtime. (Ukuran `.table td a` 44 px pada mobile tidak mencakup link `<th>` Laporan — dari kode.)
- **Peramban lain** (Firefox/Safari): perilaku fokus wadah gulir tanpa tabindex berbeda-beda; hanya Chrome yang diuji.
- **Kehilangan fokus saat konflik autosave** (A11Y-09): memicunya berarti menulis/mengubah data penilaian produksi, di luar izin baca-saja review ini.
- **Zoom 200%/reflowing dan pembaca layar seluler**: di luar tugas 08 (ada subagent responsif tersendiri); tidak diklaim di sini.

## Daftar berkas bukti (folder ini)

- `fokus-skip-link-publik-1280.png`, `fokus-publik-setelah-skip-link-1280.png`, `fokus-publik-1280.png`
- `fokus-login-1280.png`
- `fokus-skip-link-dashboard-1280.png`, `fokus-dashboard-setelah-skip-link-1280.png`, `fokus-dashboard-1280.png`
- `fokus-dashboard-390.png`, `fokus-burger-menu-terbuka-dashboard-390.png`
- `fokus-select-observasi-1280.png`, `observasi-kartu-terbuka-1280.png`
- `fokus-wadah-tabel-tanpa-tabindex-laporan-1280.png`, `fokus-tabel-laporan-tabindex0-1280.png`
- `evaluasi-instruktur-1280.png`, `evaluasi-formulir-peserta-1280.png`, `penilaian-kader-1280.png`
- `reduced-motion-publik-1280.png`
