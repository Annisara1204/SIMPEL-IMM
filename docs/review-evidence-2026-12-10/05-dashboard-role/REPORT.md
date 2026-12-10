# Review 05 — Dashboard per peran (bukti 2026-12-10)

Lingkup: `BLUEPRINT.md:220-230` "Umpan balik tampilan dashboard per role" saja. Komponen yang dibaca: `components/phase7-dashboard-home.tsx`, `app/dashboard/page.tsx` (guard dan pemilihan data), `components/instructor-duty-dashboard.tsx`, `components/simulated-panels.tsx`, `lib/phase7-home.ts`, `lib/instructor-roles.ts`, `lib/navigation.ts`, `app/page.tsx` untuk publik.

Produksi: `http://43.173.33.195:8080/` versi `b2d6522`. Kode lokal HEAD `ff6e250` tidak mengubah `app/`, `components/`, atau `lib/` sejak `b2d6522` (6 berkas dokumen saja), jadi nomor baris lokal sama dengan produksi.

Metode: screenshot browser produksi tanpa klik tulis apa pun. Checklist Instruktur hanya dibaca dari DOM dan kode, tidak pernah dicentang. Tidak ada isian, simpan, terbit, atau ekspor yang diklik.

## Akun yang teruji dan yang belum

Teruji di browser produksi (akun QA produksi dari `.env.qa-test` bagian prod):

- Publik tanpa login: `/`, dan `/dashboard` yang mengarah ke `/login`.
- Observer: `qa-prod-observer-a@imm-observer.invalid`.
- Instruktur: `qa-prod-instruktur@imm-observer.invalid` (MoT).
- Bidang Kader: `qa-prod-kader@imm-observer.invalid`.

Belum teruji di browser produksi, hanya diperiksa dari kode:

- Instruktur Vice MoT, IoT, Vice IoT, Master Observer, Vice Observer. Tidak ada akun QA produksi untuk kelima subrole ini. Akun IoT di `.env.qa-test` berlabel proyek DEV (`qa-auto-*@qa.imm-observer.invalid`), bukan akun produksi, jadi tidak dipakai untuk klaim tampilan produksi.
- Admin Sistem. Akun produksi yang tercatat di dokumen memakai kata sandi yang tidak ada di `.env.qa-test`; akun QA admin di berkas itu adalah akun DEV.
- Komisariat. Akun komisariat di `.env.qa-test` juga berlabel DEV; tidak ada kunci akun komisariat produksi.

Status "Belum teruji" di bawah berarti tidak ada screenshot untuk peran atau subrole itu. Bukti kode tetap ditulis dan tidak ditarik dari satu subrole yang teruji ke subrole lain.

## Pemeriksaan warna dan pengelompokan metrik (regresi b2d6522)

Tidak ditemukan regresi warna.

- `--color-primary` terhitung `#8b1e3f` di browser pada dashboard Observer, Instruktur, Kader, dan publik. Token sumber: `app/styles/tokens.css:6`.
- Label kelompok "OPERASIONAL & PARTISIPASI" dan "PROGRES & KEPUTUSAN RAPOR" tampil di screenshot Instruktur dan Kader. Kode kelompok ada di `components/phase7-dashboard-home.tsx:18` dan `:52`.
- Tile tetap netral dengan aksen atas per status. Tidak ada warna biru eRapor pada dashboard yang teruji.

## Tinggi halaman terukur (konteks, bukan temuan dengan sendirinya)

`scrollHeight` pada `documentElement`, pengingat kesiapan Instruktur dalam keadaan terbuka bawaan.

| Permukaan | 1280x800 | 390x844 | Catatan posisi bagian utama |
|---|---:|---:|---|
| Publik `/` | 800 | 844 | Pas satu layar di kedua lebar. |
| Publik `/dashboard` | mengarah ke `/login` | tidak diukur terpisah | Halaman login, bukan dashboard publik. |
| Observer | 800 | 854 | Semua isi terlihat tanpa gulir. Isinya bukan daftar tugas (lihat tabel Observer). |
| Instruktur MoT | 1948 | 2937 | "Tugas sesuai subrole" mulai y=1124 (1280) dan y=1630 (390); "Peserta kegiatan" y=1531 dan y=2488. Keduanya di bawah lipatan. |
| Bidang Kader | 1042 | 1472 | "Monitoring per kegiatan" y=665 (1280, baris kegiatan pertama di tepi bawah layar) dan y=968 (390, di bawah lipatan 844). |
| Admin, Komisariat, subrole Instruktur lain | belum teruji | belum teruji | Tidak ada akun QA produksi. |

Tidak ada temuan tinggi halaman yang berdiri sendiri. Posisi di bawah lipatan hanya dipakai sebagai bukti pada temuan Instruktur dan Kader di bawah.

## Observer

| Kebutuhan BLUEPRINT | Bukti | Status |
|---|---|---|
| Bagian utama: daftar kegiatan yang ditugaskan | Screenshot `observer-dashboard-1280x800.png` dan `observer-dashboard-390x844.png` hanya menampilkan "Progres penilaian saya" (Total form 0, Peserta yang dinilai 0, Draft 0, Submitted 0, Finalized 0) dan "Form yang pernah Anda buka: Belum ada form penilaian yang disimpan." Tidak ada daftar kegiatan. Kode: Observer selalu masuk jalur personal di `app/dashboard/page.tsx:127-128`; data personal hanya memuat kiriman milik akun sendiri di `lib/phase7-home.ts:142-184`, tanpa kueri penugasan atau kegiatan. Panel simulasi yang berisi daftar kegiatan dan jadwal ada di `components/simulated-panels.tsx:71-129`, tetapi tidak pernah tampil karena cabang personal selalu dipilih lebih dulu (`app/dashboard/page.tsx:203-215`). | Belum cocok |
| Bagian utama: jadwal kegiatan hari ini | Kata "Jadwal hari ini" tidak muncul di DOM dashboard Observer pada kedua lebar. Tidak ada agenda, tanggal, atau jam kegiatan. Hero halaman justru berjudul "Kegiatan dan jadwal observasi" (`components/home-hero.tsx:9`), jadi judul menjanjikan jadwal yang tidak ada isinya di bawahnya. Agenda simulasi ada di `components/simulated-panels.tsx:108-126` dan sama-sama tidak terjangkau. | Belum cocok |
| Jalan ke Observasi dari dashboard (bukti pendukung 1-klik) | Tautan sidebar "Observasi" dan tombol "Buka penilaian →" ke `/dashboard/observasi` ada di screenshot desktop dan di daftar tautan DOM. | Cocok untuk jalan pintas saja; ini tidak menutup dua kebutuhan utama di atas |

Observer QA yang ditugaskan ke kegiatan tetap melihat angka 0 karena jalur personal hanya menghitung form yang sudah dibuka akun itu sendiri. Kegiatan yang belum pernah dibuka tidak muncul sama sekali.

## Instruktur

### Umum, terbukti pada akun MoT produksi

| Kebutuhan BLUEPRINT | Bukti | Status |
|---|---|---|
| Tugas subrole tampil dan bisa ditandai | Screenshot `instruktur-dashboard-tugas-1280x800.png`: dua kartu penugasan MoT (`PK IMM FEB UM Bandung` dan `DAD PK IMM FEB 2026`), masing-masing 5 tugas, total 10 checkbox DOM, 0 tercentang. Kode: kartu dan checkbox dirender untuk semua penugasan di `components/instructor-duty-dashboard.tsx:71-121`; perubahan mencentang menjalankan form di `:86-111`. Checkbox tidak diklik dalam review ini. | Cocok isinya; posisi temuan P2-01 |
| Daftar peserta kegiatan yang ditugaskan | Screenshot yang sama: bagian "Peserta kegiatan" menampilkan 4 nama pertama dan "dan 31 peserta lainnya" untuk `DAD PK IMM FEB 2026` (35 peserta). Kode: peserta diambil hanya untuk event penugasan akun di `app/dashboard/page.tsx:162-180`, ditampilkan di `components/instructor-duty-dashboard.tsx:139-174`. | Cocok |
| Semua subrole dapat membaca nama dan profil peserta | Kode yang sama berlaku untuk semua posisi: kueri peserta di `app/dashboard/page.tsx:167-180` tidak menyaring posisi, dan tautan "Buka profil →" ke `/dashboard/profil-peserta?eventId=...` ada per kegiatan di `components/instructor-duty-dashboard.tsx:147-153`. Browser hanya membuktikan MoT. Lima subrole lain: bukti kode saja. | Cocok di kode; belum teruji per subrole di browser |
| Hasil/kategori nilai di dashboard | Dashboard MoT menampilkan hitungan agregat keputusan (Lulus 1, Tidak lulus 1, Perlu pembahasan 1) dan rata-rata per kegiatan 50.3 pada "Monitoring per kegiatan". Tidak ada skor atau kategori per peserta. Komponen per peserta `components/dashboard-assessment-results.tsx:27-150` beserta pemuat datanya `lib/dashboard-results.ts:56-214` tidak pernah terjangkau: data hasil hanya dimuat bila `phase7Home` kosong (`app/dashboard/page.tsx:132-134`), sedangkan semua cabang Instruktur mengisi `phase7Home` (`:120-126`), dan cabang tampilan hasil berada di sisi kosong itu (`:203-214`). Untuk Komisariat, satu-satunya peran tanpa `phase7Home`, pemuatnya mengembalikan null (`lib/dashboard-results.ts:60-61`). | Sebagian (agregat ada, per peserta tidak) |
| Pilihan Profil Peserta untuk kegiatan yang ditugaskan | Menu sidebar "Profil Peserta" (1-klik desktop) dan tombol "Buka profil →" per kegiatan yang ditugaskan, keduanya terlihat di screenshot dan daftar tautan DOM. | Cocok |
| Pilihan Profil Instruktur untuk kegiatan yang ditugaskan | Hanya menu sidebar global "Profil Instruktur" ke `/dashboard/profil-instruktur` (`lib/navigation.ts:117-121`). Di badan dashboard tidak ada pilihan Profil Instruktur per kegiatan yang ditugaskan. | Sebagian |

### Per subrole (kode): tugas, jalan masuk rekap, dan batas IoT

Definisi enam subrole dan daftar tugas awalnya ada di `lib/instructor-roles.ts:1-85` (5 tugas per subrole: MoT `:43-49`, Vice MoT `:50-56`, IoT `:57-63`, Vice IoT `:64-70`, Master Observer `:71-77`, Vice Observer `:78-84`). Deskripsi per subrole di dashboard ada di `components/instructor-duty-dashboard.tsx:33-42`. Bagian tugas dan peserta dirender untuk semua Instruktur yang punya penugasan (`app/dashboard/page.tsx:216-221`); akun Instruktur tanpa penugasan ditahan di halaman menunggu (`:100-115`).

| Subrole | Isi dashboard menurut kode | Bukti browser | Status |
|---|---|---|---|
| MoT | Staf: metrik agregat semua kegiatan yang dapat diakses akun (`app/dashboard/page.tsx:121-125`), lalu tugas dan peserta. | Screenshot MoT di atas. | Teruji; lihat P2-01 dan P2-02 |
| Vice MoT | Sama dengan MoT: posisi ada di `MODERATOR_POSITIONS` (`lib/phase7-home.ts:52-57`). | Tidak ada akun QA produksi. | Belum teruji; kode cocok untuk tugas, peserta, dan rekap agregat |
| IoT | Personal: "Progres penilaian saya" seperti Observer (`app/dashboard/page.tsx:124-126`). Tidak ada metrik rekap staf dan tidak ada `DashboardAssessmentResults`. Tetap mendapat bagian tugas dan daftar nama peserta. Menu yang relevan: Observasi untuk semua Instruktur (`lib/navigation.ts:107-111`) dan Peringkat Peserta (`:87-91`). Halaman Evaluasi dan Laporan mengalihkan Instruktur non-moderator ke dashboard dengan alasan akses (`app/dashboard/evaluasi/page.tsx:122`, `app/dashboard/laporan/page.tsx:114`). | Tidak ada akun QA produksi untuk IoT. | Belum teruji; kode cocok untuk batas IoT (tanpa rekap, Observasi ada, Peringkat ada) |
| Vice IoT | Sama dengan IoT: di luar `MODERATOR_POSITIONS`, jadi jalur personal. | Tidak ada akun QA produksi. | Belum teruji; kode sama dengan IoT |
| Master Observer | Sama dengan MoT: jalur staf agregat. | Tidak ada akun QA produksi. | Belum teruji; kode cocok untuk tugas, peserta, dan rekap agregat |
| Vice Observer | Sama dengan MoT: jalur staf agregat. | Tidak ada akun QA produksi. | Belum teruji; kode cocok untuk tugas, peserta, dan rekap agregat |

Catatan kode, bukan temuan bernomor: pemuat staf mengambil semua kegiatan yang tidak diarsipkan (`lib/phase7-home.ts:129-133`) tanpa saringan penugasan eksplisit. Pembatasan per kegiatan di produksi terlihat bekerja lewat akses baris (MoT hanya melihat 1 kegiatan pada metrik staf), dan bagian tugas serta peserta memang difilter per penugasan. Tidak ditemukan kebocoran antar kegiatan pada akun yang teruji.

## Bidang Kader

| Kebutuhan BLUEPRINT | Bukti | Status |
|---|---|---|
| Bagian utama: daftar kegiatan DAD beserta statusnya | Screenshot `kader-dashboard-1280x800.png`: "Monitoring per kegiatan" memuat 2 kegiatan (`DAD PK IMM HKI UM Bandung` dan `DAD PK IMM FEB 2026`) dengan pill jumlah peserta, sesi, penilai, selesai, terbit, sementara, dan rata-rata. Kode render di `components/phase7-dashboard-home.tsx:94-157`. Status lifecycle kegiatan (telah, sedang, akan) dan tanggal kegiatan tidak ditampilkan; pill yang ada adalah status progres rapor. Pada 390px judul bagian ini berada di y=968, di bawah lipatan. | Sebagian (daftar dan progres cocok; status kegiatan dan posisi mobile lihat P3) |
| Ringkasan jumlah peserta dan progres penilaian | Tile "Peserta 44", "Rapor selesai 11", "Rapor diterbitkan 11", "Provisional 33", dan pill per kegiatan pada screenshot yang sama. | Cocok |
| Hanya rekap, tanpa data privat; tanpa tombol terbit/ekspor privat di dashboard | Teks dashboard Kader tidak memuat nama peserta. Daftar tombol DOM hanya "Keluar"; satu-satunya aksi per kegiatan adalah tautan "Buka laporan →" (`components/phase7-dashboard-home.tsx:145-151`). Tidak ada tombol terbit atau ekspor pada dashboard. Isi halaman tujuan tautan itu dinilai oleh review Laporan, bukan review ini. | Cocok pada permukaan dashboard |
| Angka kiriman asesmen dapat dipercaya | Screenshot Kader menampilkan "Kiriman asesmen 0" sementara kegiatan yang sama menampilkan 11 rapor selesai dan 44 peserta. Pada akun MoT angka yang sama adalah 229. Kode menghitung kiriman dari tabel kiriman yang dibaca dengan klien akun (`lib/phase7-home.ts:95-101`) dan hanya menandai tidak tersedia bila ada error (`:121`); bacaan kosong tanpa error tampil sebagai 0. | Belum cocok |

## Komisariat

| Kebutuhan BLUEPRINT | Bukti | Status |
|---|---|---|
| Bagian utama: daftar kegiatan DAD yang berkaitan dengan komisariatnya | Tidak ada akun QA produksi, jadi tidak ada screenshot. Dari kode: Komisariat adalah satu-satunya peran tanpa `phase7Home` (`app/dashboard/page.tsx:117-131` tidak punya cabang komisariat), sehingga ia menerima panel simulasi `components/simulated-panels.tsx:205-256`. Panel itu statis: satu kegiatan hardcoded "Darul Arqam Dasar · Komisariat FEB · 24–26 Oktober 2026" untuk akun komisariat mana pun, tanpa kueri kegiatan atau penautan ke komisariat akun. | Belum cocok menurut kode; belum teruji di browser |
| Rekap/laporan yang diizinkan | Panel yang sama selalu menampilkan baris "Rekap kegiatan DAD — Ringkasan umum · belum diterbitkan" dengan badge "Belum tersedia" (`components/simulated-panels.tsx:239-248`). Teks privasi "Nilai individu dan catatan observasi pribadi tidak ditampilkan di sini" ada di `:249-252`. Menu Komisariat hanya punya Pengajuan Peserta dari dashboard (`lib/navigation.ts:102-106`). | Belum cocok untuk isi rekap; cocok untuk pernyataan batas privatnya |

## Admin Sistem

| Kebutuhan BLUEPRINT | Bukti | Status |
|---|---|---|
| Bagian utama: ringkasan jumlah pengguna menurut peran | Tidak ada akun QA produksi sehingga belum teruji di browser. Dari kode: Admin memakai jalur staf yang sama dengan Bidang Kader (`app/dashboard/page.tsx:118-119`), yaitu metrik kegiatan pada `components/phase7-dashboard-home.tsx:7-159`. Pencarian teks "pengguna per", "konfigurasi", "jadwal", "Profil Instruktur", dan "Profil Peserta" pada komponen itu menghasilkan 0. Panel simulasi admin yang memuat jumlah pengguna per peran ada di `components/simulated-panels.tsx:303-372`, tetapi tidak terjangkau karena admin selalu mendapat `phase7Home` (`app/dashboard/page.tsx:118-119` dan `:203-204`). Panel simulasi itu sendiri hanya memuat 4 peran (Observer, Bidang Kader, Komisariat, Peserta) di `:328-345`, tanpa Admin Sistem dan Instruktur. | Belum cocok menurut kode; jumlah per peran benar-benar tidak ada, bukan hanya total |
| Bagian utama: status konfigurasi sistem | Panel simulasi admin punya bagian "Status konfigurasi" statis (`components/simulated-panels.tsx:347-369`), juga tidak terjangkau dengan alasan yang sama. Dashboard staf nyata tidak memuat status konfigurasi apa pun. | Belum cocok menurut kode |

Karena Admin dan Bidang Kader memakai komponen dan pemuat yang sama persis, screenshot Kader adalah bukti tampilan yang akan diterima Admin untuk bagian ini, dengan angka data yang berbeda. Itu tetap bukan uji akun Admin.

## Pengunjung Publik

| Kebutuhan BLUEPRINT | Bukti | Status |
|---|---|---|
| Informasi/jadwal DAD yang telah, sedang, dan akan diselenggarakan | Screenshot `publik-dashboard-1280x800.png` dan `publik-dashboard-390x844.png` untuk `/`: hanya "Rekap penilaian publik" dan "data belum tersedia". Tidak ada jadwal telah/sedang/akan. Kode halaman publik memang hanya memuat agregat itu (`app/page.tsx:61-120`). Panel simulasi yang memuat tiga status jadwal ada di `components/simulated-panels.tsx:391-405` tetapi tidak dipakai halaman publik. Membuka `/dashboard` tanpa login mengarah ke `/login` (screenshot `publik-dashboard-redirect-1280x800.png`). | Belum cocok |
| Profil instruktur (placeholder simulasi diperbolehkan) | Tidak ada profil instruktur pada halaman publik nyata di kedua lebar. Panel simulasi profil ada di `components/simulated-panels.tsx:407-437` dan sama tidak terjangkau. | Belum cocok |
| Tanpa identitas atau skor individu, dengan ambang 10 | Screenshot publik tidak memuat nama peserta atau skor. Teks halaman menyatakan identitas dan nilai individu tidak ditampilkan (`app/page.tsx:115-118`). Agregat hanya tampil bila kelompok mencapai ambang 10: `groups = null` diperlakukan sebagai "jangan tampilkan angka apa pun" di `app/page.tsx:37-38`, dan saringan SQL `cnt >= 10` ada di `supabase/migrations/20261127010000_public_aggregate_allowlist_v1.sql:92`. Keadaan "data belum tersedia" saat ini sesuai dengan aturan itu karena peserta ber-rapor Published masih di bawah ambang; itu bukan temuan di sini. | Cocok |

## Bukti pendukung 1-klik dari dashboard (bukan penilaian IA menu)

Pada desktop, item berikut sudah berupa tautan sidebar yang terlihat di screenshot dashboard, jadi modulnya dapat ditemukan dalam 1 klik dari dashboard:

- Observer: Observasi, Peringkat Peserta (`observer-dashboard-1280x800.png`).
- Instruktur MoT: Profil Peserta, Observasi, Evaluasi Kolektif, Peringkat Peserta, Laporan & Rapor, Profil Instruktur (`instruktur-dashboard-1280x800.png`).
- Bidang Kader: Pengaturan Penilaian, Evaluasi Kolektif, Analitik & Rekap, Laporan & Rapor (`kader-dashboard-1280x800.png`).
- Publik: hanya Dashboard dan Login pengguna.

Pada 390px sidebar tersembunyi di balik tombol menu pada semua screenshot mobile; hitungan klik mobile tidak dinilai di review ini karena itu wilayah IA menu.

## Temuan

Paritas yang dipakai: P1 adalah kebutuhan utama BLUEPRINT yang tidak tampil pada jalur nyata. P2 adalah kebutuhan yang tampil tetapi tertimbun, tidak lengkap, atau angkanya menyesatkan. P3 adalah kelengkapan atau posisi kecil. Dashboard Peserta tidak dibuatkan temuan sesuai penugasan (akun dan rapor Peserta ditunda sampai ada domain/TLS).

### P1

**QB-05-P1-01 — Observer tidak melihat kegiatan yang ditugaskan dan jadwal hari ini.**
Jalur: `app/dashboard/page.tsx:127-128` memilih progres personal; `lib/phase7-home.ts:142-184` hanya membaca kiriman milik akun; `components/simulated-panels.tsx:71-129` yang berisi daftar dan jadwal tidak terjangkau; judul hero `components/home-hero.tsx:9`. Bukti: `observer-dashboard-1280x800.png`, `observer-dashboard-390x844.png`.

**QB-05-P1-02 — Admin Sistem tidak melihat jumlah pengguna per peran dan status konfigurasi.**
Jalur: `app/dashboard/page.tsx:118-119` dan `:203-204`; komponen staf `components/phase7-dashboard-home.tsx:7-159`. Panel rancangan ada tetapi mati di `components/simulated-panels.tsx:303-372`. Bukti pendukung: `kader-dashboard-1280x800.png` (Admin memakai komponen yang sama). Status browser Admin: belum teruji.

**QB-05-P1-03 — Publik tidak melihat jadwal telah/sedang/akan dan profil instruktur.**
Jalur: `app/page.tsx:61-120` hanya merender agregat. Panel rancangan jadwal dan profil di `components/simulated-panels.tsx:374-440` tidak terpakai. Bukti: `publik-dashboard-1280x800.png`, `publik-dashboard-390x844.png`, `publik-dashboard-redirect-1280x800.png`.

**QB-05-P1-04 — Komisariat menerima panel simulasi statis yang tidak terikat komisariatnya.**
Jalur: tidak ada cabang komisariat di `app/dashboard/page.tsx:117-131`; panel `components/simulated-panels.tsx:205-256` hardcoded dan rekapnya selalu "Belum tersedia". Bukti hanya kode; browser belum teruji karena tidak ada akun QA produksi Komisariat.

### P2

**QB-05-P2-01 — Tugas subrole dan daftar peserta Instruktur berada di bawah lipatan.**
Urutan halaman di `app/dashboard/page.tsx:193-221` menempatkan pengingat kesiapan, 11 tile staf, dan monitoring sebelum tugas. Terukur pada MoT: "Tugas sesuai subrole" y=1124 dan "Peserta kegiatan" y=1531 pada 1280x800; y=1630 dan y=2488 pada 390x844. Bukti: `instruktur-dashboard-1280x800.png`, `instruktur-dashboard-390x844.png`, `instruktur-dashboard-tugas-1280x800.png`.

**QB-05-P2-02 — Hasil dan kategori nilai per peserta tidak tampil di dashboard Instruktur.**
Komponen per peserta tidak terjangkau untuk semua peran: `app/dashboard/page.tsx:132-134` dan `:203-214`, `lib/dashboard-results.ts:60-61`, `components/dashboard-assessment-results.tsx:27-150`. Yang tampil hanya hitungan keputusan agregat dan rata-rata per kegiatan (`components/phase7-dashboard-home.tsx:52-92` dan `:114-135`). Bukti: `instruktur-dashboard-1280x800.png`.

**QB-05-P2-03 — Tile "Kiriman asesmen" pada dashboard Bidang Kader membaca 0 padahal ada kiriman nyata.**
Bukti angka pada `kader-dashboard-1280x800.png` (Kiriman asesmen 0, 44 peserta, 11 rapor selesai) dibandingkan `instruktur-dashboard-1280x800.png` (Kiriman asesmen 229 untuk kegiatan yang sama). Jalur hitung: `lib/phase7-home.ts:95-101` dan `:119-121`.

### P3

**QB-05-P3-01 — Pilihan Profil Instruktur per kegiatan yang ditugaskan tidak ada di badan dashboard Instruktur.**
Hanya menu sidebar global (`lib/navigation.ts:117-121`). Pilihan bandingannya, Profil Peserta per kegiatan, ada sebagai tombol pada kartu peserta (`components/instructor-duty-dashboard.tsx:147-153`).

**QB-05-P3-02 — Status kegiatan menurut waktu tidak tampil pada monitoring Bidang Kader.**
Pill monitoring hanya berisi progres rapor (`components/phase7-dashboard-home.tsx:109-143`); tidak ada tanggal atau status telah/sedang/akan untuk tiap kegiatan DAD.

**QB-05-P3-03 — Daftar kegiatan Bidang Kader berada di bawah lipatan pada lebar mobile.**
Judul "Monitoring per kegiatan" terukur y=968 pada 390px (`kader-dashboard-390x844.png`), setelah seluruh kelompok tile. Pada 1280px judul y=665 dan baris kegiatan pertama hanya terlihat sebagian di tepi bawah layar (`kader-dashboard-1280x800.png`).

## Ringkasan kepatuhan per peran

- Observer: belum cocok. Dua kebutuhan utama tidak ada pada jalur nyata.
- Instruktur MoT: sebagian cocok. Tugas, daftar peserta, dan Profil Peserta ada tetapi di bawah lipatan; hasil per peserta tidak tampil, hanya agregat. Vice MoT, Master Observer, Vice Observer: belum teruji di browser, kode mengikuti jalur MoT. IoT dan Vice IoT: belum teruji di browser, kode cocok untuk batasnya (personal tanpa rekap staf, Observasi dan Peringkat tetap tersedia, tombol tugas dan nama peserta tetap ada).
- Bidang Kader: sebagian besar cocok untuk rekap dan daftar kegiatan. Catatan: tile kiriman asesmen menyesatkan, status kegiatan menurut waktu tidak tampil, dan daftar kegiatan berada di bawah lipatan pada mobile.
- Komisariat: belum cocok menurut kode dan belum teruji di browser. Panelnya statis dan tidak terikat komisariat akun.
- Admin Sistem: belum cocok menurut kode dan belum teruji di browser. Jumlah pengguna per peran dan status konfigurasi tidak ada pada jalur nyata.
- Publik: belum cocok untuk jadwal dan profil instruktur. Cocok untuk privasi: tanpa nama peserta atau skor individu, dengan ambang grup 10.
- Peserta: tidak dinilai dalam review ini sesuai penugasan.

## Berkas bukti

Folder ini berisi 10 PNG: `publik-dashboard-1280x800.png`, `publik-dashboard-390x844.png`, `publik-dashboard-redirect-1280x800.png`, `observer-dashboard-1280x800.png`, `observer-dashboard-390x844.png`, `instruktur-dashboard-1280x800.png`, `instruktur-dashboard-390x844.png`, `instruktur-dashboard-tugas-1280x800.png` (tangkapan tambahan setelah menggulir ke bagian tugas, khusus untuk bukti checklist), `kader-dashboard-1280x800.png`, dan `kader-dashboard-390x844.png`.
