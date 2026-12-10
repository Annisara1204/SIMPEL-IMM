# Review 07 — Kegiatan, Peserta, Pengguna, Komisariat, Pengajuan, Seleksi, Impor, Profil, Pengingat

- Tanggal: 10 Desember 2026
- Produksi: `b2d6522` di `http://43.173.33.195:8080/` (repo lokal `ff6e250`, beda dari `b2d6522` hanya dokumen; tidak ada diff kode `app/`, `components/`, `lib/`)
- Sifat uji: baca-saja. Hanya login dan membuka `<details>`. Tidak ada klik Kirim/Simpan/Hapus/Terbitkan/Setujui, tidak ada unggah berkas, tidak ada perubahan data.
- Akun prod QA yang berhasil masuk: Observer A, Instruktur (MoT), Bidang Kader (dari `.env.qa-test`, kunci `QA_QA_PROD_*`). Akun Admin dan Komisariat di berkas yang sama adalah akun proyek DEV: dicoba sekali ke produksi, tetap di `/login` (`admin-login-gagal-1280.png`, `komisariat-login-gagal-1280.png`).
- Hasil hitung: 39 PNG di folder ini. Nama mengikuti `<peran>-<route>-<vp>.png`; akhiran `-guard` berarti URL langsung ditolak lalu dialihkan ke `/dashboard` (isi screenshot adalah dashboard sesudah alih). Akhiran `-formopen`/`-editopen` adalah varian sesudah ringkasan `<details>` dibuka.

## Ringkasan temuan

| ID | Route | Tingkat | Inti |
|---|---|---|---|
| 07-F1 | Impor Tes | P2 | Baris tak cocok yang dipilih manual tidak pernah bisa disimpan (`canSave` selalu false) |
| 07-F2 | Peserta, Pengajuan | P3 | Peringatan kemungkinan duplikat tidak ada di form; hanya catatan kaki di Peserta |
| 07-F3 | Profil | P3 | Akun Observer/Kader berlabel "Permanen · Instruktur tetap" |
| 07-F4 | Peserta | P3 | Tabel peserta meluap ke kanan di 1280px tanpa petunjuk geser; kolom Tahun/Jabatan/Aksi di luar layar |

Tidak ada P1 di cakupan ini. Tidak ada regresi dari daftar BC (form lipat 5 Des, `ConfirmFormAction` 4A, teks profil pemilik, `reset()` wizard) pada bagian yang browsernya bisa diuji. Bagian Admin/Komisariat yang tidak bisa diuji di browser dinilai dari kode dan ditandai apa adanya.

## Temuan

### 07-F1 (P2) — Impor Tes: baris tak cocok tidak bisa disertakan lewat pilihan manual

Reproduksi (dari kode, karena unggah dilarang dan tidak ada akun Admin QA prod):

1. `matchImportedRows` memberi `candidates` hanya untuk peserta yang nama + Komisariatnya sama persis dengan baris berkas (`app/dashboard/impor-tes/actions.ts:199-203`). Baris tak cocok mendapat `candidates: []`.
2. Tabel tinjau menampilkan semua peserta sebagai pilihan manual untuk baris tak cocok (`components/import-review-table.tsx:97-102`, opsi "Tidak cocok otomatis — pilih manual" di baris 87-91).
3. `chooseParticipant` hanya menulis `participantId` (`app/dashboard/impor-tes/import-wizard.tsx:196-222`).
4. `canSave` mensyaratkan setiap baris yang disertakan punya `participantId` yang ada di `row.candidates` (`import-wizard.tsx:73-81`). Untuk baris tak cocok `candidates` kosong, jadi syaratnya tidak pernah terpenuhi.

Akibatnya tombol "Simpan hasil yang sudah ditinjau" tetap nonaktif (`import-review-table.tsx:190-203`) selama baris tak cocok tercentang "Sertakan", walaupun Admin sudah memilih peserta secara manual. Satu-satunya jalan adalah menghilangkan centang baris itu, yang berarti nilai baris tak cocok tidak bisa diimpor sama sekali lewat jalur manual yang UI tawarkan.

Ini bukan kebocoran data: arah salahnya aman (baris tak cocok tidak tersimpan diam-diam sebelum ditinjau). Yang rusak adalah jalur manual yang dijanjikan UI.

Diuji browser: tidak. Impor hanya untuk Admin (`app/dashboard/impor-tes/page.tsx:31`), guard terverifikasi dari Observer/Kader (keduanya dialihkan ke dashboard, lihat `observer-impor-tes-guard-1280.png`, `kader-impor-tes-guard-1280.png`).

### 07-F2 (P3) — Peserta & Pengajuan: tidak ada peringatan duplikat di form

BLUEPRINT meminta peringatan kemungkinan duplikat saat nama lengkap + komisariat sama pada satu kegiatan (`BLUEPRINT.md:146`, konteks formulir pengajuan Komisariat).

Kondisi kode dan produksi:

- Peserta: form tambah (`app/dashboard/peserta/page.tsx:125-213`) dan tabel tidak menampilkan peringatan apa pun untuk nama yang sudah ada. Satu-satunya teks terkait ada di catatan kaki sesudah tabel: "Nama yang sama tidak otomatis ditolak" (`page.tsx:378-382`). `app/dashboard/kegiatan/actions.ts` (`addParticipantImpl:223-295`) juga tidak memeriksa duplikat.
- Pengajuan: form tambah peserta di `components/submission-card.tsx:103-153` tidak punya peringatan duplikat; pencarian kata "duplikat" di `app/dashboard/pengajuan/` dan komponen itu 0 hasil.
- Bukti browser: form tambah peserta dibuka di produksi (`observer-peserta-formopen-1280.png`); teks halaman yang termuat hanya catatan kaki di atas. Tidak ada baris nama yang sama persis di data FEB yang teramati, jadi ini temuan ketiadaan di UI+kode, bukan contoh duplikat yang masuk data.

Dampaknya kecil: duplikat tetap bisa dibuat, tidak ada penolakan diam-diam. Yang hilang adalah peringatan yang diminta keputusan produk.

### 07-F3 (P3) — Profil: label jenis akun salah untuk peran non-Instruktur

Halaman Profil berlaku untuk semua akun masuk, tetapi baris meta selalu menulis "Permanen · instruktur tetap" untuk akun yang bukan `temporary`, tanpa memeriksa role (`app/dashboard/profil/page.tsx:192-199`).

Bukti produksi: akun Observer QA dan Kader QA sama-sama melihat label itu di bawah form (`observer-profil-1280.png`, `kader-profil-1280.png`, terlihat jelas di tangkapan Kader: "Jenis akun: Permanen · Instruktur tetap" padahal akun itu Bidang Kader). Semua field pribadi juga wajib diisi untuk semua role (`profil/page.tsx:100-185`), padahal daftar ini dirancang untuk profil Instruktur. Isinya tidak berbahaya, tetapi labelnya menyesatkan untuk bukan-Instruktur.

### 07-F4 (P3) — Peserta: tabel meluap ke kanan di 1280px tanpa petunjuk geser

Pada 1280x800 sebagai Observer, tabel peserta selebar 1230px di dalam pembungkus yang lebih sempit; kolom Tahun, Jabatan, dan Aksi (Edit/Hapus) berada di luar pandangan sampai tabel digeser manual (`observer-peserta-1280.png`, header terpotong pada "JURUSAN/P…"). Petunjuk "Geser tabel →" hanya muncul di lebar sempit (terlihat di `observer-peserta-390.png`, tidak ada di teks halaman 1280).

Ukuran terukur: `scrollWidth` tabel 1230 > `clientWidth` pembungkusnya di 1280px. Di 390px perilaku sama tetapi ada petunjuk geser, jadi dinilai bisa dipakai. Baris ini soal keterlihatan kolom Aksi di desktop, bukan soal responsif umum (cakupan subagent 09).

## CLEAN berbukti (per route)

### Kegiatan — sebagian CLEAN (Observer di browser, Admin di kode)

- Browser Observer A (`observer-kegiatan-1280.png`, `observer-kegiatan-390.png`): hanya kegiatan yang ditugaskan tampil (1 kegiatan FEB, 35 peserta). Tidak ada tombol arsip, tidak ada form tambah. Form "Ubah informasi kegiatan" tertutup secara default (`details` 1, terbuka 0) dan sesudah dibuka tidak memuat field nama kegiatan (`observer-kegiatan-editopen-1280.png`) — sesuai catatan privasi di kaki halaman.
- Bahasa arsip benar di kode dan di catatan kaki yang tampil di browser: mengarsipkan hanya menyembunyikan, peserta/rubrik/hasil tetap tersimpan dan bisa dipulihkan Admin Sistem (`app/dashboard/kegiatan/page.tsx:335-340`). Aksi arsip/pulih memakai `ConfirmFormAction` dengan pesan yang menyebut nama kegiatan (`page.tsx:237-252`); tidak ada kata "hapus permanen" untuk kegiatan.
- Form Tambah kegiatan adalah `<details>` tertutup berlabel "+ Tambah kegiatan baru", hanya untuk Admin, terbuka otomatis hanya saat status `invalid`/`failed` (`page.tsx:131-139`).
- Guard: hanya `admin_system`/`observer` yang boleh masuk, selain itu dialihkan (`page.tsx:52-53`). Terverifikasi: Instruktur dan Kader dialihkan (`instruktur-kegiatan-guard-1280.png`, `kader-kegiatan-guard-1280.png`).
- Tinggi halaman Observer @1280: `documentElement.scrollHeight` 800px (muat satu layar; main 413px), form edit tertutup. Angka ini konteks satu kegiatan, bukan target.

### Peserta — CLEAN kecuali 07-F2 dan 07-F4

- Browser Observer A (`observer-peserta-1280.png`, `observer-peserta-390.png`): form "+ Tambah peserta ke …" tertutup secara default (36 `<details>` di halaman, 0 terbuka: 1 form tambah + 35 Edit). Sesudah dibuka, fieldnya sesuai kode: nama, NIM opsional, kelompok, Komisariat (dropdown ID resmi, bukan teks bebas), jurusan, tahun angkatan, jabatan opsional, foto opsional maks 5MB (`observer-peserta-formopen-1280.png`; `page.tsx:125-213`).
- Kolom tabel: Foto, Nama lengkap, NIM, Kelompok, Komisariat, Jurusan/program studi, Tahun, Jabatan, Aksi (`page.tsx:217-228`). Foto kosong tampil sebagai "Belum ada". Pesan kosong per kegiatan ada (`page.tsx:370-374`), dan peringatan tidak ada Komisariat aktif ada (`page.tsx:119-124`).
- Hapus peserta permanen memakai `ConfirmFormAction` dengan pesan "secara permanen… tidak dapat dibatalkan" (`page.tsx:345-362`). Tidak diklik dalam uji ini.
- Guard hanya Admin/Observer (`page.tsx:59-60`); Instruktur dan Kader dialihkan (screenshot guard). Catatan kode: halaman tidak menyaring kegiatan per penugasan secara eksplisit (`page.tsx:61-68`); di produksi Observer hanya melihat FEB yang ditugaskan, jadi pembatasan barisnya bekerja lewat basis data. Aksi tulis tetap memeriksa penugasan (`actions.ts:259-266`).
- Tinggi halaman Observer @1280: `scrollHeight` 2.617px dengan semua form tertutup (main 2.553px); form tambah dibuka naik menjadi 2.916px. @390px: 2.684px.

### Pengguna — BELUM di browser (Admin), kode sesuai rancangan

- Guard kode: bukan `admin_system` dialihkan (`app/dashboard/pengguna/page.tsx:50`). Terverifikasi dari sisi penolakan: Observer dan Kader yang membuka URL langsung berakhir di `/dashboard` (`observer-pengguna-guard-1280.png`, `kader-pengguna-guard-1280.png`).
- Kode: daftar role memuat Admin Sistem, Bidang Kader, Observer, Instruktur, Komisariat, Peserta, plus pilihan "Tanpa akses" (`page.tsx:13-20`, `247-262`). Role akun yang sedang masuk dikunci ("Role akun aktif dikunci", `page.tsx:242-246`). Kolom tautan Komisariat hanya muncul untuk role Komisariat (`page.tsx:191-239`). Subrole Instruktur tidak ditetapkan di sini; halaman ini sendiri mengarahkan penugasan subrole per kegiatan ke pengelolaan lain (`page.tsx:80-83`, di luar cakupan 07).
- Bagian "Permintaan akun Instruktur" ada dengan status Setujui/Tolak/Selesai dibuat dan pesan kosong "Belum ada permintaan akun." (`page.tsx:271-326`).
- Bukan temuan: form ubah role dan ubah status permintaan adalah form biasa tanpa dialog konfirmasi. Keduanya tidak masuk daftar aksi berat 4A di BC tugas ini dan bisa diubah kembali oleh Admin.

### Komisariat — BELUM di browser (Admin), kode sesuai rancangan

- Guard kode hanya Admin (`app/dashboard/komisariat/page.tsx:47`); penolakan terverifikasi dari Observer/Kader (screenshot guard).
- Kode: daftar menampilkan status Aktif/Nonaktif (`page.tsx:106-114`); aksi nonaktif hanya mengubah flag, entri tetap tersimpan untuk riwayat (`page.tsx:62-64`, pesan status `deactivated` di `page.tsx:17`). Form tambah dan ubah nama ada; nama unik dijaga di aksi (di luar teks halaman, tidak diuji tulis).
- Bukan temuan: tombol "Nonaktifkan" adalah form biasa tanpa konfirmasi. Tindakan ini bisa dibalik (tombol berubah menjadi "Aktifkan") dan tidak masuk daftar 4A.

### Pengajuan — BELUM di browser (Komisariat), kode sesuai rancangan

- Guard kode hanya role Komisariat (`app/dashboard/pengajuan/page.tsx:33`); akun Komisariat tanpa tautan Komisariat mendapat pemberitahuan khusus, bukan halaman kosong (`page.tsx:34-45`). Penolakan terverifikasi dari Observer/Kader (screenshot guard 1280 dan 390 untuk Observer).
- Kode: daftar pengajuan disaring `commissariat_id` milik akun (`page.tsx:62-68`), jadi hanya milik Komisariatnya (termasuk akun lain yang ditautkan ke Komisariat sama, `page.tsx:192-195`). Satu pengajuan aktif per kegiatan dijaga lewat `availableEvents` (`page.tsx:98-105`). Nonaktif: form buat draf disembunyikan dan peringatan tampil (`page.tsx:127-132`).
- Terkunci sesudah ditinjau: `editable` hanya untuk status `draft` (`page.tsx:170-173`); kartu menyembunyikan form tambah/unggah saat tidak editable dan menampilkan catatan terkunci saat `under_review` (`components/submission-card.tsx:66-155`, `324-329`). Batal hanya untuk draft/submitted (`page.tsx:173`).
- Kirim pengajuan memakai `ConfirmFormAction` (`submission-card.tsx:283-297`), tombol nonaktif sampai Surat Mandat dan minimal satu peserta ada (`submission-card.tsx:291-304`). Batalkan dan hapus dari draf juga memakai Confirm (`submission-card.tsx:254-267`, `307-323`). Tidak ada yang diklik dalam uji ini.
- Hasil administrasi yang sudah terbit tampil ke Komisariat dengan alasan publik saja (`submission-card.tsx:330-356`); catatan internal tidak dirender di cabang ini.

### Seleksi Komisariat — halaman CLEAN di browser (antrean kosong), isi dinilai dari kode

- Browser Observer A (`observer-seleksi-komisariat-1280.png`, `-390.png`): halaman tampil dengan pesan kosong "Belum ada pengajuan yang menunggu atau memiliki hasil." Tidak ada pengajuan prod yang bisa dibuka Observer QA, jadi form keputusan, tombol kunci, dan tombol terbit tidak teramati langsung.
- Kode guard: hanya Observer/Admin (`app/dashboard/seleksi-komisariat/page.tsx:40-41`); Instruktur dan Kader dialihkan (screenshot guard).
- Kunci pengajuan: "Mulai tinjauan dan kunci pengajuan" memakai `ConfirmFormAction` yang isinya menyebut daftar terkunci (`page.tsx:150-169`). Server juga memeriksa penugasan sebelum RPC (`actions.ts:50-62`).
- Terbit hasil administrasi: `ConfirmFormAction`, tombol disabled sampai semua peserta punya keputusan, teks sisa keputusan ditampilkan (`page.tsx:258-282`). Pesan dialog menyebut jumlah keputusan dan bahwa hasil terbit tidak bisa diedit kembali.
- Alasan tidak lolos: label field menyatakan wajib bila tidak lolos (`page.tsx:217-219`); textarea sendiri tidak memakai atribut `required`, tetapi server menolak status `fail` dengan alasan kurang dari 3 karakter (`actions.ts:74-75`) dan alasan hanya disimpan untuk `fail` (`actions.ts:104`). Jadi tidak ada lubang data; kekurangannya hanya validasi muncul sesudah kirim, bukan temuan terpisah.
- Catatan internal: hanya dirender di form saat `under_review`; ringkasan sesudah keputusan hanya menampilkan status dan alasan publik (`page.tsx:238-248`). Kalimat halaman juga menyatakan catatan internal hanya untuk peninjau (`page.tsx:95-98`).

### Impor Tes — CLEAN di kode kecuali 07-F1; BELUM di browser (Admin)

- Guard kode hanya Admin (`app/dashboard/impor-tes/page.tsx:31`); penolakan terverifikasi dari Observer/Kader.
- `reset()` membersihkan lembar, baris tinjau, peserta, hasil lama, pilihan nilai dipakai, nama berkas, pesan, dan status selesai (`import-wizard.tsx:83-93`), dan dipanggil di awal `handleFile` setiap berkas baru dibaca (`import-wizard.tsx:95-96`). Temuan lama D tidak regresi di kode `b2d6522` (file sama).
- Baris tak cocok tidak langsung disimpan: pencocokan hanya menghasilkan kandidat; penyimpanan hanya lewat tombol tinjau yang aktif bila semua baris yang disertakan sudah punya peserta sah dan pilihan "nilai dipakai" lengkap (`import-wizard.tsx:63-81`; `import-review-table.tsx:190-203`). Kelompok "Cocok otomatis" tertutup dan "Perlu pilih manual" terbuka (`import-review-table.tsx:43-54`), yang sejalan dengan maksud meninjau yang rawan dulu. Baris 0 kandidat mendapat peringatan kandidat ganda hanya untuk yang >1 kandidat (`import-review-table.tsx:104-109`); untuk 0 kandidat teks dropdownnya sendiri yang memberi tahu.
- Nilai lama dipertahankan sebagai pilihan eksplisit (radio pertahankan nilai saat ini vs gunakan baris baru), semua baris impor tetap riwayat (`import-review-table.tsx:128-189`). Riwayat impor di halaman menampilkan kolom "Dipakai" (`impor-tes/page.tsx:77-119`).
- Nama materi/OK tidak relevan di route ini; yang relevan hanya nama+komisariat peserta, sesuai `actions.ts:199-203`.

### Profil — CLEAN untuk kepemilikan data, kecuali 07-F3

- Browser Observer, Instruktur, Kader (`observer-profil-1280.png`, `instruktur-profil-1280.png`, `kader-profil-1280.png`, `observer-profil-390.png`): masing-masing hanya melihat datanya sendiri. Akun QA yang belum mengisi profil pribadi tampil dengan field kosong, bukan data orang lain.
- Kode memang mengambil profil pribadi dengan syarat `user_id` = akun masuk (`app/dashboard/profil/page.tsx:40-46`). Teks halaman berbunyi "Rincian data pribadi hanya dapat dilihat dan diubah oleh Anda sendiri" (`page.tsx:66-70`). Frasa lama "bisa dilihat Admin Sistem" tidak ditemukan di file ini (grep 0) dan tidak ada di tangkapan layar mana pun. Temuan lama F tidak regresi.
- Pesan status invalid/foto/gagal ada (`page.tsx:76-88`). Username dan jenis akun tampil sebagai meta baca-saja (`page.tsx:186-200`); soal label jenis akun lihat 07-F3.

### Profil Peserta (route Instruktur) — CLEAN

- Browser Instruktur MoT (`instruktur-profil-peserta-1280.png`, `-390.png`): pemilih kegiatan hanya memuat kegiatan yang ditugaskan (di prod hanya FEB), daftar 35 peserta tampil sebagai kartu, foto kosong tertulis "Foto belum tersedia".
- Kode: guard hanya Instruktur (`app/dashboard/profil-peserta/page.tsx:29`), kegiatan disaring dari `instructor_event_assignments` milik akun (`page.tsx:31-50`), pilihan di luar daftar jatuh ke kegiatan pertama miliknya sendiri, bukan kegiatan lain (`page.tsx:51-52`). Pesan kosong untuk belum ada penugasan dan belum ada peserta ada (`page.tsx:88-91`, `138-141`).
- Observer dan Kader yang membuka URL langsung dialihkan ke dashboard (screenshot guard). Halaman ini juga memuat hasil penilaian peserta sesudah kartu profil (`page.tsx:187-189`); isi hasil itu cakupan subagent dashboard/penilaian, di sini hanya dicatat kehadirannya.

### Profil Instruktur — CLEAN

- Browser dari Observer, Instruktur, dan Kader (`observer-profil-instruktur-1280.png`, `instruktur-profil-instruktur-1280.png`, `kader-profil-instruktur-1280.png`) menampilkan hal yang sama: hanya nama lengkap dan foto/inisial (di prod: "Instruktur HKI" dan "QA Prod Instruktur MoT"). Tidak ada tempat/tanggal lahir, jenis kelamin, nomor handphone, atau alamat.
- Kode mengambil hanya `full_name` dan `photo_path` lewat RPC identitas publik (`app/dashboard/profil-instruktur/page.tsx:25-44`), guard mensyaratkan akun punya role (`page.tsx:23`), dan catatan kaki menyatakan batas itu (`page.tsx:82-86`).
- Tinggi halaman @1280 muat satu layar (800px) untuk 2 entri prod.

### Pengaturan Pengingat — BELUM di browser (Admin), kode sesuai BC

- Route ini hanya permukaan pengaturan, bukan dashboard pengingat. Guard kode hanya Admin (`app/dashboard/pengaturan-pengingat/page.tsx:46`); penolakan terverifikasi dari Observer/Kader (screenshot guard).
- Kode: tabel aturan menampilkan kode, judul, halaman, status (`page.tsx:82-106`). Form edit per aturan tertutup dalam `<details>` (`page.tsx:109-111`). Hapus aturan memakai `ConfirmFormAction` dengan pesan berisi judul aturan (`page.tsx:176-185`). Form tambah aturan selalu terbuka di bagian bawah (`page.tsx:190-240`); tidak ada tuntutan BC untuk melipatnya.

## BELUM TERUJI (per route/role + alasan)

| Route | Peran | Alasan |
|---|---|---|
| Pengguna | Admin (isi halaman) | Tidak ada akun Admin QA produksi. Kredensial Admin di `.env.qa-test` milik proyek DEV, tetap di `/login` di produksi. Isi dinilai dari kode. |
| Komisariat | Admin (isi halaman) | Sama seperti di atas. Yang teruji hanya penolakan dari Observer/Kader. |
| Pengajuan | Komisariat (isi halaman) | Tidak ada akun Komisariat QA produksi (percobaan login kredensial DEV tetap di `/login`). Isi dinilai dari kode. |
| Seleksi Komisariat | Observer/Admin (isi antrean) | Halaman tampil, tetapi antrean prod untuk Observer QA kosong, jadi form keputusan, dialog kunci, dan dialog terbit tidak teramati di browser. Dinilai dari kode. |
| Impor Tes | Admin (wizard) | Tidak ada akun Admin QA produksi, dan instruksi melarang unggah berkas. Langkah wizard dan reset dinilai dari `import-wizard.tsx`/`import-review-table.tsx`. |
| Pengaturan Pengingat | Admin (isi halaman) | Tidak ada akun Admin QA produksi. Dinilai dari kode. |
| Kegiatan, Peserta | Admin (form tambah, arsip, hapus peserta) | Tidak ada akun Admin QA produksi. Sisi Observer teruji; sisi Admin dan dialog Confirm dinilai dari kode. Dialog konfirmasi tidak diklik sesuai aturan baca-saja, jadi isi dialognya sendiri tidak teramati di browser untuk semua route. |
| Profil Peserta | Instruktur selain MoT QA | Hanya satu akun Instruktur QA prod yang tersedia; subrole lain tidak teruji. |
| Profil | Admin/Komisariat sebagai pemilik | Tidak ada akun QA prod untuk peran itu; kepemilikan data teruji dari Observer/Instruktur/Kader. |

## Catatan metode

- Semua screenshot route yang diakses diambil di 1280x800. Ukuran 390x844 diambil untuk Kegiatan, Peserta, Pengajuan (guard), Seleksi, Impor (guard), Profil, dan Profil Peserta.
- `scrollHeight` yang dikutip adalah `documentElement.scrollHeight` pada viewport 1280x800; untuk Peserta juga dicatat `main.scrollHeight` karena shell memakai kontainer dalam.
- Tangkapan `-guard` (19 berkas) memperlihatkan dashboard sesudah pengalihan, bukan halaman tujuan. Mereka adalah bukti penolakan URL langsung untuk peran itu.
- Sesi browser `review07-*` ditutup sesudah pengambilan gambar. Tidak ada berkas kode aplikasi yang diubah; satu-satunya artefak baru adalah folder laporan ini.
