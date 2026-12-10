# Review 03 — Penilaian & Kerangka DAD oleh Admin (2026-12-10)

Lingkup: `/dashboard/penilaian` dan `/dashboard/kerangka` saja. Klik masuk dari Observasi/Evaluasi tidak dinilai di sini (subagent 02/04).

Keadaan yang diuji:

- Produksi `http://43.173.33.195:8080/` versi `b2d6522`, baca-saja. Tidak ada Simpan/Kirim/Finalisasi/Terbitkan/Hapus/Setujui yang ditekan. Tidak ada data diubah.
- Lokal `http://127.0.0.1:3100/` (Next dev server + Supabase lokal `imm-local`, keduanya hidup saat review). Kode lokal untuk path lingkup ini identik dengan `b2d6522`: `git diff --stat b2d6522..HEAD -- app/dashboard/penilaian app/dashboard/kerangka components/rubric-version-card.tsx components/competency-material-mapping.tsx components/rubric-preview.tsx lib/material-label.ts app/styles` kosong. HEAD repo saat review `ff6e250`, bedanya hanya dokumen.
- Akun: hanya akun QA sintetik. Produksi memakai QA Observer A, QA Instruktur, QA Bidang Kader dari `.env.qa-test`. Lokal memakai QA Admin Lokal simulasi. Akun Admin produksi asli tidak dipakai.

Cara ukur: `agent-browser` sesi khusus per peran, viewport 1280×800 dan 390×844, klik link sungguhan untuk wizard, tinggi halaman = `documentElement.scrollHeight` sesudah isi tampil (bukan shell "Memuat…"). Overflow = `scrollWidth − innerWidth` pada lebar 320/360/390/428.

Catatan metode lokal: form login lokal tidak terhidrasi di browser sesi ini (server dev Turbopack; tombol tampil-sandi tidak merespons >120 detik, submit jatuh ke GET). Kata sandi QA Admin lokal terverifikasi benar lewat Auth API lokal (HTTP 200), lalu sesi browser lokal dibangun dari token itu lewat cookie. Ini keterbatasan cara ukur lokal, bukan temuan produk: login produksi normal. Halaman lokal yang dinilai adalah render server yang sama dengan kode produksi.

## Ukur baru vs baseline

Baseline di brief (tidak disalin, hanya pembanding): Penilaian lokal 1.640px @1280 dan 2.082px @390 (HANDOVER sesi revamp UI/UX 10 Des, lokal, draf simulasi). Kerangka dulu 10.174px/32 tabel (4 Des) lalu details tertutup.

| Halaman & keadaan | Baseline brief | Ukur baru review ini | Sumber data ukur baru |
|---|---|---|---|
| Penilaian Admin, kartu rubrik (1280×800) | 1.640px lokal | **1.640px** | Lokal: 1 kegiatan simulasi, 1 materi "AIK Simulasi", jenis Observasi ruang-1-materi, draf v1 kosong (0 aspek, 0 indikator), penugasan Observer 0 / Instruktur 1 |
| Penilaian Admin, kartu rubrik (390×844) | 2.082px lokal | **2.082px** | Sama seperti baris atas |
| Penilaian baca-saja Bidang Kader, kartu rubrik (1280 / 390) | tidak ada (Admin lokal) | **2.241px / 2.739px** | Produksi: kegiatan HKI, materi AIK, Observasi, Versi 1 Aktif (5 aspek, 15 indikator, tinggi kartu 1.166px @1280), tanpa kotak penugasan dan tanpa form |
| Kerangka DAD (1280×800) | 10.174px / 32 tabel (4 Des) | **10.347px**, tabel nyata 1 | Produksi dan lokal sama persis (data master sama: 6 aspek, 27 indikator, 14 konteks) |
| Kerangka DAD (390×844) | tidak ada di brief | **15.705px** | Produksi dan lokal sama persis |

Penjelasan selisih sumber data:

- Angka lokal Admin identik dengan baseline karena keadaan halamannya sama persis (seed simulasi lokal yang sama strukturnya: 1 kegiatan, 1 materi, 1 draf kosong, panel tertutup). Ini hasil ukur ulang sesi ini, bukan salinan: klik wizard dijalankan lagi dan tinggi berubah-ubah per lebar (lihat tabel overflow).
- Angka Kader produksi bukan pembanding baseline Admin. Peran Kader tidak melihat kotak penugasan (`canManageRubric=false`, `app/dashboard/penilaian/page.tsx:193,463,544`) dan kartunya versi aktif berisi 15 indikator, jadi lebih tinggi dari draf kosong lokal. Keduanya sah untuk keadaan masing-masing; jangan dibaca sebagai naik/turun.
- Kerangka produksi dan lokal identik di semua lebar karena data master DAD yang sama dan kode identik. Klaim lama "32 tabel" tidak terulang sebagai tabel nyata: yang terhitung di DOM adalah 31 (produksi) / 32 (lokal) elemen `<table>`, dan 30–31 di antaranya adalah `<table hidden><tbody></tbody></table>` kosong langsung di bawah `<body>`; itu artefak lingkungan browser (jumlahnya berubah antar sesi), tidak ada di kode aplikasi. Tabel nyata hanya 1: matriks pemetaan (`components/competency-material-mapping.tsx:164-220`).

Tinggi per keadaan (klik sungguhan):

| Keadaan | @1280 | @390 |
|---|---|---|
| Penilaian lokal Admin — daftar kegiatan | 800px | tidak diukur terpisah |
| Penilaian lokal Admin — sesudah pilih kegiatan | 1.122px | — |
| Penilaian lokal Admin — sesudah pilih Pelatihan (daftar 1 materi) | 1.303px | — |
| Penilaian lokal Admin — kartu draf (akhir wizard) | **1.640px** | **2.082px** |
| Penilaian lokal Admin — kartu draf + pemilih Kerangka + 2 kotak penugasan dibuka semua | 3.186px | — |
| Penilaian produksi Kader — daftar kegiatan | 800px | — |
| Penilaian produksi Kader — sesudah pilih kegiatan HKI | 1.018px | — |
| Penilaian produksi Kader — daftar 8 materi Pelatihan | 1.534px | — |
| Penilaian produksi Kader — kartu Versi 1 Aktif AIK/Observasi (akhir wizard) | **2.241px** | **2.739px** |
| URL Penilaian sebagai Instruktur produksi | redirect ke `/dashboard` (tinggi dashboard tujuan 1.948px) | redirect ke `/dashboard` (2.937px) |
| Kerangka (semua peran yang boleh) | **10.347px** | **15.705px** |

Rincian tinggi Kerangka @1280 (produksi): header 89px, notice 97px, Aspek kompetensi 322px, Materi dan aktivitas penilaian 1.173px, Matriks 986px, Bank rubrik indikator 7.284px. Bank rubrik adalah 70% halaman.

Klik dalam halaman sampai kartu rubrik:

- Lokal Admin: **4 klik** — kegiatan → tahap Pelatihan → materi → jenis. Terbukti dengan klik sungguhan sesi ini.
- Produksi Kader: **4 klik** — kegiatan → tahap Pelatihan → materi → jenis.
- Membuka pemilih Kerangka: +1 klik pada ringkasan (lokal terbukti). Membuka masing-masing kotak penugasan Observer/Instruktur: +1 klik per kotak (lokal terbukti). Panel yang tidak dibuka tidak menambah klik.

Overflow horizontal (akhir wizard Penilaian, dan Kerangka):

| Lebar | Penilaian lokal Admin | Penilaian produksi Kader | Kerangka |
|---|---|---|---|
| 320 | 0 (scrollH 2.213) | 0 (3.005) | 0 (17.582) |
| 360 | 0 (2.183) | 0 (2.778) | 0 (16.248) |
| 390 | 0 (2.082) | 0 (2.739) | 0 (15.705) |
| 428 | 0 (2.015) | 0 (2.722) | 0 (15.333) |

## Keadaan details, nama materi, status (bukti kode + runtime)

Details default tertutup — semua terverifikasi runtime `open=false` di hari review, dan kode tanpa atribut `open`:

- Kotak penugasan Observer & Instruktur: `app/dashboard/penilaian/page.tsx:464` dan `:545`. Runtime lokal: summary berlabel jumlah ("Observer yang ditugaskan (0)", "Penugasan Instruktur per kegiatan (1)").
- Pemilih Kerangka DAD di draf: `app/dashboard/penilaian/framework-rubric-picker.tsx:77-78`. Runtime lokal: tertutup; dibuka sekali → 6 fieldset aspek, 33 checkbox indikator, tombol "Terapkan pilihan Kerangka DAD".
- Panel salin rubrik ke materi lain: `app/dashboard/penilaian/page.tsx:1053-1054`. Kode tertutup; runtime tidak terjangkau di keadaan yang bisa diakses (lihat Belum Teruji).
- Kartu konteks Kerangka: `components/competency-material-mapping.tsx:67`. Runtime: 14 kartu semua tertutup.
- Anchor skor per indikator Kerangka: `components/rubric-preview.tsx:49-50`. Runtime: 27 kartu semua tertutup.

Nama materi:

- Yang tampil adalah `rubric_materials.name`: produksi "AIK", "Teknik Persidangan", "Ansos & Manajamen Aksi" dst; lokal "AIK Simulasi". Pencarian teks `session:<uuid>` dan posisional `Materi <angka>` pada halaman terukur: 0 kemunculan di keduanya.
- Kode master hanya keterangan kecil sesudah nama di permukaan admin: Kerangka menampilkan nama kuat + kode `.competency-context-code` 11px muted (`components/competency-material-mapping.tsx:71-76`, `app/styles/views.css:2578-2584`). Dropdown konteks Penilaian lokal berisi "Keislaman · KEISLAMAN" (nama · kode, `app/dashboard/penilaian/page.tsx:777`, `:858`).
- Resolver label ada di `lib/material-label.ts:32-71` (bersihkan awalan versi/posisional/`session:`, fallback "Nama materi belum tercatat"). Halaman Penilaian/Kerangka sendiri membaca nama per kegiatan langsung dari kolom `name` (`page.tsx:732,895`).

Status versi jujur:

- Lokal: "Versi 1 · Draf" dengan badge "Resmi" (badge resmi/percobaan terpisah dari status, `components/rubric-version-card.tsx:89-109`).
- Produksi Kader: "Versi 1 · Aktif", badge "Resmi", tanpa form ubah apa pun.
- Kerangka: badge `v1 · trial · PERCOBAAN` + notice "Kerangka uji, bukan standar resmi" + total bobot aspek 100,00% (`app/dashboard/kerangka/page.tsx:231-249`).

Tabel Kerangka dalam wadah: `.competency-matrix-scroll` `overflow:auto` (`app/styles/views.css:2667-2672`), `role=region`, `aria-label`, `tabIndex=0` (`components/competency-material-mapping.tsx:164-169`). Runtime: lebar-dalam 1.971px vs wadah 902px @1280 dan 332px @390 — bisa digulir mendatar di dalam wadah, halaman tidak meluber.

## Temuan

P1: tidak ada.

### P2-1 Kerangka: Bank rubrik masih dinding 7.284px dari 27 kartu terbuka isi

Reproduksi: buka `/dashboard/kerangka` sebagai Observer QA produksi @1280×800 → `scrollHeight` 10.347px; seksi "Bank rubrik indikator" 7.284px (27 kartu, rata-rata ~249px per kartu). Anchor skor memang tertutup per kartu, tetapi deskripsi + daftar aspek/tujuan per kartu tetap tampil semua. Di 390×844 halaman jadi 15.705px.

Kode: `components/rubric-preview.tsx:18-76` — yang dilipat hanya blok anchor (`:49`), badan kartu selalu tampil. `app/dashboard/kerangka/page.tsx:281-296` merender ke-27 kartu sekaligus tanpa indeks/jump per indikator.

Dampak: mencari satu indikator di Kerangka tetap menuntut gulir sangat panjang. Ini keadaan sekarang yang terukur, bukan klaim lama 4 Des: sesudah details tertutup pun Bank rubrik mendominasi halaman.

### P2-2 "Arsipkan versi" aktif tanpa dialog konfirmasi dan tanpa jalan pulih di kartu

Kode: `components/rubric-version-card.tsx:111-129` — form biasa `action={archiveRubricVersion}`, tombol langsung submit. Bandingkan halaman yang sama memakai `ConfirmFormAction` untuk cabut penugasan dan arsip/pulih materi (`app/dashboard/penilaian/page.tsx:476,559,789`).

Setelah versi terarsip, kartu versi tidak punya tombol pulihkan: cabang tampil hanya untuk aktif (arsipkan, `:111`) dan draf (ubah/aktifkan, `:448-488`). Versi arsip hanya bisa diganti dengan membuat dan mengaktifkan versi baru.

Dampak: satu klik tidak sengaja pada versi aktif langsung menutup rubrik aktif materi itu tanpa kesempatan batal, dan UI kartu tidak menawarkan pulihkan. Data lama tidak terhapus (teks kecil di tombol menyebut nilai/riwayat tetap tersimpan), karena itu P2, bukan P1.

Bukti runtime: belum teruji — butuh Admin dengan versi aktif; lokal hanya punya draf kosong, produksi tidak punya Admin QA. Temuan ini bukti kode (file:baris di atas), bukan regresi teramati.

### P3-1 Tombol "Aktifkan versi" terblokir memakai `disabled`, bukan pola BlockedActionButton

Kode: `components/rubric-version-card.tsx:477-485` — `<button disabled={!valid}>`. Pola kanonis ada di `components/blocked-action-button.tsx:17-72` (tetap bisa difokus, `aria-disabled`, klik menampilkan alasan) dan keputusan 29 Nov meminta pola itu.

Runtime lokal (draf kosong): tombol `disabled=true`, `aria-disabled=null`, teksnya sendiri menjadi alasan ("Lengkapi aspek dan bobot hingga masing-masing 100%"). Alasan terbaca tanpa klik, jadi dampak kecil; kekurangan persis pada fokus/klik-penjelasannya. Pola `disabled` asli yang sama juga ada pada tombol Tugaskan (`app/dashboard/penilaian/page.tsx:533`, `:626`), tetapi di sana teks placeholder select sudah menjelaskan ("Semua Observer sudah ditugaskan").

### P3-2 Hapus/lepas/salin pada draf hanya dijaga details, tanpa dialog konfirmasi

Kode: hapus aspek dari draf `components/rubric-version-card.tsx:198-210`; lepas pemetaan `:360-379`; hapus indikator `:380-397`; salin rubrik ke banyak materi `app/dashboard/penilaian/page.tsx:1063-1145` (submit biasa, membuat draf di semua materi tercentang). Semuanya berada di dalam `<details>` tertutup, jadi kejadiannya tidak secepat P2-2, dan sasarannya draf. Tetap dicatat karena brief meminta aksi berat memakai `ConfirmFormAction`/`ConfirmSubmitButton`.

### P3-3 Status versi kerangka tampil mentah "trial" (Inggris) di badge

Kode: `app/dashboard/kerangka/page.tsx:231-234` menyisipkan `{frameworkVersion.status}` apa adanya. Runtime di kedua screenshot Kerangka: `v1 · trial · PERCOBAAN`. Kata status lain di produk sudah Indonesia (Draf/Aktif/Diarsipkan), jadi badge ini tidak konsisten sendiri (ada "PERCOBAAN" sesudahnya). Kosmetik.

### Catatan data produksi (bukan cacat kode): 8/8 materi HKI "Belum terhubung ke konteks DAD"

Runtime produksi sebagai Kader, daftar materi Pelatihan HKI: kedelapan materi menampilkan teks fallback itu (`app/dashboard/penilaian/page.tsx:737-742`). Teksnya jujur. Artinya pemetaan materi-per-kegiatan ke konteks master belum diisi untuk kegiatan ini; bila Admin membuka pemilih Kerangka untuk materi kegiatan ini, saran aspek/indikator jatuh ke pemetaan semua indikator master (`page.tsx:365-371`). Ini temuan permukaan/data untuk pemilik data, bukan bug tampilan.

## CLEAN berbukti

- Wizard Penilaian 4 klik dalam halaman sampai kartu rubrik, di lokal Admin dan produksi Kader (klik sungguhan, bukan hitungan kode).
- Semua panel besar tertutup default dan hanya +1 klik bila dipakai: 2 kotak penugasan, pemilih Kerangka, 14 kartu konteks Kerangka, 27 anchor Kerangka. Tinggi summary ketiga panel Penilaian/Kerangka 44px (`app/styles/views.css:1060-1072`).
- Nama materi = `rubric_materials.name` di semua keadaan terukur; `session:<uuid>` 0, `Materi <angka>` posisional 0; kode master hanya keterangan kecil sesudah nama.
- Status Draf/Aktif/Diarsipkan tampil pada judul kartu versi; badge Resmi/Percobaan terpisah; Kerangka menyatakan terus terang status trial dan total bobot 100,00%.
- Tabel matriks Kerangka bisa digulir dalam wadahnya sendiri di 1280 dan 390; tidak ada overflow horizontal halaman pada 320/360/390/428 di semua keadaan terukur (Penilaian Admin lokal, Penilaian Kader produksi, Kerangka, tujuan redirect Instruktur).
- Batas akses jujur: sebagai Instruktur QA produksi, URL Penilaian mengarahkan ke `/dashboard`; menu Instruktur memang tidak punya "Pengaturan Penilaian" dan menu Kerangka DAD ada — judul/menu tidak menyesatkan. Sebagai Kader, Penilaian tampil baca-saja dengan notice eksplisit dan 0 form di kartu versi.
- Jenis penilaian ruang-1-materi tampil apa adanya: lokal jenis Observasi membawa badge "Materi ini saja" dan panel salin rubrik disembunyikan untuk jenis seperti itu (`app/dashboard/penilaian/page.tsx:916-920`, `:1041-1044`), sesuai keputusan 10 Des.

## BELUM TERUJI + alasan

- Penilaian sebagai Admin di produksi: tidak ada akun Admin QA produksi (vault `imm-prod` adalah Admin asli; tidak dipakai sesuai brief). Tinggi 2.241px Kader bukan tinggi Admin produksi — tampilan Admin menambah kotak penugasan, form materi/konteks, dan aksi kartu. Lokal Admin adalah bukti pengganti, dengan data lokal yang berbeda.
- Dialog konfirmasi runtime (`ConfirmFormAction`): cabut penugasan, cabut tugas, arsip/pulih materi. Tidak diklik karena baca-saja; bukti hanya kode. Di lokal dialognya juga butuh hidrasi JS yang tidak terjadi di server dev sesi ini.
- Panel salin rubrik runtime: tersembunyi di lokal (jenis ruang-1-materi) dan tidak terlihat sebagai Kader. Hanya bukti kode: details tertutup tanpa `open` (`page.tsx:1053`).
- Aksi tulis apa pun pada Penilaian/Kerangka (Terapkan pemilih, Aktifkan, Arsipkan, Tambah aspek/indikator/materi/jenis, Simpan konteks): dilarang brief (baca-saja) dan tidak dijalankan di lokal juga.
- Kartu versi draf berisi aspek/indikator sebagai Admin: lokal drafnya kosong (0 aspek), produksi yang bisa diakses hanya kartu aktif baca-saja Kader. Kepadatan form edit per aspek (`rubric-version-card.tsx:165-447`) belum terukur runtime.
- Tahap Screening dan Rencana Tindak Lanjut pada Penilaian: daftar tahap terlihat, tetapi klik lanjutan hanya dijalankan untuk Pelatihan.
- Kegiatan produksi kedua (FEB) pada Penilaian: terlihat di daftar, tidak diklik sampai kartu.

## Screenshot (folder ini)

| Berkas | Isi |
|---|---|
| `admin-penilaian-1280.png` / `admin-penilaian-390.png` | Lokal Admin, kartu draf "Versi 1 · Draf", kotak penugasan tertutup |
| `admin-penilaian-picker-open-1280.png` | Lokal Admin, pemilih Kerangka terbuka (6 aspek, checkbox indikator) |
| `admin-kerangka-1280.png` / `admin-kerangka-390.png` | Lokal Admin, Kerangka DAD |
| `kader-penilaian-1280.png` / `kader-penilaian-390.png` | Produksi Kader, Penilaian baca-saja, materi AIK |
| `observer-kerangka-1280.png` / `observer-kerangka-390.png` | Produksi Observer, Kerangka DAD |
| `instruktur-penilaian-1280.png` / `instruktur-penilaian-390.png` | Produksi Instruktur membuka URL Penilaian → diarahkan ke Dashboard (bukti batas akses) |

Blokir ukur utama: tidak ada untuk lokal dan Kerangka produksi. Satu-satunya yang tidak terukur adalah Penilaian Admin produksi (di atas), karena akun Admin QA produksi tidak tersedia.
