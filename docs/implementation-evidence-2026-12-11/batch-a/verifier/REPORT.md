# Verifikasi independen Batch A — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026. Target: `http://43.173.33.195:8080/` (produksi, commit terdeploy `3f11c40` menurut brief penugasan; HEAD lokal repo ini juga `3f11c40` "Perbaiki fokus keyboard di atas maroon dan fokus drawer mobile"). Hash commit di server tidak dibaca langsung dari server; yang diverifikasi adalah perilaku halaman produksi pada URL di atas.

Pemeriksa ini tidak mengerjakan Batch A dan tidak mengedit kode. Folder bukti Batch A lain (`../admin-*.png`) tidak dipakai sebagai bukti di laporan ini; semua angka dan PNG di folder `verifier/` adalah tangkapan sesi ini sendiri.

## Cara uji

- Browser: `agent-browser 0.45.0` (Chrome via CDP), sesi `verif-batch-a-b04644f9bb38`.
- Semua perpindahan fokus memakai tombol Tab/Enter/Escape nyata (`press Tab` dsb.), dimulai dari atas halaman setelah halaman dimuat ulang. Nilai fokus dibaca dari `document.activeElement` dan `getComputedStyle`.
- Baca-saja: tidak ada klik Kirim/Simpan/Terbit/Keluar dan tidak ada pengisian formulir selain login vault. Tombol Keluar pernah terfokus lewat Tab pada butir 1, tetapi Enter tidak pernah ditekan padanya.
- Kontras dihitung dengan rumus luminansi relatif WCAG dari hex hasil hitung di sesi ini (skrip Python, keluarannya dikutip per butir).

## Akun dan viewport yang dipakai, persis

| Permukaan | Akun | Viewport |
|---|---|---|
| `/` publik, butir 1, 4, 5 | tanpa login | 1280×800; 320×700 untuk overflow |
| `/dashboard`, butir 1, 3 | vault `imm-prod` (`annisa@swamedia.co.id`, topbar menampilkan "Annisa — Admin Sistem") | 1280×800 |
| `/dashboard`, butir 2 drawer | vault `imm-prod` (sama) | 390×844 dan 320×844 |
| `/dashboard`, butir 5 | vault `imm-prod` (sama) | 320×700 (drawer tertutup), 320×844 (drawer terbuka, sesaat setelah Enter) |
| `/dashboard`, butir 1 cek-silang QA | vault `rev05-observer` (`qa-prod-observer-a@imm-observer.invalid`) | 1280×800 |

Batas akun, dinyatakan terus terang: `imm-prod` adalah akun Admin produksi yang ada di vault, bukan profil berlabel QA. Daftar `agent-browser auth list` sesi ini tidak memuat profil Admin QA produksi (yang ada: `rev05-observer`, `rev05-instruktur`, `rev05-kader`, `obs02-prod*` untuk QA produksi). Butir 3 memang mensyaratkan sidebar Admin, jadi akun Admin vault dipakai untuk itu dan untuk drawer di dashboard Admin. Untuk butir 1, akun QA sungguhan `rev05-observer` juga diuji dan hasilnya sama (di bawah).

## Latar gradien maroon terukur

Di `/` publik dan `/dashboard` Admin, gaya terhitung elemennya sama:

- `aside.sidebar`: `linear-gradient(rgb(139, 30, 63), rgb(100, 20, 45))`, ukuran 250×800 pada 1280×800.
- `header.topbar`: `linear-gradient(90deg, rgb(139, 30, 63), rgb(100, 20, 45))`.

Kedua ujung itu adalah `#8b1e3f` dan `#64142d`.

## Butir 1 — Fokus keyboard terlihat di sidebar/topbar maroon

**Vonis: TERBUKTI.**

Publik `/` 1280×800, Tab nyata dari atas:

- Tab 1: skip-link "Lewati ke konten" (`href="#main-content"`, 136×44 di 12,12).
- Tab 2: link "Dashboard" di sidebar (`<a class="nav-link active" href="/">`, 221×34 di x14 y128). Outline terhitung: `rgb(255, 255, 255)`, lebar `2px`, gaya `solid`. Bukan `rgb(139, 30, 63)`.
- Tab berikutnya keluar dari sidebar ke konten; Tab 4 kembali ke BODY lalu berulang ke skip-link.

Dashboard Admin `imm-prod` 1280×800, Tab 1 sampai 20 dari atas:

- Tab 2–17 di dalam `aside.sidebar`, semuanya outline `rgb(255, 255, 255)` `2px solid`: Dashboard (Tab 2, 221×34 di 14,128), Kegiatan DAD, Peserta, Seleksi Komisariat, Kerangka DAD, Pengaturan Penilaian, Observasi, Evaluasi Kolektif, Analitik & Rekap, Analisis Bukti, Peringkat Peserta, Laporan & Rapor, Impor Hasil Tes, ringkasan "PENGATURAN & MASTER" (Tab 15, elemen `summary`, 201×25), Profil Instruktur, Profil saya (Tab 17, 221×34 di 14,754).
- Tab 18: tombol "Keluar" di dalam `header.topbar` (`button.signout-button`, 63×34 di 1179,15), outline terhitung `rgb(255, 255, 255)` `2px solid`, `inTopbar=true`.
- Enter tidak ditekan pada Keluar.

Dashboard QA `rev05-observer` 1280×800: Tab 2 link "Dashboard" di sidebar, outline `rgb(255, 255, 255)` `2px solid`, `inSidebar=true`. Hasil sama dengan Admin.

Kontras warna outline putih terhadap kedua ujung gradien (dihitung sesi ini):

- Putih vs `#8b1e3f` (139,30,63): **8,916 : 1**
- Putih vs `#64142d` (100,20,45): **12,501 : 1**
- Nilai tengah gradien dikira (120,25,54): 10,548 : 1. Ujung yang lebih terang (`#8b1e3f`) adalah kasus terburuk: 8,916 : 1, tetap di atas syarat 3:1.
- Sebagai pembanding, outline maroon lama `rgb(139,30,63)` terhadap ujungnya sendiri hanya 1,000 : 1 dan terhadap ujung lain 1,402 : 1.

Catatan pelengkap, bukan bagian vonis: di luar sidebar/topbar (skip-link saat tampil, tombol konten seperti "Buka evaluasi") outline terhitung masih `rgb(139, 30, 63)` 2px. Itu berada di atas latar terang, bukan di atas maroon; kriteria butir ini hanya soal permukaan maroon.

Bukti gambar: `verif-01-fokus-sidebar-publik-1280.png`, `verif-01b-fokus-sidebar-admin-1280.png` (outline putih terlihat pada link Dashboard), `verif-01c-fokus-topbar-admin-1280.png` (tombol Keluar terfokus), `verif-01d-fokus-sidebar-qa-observer-1280.png`.

## Butir 2 — Drawer mobile 390×844 dan lebar 320

**Vonis: TERBUKTI untuk kedua viewport.**

Urutan Tab sebelum drawer dibuka (keduanya): Tab 1 skip-link, Tab 2 tombol burger "Buka menu" di topbar (`button.mobile-menu`, `aria-expanded="false"`, 44×44 di 16,7; outline putih 2px saat terfokus). Link sidebar yang belum terbuka tidak ikut urutan Tab (off-canvas, tidak terfokus).

390×844, dashboard Admin `imm-prod`:

- Tab ke burger, lalu Enter, tunggu 800 ms (animasi selesai). Hasil: elemen terfokus adalah `button.mobile-close` dengan `aria-label="Tutup menu"` (44×44 di x185 y10), di dalam sidebar. Burger: `aria-expanded="true"`. Kelas sidebar: `sidebar sidebar-open`, transform akhir `matrix(1, 0, 0, 1, 0, 0)`.
- 25 kali Tab berurutan sesudahnya: 25/25 terfokus masih di dalam `aside.sidebar` (`inSidebar=true` semua). Urutannya: Dashboard → … → Profil saya → Tutup menu → Dashboard lagi (melingkar). Tidak satu pun mendarat di tombol Keluar, topbar, atau konten di belakang scrim.
- Escape, tunggu 800 ms: sidebar kembali `sidebar ` dengan transform `matrix(1, 0, 0, 1, -250, 0)`, burger `aria-expanded="false"`, dan `document.activeElement` persis elemen burger (`isBurger=true`, label "Buka menu").

320×844, dashboard Admin `imm-prod` (ulang penuh):

- Tab 2: burger `aria-expanded="false"`. Enter + 800 ms: fokus ke tombol "Tutup menu" di dalam sidebar, burger `aria-expanded="true"`.
- 20 kali Tab berurutan: 20/20 `inSidebar=true`, melingkar Tutup menu → Dashboard, tanpa Keluar/konten.
- Escape: fokus kembali ke burger, `aria-expanded="false"`, kelas sidebar `sidebar `.

Bukti gambar: `verif-02a-drawer-390-terbuka-fokus-tutup.png` (tombol X Tutup menu ber-outline putih terlihat), `verif-02b-drawer-390-sesudah-escape.png`, `verif-02c-drawer-320-terbuka.png`.

## Butir 3 — Sidebar Admin 1280×800 tanpa gulir

**Vonis: TERBUKTI.**

Dashboard Admin `imm-prod`, viewport 1280×800, `/dashboard`:

- `aside.sidebar`: `scrollHeight=800`, `clientHeight=800`, `scrollTop=0`, `overflowY=auto`. Ukuran kotak 250×800, bawah di 800.
- `nav` di dalamnya: `scrollHeight=683`, `clientHeight=683`.
- Item terakhir "Profil saya" (`href="/dashboard/profil"`): kotak x14 y754, lebar 221, tinggi 34, bawah **788** — di dalam viewport 800 tanpa menggulir sidebar (scrollTop 0).

Bukti gambar: `verif-03-sidebar-admin-1280.png` (seluruh menu sampai "Profil saya" terlihat).

## Butir 4 — Skip-link

**Vonis: TERBUKTI.**

Publik `/` 1280×800, halaman dimuat ulang, Tab pertama dari atas: link "Lewati ke konten" (`a.skip-link`, `href="#main-content"`). Enter ditekan:

- `document.activeElement` menjadi `<main id="main-content" class="content">` (`tabIndex=-1`).
- Outline terhitung pada `#main-content`: nilai gabungan `3px none rgb(48, 42, 45)` — gaya `none`, jadi tidak ada bingkai yang tergambar. Lebar 3px pada gaya `none` tidak membentuk garis (lihat `verif-04-skiplink-setelah-enter-1280.png`: tidak ada bingkai raksasa di sekitar konten).

Bukti gambar: `verif-04-skiplink-setelah-enter-1280.png`.

## Butir 5 — Overflow horizontal 0 pada 320px

**Vonis: TERBUKTI untuk dua halaman yang diuji.**

- `/` publik, 320×700: `documentElement.scrollWidth=320`, `clientWidth=320`, selisih **0** (body scrollWidth juga 320).
- `/dashboard` Admin `imm-prod`, 320×700: `scrollWidth=320`, `clientWidth=320`, selisih **0**.
- Tambahan sesaat drawer terbuka pada 320×844 (butir 2): `scrollWidth=320`, `clientWidth=320`, selisih 0.

Batas: yang diukur hanya `/` dan `/dashboard`. Halaman dashboard lain tidak diukur untuk butir ini.

Bukti gambar: `verif-05-publik-320.png`, `verif-05b-dashboard-admin-320.png`.

## Ringkasan vonis

| Butir | Vonis | Angka kunci |
|---|---|---|
| 1. Fokus di maroon | TERBUKTI | outline sidebar/topbar `rgb(255,255,255)` 2px; kontras terburuk 8,916:1 ≥ 3:1 |
| 2. Drawer mobile | TERBUKTI (390×844 dan 320×844) | Enter → fokus "Tutup menu", `aria-expanded=true`; 25/25 dan 20/20 Tab tetap di sidebar; Escape → fokus kembali ke burger |
| 3. Sidebar Admin 1280×800 | TERBUKTI | scrollHeight 800 = clientHeight 800; Profil saya bawah 788 ≤ 800 |
| 4. Skip-link | TERBUKTI | Tab 1 = Lewati ke konten; Enter → `#main-content`, outline style `none` |
| 5. Overflow 320px | TERBUKTI (untuk `/` dan `/dashboard`) | scrollWidth − clientWidth = 0 di kedua halaman |

## Hal yang belum selesai / batas bukti

- Commit di server produksi tidak dibaca dari server; identitas deploy `3f11c40` berasal dari brief dan cocok dengan HEAD lokal.
- Akun `imm-prod` adalah akun Admin produksi di vault, bukan akun QA berlabel QA (lihat tabel akun). Cek-silang QA untuk fokus sidebar ada di butir 1; butir 2, 3, 5-dashboard hanya diuji pada akun Admin tersebut.
- Butir 5 hanya mencakup `/` dan `/dashboard`, bukan seluruh halaman dashboard.
- Kontras butir 1 dihitung untuk kedua ujung gradien terukur; nilai tengah hanya perkiraan hitung, bukan pindaian piksel per piksel.
