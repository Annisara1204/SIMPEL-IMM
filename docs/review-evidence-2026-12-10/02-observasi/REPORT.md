# Review 02 — Observasi Observer/Instruktur (produksi, 10 Desember 2026)

Ruang lingkup: tugas Observasi di `/dashboard/observasi` untuk Observer dan
Instruktur. Produksi `http://43.173.33.195:8080/` versi `b2d6522`. Baca-saja:
tidak ada skor diketik, tidak ada Kirim/Simpan yang ditekan. Yang dibuka
hanya pemilih kegiatan/tahap/materi/jenis dan kartu peserta pertama.

Akun: QA Prod Observer A dan QA Prod Instruktur (MoT) dari `.env.qa-test`.
Konteks data sama dengan baseline HANDOVER: kegiatan `DAD PK IMM FEB 2026`
(35 peserta), tahap `2. Pelatihan`, materi `Ke-IMM-an`, jenis `Observasi`
(rubrik aktif). Kartu pertama yang dibuka: Fadilla Marta Kusuma. Metrik
ke-IMM-an memuat 3 indikator. Semua angka tinggi adalah `scrollHeight`
`documentElement` setelah halaman selesai dimuat (banner selesai, ±2 detik).

## Pengukuran baru vs baseline HANDOVER

Baseline acuan (`HANDOVER.md` sesi `b2d6522`): 1280 px tertutup 2.871 /
terbuka 4.278; 390 px tertutup 3.102 / terbuka 5.280; klik 5 sampai grid
+ 1 membuka kartu; summary 44 px.

| Peran | Viewport | Tertutup baru (baseline) | Terbuka baru (baseline) | Selisih |
|---|---|---|---|---|
| Observer | 1280×800 | 2.854 (2.871) | 4.300 (4.278) | −17 / +22 |
| Instruktur | 1280×800 | 2.831 (2.871) | 4.278 (4.278) | −40 / 0 |
| Observer | 390×844 | 3.124 (3.102) | 5.302 (5.280) | +22 / +22 |
| Instruktur | 390×844 | 3.102 (3.102) | 5.280 (5.280) | 0 / 0 |

Viewport tambahan (tanpa baseline, hanya overflow dan tinggi):

| Peran | 320 | 360 | 428 |
|---|---|---|---|
| Observer tertutup / terbuka | 3.685 / 6.065 | 3.258 / 5.520 | 3.072 / 5.179 |
| Instruktur tertutup / terbuka | 3.663 / 6.042 | 3.236 / 5.498 | 3.072 / 5.179 |

Klik nyata (dihitung dari Dashboard, klik pointer agent-browser):

- 1280, Observer dan Instruktur: sidebar Observasi (1) → kegiatan (2) →
  tahap (3) → materi (4) → jenis (5) sampai grid tampil, lalu +1 membuka
  kartu pertama. Sama dengan baseline. Tidak ada regresi `b2d6522`.
- 390, Observer: +1 ketukan "Buka menu" karena sidebar mobile tertutup,
  jadi 6 ketukan sampai grid + 1 membuka kartu (7 dari dashboard).
  Definisi lama HANDOVER menghitung dari sidebar yang terlihat, jadi
  angka 5 + 1 tetap berlaku menurut definisi itu. Selisih ini perilaku
  shell mobile, bukan perubahan halaman Observasi.

Penjelasan selisih tinggi: data, kegiatan, materi, jenis, dan peserta
sama persis, jadi sumber selisih bukan data. Instruktur cocok persis
baseline di 3 dari 4 titik. Observer konsisten +22/+23 px terhadap
Instruktur pada 1280 dan 390 (bukan di 428, di sana sama persis), dan
baseline 1280 tertutup 2.871 tidak tereproduksi sesi mana pun
(2.831/2.854). Dugaan: keadaan banner kesiapan (alert "Memuat…" sempat
tampil di awal sesi Observer) berbeda antar sesi dan antara sesi ini
dengan sesi baseline. Selisih terbesar 40 px (1,4 persen). Tidak ada
bukti regresi `b2d6522`; angka baseline 1280 tertutup sebaiknya diukur
ulang dengan keadaan banner dicatat.

Overflow horizontal: `scrollWidth == clientWidth` di semua viewport
(320/360/390/428/1280) untuk kedua peran, tertutup dan terbuka. Tidak
ada luapan halaman. Satu-satunya peluber internal di 320 adalah
`.breadcrumb` topbar (scrollWidth 137 vs clientWidth 125) yang memang
dipotong ellipsis, terlihat di `observer-observasi-320.png`. Span
`.sr-only` memang melaporkan scrollWidth besar; itu elemen tersembunyi
pembaca layar, bukan luapan visual.

## Temuan

### P1 — 0 temuan

Tidak ada temuan yang menghalangi tugas mengisi observasi. Jalur klik,
nama materi, status, dan petunjuk N/O semua berfungsi di produksi.

### P2-01 — Target sentuh utama di bawah 44 px

- Peran/subrole: Observer dan semua Instruktur. Semua viewport.
- Langkah: buka Observasi sampai grid; ukur tinggi summary kartu peserta,
  select skor, dan summary di dalam kartu terbuka.
- Hasil ukur aktual: summary kartu peserta 36 px di 1280/390/428
  (46 px di 320/360 hanya karena nama membungkus dua baris); select
  "Penilaian Anda" 38 px; summary "Lihat anchor perilaku 1–5",
  "Penilaian observer lain (1)", dan "Catatan privat tiap penulis (0)"
  masing-masing 29 px.
- Penyebab di kode: `app/styles/views.css:1271` (`.observation-participant
  summary` hanya `padding: 6px 0`, tanpa `min-height`),
  `app/styles/views.css:1397` (`min-height: 38px` untuk select/textarea
  sel observasi), `app/styles/views.css:2241` (summary panduan dan
  catatan tanpa `min-height`). Tombol pilihan konflik juga hanya 34 px
  (`app/styles/views.css:2297`), dari kode, belum terpicu live.
- Kontras: pola 44 px memang hanya dipasang pada tiga summary panel lain
  (`app/styles/views.css:1060`, `min-height: 44px` di baris 1065). Jadi
  klaim HANDOVER "summary 44 px" berlaku untuk panel Penilaian/Evaluasi/
  Kerangka, bukan kartu peserta Observasi.
- Dampak: target utama tugas (membuka kartu, memilih skor) lebih kecil
  dari target 44 px yang ditetapkan sesi sebelumnya, dan ukurannya
  berubah-ubah mengikuti panjang nama peserta di layar sempit.
- Bukti: `observer-observasi-1280.png`, `observer-observasi-390-terbuka.png`.

### P3-01 — Teks keterangan status dan ringkasan hanya 10 px

- Peran: Observer dan Instruktur. Kartu peserta terbuka.
- Bukti: teks "0 dinilai · 0 N/O · 3 belum dinilai" pada `.score-summary
  small` (`app/styles/views.css:1477`, `font-size: 10px`) dan status
  simpan per sel `.assessment-save-status` (`app/styles/views.css:2259`,
  10 px). Terlihat kecil pada screenshot 390 tetapi masih terbaca.
- Dampak: kecil. Status simpan per sel adalah satu-satunya penanda
  autosave yang terlihat per indikator selain teks yang diumumkan ke
  pembaca layar.

## DIPERIKSA-BERSIH (terbukti di produksi)

- Nama materi asli: pemilih materi menampilkan `Ke-IMM-an`, `AIK`,
  `Islamic Technopreneur`, `Character Building`, `IMM`, dan nama panjang
  lengkap; header grid menampilkan "2. Pelatihan · Ke-IMM-an · Observasi".
  Sumbernya `rubric_materials.name` (`app/dashboard/observasi/page.tsx:418`,
  `:460`, `:519`). Pencarian teks DOM: `session:<uuid>` 0, "Materi 1" 0.
  Nama materi tidak memakai `lib/material-label.ts` di halaman ini karena
  nama dibaca langsung dari kolom `name`; hasilnya tetap nama asli.
- Ruang lingkup jenis per materi: pemilih jenis untuk materi AIK hanya
  menampilkan "Observasi Rubrik aktif"; "Setoran Hafalan" tidak tampil
  (jenis itu khusus Peribadahan). Penyaring di
  `app/dashboard/observasi/page.tsx:166`.
- Label status Indonesia: 35/35 kartu berlabel "Draf · dapat diedit";
  teks "Status belum dikenal" 0 kemunculan
  (`lib/submission-status.ts:17` hanya muncul bila status tak dikenal).
  Badge header "Penilaian individu · belum difinalisasi" dan
  "Realtime tersambung" benar.
- Petunjuk N/O: opsi select tertulis "N/O · Tidak teramati" di samping
  1–5 (`app/dashboard/observasi/assessment-rating-cell.tsx:329`);
  catatan kaki halaman menulis "N/O = Tidak teramati dan bukan skor 0"
  (`app/dashboard/observasi/page.tsx:666`).
- Tidak ada 0% atau skor nol palsu: pencarian `0,0%`/`0.0%` di teks
  halaman 0 hasil. Kartu tanpa penilaian menulis jujur "Belum ada
  penilaian yang dapat ditampilkan" dan hitungan
  "0 dinilai · 0 N/O · 3 belum dinilai"
  (`components/observation-participant-card.tsx:110`). Skor pratinjau
  memakai satu desimal (`components/observation-participant-card.tsx:113`,
  `toFixed(1)`) dan tidak ditampilkan bila belum ada skor.
- Klik: 5 sampai grid + 1 membuka kartu di 1280 untuk kedua peran,
  sama dengan baseline; tidak ada regresi `b2d6522` pada jalur masuk
  (sidebar satu klik ke Observasi dari dashboard, judul dan breadcrumb
  sama-sama "Observasi").
- Keadaan kosong: tahap Screening pada kegiatan FEB menampilkan pesan
  jujur "Belum ada jenis penilaian untuk pilihan ini. Minta Super Admin
  menambah jenis dan mengaktifkan rubriknya." tanpa daftar kosong bisu.
- Keadaan loading: saat navigasi masuk, alert "Memuat…" tampil lalu
  berganti isi lengkap; tidak ada halaman kosong menetap.
- Realtime: badge berubah menjadi "Realtime tersambung" setelah
  terhubung (`app/dashboard/observasi/assessment-realtime.tsx:96`).
  Panel "Penilaian observer lain (1)" tampil pada ketiga indikator
  kartu pertama, terpisah dari nilai sendiri.
- Autosave/aria-live: wilayah `role="status"` `aria-live="polite"`
  ada di DOM (`components/autosave-status-region.tsx:11`) dan teksnya
  terisi pengumuman ("Pembaruan nilai: Realtime tersambung"); status
  per sel juga `role="status"` (`assessment-rating-cell.tsx:378`) dan
  saat idle tertulis "Belum ada perubahan".
- Offline sebagian: setelah mode offline dinyalakan lewat browser,
  wilayah live mengumumkan "Catatan penilaian: Offline · perubahan
  disimpan di perangkat ini" dari editor catatan
  (`app/dashboard/observasi/observer-notes.tsx:138`). Pengguna
  pembaca layar diberi tahu tanpa membaca kode.
- Overflow: bersih di semua lebar, lihat tabel di atas. Tidak ada
  tabel di halaman ini; luapan internal hanya ellipsis breadcrumb 320.

## BELUM TERUJI

- Konflik autosave secara live: memicu konflik berarti menulis skor,
  dan autosave menulis dalam ±0,7 detik setelah ketik pertama,
  jadi sengaja tidak dilakukan di produksi. Kode yang bertanggung
  jawab: deteksi dan panel konflik sel
  (`assessment-rating-cell.tsx:183`, `:425`) dan catatan
  (`observer-notes.tsx:165`, `:328`). Tampilannya tidak terverifikasi
  secara visual sesi ini.
- Kehilangan fokus saat autosave pending: tidak diketik, jadi tidak
  teramati live. Dari kode, textarea bukti dan catatan hanya
  `readOnly={pending}` (`assessment-rating-cell.tsx:352`,
  `observer-notes.tsx:306`) dan select skor tidak di-disable saat
  pending (`assessment-rating-cell.tsx:327` hanya `readOnly || locked ||
  !!conflict`). `readOnly` tidak mengambil fokus, jadi dari kode tidak
  ada kehilangan fokus karena pending. Tetap perlu uji ketik di data
  simulasi untuk membuktikan.
- Keadaan error (`DataUnavailable` bila query gagal,
  `app/dashboard/observasi/page.tsx:286`): tidak dipicu; mematikannya
  berarti mengganggu layanan produksi.
- Kartu terkunci setelah penilai mengirim: akun QA belum mengirim
  penilaian materi ini (semua kartu "Draf"), jadi kunci live
  (`components/observation-participant-card.tsx:211`,
  teks "Terkunci setelah dikirim" di `observer-notes.tsx:312`)
  belum terlihat.
- Subrole Instruktur selain MoT (IoT, Vice IoT, Vice MoT, Master/Vice
  Observer) di produksi: akun QA produksi yang tersedia hanya MoT,
  jadi jalur bersama Instruktur terverifikasi lewat MoT; perbedaan
  khusus subrole belum teruji di Observasi.
- Mengetik skor/bukti/catatan dan tombol "Kirim penilaian peserta ini":
  sengaja tidak dilakukan sesuai batas tugas baca-saja.

## DUGAAN (tidak tereproduksi / belum pasti)

- Selisih tinggi baseline 1280 tertutup (2.871) vs ukur baru
  (2.831/2.854). Diduga keadaan banner kesiapan saat baseline diukur
  berbeda. Pengulangan ukur dengan keadaan banner dicatat diperlukan
  untuk memastikan; bukan bukti regresi kode `b2d6522` karena
  `b2d6522` hanya menyusun ulang sidebar.
- Badge Realtime tetap tertulis "Realtime tersambung" sesaat setelah
  mode offline dinyalakan (diamati 4 detik), sementara pengumuman
  offline dari editor catatan sudah masuk wilayah live. Kode hanya
  mengubah badge saat callback langganan melaporkan error/timeout
  (`assessment-realtime.tsx:98`), yang bisa lebih lambat dari 4 detik.
  Belum cukup bukti untuk menyebut badge salah.
- Sesi Observer QA berakhir satu kali di tengah review
  (dialihkan ke `/login?reason=session` saat reload) lalu login ulang
  berhasil dan tidak terulang. Penyebab tidak diketahui dari
  pengamatan ini; dicatat agar tidak hilang, bukan temuan terkonfirmasi.

## Berkas bukti

20 PNG berpola `<peran>-observasi-<viewport>[-terbuka].png` di folder
ini: `observer-` dan `instruktur-` × 1280/390/320/360/428, masing-masing
tertutup dan 1 kartu pertama terbuka.
