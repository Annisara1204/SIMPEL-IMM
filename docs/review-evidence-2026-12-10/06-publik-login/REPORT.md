# Review 06 — Portal publik, login, pendaftaran, dan tepi publik dashboard

Tanggal: 10 Desember 2026. Produksi: `http://43.173.33.195:8080/` (b2d6522).
Metode: agent-browser Chrome tanpa login, sesi khusus `review06-b04644f9bb38`, DPR 1.
Kode lokal untuk `app/`, `components/`, `lib/`, `app/styles/` identik dengan b2d6522
(`git diff b2d6522..HEAD` pada jalur itu kosong; HEAD lokal ff6e250 hanya dokumen di depan).

Hasil: **P1 = 0, P2 = 0, P3 = 5.** Tidak ada kebocoran data individu di halaman publik.
Tidak tampilnya agregat publik konsisten dengan ambang 10, bukan temuan.

## Temuan

### 06-P3-01 — Placeholder login bertabrakan dan terpotong pada lebar 320 px

- Bukti: `publik-login-320x700.png`. Placeholder kata sandi "Masukkan kata sandi"
  tertutup tombol "Tampilkan". Placeholder email terpotong menjadi
  "nama@email.com atau use".
- Sebab: tombol versi kata sandi diposisikan absolut di dalam bidang
  (`app/styles/views.css:3284-3287` padding kanan 104 px,
  `views.css:3289-3303` tombol absolut), dipakai oleh `app/login/page.tsx:70-94`.
  Pada 320 px lebar isi kartu tinggal sekitar 212 px, ruang teks placeholder
  sekitar 108 px.
- Dampak: hanya teks petunjuk awal. Label kolom tetap terbaca, fungsi form tidak
  berubah. Pada 360 px ke atas placeholder utuh (`publik-login-360x740.png`).
- Perbaikan yang disarankan: persingkat placeholder pada layar sempit, atau
  beri ruang tombol lebih kecil. Keputusan ukuran di tangan pemilik.

### 06-P3-02 — Target sentuh tombol "Tampilkan" kata sandi hanya 28 px tingginya

- Bukti ukur `getBoundingClientRect`: "Tampilkan" 80x28 px, "Sembunyikan"
  100x28 px di semua lebar (`publik-login-zoom200-640x400.png`, log ukur sesi).
  Penyebab di `app/styles/views.css:3289-3303` (`height: auto; padding: 6px 10px`),
  dipakai `app/login/page.tsx:81-93`.
- Ukuran ini masih di atas minimum WCAG 2.5.8 (24 px), tapi di bawah pedoman
  sentuh umum 44 px. Sebagai catatan kedua, tombol "Login pengguna" di portal
  publik terukur 159x40 px pada semua lebar, juga di bawah 44 px.
- Tombol kirim utama bersih: "Masuk" dan "Kirim permintaan" 44 px tingginya di
  semua lebar. Rincian di tabel target sentuh bawah.

### 06-P3-03 — Halaman login dan daftar tidak punya skip-link

- Portal publik punya skip-link yang bekerja: fokus Tab pertama jatuh ke
  "Lewati ke konten" (`publik-root-skiplink-1280x800.png`; kode
  `components/app-shell.tsx:167-169`, target `#main-content` dengan `tabIndex={-1}`
  di `app-shell.tsx:298-300`).
- Login tidak punya: elemen utama `app/login/page.tsx:44` adalah
  `<main className="login-page">` tanpa id dan tanpa tautan lewati. Daftar sama,
  `app/daftar/page.tsx:11`.
- Dampak kecil. Urutan Tab pertama langsung ke tautan kembali lalu bidang form,
  isi halaman memang form itu sendiri. Tetap tidak konsisten dengan portal publik.
- Perbaikan yang disarankan: tambah skip-link yang sama di kedua halaman, atau
  biarkan bila pemilik menilai form tunggal tidak membutuhkannya.

### 06-P3-04 — Teks keterangan publik berukuran 9 px

- Terukur lewat `getComputedStyle`: `.data-caption` ("data belum tersedia") dan
  `.privacy-note` sama-sama 9 px, warna `#6f5a64`.
- Kode: `app/page.tsx:105` dan `app/page.tsx:115-118`, gaya di
  `app/styles/views.css:169-173` dan `views.css:204-207`.
- Terlihat kecil pada `publik-root-1280x800.png` dan `publik-root-320x700.png`.
  Teks "data belum tersedia" juga memakai huruf kecil tidak konsisten dengan
  kalimat lain di halaman. Kontrasnya lolos (6,32:1 di atas panel putih), jadi
  persoalannya ukuran huruf, bukan warna.
- Perbaikan yang disarankan: naikkan ke ukuran teks keterangan lain (12-13 px)
  dan samakan huruf kapital.

### 06-P3-05 — Portal publik berlabel "Dashboard"

Acuan breadcrumb dan menu sidebar di `/` sama-sama berbunyi "Dashboard":
  topbar "Publik / Dashboard" pada semua screenshot `publik-root-*.png`,
  item menu "Dashboard" menaut ke `/` sendiri.
- Kode: `lib/navigation.ts:144` (`"/"` → "Dashboard"), dirender AppShell yang
  dipakai `app/page.tsx:65`; item menu publik di `components/app-shell.tsx:45`.
- Dampak rendah. Tombol "Login pengguna" jelas terpisah, tidak ada data yang
  tersirat bisa dibuka publik. Label ini berasal dari penyatuan nama modul
  revamp 10 Desember, jadi catat sebagai pilihan nama yang bisa membingungkan
  pengunjung baru, bukan kesalahan fungsi.

## Bukti bersih (CLEAN)

### Portal publik `/` — agregat dan privasi

- Teks halaman terukur penuh lewat DOM pada tiap lebar. Isinya hanya:
  judul, paragraf "Ringkasan kegiatan tanpa nama peserta", tautan
  "Login pengguna →" ke `/login`, panel "Ringkasan peserta" berisi
  "data belum tersedia", panel batasan tampilan, dan footer.
- Tidak ada nama peserta, skor individu, atau catatan privat. Tautan yang ada
  hanya `#main-content`, `/`, dan `/login`. Tidak ada menu peran lain yang bocor.
- Tidak tampilnya agregat konsisten dengan ambang. Kode
  `app/page.tsx:37-38` mengembalikan null bila `groups` bukan array;
  `app/page.tsx:24-33` hanya memanggil RPC `get_public_event_aggregate` untuk
  event dari `NEXT_PUBLIC_PUBLIC_AGGREGATE_EVENT_ID`. Cabang tampil
  (`app/page.tsx:81-102`) hanya menampilkan total peserta dan kelompok
  (kunci, jumlah, rata-rata), tanpa identitas. Keadaan produksi ini sama dengan
  catatan ambang di `docs/STATUS-PRODUKSI-SATU-VERSI.md` §4.
- Tautan balik publik ke login jelas: "Login pengguna →" di kanan atas desktop,
  dan sebagai tombol kedua di mobile (`publik-root-390x844.png`).

### Login `/login`

- Label jelas: "Email atau username" dan "Kata sandi" (`app/login/page.tsx:60-80`).
  Bidang username tanpa `@` dipetakan server-side di klien ke domain internal
  (`app/login/page.tsx:22-28`), dan placeholder menjelaskan dua bentuknya.
- Tautan kembali ke publik ada di atas kartu: "← Kembali ke informasi publik"
  (`app/login/page.tsx:45-47`). Tautan ke `/daftar` berlabel "mengajukan akun
  permanen" (`app/login/page.tsx:103-109`), bukan kesan daftar mandiri.
- Form kosong: klik "Masuk" tanpa isi ditolak validasi asli browser
  (`required` di `app/login/page.tsx:66,78`), URL tetap `/login`, tidak ada
  pesan error palsu. Bukti `publik-login-empty-submit-1280x800.png`.
- Tombol tampil/sembunyi kata sandi bekerja tanpa mengetik: tipe bidang berubah
  `password` → `text`, label dan `aria-pressed` ikut berubah
  (`app/login/page.tsx:81-93`).
- Pesan sesi berakhir tampil benar pada `/login?reason=session`
  (`publik-login-session-expired-1280x800.png`, komponen
  `components/session-expired-notice.tsx:8-12`).

### Pendaftaran `/daftar` — form permintaan akun

- Alur dijelaskan di halaman, tiga kalimat di `app/daftar/page.tsx:21-24`:
  kirim nama dan email untuk diajukan, Admin Sistem membuat akun dan menetapkan
  peran, belum ada kata sandi yang dibuat di halaman ini. Tidak ada kesan akun
  langsung aktif.
- Pesan sukses berbunyi "Permintaan diterima. Admin Sistem akan memproses
  akun Anda." (`publik-daftar-status-permintaan-1280x800.png`;
  `app/daftar/page.tsx:25-29`). Pesan error data berbunyi "Isi nama dan email
  yang valid." (`publik-daftar-error-data-1280x800.png`;
  `app/daftar/page.tsx:30-36`). Keduanya dirender lewat parameter URL, tanpa
  mengirim data apa pun dalam uji ini.
- Form kosong ditolak validasi asli browser, URL tetap `/daftar`.
- Catatan perbantuan ada di kaki form (`app/daftar/page.tsx:61-64`):
  "Instruktur perbantuan dibuat oleh Admin menggunakan username dan kata sandi."
- Tautan kembali "← Kembali ke login" jelas (`app/daftar/page.tsx:12-14`).
- Kode pendukung: aksi server `app/daftar/actions.ts:20-24` hanya menyisipkan
  baris ke `account_requests` lalu mengalihkan ke status permintaan. Tidak ada
  pembuatan akun atau kata sandi di halaman ini.

### Tepi publik dashboard — `/dashboard` tanpa login

- Membuka `/dashboard` berakhir di `/login`. URL akhir terukur
  `http://43.173.33.195:8080/login`, screenshot
  `publik-dashboard-redirect-1280x800.png` sama dengan halaman login biasa,
  tanpa isi dashboard.
- Kode penjaga ada di `app/dashboard/page.tsx:59,65` (belum login →
  `sessionLoginUrl()`, galat sesi → `/login?reason=session`).

### Overflow horizontal — semua bersih

Ukuran = `scrollWidth - clientWidth` pada documentElement dan body, keduanya 0.
Diukur lewat `eval` pada halaman yang sama dengan screenshotnya.

| Rute | 1280x800 | 390x844 | 320x700 | 360x740 | 428x850 |
|---|---|---|---|---|---|
| `/` | 0 | 0 | 0 | 0 | 0 |
| `/login` | 0 | 0 | 0 | 0 | 0 |
| `/daftar` | 0 | 0 | 0 | 0 | 0 |

Zoom 200% pada login: viewport CSS 640x400 (setara 200% dari lebar 1280),
overflow tetap 0, `publik-login-zoom200-640x400.png`. Tinggi isi 641 px terhadap
viewport 400 px, jadi perlu gulir vertikal. Itu wajar untuk zoom 200%, tidak ada
potongan horizontal.

### Target sentuh tombol kirim (tinggi terukur)

| Tombol | 1280 | 390 | 320 | 360 | 428 |
|---|---|---|---|---|---|
| "Masuk" (`/login`) | 370x44 | 280x44 | 210x44 | 250x44 | 318x44 |
| "Kirim permintaan" (`/daftar`) | 370x44 | 280x44 | 210x44 | 250x44 | 318x44 |

Satuan px panjang x tinggi. Tombol buka menu mobile 44x44 dan tombol tutup menu
44x44 pada lebar mobile.

### Kontras teks utama

Metode: warna foreground/background diambil dari `getComputedStyle` di browser
produksi, lalu dihitung dengan rumus luminansi relatif WCAG 2.x memakai skrip
Python pada sesi ini. Token sumber di `app/styles/tokens.css:6-7,32-38`.

| Pasangan teks | Rasio |
|---|---|
| Judul `#301c24` di kartu putih | 15,94:1 |
| Judul `#301c24` di kanvas `#f3eff1` | 13,99:1 |
| Teks isi `#302a2d` di putih | 14,05:1 |
| Keterangan `#6f5a64` di putih | 6,32:1 |
| Keterangan `#6f5a64` di kanvas | 5,55:1 |
| Eyebrow/tautan `#8b1e3f` di putih | 8,92:1 |
| Teks tombol "Masuk" putih di `#8b1e3f` | 8,92:1 |
| Tautan kembali `#64142d` di kanvas | 10,97:1 |
| Label sidebar `#e8b7c6` di `#8b1e3f` | 5,10:1 |
| Label sidebar `#e8b7c6` di `#64142d` | 7,16:1 |
| Teks error `#9b1c35` di `#fff1f2` | 7,32:1 |
| Placeholder email `#757575` di putih | 4,61:1 |

Semua pasangan teks utama di atas 4,5:1. Warna brand terukur maroon `#8b1e3f` /
`#64142d`, sesuai keputusan.

### Console dan error halaman

Perintah `console` dan `errors` pada agent-browser kosong pada semua rute dan
semua lebar, termasuk setelah redirect dashboard dan pada uji form kosong.

## Belum teruji

1. **Login dengan kata sandi salah secara langsung.** Tidak ada kredensial akun
   QA yang tersedia untuk subagent ini, jadi tidak ada tebakan atau percobaan
   masuk. Jalur kodenya diperiksa: kegagalan `signInWithPassword` menampilkan
   pesan umum "Email atau kata sandi tidak cocok, atau akun belum aktif." dengan
   `role="alert"` (`app/login/page.tsx:33-38,96-100`). Pesan itu tidak membedakan
   sebab galat selain konfigurasi belum siap. Tampilan pesannya saat galat nyata
   belum teruji di browser.
2. **Kirim form `/daftar` sungguhan.** Tidak dikirim karena akan menulis baris
   permintaan akun ke produksi. Yang teruji: tampilan halaman, validasi kosong,
   dan render pesan status/error dari parameter URL.
3. **Login berhasil dan isi dashboard dengan sesi.** Di luar lingkup tanpa login.
   Yang teruji hanya sisi belum login: `/dashboard` berakhir di `/login`.
4. **Cabang agregat tampil saat ambang tercapai.** Produksi berada di bawah
   ambang sehingga cabang tampilan (`app/page.tsx:81-102`) hanya diperiksa dari
   kode, bukan dari data langsung.
5. **Kilasan isi saat redirect.** Screenshot redirect diambil setelah halaman
   tujuan selesai dimuat. Isi sesaat sebelum pengalihan tidak ditangkap.
6. **Pembaca layar penuh.** Tidak ada NVDA/VoiceOver pada mesin ini. Yang teruji
   hanya urutan fokus Tab di portal publik (skip-link bekerja) dan nama aksesibel
   dari snapshot pohon aksesibilitas.

## Inventaris screenshot

Semua berkas di folder ini, pola `publik-<rute>-<lebar>.png`:

- `publik-root-1280x800.png`, `publik-root-390x844.png`, `publik-root-320x700.png`,
  `publik-root-360x740.png`, `publik-root-428x850.png`, `publik-root-skiplink-1280x800.png`
- `publik-login-1280x800.png`, `publik-login-390x844.png`, `publik-login-320x700.png`,
  `publik-login-360x740.png`, `publik-login-428x850.png`,
  `publik-login-zoom200-640x400.png`, `publik-login-empty-submit-1280x800.png`,
  `publik-login-session-expired-1280x800.png`
- `publik-daftar-1280x800.png`, `publik-daftar-390x844.png`, `publik-daftar-320x700.png`,
  `publik-daftar-360x740.png`, `publik-daftar-428x850.png`,
  `publik-daftar-status-permintaan-1280x800.png`, `publik-daftar-error-data-1280x800.png`
- `publik-dashboard-redirect-1280x800.png`

Tidak ada kode yang diubah dalam review ini.
