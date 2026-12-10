# Rencana Revamp Istilah IMM Observer Mengacu Panduan Lengkap eRapor SMK

Status: **SELESAI 10 DESEMBER 2026 (scope A atas pilihan pemilik).** Batch 0 dan Batch 2 ter-commit `c78699e`, catatan penutup `c3a6c60`, deploy produksi selesai sebagai `c3a6c60` (backup `20261210-211827`, restart ke-80), dan baris baseline produksi pertama ditambah dari ekspor nyata sesudah deploy (audit 72). Batch 1 tidak ada perubahan karena semua label dipertahankan. Batch 3 (skema) tidak dibuka. Tidak ada perubahan basis data.

Tanggal kajian: 10 Desember 2026.
Kode yang dikaji: `main` commit `4a15b34` (10 Desember 2026).

## 1. Bahan mentah yang bisa dibuka ulang

PDF sumber diunduh langsung dari URL yang diberikan pengguna:

- URL: `https://smk.kemendikdasmen.go.id/storage/Panduan%20Lengkap%20eRapor%20SMK.pdf`
- Berkas lokal: `docs/revamp-kajian-erapor-sms/Panduan-Lengkap-eRapor-SMK.pdf`
- Jumlah halaman (`pdfinfo`): **267 halaman PDF**. Ukuran A4, PDF 1.7, dibuat Microsoft Word 2021, penulis nyoman pasek. Hasil `pdfinfo` disimpan di `docs/revamp-kajian-erapor-sms/pdfinfo.txt`.
- SHA-256 berkas: `9ef4abed4947f94f8a54264538af0587396dbd1fbd2efbf93baa94c876669d49` (disimpan di `docs/revamp-kajian-erapor-sms/sha256.txt`).
- Teks penuh satu berkas: `docs/revamp-kajian-erapor-sms/erapor-penuh-layout.txt` (perintah `pdftotext -layout`).
- Teks per halaman: `docs/revamp-kajian-erapor-sms/pages-txt/hal-001.txt` sampai `hal-267.txt` (perintah `pdftotext -layout -f N -l N` per halaman). Halaman PDF 267 kosong; isi terakhir di PDF 266.
- PNG halaman kunci: `docs/revamp-kajian-erapor-sms/png-kunci/` (20 berkas, 150 dpi, perintah `pdftoppm -png -r 150 -f N -l N`): hal 16, 18, 19, 20, 32, 33, 108, 109, 154, 155, 160, 161, 165, 196, 206, 240, 241, 247, 248, 249.
- Nomor halaman: **halaman cetak (printed) = halaman PDF − 14** untuk isi. Bukti footer: PDF 15 berfooter 1, PDF 32 berfooter 18, PDF 156 berfooter 142, PDF 249 berfooter 235. Daftar isi ada di PDF 4–7 (footer Romawi iii–vi).
- Perintah yang benar-benar dijalankan pada tahap ini: `curl -L` untuk unduh, `pdfinfo`, `pdftotext -layout` (penuh dan per halaman), `pdftoppm` (20 PNG), `sha256sum`, serta grep/skrip hitung di `pages-txt/` dan di kode IMM. Perintah `npm run check` / `npm run build` **belum dijalankan pada tahap rencana ini**; resepnya untuk batch nanti ada di Bagian 13.

Catatan ukuran (keputusan pemilik 10 Desember 2026, Bagian 14): PDF biner 55 MB dan PNG **dihapus dari working tree**; yang disimpan hanya teks (`erapor-penuh-layout.txt` 356 KB, `pages-txt/` total 1,2 MB), `pdfinfo.txt`, dan `sha256.txt` berisi hash SHA-256 dan cara unduh ulang. PNG halaman kunci dapat dibuat ulang dengan `pdftoppm` dari PDF hasil unduhan ulang yang hash-nya cocok.

Metode kerja: 10 subagent dengan potongan kerja tidak tumpang tindih (ekstraksi PDF, inventaris IMM, pemetaan role, struktur, penilaian, alur, rapor, dampak data, keamanan, penantang/UX). Setiap subagent diminta mengembalikan tabel bukti dengan rujukan halaman PDF atau `file:line`. Sintesis di bawah memeriksa ulang hitungan kunci (jumlah halaman dashboard, ejaan rapor/rapot, absennya KKM/bobot/moderasi di teks PDF, offset halaman cetak).

## 2. Titik tolak IMM yang tidak boleh berubah hanya karena istilah baru

Fakta aplikasi saat ini (diverifikasi dari kode, bukan ringkasan percakapan):

- 7 role di `AppRole`: `public`, `admin_system`, `bidang_kader`, `observer`, `instruktur`, `komisariat`, `peserta` (`lib/roles.ts:2-9`). Label tampil di `lib/navigation.ts:4-12`.
- 6 subrole Instruktur per kegiatan: MoT, Vice MoT, IoT, Vice IoT, Master of Observer, Vice Observer (`lib/instructor-roles.ts:1-38`).
- 3 tahap: `screening`, `training` (Pelatihan), `follow_up` (Rencana Tindak Lanjut di `stageOrder`, label pendek “Tindak lanjut” di `stageLabels`) — `lib/stage-labels.ts:2-13`.
- Halaman dashboard: pola persis `app/dashboard/*/page.tsx` = **19 berkas**. Angka **20** hanya benar bila `app/dashboard/page.tsx` (root) ikut dihitung. Instruksi awal menyebut 20 halaman di `app/dashboard/*/page.tsx`; hitungan glob membuktikan 19 + 1 root. Lihat Konflik K1 di Bagian 4.
- Kerangka uji 6 aspek (INT, REL, HUM, PAR, DIS, KOM) dan 27 indikator bersifat **trial dan bukan standar resmi IMM** (`docs/TRIAL_DAD_COMPETENCY_FRAMEWORK.md:3,15-23`; `BLUEPRINT.md:42`).
- Aturan skor yang tidak boleh berubah karena istilah baru: skor indikator bulat 1–5; `N/O`/Belum diamati dibuang dan bukan nol; coverage minimal 80% per aspek; skor 0–100 memakai `(skor aspek / 5) x bobot` dengan tampilan 1 angka desimal dan snapshot 2 angka desimal; kategori 0–<60 Perlu pengembangan, 60–<75 Cukup, 75–<90 Baik, 90–100 Sangat baik (`lib/scoring.ts:21-31`); moderasi manual bila selisih penilai mencapai 2 poin; keputusan Lulus/Tidak Lulus/Perlu Pembahasan Lanjutan tetap manual oleh koordinator (`lib/decision-labels.ts:3-5`); snapshot immutable; rapor hanya dari snapshot Published (`BLUEPRINT.md:57,64-67,88`).

Sumber wajib yang dipakai: `BLUEPRINT.md` (termasuk penanda Usang/digantikan), `docs/GLOSARIUM.md`, `docs/TRIAL_DAD_COMPETENCY_FRAMEWORK.md`, `docs/STATUS-PRODUKSI-SATU-VERSI.md`, `docs/MATRIKS-RPC-AKSES.md`, `docs/ALUR-PENILAIAN-KANONIK.md`, `lib/roles.ts`, `lib/instructor-roles.ts`, `lib/navigation.ts`, `lib/stage-labels.ts`, seluruh migrasi di `supabase/migrations/` (73 berkas, digrep per istilah), `lib/phase7-files.ts`, `components/phase7-report-workspace.tsx`. `HANDOVER.md` hanya riwayat sesi; pertentangannya dengan dokumen di atas ditunjukkan di Bagian 4, tidak dipilih diam-diam.

## 3. Hitungan jujur istilah eRapor

Definisi hitung yang dipakai di dokumen ini (supaya bisa diperiksa ulang):

- **Istilah eRapor teridentifikasi** = istilah operasional unik yang muncul di teks PDF dan diberi baris di Matriks Utama (Bagian 6), dihitung dari `pages-txt/`. Istilah yang dicari tetapi **tidak ditemukan** di teks PDF (Kompetensi Dasar, KKM/Kriteria Ketuntasan/remedial) tidak dihitung sebagai teridentifikasi; keduanya dicatat terpisah.
- **Terpetakan** = baris matriks yang sudah diperiksa dan diberi verdict padanan (sama persis, dekat tapi beda arti, tidak ada padanan, hanya di eRapor). Baris “hanya di eRapor” dihitung sebagai sudah dipetakan dengan hasil “tidak ada pasangan di IMM”, bukan sebagai belum selesai.
- **Belum terpetakan** = label kecil di screenshot/UI PDF yang belum diberi verdict satu-satu. Daftarnya eksplisit di akhir Bagian 3.

Hasil hitung Matriks Utama (52 istilah eRapor yang ditemukan di PDF):

| Hasil | Jumlah |
|---|---:|
| Istilah eRapor ditemukan di PDF dan masuk matriks | 52 |
| Sama persis | 1 (ejaan kata “rapor” itu sendiri, baris E54) |
| Dekat tapi beda arti | 23 |
| Hanya di eRapor (tidak ada pasangan di IMM) | 26 |
| Tidak ada padanan (pasangan yang mirip namanya ditolak setelah diperiksa) | 2 (E09 Instruktur DUDI/UKK, E14 Semester sebagai padanan Tahap) |
| Sudah diperiksa dan diberi verdict (terpetakan) | 52 dari 52 |
| Punya pasangan IMM yang masih dipakai bersama (sama persis + dekat) | 24 |
| Tidak punya pasangan di IMM (hanya di eRapor + tidak ada padanan) | 28 |

Istilah yang dicari tetapi **tidak ditemukan** di lapisan teks `pdftotext -layout` (267 berkas `hal-*.txt`, grep case-insensitive): `KKM` 0, `Kriteria Ketuntasan` 0, `remedial/remidi` 0, `pengayaan` 0, `Kompetensi Dasar` 0, `\bKD\b` 0, `bobot/pembobotan` 0, `moderasi` 0, `snapshot` 0. Kata tunggal “ketuntasan” ada 2 kali sebagai nama kolom popup perkembangan (PDF 111/97 dan PDF 214/200), bukan definisi ambang. Batas bukti: angka 0 berarti 0 di teks ekstraksi; teks yang hanya ada di dalam gambar screenshot tidak ikut tercari oleh grep teks.

Ejaan: kata-utuh `rapor` 1.171 kali di 264 halaman; `rapot` **0 kali** di seluruh teks PDF. (Hitung substring `rapor` menghasilkan 1.174; selisih 3 berasal dari perbedaan metode hitung kata-utuh vs substring melintasi “e-Rapor”. Kesimpulan tidak berubah: `rapot` 0.)

Belum terpetakan (label UI kecil di screenshot PDF, belum diberi verdict satu-satu; tidak ada yang operasional untuk IMM):

1. `Ref. Skill Pas & UKK` dan `Buku Induk & TNR` (label menu ringkas, PDF 33/19 pada PNG).
2. `Ambil Data Dapodik`, `Data Pengguna`, `Data Referensi`, `Data Kokurikuler`, `Referensi PKL` (label sidebar admin).
3. `Guru & KS`, `Rombel 41`, `Pembelajaran 565` (label kartu rekap dashboard contoh).
4. Tombol tabel `Copy`, `Excel`, `Pdf`, `Print`, `Show 10 rows` dan tombol `Aksi` untuk tampil/sembunyi satu kelas.
5. `edit KS`, `Isi Tanda Tangan Kepala Sekolah atau tidak`, `Tampil Nama Wali` (label pengaturan cetak).
6. Pengaturan kertas/margin: `Ukuran Kertas`, `Margin Kiri/Kanan/Atas/Bawah`, `Halaman Pertama`, `Posisi Tanda Tangan KS` (PDF 240/226 pada PNG).
7. `Jenis Data` (pilihan Perkembangan Nilai Rapor vs Deskripsi) dan grup `Mata Pelajaran Umum/Kejuruan/Pilihan`.
8. `Kelompok Kokurikuler`, `Mapel Pilihan`, label rombel ekskul pada Dashboard Siswa (PDF 247/233 pada PNG).
9. Kolom `NISN`, `NIS` pada tabel cetak (identitas siswa sekolah; IMM memakai NIM).
10. Label hitam kecil pada beberapa baris Download Rapor (PDF 249/235 pada PNG, teksnya tidak terbaca jelas).

Kesimpulan hitungan: dari sisi istilah operasional, **tidak ada pasangan role yang sama persis**. Pasangan terdekat hanya tiga keluarga: Admin Sistem ↔ Administrator, Observer/Instruktur ↔ Guru Mapel, Peserta ↔ Siswa — dan ketiganya tetap “dekat tapi beda arti”.

## 4. Pertentangan dan putusan

Bila subagent saling bertentangan, pertentangan ditulis di sini dan putusan diambil dengan alasan. Tidak dirata-ratakan.

### K1. Jumlah halaman dashboard: 20 atau 19?

- Instruksi awal: “20 halaman di `app/dashboard/*/page.tsx`”.
- Bukti glob sesi ini: `ls app/dashboard/*/page.tsx | wc -l` = **19**; ditambah `app/dashboard/page.tsx` = **20 berkas `page.tsx` di dashboard**.
- **Putusan:** pakai angka glob: 19 subhalaman + 1 root = 20 berkas dashboard. Klaim “20 di pola `*/page.tsx`” tidak tepat secara harfiah. Daftar 19 berkas ada di inventaris subagent 2 (analisis-bukti, analitik, evaluasi, impor-tes, kegiatan, kerangka, komisariat, laporan, observasi, pengajuan, pengaturan-pengingat, pengguna, penilaian, peringkat-peserta, peserta, profil-instruktur, profil, profil-peserta, seleksi-komisariat).

### K2. Definisi publish terbaru: MATRIKS-RPC-AKSES vs migrasi

- `docs/MATRIKS-RPC-AKSES.md:47` (dokumen 24 November 2026) menyebut definisi akhir `publish_assessment_report` dari migrasi `20261124102000`.
- Grep migrasi menemukan definisi yang lebih baru: `supabase/migrations/20261205090000_publish_combined_report_gate_v1.sql:8`, dengan rollback di `supabase/rollback/20261205090000_publish_combined_report_gate_rollback.sql`.
- **Putusan:** definisi akhir menurut urutan nama berkas migrasi adalah yang 5 Desember 2026. MATRIKS-RPC-AKSES **kedaluwarsa untuk RPC itu** dan harus diperbarui pada Batch 0 bila nanti disetujui. Baris 17 RPC lain tidak berubah oleh temuan ini.

### K3. Kepanjangan IoT: Instructor of Training vs Imam of Training

- `docs/GLOSARIUM.md:14`: IoT = *Instructor of Training*.
- `lib/instructor-roles.ts:16`: label “Imam of Training (IoT)”.
- **Putusan:** belum diputus. Ini pertentangan lama di dalam repo sendiri, bukan dari eRapor (eRapor tidak punya IoT). Masuk daftar keputusan pemilik (Bagian 14 butir 2). Batch 0 tidak boleh memilih diam-diam.

### K4. Label `follow_up`: “Tindak lanjut” vs “Rencana Tindak Lanjut”

- `lib/stage-labels.ts:5` (`stageLabels`): “Tindak lanjut” (pendek).
- `lib/stage-labels.ts:12` (`stageOrder`) dan `docs/GLOSARIUM.md:27,30`: “Rencana Tindak Lanjut” (panjang). Kartu rekap memakai bentuk panjang karena diturunkan dari `stageOrder` (`lib/stage-labels.ts:16-19`).
- **Putusan:** pertahankan kedua bentuk sesuai tempatnya untuk sekarang; penyeragaman adalah keputusan terpisah (Bagian 14 butir 3), bukan bagian dari adopsi istilah eRapor.

### K5. Klaim lama `HANDOVER.md` vs dokumen otoritas (dengan tanggal)

- `HANDOVER.md:451` (sesi 13 November 2026): “Peserta masih tidak punya akun (metode akses belum diputuskan pengguna)”. Ditimpah keputusan 24 November 2026: Peserta memakai username dan kata sandi biasa, akun belum dibagikan karena tidak ada domain/TLS (`BLUEPRINT.md:96,164-166`; `docs/STATUS-PRODUKSI-SATU-VERSI.md:68-69`).
- `HANDOVER.md:470` (13 November 2026): “tidak ada backup”. Ditimpah status backup cron harian sejak 27 November 2026 (`docs/STATUS-PRODUKSI-SATU-VERSI.md:28`).
- `HANDOVER.md:465` dan `:470` masih menyebut TODO domain+TLS dan belum ada service-role key sebagai pekerjaan tertunda; keputusan pemilik 24–28 November 2026 menetapkan HTTP polos di port 8080 sebagai keputusan final sementara (`BLUEPRINT.md:17`; `docs/STATUS-PRODUKSI-SATU-VERSI.md:29`).
- **Putusan:** untuk status saat ini pakai `docs/STATUS-PRODUKSI-SATU-VERSI.md` sebagai otoritas tunggal (sesuai `BLUEPRINT.md:278` dan baris 3 dokumen status itu sendiri). `HANDOVER.md` dibaca hanya sebagai riwayat sesi bertanggal. Tidak ada klaim HANDOVER yang dipakai sebagai dasar pemetaan istilah pada dokumen ini.

### K6. Hitung kemunculan kata “rapor” di PDF: 1.171 vs 1.174

- Hitung kata-utuh (subagent 7): 1.171 kali di 264 halaman, `rapot` 0.
- Hitung substring (pemeriksaan utama sesi ini): `rapor` 1.174, `rapot` 0.
- **Putusan:** selisih metode hitung, bukan selisih fakta. Dokumen ini memakai hitung kata-utuh 1.171 dan mencatat hitung substring di Bagian 3. Kesimpulan ejaan resmi tidak berubah.

### K7. Label UI role boleh diganti, makna eRapor tidak boleh ikut

- Subagent keamanan (9) membuktikan label UI saja tidak mengubah RLS: tampilan hanya membaca `roleLabels` (`lib/navigation.ts:4-12`).
- Subagent role (3) dan penantang (10) membuktikan makna eRapor bertabrakan: Administrator eRapor **dilarang** menginput nilai guru (PDF 19/5), sedangkan Admin Sistem IMM justru moderator yang boleh menilai, memfinalisasi, menerbitkan (`BLUEPRINT.md:159`; `lib/navigation.ts:73-76,107-111`).
- **Putusan:** sekalipun ganti label teks secara teknis aman, rekomendasi dokumen ini **pertahankan label “Admin Sistem”** dan jangan tampilkan sebagai “Administrator”. Alasan: label yang benar secara teknis tetapi salah makna tetap menyesatkan pengguna. Keputusan akhir tetap milik pemilik (Bagian 14 butir 4).

### K8. Mekanisme menyembunyikan skor dari peserta/siswa

- Subagent rapor (7) menyimpulkan eRapor menyembunyikan skor per TP secara parsial dari menu siswa (BAB VII hanya menampilkan agregat per mapel).
- Subagent alur (6) dan keamanan (9) membuktikan mekanisme tertulisnya adalah izin per berkas dan per semester akhir: “hanya file yang telah diterbitkan serta mendapat ijin akses” (PDF 249/235); nilai semester akhir “akan disembunyikan” sampai diizinkan (PDF 248/234); tombol “Tampilkan pada siswa”/“Sembunyikan dari siswa” per berkas (PDF 138/124 dan lain-lain).
- **Putusan:** rumusan yang akurat adalah mekanisme izin per berkas/periode, bukan pernyataan “skor TP disembunyikan”. IMM menyembunyikan secara struktural (PDF peserta hanya agregat snapshot; skor per indikator hanya nama 3 prioritas tanpa angka, `lib/phase7-files.ts:820-835`) ditambah gerbang peran pada Excel internal (`components/phase7-report-workspace.tsx:756-793`). Keduanya sudah menyembunyikan skor mentah dari peserta/siswa dengan mekanisme berbeda.

### K9. Tinggi halaman UX: angka lama tidak bisa digabung jadi satu “sebelum”

- Subagent UX (10) menghitung klik dari kode pada sesi ini, tetapi **tidak mengukur tinggi px** karena butuh browser aktif dengan data dan viewport tertentu.
- Dokumen lama memberi angka tinggi dengan konteks berbeda: `docs/RENCANA-PERAPIAN-VISUAL-UIUX.md:55-63` (4 Desember 2026: Evaluasi kegiatan 3.794 px, Detail evaluasi 2.557 px, Laporan & Rapor 2.097 px, Peserta 3.765 px, Kerangka 10.174 px; ponsel 390 px: Dashboard 1.522 px, Laporan 2.483 px) dan `docs/STATUS-PRODUKSI-SATU-VERSI.md:13` (29 November 2026: halaman Evaluasi kegiatan FEB 2.581 px).
- **Putusan:** angka-angka itu dicantumkan di Bagian 11 **dengan tanggal dan konteksnya masing-masing**, bukan dirata-rata dan bukan diklaim sebagai pengukuran baru 1280 px/390 px untuk tiga tugas pada sesi ini. Pengukuran segar pada 1280 px dan 390 px untuk tiga tugas utama adalah syarat sebelum Batch 1 (Bagian 14 butir 11). Alasan jujur keterbatasan sesi ini sama dengan yang tercatat di `HANDOVER.md:73`: tanpa Supabase lokal aktif, halaman terproteksi mengalihkan ke `/login`, sehingga tinggi halaman berdata tidak bisa diukur di mesin ini.

## 5. Matriks Utama — istilah eRapor lawan istilah IMM

Cara baca kolom status:

- **sama persis**: tugas, arti, dan batas akses sama pada bukti tertulis.
- **dekat tapi beda arti**: ada fungsi yang mirip, tetapi tugas/batas berbeda pada bukti.
- **tidak ada padanan**: kandidat yang mirip namanya sudah diperiksa dan ditolak.
- **hanya di eRapor**: muncul di PDF, tidak ada pasangan di IMM.
- **hanya di IMM**: muncul di IMM, tidak ada di PDF (dirinci di Bagian 6).

Kolom rekomendasi memakai empat nilai yang diminta: pertahankan, ganti label saja, ganti dengan alias di glosarium, atau jangan ganti.

| # | Istilah eRapor verbatim (halaman PDF / tercetak) | Istilah IMM saat ini | Lokasi kode/tabel/RPC IMM | Status padanan | Risiko bila diganti | Rekomendasi |
|---|---|---|---|---|---|---|
| E01 | Administrator / Admin e-Rapor (PDF 18/4, 19/5) | Admin Sistem (`admin_system`) | `lib/roles.ts:3`; `lib/navigation.ts:6`; DB check `supabase/migrations/20261106180000...sql:3-4`; `is_admin_system` `20261029000000...sql:21` | dekat tapi beda arti | Admin eRapor dilarang input nilai guru (PDF 19/5); Admin IMM moderator penerbit. Label “Administrator” menyesatkan. Ganti nilai DB memutus literal role di RLS/RPC | pertahankan |
| E02 | Operator Dapodik; varian Operator Sekolah (PDF 18/4; PDF 16/2) | tidak ada. Impor/konfirmasi tes terpusat di Admin Sistem (`BLUEPRINT.md:104-105`) | tidak ada tabel operator; data master IMM dari admin kegiatan | hanya di eRapor | Menyamakan Operator dengan Admin IMM menghapus pemisahan isi-master vs pakai-aplikasi | jangan ganti |
| E03 | Guru Mapel / Guru Mata Pelajaran (PDF 19/5) | Observer; sebagian Instruktur penilai. Keduanya juga menandai nilai | `lib/roles.ts:5-6`; `lib/navigation.ts:8-9,107-111`; menu Observasi `lib/navigation.ts:108-110` | dekat tapi beda arti | Guru Mapel satu guru per kelas/mapel, nilai rapor akhir; Observer IMM penilai independen per indikator dengan moderasi koordinator. Nama “Guru Mapel” menghapus arti observasi multi-penilai | pertahankan |
| E04 | Wali Kelas (PDF 19/5; BAB VI mulai PDF 199/185) | tidak ada. Terdekat semu: Bidang Kader (salah padanan) | tidak ada role wali; `bidang_kader` di `lib/roles.ts:4` hanya rekap | hanya di eRapor | Wali eRapor mengelola kelas dan boleh cetak rapor; Bidang Kader dilarang `snapshot_data`/ekspor/terbit (`BLUEPRINT.md:95`). Menyamakan keduanya membuka akses secara makna | jangan ganti |
| E05 | Siswa (PDF 20/6; BAB VII PDF 247/233) | Peserta (`peserta`) | `lib/roles.ts:8`; `lib/navigation.ts:11`; RPC milik sendiri `20261112180000...sql:133-134` | dekat tapi beda arti | Siswa eRapor melihat nilai publish per semester 1–6; Peserta IMM direncanakan ringkasan sementara miliknya dan catatan pengembangan, akun belum dibagikan karena HTTP polos tanpa TLS (`BLUEPRINT.md:80,96`) | pertahankan. Alias di glosarium boleh: “Siswa di eRapor ≈ Peserta di IMM, tidak sama” |
| E06 | Koordinator Projek (PDF 19/5; PDF 66/52; PDF 190/176) | tidak ada. Nama koordinasinya saja dekat MoT/Master Observer | penugasan projek tidak ada; subrole di `lib/instructor-roles.ts:1-38` | hanya di eRapor | Koordinator Projek eRapor memberi nilai satu kelompok projek; MoT memimpin seluruh pelatihan. Menyamakan mengaburkan tanggung jawab | jangan ganti |
| E07 | Pembina Ekskul / Pembina Ekstrakurikuler (PDF 19/5; PDF 171/157) | tidak ada | tidak ada penilaian ekskul | hanya di eRapor | IMM tidak punya ekskul; label ini mengimpor domain sekolah yang tidak ada | jangan ganti |
| E08 | Pembimbing PKL (PDF 19/5; PDF 181/167) | tidak ada | tidak ada PKL/magang industri | hanya di eRapor | Mengimpor istilah PKL tanpa struktur kelompok/bimbingan mengarang fitur | jangan ganti |
| E09 | Asesor / Instruktur / Penguji Eksternal dari DUDI untuk UKK/PKL (PDF 84/70; PDF 93/79) | Instruktur IMM adalah akun login per kegiatan dengan 6 subrole (`lib/instructor-roles.ts:1-38`) | `instructor_event_assignments` `20261106180000...sql:15-22`; posisi `20261106190000...sql:8-9` | tidak ada padanan | False friend terkeras: “Instruktur” eRapor adalah data nama orang eksternal di formulir UKK, bukan akun penilai. Mengganti label Instruktur IMM menjadi makna ini merusak seluruh menu Profil Instruktur dan penugasan | jangan ganti |
| E10 | Penguji Internal UKK, “dari unsur guru di sekolah” (PDF 93/79) | tidak ada peran login semacam ini | tidak ada | hanya di eRapor | Penguji internal adalah kolom formulir UKK, bukan role IMM | jangan ganti |
| E11 | Kepala Sekolah sebagai data master dan penandatangan cetak (PDF 42/28; PDF 126; PDF 240/226); tidak ada di daftar 5 peran login PDF 18–20 | Pengesah pada PDF adalah Observer/Penilai/Instruktur, bukan kepala sekolah | `lib/phase7-files.ts:990-1021` (kartu `approvalCard` Observer/Penilai/Instruktur) | hanya di eRapor | Mengganti blok pengesahan ke Kepala Sekolah/Wali mengubah arti dokumen DAD yang tidak punya kepala sekolah | jangan ganti |
| E12 | Satuan Pendidikan jenjang SMK (PDF 15/1) | Kegiatan DAD (`events`) sebagai wadah induk | `events` `20261029010000...sql:2-13`; label Kegiatan `lib/navigation.ts:48-50` | dekat tapi beda arti | Satuan pendidikan adalah lembaga multi-tahun; Kegiatan adalah satu pelatihan bertanggal. Mengganti “Kegiatan” menjadi “Satuan Pendidikan” salah skala | pertahankan |
| E13 | Kelas / Rombongan Belajar (Rombel) dan Anggota Rombel (PDF 16/2; PDF 46) | tidak ada rombel. Terdekat hanya `group_name` teks bebas peserta | `participants.group_name` `20261112170000...sql:4-11` | hanya di eRapor | Rombel membawa wali kelas, kenaikan tingkat, dan rentang semester. IMM tidak punya struktur itu | jangan ganti |
| E14 | Semester, pilihan saat login dari Dapodik (PDF 25/11); rentang semester 1–6 (PDF 247/233) | Tahap: Screening, Pelatihan, Rencana Tindak Lanjut dalam satu Kegiatan | `lib/stage-labels.ts:2-13`; check stage `20261106140000...sql:2-3` | tidak ada padanan | Semester adalah periode kalender sekolah; Tahap adalah fase proses satu pelatihan 2–3 hari. Mengganti Tahap menjadi Semester menghancurkan alur Screening→Pelatihan→Tindak Lanjut | jangan ganti |
| E15 | Tahun Ajaran, mis. 2025/2026 Ganjil (judul aplikasi pada screenshot) | tidak ada konsep tahun ajaran; Kegiatan punya `starts_on`/`ends_on` | `events` `20261029010000...sql:2-13` | hanya di eRapor | Tahun ajaran menautkan kelas, kurikulum, dan batas fitur menurut tahun (mis. P5 sebelum 2025/2026) | jangan ganti |
| E16 | Mata Pelajaran / Mapel (PDF 19/5; PDF 48; PDF 160/146 “Pilih Mapel”) | Materi Pelatihan (AIK, Keislaman, Peribadahan, dst.) | `rubric_materials` `20261106170000...sql:2-9`; `docs/GLOSARIUM.md:31`; `BLUEPRINT.md:25` (6–9 materi, 2–3 hari) | dekat tapi beda arti | Mapel adalah subjek kurikulum sekolah per semester dari Dapodik dan tidak dapat dihapus; Materi adalah topik sesi DAD per kegiatan dengan rubrik sendiri. Label “Mapel” di menu IMM salah domain | pertahankan |
| E17 | Tujuan Pembelajaran (TP); checklist TP optimal dan TP perlu pendampingan, impor memakai T/R (PDF 156/142; PDF 160/146; PDF 163/149) | Indikator observasi berkode INT-01 s.d. KOM-04 (27 indikator trial) | `docs/TRIAL_DAD_COMPETENCY_FRAMEWORK.md:29-55`; master `20261111110000...sql:38-52`; rubrik `20261029070000...sql:34-40` | dekat tapi beda arti | TP adalah target per mapel/elemen CP sebagai dasar deskripsi; Indikator adalah perilaku teramati yang dinilai 1–5 dan dipetakan ke aspek/materi. Mengganti nama menghapus kode aspek (INT/REL/…) dan anchor perilaku | pertahankan. Alias glosarium boleh dengan catatan “tidak sama” |
| E18 | Kompetensi Dasar / KD — dicari, **0 kemunculan** di teks PDF | Indikator (lihat E17) | — | tidak ada padanan di PDF | Jangan memperkenalkan istilah KD seolah berasal dari PDF ini; PDF memakai TP, bukan KD | jangan ganti |
| E19 | Kurikulum Merdeka dan Kurikulum 2013 Revisi (PDF 15/1) | Kerangka Kompetensi DAD trial, **bukan standar resmi IMM** | `docs/TRIAL_DAD_COMPETENCY_FRAMEWORK.md:3`; `competency_frameworks` `20261111110000...sql:4-22` | dekat tapi beda arti | Kurikulum eRapor adalah rezim nasional per kelas/sekolah; kerangka IMM adalah master lokal trial yang disalin jadi rubrik kegiatan (`BLUEPRINT.md:43,46`) | pertahankan |
| E20 | Profil Pelajar Pancasila (P3), predikat 1–4: Mulai berkembang, Sedang Berkembang, Berkembang Sesuai Harapan, Sangat Berkembang (PDF 164–165/150–151) | tidak ada P3. Skala IMM 1–5 Sangat Kurang s.d. Sangat Baik (`lib/scoring.ts:12-19`) | tidak ada P3 | hanya di eRapor | Mengadopsi predikat 1–4 mengubah skala IMM 1–5 yang menjadi invarian | jangan ganti |
| E21 | Profil Lulusan (K2013 revisi) (PDF 19/5) | tidak ada | tidak ada | hanya di eRapor | Domain kurikulum sekolah; tidak ada struktur padanan di DAD | jangan ganti |
| E22 | Projek P5 lalu Kokurikuler mulai 2025/2026, dengan Koordinator Projek dan Rapor P5 (PDF 18–19/4–5; PDF 62/48) | tidak ada projek kurikulum. Terdekat hanya aktivitas konteks pengukuran DAD | aktivitas konteks di `docs/TRIAL_DAD_COMPETENCY_FRAMEWORK.md:59,70-72` | hanya di eRapor | P5/Kokurikuler adalah program projek per fase/kelompok dengan rapor tersendiri; aktivitas DAD (FGD, simulasi) bukan projek P5 | jangan ganti |
| E23 | Ekstrakurikuler dan Nilai Ekskul (PDF 19/5; PDF 171/157) | tidak ada | tidak ada | hanya di eRapor | — | jangan ganti |
| E24 | PKL: kelompok PKL, pembimbing internal, instruktur DUDI (PDF 96/82; PDF 181/167) | tidak ada. Terdekat hanya Penugasan Individu (`TRIAL...:72`) | tidak ada PKL | hanya di eRapor | Penugasan individu DAD bukan penempatan kerja industri | jangan ganti |
| E25 | UKK, Skill Passport, SKKNI, DUDI, Paket Kompetensi UKK (PDF 18/4; BAB IV I–K) | tidak ada | tidak ada UKK/Skill Passport | hanya di eRapor | Domain sertifikasi kejuruan sekolah | jangan ganti |
| E26 | Nilai Rapor diketik langsung skala 0–100 (PDF 160/146; PDF 163/149) | Skor indikator 1–5 diturunkan menjadi 0–100 dengan rumus `(skor aspek/5) x bobot` | `lib/scoring.ts:72` (konversi); `lib/phase6-scoring.ts:264-278` (rumus); `BLUEPRINT.md:65-66` | dekat tapi beda arti | Rentang akhir sama (0–100), level input beda. Mengganti cara input menjadi ketik angka akhir membuang skor per indikator, N/O, dan coverage | pertahankan |
| E27 | Deskripsi Ketercapaian Kompetensi digenerate otomatis dari checklist TP tertinggi/terendah, lalu dapat diedit (PDF 160–161/146–147) | Bukti observasi per penulis + narasi Evaluasi Kolektif; rekomendasi deterministik satu teks per peserta per jenis penilaian, wajib disetujui | `docs/GLOSARIUM.md:53-60`; `BLUEPRINT.md:70,108`; `lib/phase6-recommendations.ts:42-86` | dekat tapi beda arti | Deskripsi eRapor adalah teks jadi per mapel dari dua ujung checklist; narasi IMM adalah bukti per penulis dan keputusan koordinator. Mengganti nama menyembunyikan perbedaan sumber teks | pertahankan |
| E28 | Predikat P5: MB, SB, BSH, SAB (PDF 175/161; PDF 177/163) | Kategori agregat kata: Perlu pengembangan, Cukup, Baik, Sangat baik (bukan singkatan MB/SB) | `lib/scoring.ts:21-31` | hanya di eRapor | MB/SB/BSH/SAB adalah predikat perkembangan sub-elemen projek, bukan kategori skor akhir IMM | jangan ganti |
| E29 | Predikat kokurikuler: Berkembang, Cakap, Mahir (PDF 191/177) | tidak ada | tidak ada | hanya di eRapor | — | jangan ganti |
| E30 | “Kosongkan untuk sub elemen yang tidak teramati” pada P3 (PDF 165/151) | N/O / Belum diamati dibuang dari denominator coverage, bukan nol | `docs/GLOSARIUM.md:43`; `BLUEPRINT.md:51-53,62`; `lib/phase6-scoring.ts:231-240` | dekat tapi beda arti | Prinsip “kosong bila tidak teramati” mirip, tetapi aturan denominator, normalisasi bobot, dan coverage 80% hanya ada di IMM. Mengganti label N/O menjadi “kosong” menghilangkan aturan hitung | pertahankan |
| E31 | KKM / Kriteria Ketuntasan / remedial — dicari, **0 kemunculan** (kata “ketuntasan” hanya nama kolom popup, PDF 111/97; PDF 214/200) | tidak ada KKM/remedial sebagai gerbang; gerbang IMM adalah coverage, moderasi, keputusan manual, alasan | `BLUEPRINT.md:65-67`; `docs/GLOSARIUM.md:57-58,67` | tidak ada padanan di PDF | Jangan menyamakan ambang eRapor (yang tidak tertulis sebagai KKM) dengan keputusan Lulus manual IMM = tidak ada bukti di PDF | jangan ganti |
| E32 | Status Input Nilai dibuka/ditutup Administrator untuk semester itu (PDF 33/19, PNG `hal-033-033.png`) | Gate berlapis: penugasan + rubrik aktif + status submission per penilai | `docs/ALUR-PENILAIAN-KANONIK.md:24-28,76-80`; `app/dashboard/penilaian/assessment-actions.ts:222-226` | dekat tapi beda arti | Gate eRapor global per semester oleh admin; gate IMM per penugasan/kegiatan. Mengganti nama “Observasi” menjadi “Input Nilai” sambil mengimpor gate global mengubah siapa boleh mengisi | pertahankan |
| E33 | Input Nilai Rapor: ketik nilai, checklist TP, klik Simpan; atau Import Nilai Excel (PDF 160/146; PDF 162–164/148–150) | Observasi: autosave 700 ms, draf lokal, cek revisi, Kirim/Buka kembali; draf tidak dihitung | `docs/GLOSARIUM.md:45`; `docs/ALUR-PENILAIAN-KANONIK.md:42-56,74-80` | dekat tapi beda arti | eRapor simpan eksplisit satu guru; IMM autosave multi-penilai dengan konflik revisi. Nama menu sama-sama “input nilai” tetapi siklusnya beda | pertahankan |
| E34 | Nilai Tersimpan: cek dan Hapus nilai/deskripsi yang sudah tersimpan (PDF 169–170/155–156) | Terkunci setelah Terkirim; berubah lewat Buka kembali ke Draf | `app/dashboard/penilaian/assessment-actions.ts:101-106,284-288` | dekat tapi beda arti | Aksi Hapus eRapor menghapus nilai agar tidak tampil di rapor; IMM tidak menyediakan hapus nilai terkirim, hanya buka kembali dengan jejak revisi | pertahankan |
| E35 | Status Penilaian: jumlah data terinput per kelas/aspek; Statistik Nilai Rapor (PDF 108–109/94–95; PDF 195–196/181–182) | Progres submission per penilai dan rekap aspek; RPC progres satu baris ringkasan | `get_event_assessment_progress` definisi akhir `20261204230000...sql`; `docs/ALUR-PENILAIAN-KANONIK.md:82-96` | dekat tapi beda arti | Status eRapor adalah hitungan kelengkapan kelas; progres IMM adalah slot peserta x rubrik yang terisi penilai mana pun (keputusan 4 Desember 2026, `BLUEPRINT.md:55`) | pertahankan |
| E36 | Perkembangan Nilai Rapor semester 1 s.d. akhir/6 (PDF 110/96; PDF 196/182) | Nilai Sementara dari agregasi terkini; Peta kompetensi otomatis bukan hasil resmi | `docs/GLOSARIUM.md:70`; `BLUEPRINT.md:77-78` | dekat tapi beda arti | Perkembangan eRapor lintas semester; “Sementara” IMM lintas penilai dalam satu kegiatan dan belum snapshot | pertahankan |
| E37 | Nilai hanya yang “sudah dipublish” dapat dilihat siswa (PDF 20/6) | Snapshot Published saja yang menjadi rapor; Sementara tidak boleh diterbitkan (gate keras) | `publish_assessment_report` definisi akhir `20261205090000...sql:8`; `BLUEPRINT.md:79-80,88` | dekat tapi beda arti | Prinsipnya sama (terbit dulu baru terlihat), mekanismenya beda: izin file per siswa di eRapor vs baris publikasi snapshot per akun di IMM | pertahankan |
| E38 | Tampilkan pada siswa / Sembunyikan dari siswa per berkas (PDF 138/124; PDF 141; PDF 143; PDF 146/132) | Batalkan terbit: cabut baris publikasi + audit `unpublished`, snapshot/evaluasi tidak berubah, status kembali Final | RPC `20261129030000_unpublish...sql:10-30`; tombol `components/phase7-report-table.tsx:248-264`; `BLUEPRINT.md:89` | dekat tapi beda arti | “Sembunyikan” eRapor hanya visibilitas file hasil generate; “Batalkan terbit” IMM mencabut publikasi resmi beraudit. Mengganti label tombol menghilangkan arti audit | pertahankan |
| E39 | Cetak Langsung Rapor: 1 PDF gabungan sekelas; Generate Rapor Kelas ini per siswa; tombol Buat cetak ulang (PDF 240–241/226–227, PNG `hal-241-241.png`) | Unduh perorangan; massal = ZIP berisi PDF per peserta | `lib/phase7-files.ts:2077-2106`; audit ekspor `components/phase7-report-workspace.tsx:565-569,631-662` | dekat tapi beda arti | Bentuk massal beda (1 PDF gabungan vs ZIP banyak PDF) dan sumber beda (data hidup vs snapshot beku). Mengganti nama unduhan menjadi “Cetak Langsung” saja tidak berbahaya, tetapi mengimpor pola 1 PDF mengubah artefak | pertahankan. Nama tombol boleh alias glosarium bila perlu |
| E40 | Kirim Nilai ke Dapodik: Tes Koneksi, Kirim Matev, Kirim Nilai (per semester) (PDF 146–148/132–134) | tidak ada kirim ke sistem eksternal; ekspor lokal beraudit | `record_assessment_export` `20261124113000...sql:3-18` (audit lokal) | hanya di eRapor | IMM tidak terhubung Dapodik; istilah kirim keluar tidak punya tujuan | jangan ganti |
| E41 | Dashboard Administrator/Guru/Siswa dengan Status Kerja checklist (PDF 32–33/18–19; PDF 154–155/140–141, PNG `hal-033-033.png`, `hal-155-155.png`) | Dashboard per role + pengingat kesiapan data (banner persisten, aturan dapat diatur admin) | `lib/navigation.ts:30-35`; `BLUEPRINT.md:198` (`readiness_notice_rules`); `docs/GLOSARIUM.md:81,89` | dekat tapi beda arti | Kata “Dashboard” sama, isinya beda peran. Status Kerja eRapor adalah daftar pekerjaan aplikasi; pengingat IMM adalah kesiapan data per kegiatan | pertahankan |
| E42 | Web Service Dapodik / Ambil Data Dapodik (BAB IV C–D) | tidak ada Dapodik; data kegiatan dikelola di aplikasi | tidak ada webservice Dapodik | hanya di eRapor | Seluruh pola tarik-master dari Dapodik tidak ada padanan operasional di IMM | jangan ganti |
| E43 | Cetak Nilai Rapor: halaman nilai rapor siswa setelah semua input selesai (PDF 239–241/225–227) | Rapor individu dari snapshot Published (judul, profil, ringkasan, narasi, pengesahan, lampiran) | Judul `lib/phase7-files.ts:406`; profil `:419-456`; ringkasan `:470,501` | dekat tapi beda arti | Dokumen nilai per mapel + deskripsi (eRapor) vs dokumen observasi perilaku per aspek/materi (IMM). Mengganti judul bagian IMM menjadi istilah cetak eRapor mengaburkan isi | pertahankan isi. Ejaan judul dibahas di E54 |
| E44 | Pelengkap Rapor: halaman depan/belakang, identitas sekolah dan siswa (PDF 237; dirujuk PDF 239/249) | tidak ada berkas pelengkap terpisah; masthead+profil menyatu dalam satu PDF | `lib/phase7-files.ts:401-456` | hanya di eRapor | IMM tidak punya halaman depan/belakang sekolah | jangan ganti |
| E45 | Leger Nilai Rapor dalam File Excel, header mapel ringkas (PDF 235–237/221–223) | Excel Rekap Peserta (matriks peserta x aspek) dan lembar Rekap Materi | `components/phase7-report-workspace.tsx:691-737` | dekat tapi beda arti | Isi setara fungsional (matriks nilai), nama dan mode semua-semester beda. Mengganti nama lembar menjadi “Leger” saja berisiko rendah, tetapi tidak menambah arti | pertahankan. Alias glosarium boleh |
| E46 | Buku Induk: identitas + rekap awal s.d. akhir + ekskul + absensi (PDF 224–226) | tidak ada konsolidasi sejenis; Laporan Kegiatan adalah ringkasan acara | judul laporan kegiatan `lib/phase7-files.ts:405` | hanya di eRapor | Buku induk adalah arsip kumulatif sekolah multi-semester | jangan ganti |
| E47 | Transkrip Nilai Rapor: rekap semester awal hingga akhir (PDF 226–229) | Rekap Nilai Per Materi dalam satu kegiatan, status Final/Sementara | `lib/phase7-files.ts:700-786` | dekat tapi beda arti | Transkrip eRapor lintas semester; rekap IMM lintas materi dalam satu DAD. Nama “Transkrip” akan menyiratkan rentang yang tidak ada | pertahankan |
| E48 | Transkrip Nilai Ijazah: khusus wali kelas 12 semester 2, import/manual, nomor ijazah (PDF 229–235) | tidak ada ijazah/transkrip ijazah | tidak ada | hanya di eRapor | — | jangan ganti |
| E49 | Rapor Projek (P5) khusus sebelum 2025/2026 (PDF 244–246/230–232) | tidak ada rapor projek terpisah | tidak ada | hanya di eRapor | — | jangan ganti |
| E50 | Rapor PKL (PDF 242–243/228–229) | tidak ada | tidak ada | hanya di eRapor | — | jangan ganti |
| E51 | Halaman cetak: Tanggal Rapor, Kop Sekolah, Logo, Tanda tangan Kepala Sekolah dan Wali Kelas, Foto Siswa (PDF 240/226; BAB IV F) | Blok PENGESAHAN tiga kolom Observer/Penilai/Instruktur + tanggal disahkan; foto peserta ada dengan akses privat (bukan pengaturan cetak) | `lib/phase7-files.ts:984-1021`; foto `supabase/migrations/20261029060000...sql` | dekat tapi beda arti | Keduanya blok penandatangan di PDF, penandatangannya beda peran dan dasar wewenang. Mengganti label kolom pengesahan ke Kepala Sekolah/Wali salah dokumen | pertahankan |
| E52 | Kehadiran per semester, Kenaikan Kelas, Catatan Wali Kelas (PDF 205–206/191–192) | tidak ada kehadiran/kenaikan kelas/catatan wali untuk orang tua; catatan pengembangan per penulis bersifat privat panitia | `docs/GLOSARIUM.md:60`; `BLUEPRINT.md:34` | hanya di eRapor | Catatan wali eRapor untuk orang tua/siswa; catatan rinci IMM tidak otomatis masuk rapor dan tidak dibagikan ke peserta | jangan ganti |
| E53 | Backup dan Restore Data e-Rapor sebagai menu aplikasi (tercetak 135–138, Daftar Isi PDF 6; setara PDF 149–152) | Backup adalah operasi server/cron, bukan menu pengguna aplikasi | `docs/STATUS-PRODUKSI-SATU-VERSI.md:28` (cron dump harian) | hanya di eRapor | Menampilkan menu Backup di aplikasi IMM akan mengekspos operasi server ke pengguna | jangan ganti |
| E54 | **rapor** (ejaan pada seluruh PDF: 1.171 kata-utuh, `rapot` 0) | Judul PDF individu masih **RAPOT**; banner/footer/nama berkas sudah **Rapor** | `lib/phase7-files.ts:406` (RAPOT) vs `:1943` (RAPOR RESMI KADER), `:1963`, `:2081,2095`; glosarium masih menulis “Rapor / Rapot” `docs/GLOSARIUM.md:69` | sama persis (ejaan untuk dokumen yang sama) | Rendah maknanya, tinggi soal konsistensi: “RAPOT” terlihat salah eja bagi pembaca eRapor. Risiko teknis hanya pada generator PDF dan tes teksnya | **ganti label saja** pada Batch 2: judul PDF menjadi `RAPOR PERKEMBANGAN PESERTA DAD IMM` dan glosarium menulis `rapor` sebagai ejaan tunggal. Menunggu persetujuan pemilik butir 1 Bagian 14 |

## 6. Istilah yang hanya di IMM (tidak ada di PDF eRapor)

Istilah-istilah ini tidak punya padanan eRapor pada bukti teks. Menggantinya dengan istilah eRapor mana pun akan mengarang padanan.

| Istilah IMM | Lokasi | Status | Rekomendasi |
|---|---|---|---|
| `public` sebagai role non-login dengan agregat aman ambang 10 per komisariat dalam satu kegiatan | `lib/roles.ts:9`; `lib/navigation.ts:5,30`; ambang di `BLUEPRINT.md:97-98`; RPC allowlist `20261127010000...sql:72-73,106-110` | hanya di IMM | pertahankan. Nilai `public` bukan nilai DB yang sah (check DB tanpa `public`, `20261106180000...sql:4`); jangan jadikan profil |
| `bidang_kader` penerima rekap saja tanpa `snapshot_data`, bukti, catatan rinci, ekspor | `lib/roles.ts:4`; `BLUEPRINT.md:68,95,160`; DTO Kader `lib/report-snapshot-dto.ts:104-123` | hanya di IMM | pertahankan. Jangan labeli Wali Kelas (E04) |
| `komisariat` pengaju peserta dengan Surat Mandat dan status pengajuan sendiri | `lib/roles.ts:7`; `BLUEPRINT.md:116-153`; RPC pengajuan `20261029100000...sql:197-262` | hanya di IMM | pertahankan |
| MoT, Vice MoT | `lib/instructor-roles.ts:3-13,43-56` | hanya di IMM | pertahankan |
| IoT, Vice IoT (isi Observasi, tidak lihat rekap lengkap; pengecualian Peringkat) | `lib/instructor-roles.ts:15-25,57-70`; `BLUEPRINT.md:109,186`; moderator check `20261112170000...sql:20-21` | hanya di IMM | pertahankan. Jangan labeli Guru Mapel/pembina (E03/E07). Kepanjangan IoT menunggu keputusan K3 |
| Master of Observer, Vice Observer (koordinator penilai dan moderator) | `lib/instructor-roles.ts:27-37,71-84` | hanya di IMM | pertahankan |
| Tahap Screening/Pelatihan/Rencana Tindak Lanjut | `lib/stage-labels.ts:2-13` | hanya di IMM (Semester E14 bukan padanan) | pertahankan |
| Rubrik berversi + Aspek INT/REL/HUM/PAR/DIS/KOM + 27 indikator trial | `docs/TRIAL_DAD_COMPETENCY_FRAMEWORK.md:3,15-55`; `rubric_versions` `20261029070000...sql:2-12` | hanya di IMM (kata “rubrik” 0 di PDF) | pertahankan |
| Skor 1–5, N/O dibuang, coverage ≥80%, rumus berbobot, kategori 60/75/90 | `lib/scoring.ts:12-31`; `lib/phase6-scoring.ts:174,231-278`; `BLUEPRINT.md:51-66` | hanya di IMM (E26/E30 hanya dekat sebagian) | pertahankan |
| Moderasi selisih ≥2 poin, nilai asli tidak ditimpa | `docs/GLOSARIUM.md:53`; policy `20261112170000...sql:113,136` | hanya di IMM | pertahankan |
| Evaluasi Kolektif + keputusan manual tiga pilihan + alasan ≥10 karakter | `docs/GLOSARIUM.md:54,57-58`; `lib/decision-labels.ts:3-5`; `BLUEPRINT.md:67` | hanya di IMM | pertahankan |
| Snapshot immutable, status Final/Sementara, Published dari baris publikasi, Batalkan terbit beraudit | `docs/GLOSARIUM.md:66-71`; trigger `20261112170000...sql:330-333`; unpublish `20261129030000...sql:10-30` | hanya di IMM (E38 hanya dekat) | pertahankan |

## 7. False friend yang harus ditulis di glosarium (bahan Batch 0)

1. **Instruktur**: IMM = akun penilai/koordinator per kegiatan. eRapor = data nama orang DUDI pada formulir UKK/PKL (E09).
2. **Observer vs Guru Mapel**: sama-sama menilai, dasar hak beda (penugasan kegiatan vs ampuan kelas/mapel) dan siklus beda (multi-penilai + moderasi vs satu guru per mapel) (E03).
3. **Materi vs Mata Pelajaran/Mapel**: topik sesi DAD vs subjek kurikulum sekolah (E16).
4. **Tahap vs Semester**: fase proses satu kegiatan vs periode kalender sekolah (E14).
5. **Indikator vs Tujuan Pembelajaran**: item observasi berskor vs target per mapel pembuat deskripsi (E17).
6. **Penilaian vs Input Nilai Rapor**: “Penilaian” IMM bisa berarti mengatur rubrik (halaman Pengaturan Penilaian) atau mengisi skor (Observasi); “Input Nilai Rapor” eRapor berarti ketik angka akhir 0–100. Jangan samakan nama menu (E33).
7. **Admin Sistem vs Administrator**: moderator penerbit vs pengelola referensi yang dilarang input nilai (E01).
8. **Peserta vs Siswa**: terikat kegiatan DAD vs terikat rombel/semester (E05).
9. **Kegiatan vs Kelas/Rombel**: wadah tertinggi IMM vs kelompok siswa tahunan (E12/E13).
10. **Rapor vs Rapot**: maksud sama, ejaan resmi PDF adalah `rapor` (0 kemunculan `rapot`); IMM saat ini campur (E54).

## 8. Dampak data: label saja, dokumentasi saja, atau wajib migrasi?

Klasifikasi dipakai: **(a)** label UI/PDF/Excel saja, **(b)** glosarium/dokumentasi saja, **(c)** perubahan skema/RLS/RPC wajib migrasi + rollback + tes SQL.

Temuan struktural penting dari telusuran 73 migrasi:

- Tidak ada enum PostgreSQL untuk istilah-istilah ini. Semua berbentuk `text check (...)`. Contoh role: `profiles.role` di `supabase/migrations/20261029000000_initial_profiles_rls.sql:5`, lalu ditambah `instruktur` di `20261106180000...sql:3-4`. `public` hanya ada di tipe TS.
- Literal status submission `draft/submitted/finalized` ada di `assessment_submissions.status` (`20261111160000...sql:8`). Kata yang sama di tabel lain punya siklus berbeda (`collective_evaluations` hanya `draft/finalized`), jadi penggantian label tidak boleh disamakan antar-tabel.
- Snapshot **tidak punya kolom status**. Status hidup di dalam JSON `snapshot_data` (`ready_for_collective_evaluation` vs `provisional`) dan “Published” berarti ada baris di `assessment_report_publications`. Mengganti string JSON itu adalah kategori (c) dan tidak bisa ditulis ulang pada snapshot lama karena trigger melarang UPDATE/DELETE (`20261112170000...sql:330-333`).
- Sebagian nama pada rapor Published diambil dari **join live**, bukan salinan snapshot: nama event/peserta dan `indicator_names`/`version_info` di `get_my_published_assessment_report` (`20261112180000...sql:110-131`). Mengubah data `name` rubrik/indikator ikut mengubah PDF lama walau `snapshot_data` utuh.
- Label tahap dibakar di dalam satu RPC (`case rv.stage when 'training' then 'Pelatihan'`) di `20261112180000...sql:128`. Mengubah teks itu saja sudah kategori (c).

Klasifikasi per keluarga istilah:

| Keluarga istilah | Klasifikasi bila mengikuti eRapor | Alasan ringkas |
|---|---|---|
| Role tampil (`roleLabels`, label subrole) | (a) bila hanya teks tampil; (c) bila nilai `profiles.role`/`position` diganti | RLS/RPC memeriksa literal nilai (`is_admin_system`, `is_assessment_moderator`). Dokumen ini merekomendasikan tidak mengganti nilai sama sekali |
| Status Draf/Terkirim/Selesai, Snapshot Final/Sementara/Published | (a) bila label komponen saja; (c) bila literal status/String JSON diganti | Status menentukan hitung agregasi dan gate terbit |
| Tahap `screening/training/follow_up` | (c) bila literal diganti; (a) hanya pelabelan di luar RPC `:128` | Indeks parsial per stage dan CASE RPC terikat literal |
| Judul/bagian PDF dan nama lembar Excel | (a) | Generator membaca snapshot apa adanya; teks judul tidak masuk skema (kecuali join live di atas) |
| Penjelasan arti istilah | (b) | Glosarium/dokumen, tanpa perubahan perilaku |
| Kegiatan/Materi/Indikator sebagai data (`events.name`, `rubric_materials.name`, `competency_indicators`) | (c) dalam efek tampilan walau tanpa migrasi | Data nama ikut tercetak dari join live; mengubah data mengubah artefak lama |

Cara membuktikan snapshot/PDF Published lama tetap terbaca persis (untuk Batch 2, dan wajib untuk Batch 3 bila kelak disetujui):

1. Bekukan baseline sebelum perubahan: unduh PDF dari snapshot Published yang sama, hitung SHA-256, bandingkan ke `docs/baseline-pdf-sha256.csv` (snapshot acuan `39d48a66-...` revision 1, `snapshot_data_sha256` `9dd3881e...` sama di semua baris).
2. Jaminan data tidak berubah: trigger menolak UPDATE/DELETE snapshot; RPC rapor mengembalikan `snapshot_data` apa adanya.
3. Tes SQL yang relevan tetapi terbatas: `supabase/tests/dad_reporting_phase7.sql:7` hanya memeriksa keberadaan nama RPC; perilaku dibuktikan lebih kuat oleh `supabase/tests/rpc_contract_behavior.sql:69-130` dalam transaksi rollback.
4. Setelah perubahan teks PDF (mis. RAPOT→RAPOR): sidik PDF pasti berubah walau data sama. Protokol yang benar adalah **tambah baris baseline baru** dengan `audit_id` dan `source` baru, baris lama tetap utuh, `snapshot_data_sha256` tetap sama (preseden `docs/RENCANA-LAYOUT-PDF.md:114-118`). Bila syaratnya PDF lama byte-identik, label baru tidak boleh diterapkan surut ke snapshot Published lama.

Kesimpulan dampak data: **tidak ada temuan yang mewajibkan Batch 3 (perubahan skema)**. Seluruh usulan yang layak pada dokumen ini adalah kategori (a) dan (b).

## 9. Keamanan dan privasi: invarian yang tidak boleh dilonggarkan oleh istilah

Perubahan label UI saja tidak mengubah hak akses server/RLS. Perubahan nilai role/position atau perubahan makna ikut eRapor adalah yang berbahaya. Invarian berikut tetap berlaku penuh setelah revamp istilah apa pun:

1. **Bidang Kader hanya rekap**, tanpa `snapshot_data`, bukti, catatan rinci, `evaluate`, atau ekspor (`BLUEPRINT.md:68,95,160`; policy terbaru mencabut Kader dari snapshot, `20261124150000...sql:6-11`; DTO Kader tanpa indikator/bukti privat, `lib/report-snapshot-dto.ts:104-123`). Padanan eRapor terdekat, Wali Kelas, justru boleh cetak rapor — sebab itu jangan pernah melabeli Kader sebagai Wali Kelas.
2. **IoT/Vice IoT mengisi Observasi tetapi tidak melihat rekap penilaian lengkap** (`BLUEPRINT.md:186`; moderator hanya MoT/Vice MoT/Master Observer/Vice Observer, `20261112170000...sql:20-21`). Pengecualian tertulis: halaman Peringkat boleh untuk IoT/Vice IoT atas keputusan pemilik 28 November 2026 (`BLUEPRINT.md:109`; RPC peringkat `20261129010000...sql:19,28-33`). Pengecualian ini tidak melonggarkan larangan rekap.
3. **Publik hanya agregat aman**, ambang 10 per komisariat dalam satu kegiatan, tanpa identitas/skor individu (`20261127010000...sql:72-73,106-110,114-115` grant `anon` hanya untuk fungsi agregat ber-allowlist).
4. **Akun dan rapor Peserta belum dibagikan** karena produksi HTTP polos tanpa TLS (`docs/STATUS-PRODUKSI-SATU-VERSI.md:29,69`). Jalur teknisnya sudah terikat kepemilikan (`account_user_id = auth.uid()` + role `peserta`, `20261112180000...sql:133-134`), tetapi membuka akses mengikuti model Siswa eRapor **belum aman operasional** sampai ada domain/TLS. Prinsip eRapor searah (terbit + izin + milik sendiri, PDF 20/6 dan PDF 249/235) tidak mengubah keputusan prasyarat TLS ini.
5. **Admin Sistem IMM adalah moderator penerbit**; ini kebalikan dari larangan input nilai pada Administrator eRapor (PDF 19/5). Jangan mengimpor makna itu dengan label.

## 10. UX: hitungan klik dari kode, dan status tinggi halaman

Definisi hitung subagent UX: satu langkah = satu klik Link/tombol/`summary`, atau satu interaksi pilih pada `<select>` native. Ketikan teks tidak dihitung. Angka adalah minimum jalur normal; cabang kondisional ditulis terpisah. Sumber: kode sumber (`app/dashboard/observasi/`, `app/dashboard/evaluasi/`, `app/dashboard/penilaian/`), bukan browser.

### (a) Observer mengisi Observasi — `app/dashboard/observasi/page.tsx`

Urutan wajib: klik kegiatan (link `eventId`, `:314-325`) → klik tahap (`:376-385`) → khusus Pelatihan klik materi (`:412-420`) → klik jenis penilaian (`:466-487`). Lalu per peserta: klik summary kartu (`components/observation-participant-card.tsx:96-107`), pilih skor dropdown per indikator (`assessment-rating-cell.tsx:320-336`), klik Kirim per peserta (`submission-controls.tsx:50-58`).

Minimum: **Pelatihan 4 klik navigasi; Screening/Rencana Tindak Lanjut 3 klik navigasi; lalu +1 buka kartu, +1 pilih per indikator, +1 kirim, per peserta.** Autosave 700 ms per sel (`assessment-rating-cell.tsx:220-253`), tanpa tombol simpan per indikator.

Struktur daftar panjang (bukti pola, bukan px): semua peserta dirender sekaligus `participants.map` (`page.tsx:563`); satu kartu besar per peserta berisi aspek berurutan dan indikator grid dua baris (`observation-participant-card.tsx:144-221`; CSS `app/styles/views.css:1237-1243,1318-1325`); pemilih kegiatan/tahap/materi/jenis memakai opsi besar (`views.css:1841-1852`).

### (b) Koordinator menyelesaikan Evaluasi Kolektif sampai terbit — `app/dashboard/evaluasi/`

Urutan wajib jalur gabungan: klik kegiatan (`page.tsx:586-602`) → buka `<details>` Pilih peserta (`:750-751`) → klik peserta (`:753-767`) → pilih Keputusan kelulusan (`components/evaluation-decision-form.tsx:185-201`) → klik tombol “Setujui, finalisasi, terbitkan, dan unduh rapor” (`:230-238`) → klik OK dialog konfirmasi (`components/confirm-submit-button.tsx:21-26`).

Minimum: **3 klik sampai formulir peserta muncul, lalu 1 pilih keputusan + 1 klik tombol + 1 klik OK = 6 langkah.** Tambahan kondisional: buka “Catatan lanjutan” +1 (`evaluation-decision-form.tsx:144-148`); tiap moderasi terbuka +3 klik (buka summary, pilih status, simpan; `page.tsx:1060-1061,1123-1137,1184-1205,1274-1276`); rekomendasi otomatis tiga klik terpisah dan bersifat kondisional, bukan syarat keras terbit pada kode saat ini (`page.tsx:1373-1428`; syarat keras hanya coverage, moderasi selesai, keputusan dan alasan, `actions.ts:849-869`).

Struktur daftar panjang: satu Link besar per peserta di dalam `<details>` (`:752-767`); moderasi dirender sebelum formulir keputusan (`:1051-1290` lalu `:1293,1328-1338`) sehingga indikator moderasi banyak mendorong formulir ke bawah; tabel ringkasan scroll horizontal (`views.css:2641-2650`).

### (c) Admin mengatur rubrik — `app/dashboard/penilaian/page.tsx`

Urutan wajib: klik kegiatan (`:218-290`) → klik tahap (`:639-654`) → khusus Pelatihan klik materi (`:709-726`) → klik jenis penilaian (`:904-920`) → bila belum ada draf, klik Buat versi draf (`:991-1028`). Lalu kartu versi muncul (`:1148-1160`); pemilih Kerangka DAD terbuka default untuk draf Pelatihan (`framework-rubric-picker.tsx:77-78`, checkbox per aspek/indikator `:113-156`); tombol Aktifkan versi menutup tugas (`rubric-version-card.tsx:475-486`).

Minimum sampai kartu rubrik muncul: **Pelatihan 4 klik bila draf sudah ada, 5 bila belum ada; Screening/Rencana Tindak Lanjut satu langkah lebih sedikit.** Materi baru atau jenis baru masing-masing +1 submit (`page.tsx:822-859,921-965`).

Struktur daftar panjang: kotak penugasan Observer dan Instruktur (`:463-632`) tampil **sebelum** pemilih tahap (`:633-657`) pada halaman yang sama; daftar materi satu baris lengkap per materi (`:709-821`); pemilih kerangka satu fieldset per aspek terbuka default (`framework-rubric-picker.tsx:110-149`); kartu versi bertumpuk per aspek/indikator (`rubric-version-card.tsx:165-447`).

### Tinggi halaman: apa yang terbukti dan apa yang belum

Belum terukur segar pada sesi ini untuk tiga tugas di atas pada 1280 px dan 390 px (lihat K9). Angka lama yang tercatat, masing-masing dengan konteksnya:

| Sumber | Halaman dan konteks | Tinggi tercatat |
|---|---|---:|
| `docs/RENCANA-PERAPIAN-VISUAL-UIUX.md:55-63` (4 Desember 2026) | Evaluasi kegiatan; Detail evaluasi peserta; Laporan & Rapor; Peserta; Kerangka (viewport tidak dinyatakan per baris pada tabel itu) | 3.794 px; 2.557 px; 2.097 px; 3.765 px; 10.174 px |
| Sumber sama | Dashboard ponsel 390 px; Laporan ponsel 390 px | 1.522 px; 2.483 px |
| `docs/STATUS-PRODUKSI-SATU-VERSI.md:13` (29 November 2026) | Evaluasi kegiatan FEB, akun Instruktur MoT, 1 moderasi tertutup | 2.581 px |

Makna untuk gate revamp: usulan label/navigasi pada Batch 1 **tidak boleh diklaim lebih pendek** hanya karena terasa rapi. Sebelum Batch 1 disetujui, tiga tugas di atas harus diukur segar pada 1280 px dan 390 px dengan data yang sama sebelum dan sesudah perubahan (metode di Bagian 13). Hitungan klik di atas adalah baseline “sebelum” dari kode; tinggi “sebelum” yang dapat dipertanggungjawabkan harus datang dari pengukuran browser itu, bukan dari tabel lama.

#### Pengukuran segar 10 Desember 2026 (read-only di produksi, agent-browser)

Atas permintaan pemilik, pengukuran dijalankan pada produksi `http://43.173.33.195:8080/` dengan akun QA produksi, tanpa mengisi skor dan tanpa klik Kirim/terbit/simpan. Stack lokal (Supabase `54321`, Next `3100`/`3000`) tidak berjalan di mesin ini saat pengukuran.

| Tugas | Klik nyata sampai formulir tampil | Tinggi 1280×800 | Tinggi 390×844 |
|---|---|---:|---:|
| Observasi (Observer QA, FEB 2026, Pelatihan → Ke-IMM-an → Observasi Rubrik aktif, 35 peserta) | 5 (sidebar Observasi + kegiatan + tahap + materi + jenis); +1 membuka kartu peserta pertama | grid tertutup 3.034 px; kartu pertama terbuka 4.436 px | 3.264 px; kartu terbuka 5.438 px |
| Evaluasi Kolektif (Instruktur QA, kegiatan sama, peserta pertama dari 35) | 4 (sidebar Evaluasi + kegiatan + buka Pilih peserta + peserta) | tanpa peserta terpilih 1.984 px; formulir tampil 2.504 px | formulir tampil 3.513 px |
| Penilaian Admin (lokal, 10 Des 2026 sesi UI/UX; baseline 1280 dikoreksi dari pengukuran dini 1.670 ke 3.103 px) | 4 klik dalam halaman ke kartu rubrik (kegiatan, tahap, materi, jenis); +1 per panel yang dibuka | sesudah revamp UI/UX: 1.640 px (sebelum 3.103 px) | sesudah: 2.082 px (sebelum 5.730 px) |

`scrollWidth == clientWidth` pada semua pengukuran di atas (tidak ada overflow horizontal). Penilaian tidak terukur karena URL langsung sebagai Instruktur dialihkan ke dashboard, tidak ada akun Admin QA produksi, dan stack lokal tidak berjalan; baseline klik Admin dari kode (4–5 klik) tetap berlaku. Ukur ulang Penilaian bila stack lokal aktif atau akun Admin QA tersedia.

## 11. Rencana per batch

Prinsip: Batch 3 (skema) **tidak direkomendasikan sama sekali** berdasarkan bukti saat ini. Batch 1 sengaja kecil: review ini menolak hampir semua adopsi label eRapor untuk menu/role.

### Batch 0 — Glosarium dan dokumentasi saja (kategori b)

Tujuan: mencatat padanan dan false friend supaya istilah eRapor tidak disalahartikan, tanpa mengubah perilaku aplikasi.

Berkas yang disentuh bila nanti disetujui:

- `docs/GLOSARIUM.md`: tambah subbagian “Istilah eRapor SMK yang bukan padanan IMM” berisi 10 false friend Bagian 7 dengan rujukan halaman PDF; tulis ejaan tunggal `rapor` bila butir 1 Bagian 14 disetujui; catat pertentangan kepanjangan IoT (K3) hanya setelah pemilik memutuskan.
- `docs/MATRIKS-RPC-AKSES.md`: perbarui baris `publish_assessment_report` ke definisi akhir `20261205090000` (K2).
- Dokumen ini (`docs/RENCANA-REVAMP-ISTILAH-ERAPOR-SMK.md`): status diubah dari rencana menjadi diterima/ditolak per butir keputusan.
- (Opsional, keputusan butir 12) `docs/revamp-kajian-erapor-sms/`: simpan hanya `pdfinfo.txt`, `sha256.txt`, dan daftar PNG/tabel halaman yang relevan; PDF 55 MB dan 267 teks per halaman tidak wajib masuk git bila pemilik memilih hemat repo.

Risiko: rendah. Risiko utama adalah salah tulis padanan menjadi seolah sama; mitigasinya format tabel false friend di atas.

Verifikasi: `git diff` hanya menyentuh berkas dokumentasi di atas; grep ulang `file:line` pada tabel false friend; tidak ada perubahan kode sehingga `npm run check`/`build` tidak menjadi bukti batch ini (tetap boleh dijalankan sebagai sanity, lihat Bagian 13).

### Batch 1 — Label UI saja (kategori a), lingkup kecil dan menunggu keputusan per butir

Tujuan: hanya label tampil yang pemilik setujui satu-satu. Rekomendasi dokumen ini: **jangan adopsi label menu/role eRapor** (Administrator, Guru Mapel, Wali Kelas, Siswa, Semester, Mapel, Input Nilai Rapor). Kandidat yang tersisa bersifat konsistensi internal, bukan adopsi eRapor:

- Penyeragaman label `follow_up` pendek/panjang (hanya bila pemilik memilih di butir 3; berkas `lib/stage-labels.ts` dan pemakainya).
- Ketidakseragaman label menu vs judul halaman yang sudah ada sebelum kajian ini (mis. menu “Evaluasi Kolektif” `lib/navigation.ts:73-75` vs judul “Rekap dan Evaluasi DAD” `app/dashboard/evaluasi/page.tsx:564`; menu “Profil Instruktur” vs judul “Daftar Instruktur”) — hanya bila pemilik memprioritaskan batch konsistensi terpisah; bukan tuntutan eRapor.

Berkas yang disentuh bila nanti disetujui (sesuai butir yang dipilih): `lib/navigation.ts` (`roleLabels`/`navDestinations`), `lib/stage-labels.ts`, `lib/instructor-roles.ts` (hanya `label`, tidak pernah `id`), `app/dashboard/pengguna/page.tsx:13-20` (pasangan label role), komponen pemakai label (`components/app-shell.tsx` dan sejenisnya). **Tidak ada berkas migrasi/SQL.**

Risiko: sedang pada makna (label benar secara teknis dapat menyesatkan), rendah pada data selama nilai DB tidak disentuh. Risiko UX: klaim “lebih pendek” wajib dibuktikan dengan pengukuran sebelum/sesudah (K9).

Verifikasi (Bagian 13): PowerShell `npm.cmd run check` dan `npm.cmd run build` lolos; ukur ulang klik + tinggi tiga tugas pada 1280 px dan 390 px dengan data sama; buktikan tidak ada perubahan nilai role/position (grep literal DB tidak berubah).

### Batch 2 — PDF dan Excel (kategori a), satu perubahan istilah yang direkomendasikan

Perubahan yang direkomendasikan (menunggu butir 1 Bagian 14):

- Judul PDF individu `lib/phase7-files.ts:406`: `RAPOT PERKEMBANGAN PESERTA DAD IMM` → `RAPOR PERKEMBANGAN PESERTA DAD IMM`.
- Tes teks ikut diubah: `tests/phase7-files.test.ts:59` (dan pemeriksaan lama tetap berlaku: judul lama `RAPOT DAD KADER` tidak muncul, `:85`).
- Glosarium: `docs/GLOSARIUM.md:69` menjadi ejaan tunggal `rapor` (bila Batch 0 juga disetujui).
- Nama berkas dan footer sudah memakai `Rapor` (`lib/phase7-files.ts:1963,2081,2095`), tidak diubah.
- Bagian PDF lain (`RINGKASAN HASIL OBSERVASI`, `RINGKASAN PERKEMBANGAN`, `KEKUATAN UTAMA`, `AREA PENGEMBANGAN`, `REKOMENDASI PENDAMPINGAN`, pengesahan Observer/Penilai/Instruktur, lampiran grafik dan satu tabel `REKAP NILAI PER MATERI`) **dipertahankan**; tidak ada padanan eRapor satu-satu (E43–E51). Nama lembar Excel (`Rekap Peserta`, `Rekap Materi`, `Evaluasi Akhir`, `Internal Observer` di `phase7-report-workspace.tsx:691-793`) dipertahankan; “Leger” hanya alias glosarium (E45).

Berkas yang disentuh: `lib/phase7-files.ts`, `tests/phase7-files.test.ts`, `docs/GLOSARIUM.md`, dan `docs/baseline-pdf-sha256.csv` (baris baru).

Risiko: rendah pada data (snapshot tidak berubah), sedang pada artefak: sidik PDF berubah sehingga baseline baru wajib; snapshot Published lama yang dicetak ulang akan memakai judul baru — pemilik harus memutuskan apakah itu diinginkan atau apakah PDF lama harus tetap byte-identik (Bagian 8 butir 4).

Verifikasi (Bagian 13): `npm.cmd run check` dan `npm.cmd run build` di PowerShell Windows; generate PDF dari fixture `tests/phase7-files.test.ts`, lalu `pdftotext -layout` dan buktikan `RAPOR PERKEMBANGAN PESERTA DAD IMM` muncul, `RAPOT PERKEMBANGAN` hilang, angka skor dan status Final/Sementara persis sama dengan sebelum perubahan; tambah baris baseline baru tanpa menghapus baris lama.

### Batch 3 — Skema/RLS/RPC (kategori c): TIDAK DIREKOMENDASIKAN

Tidak ada bukti yang mewajibkan perubahan skema. Batch ini hanya ditulis sebagai pagar bila pemilik kelak meminta penggantian nilai tersimpan (role, status, stage, string JSON snapshot) mengikuti eRapor — sesuatu yang dokumen ini sarankan untuk **tidak dilakukan**.

Bila kelak dipaksakan, paket minimalnya wajib berisi: migrasi baru di `supabase/migrations/`, rollback di `supabase/rollback/`, perubahan semua pemanggil TS/SQL untuk literal yang diganti, tes SQL (`npm run test:sql`) termasuk uji RLS lintas role dan perilaku RPC, serta rencana snapshot lama (string JSON lama tidak dapat ditulis ulang; generator harus membaca dua versi atau snapshot lama tetap memakai label lama). Verifikasi Windows: `npm.cmd run check`, `npm.cmd run build`, `npm run test:sql`, plus bandingkan hash `snapshot_data` sebelum/sesudah (Bagian 8).

## 12. Sintesis akhir: apa yang sebenarnya layak diadopsi dari eRapor?

1. **Ejaan `rapor`** — satu-satunya adopsi istilah yang bersih: kata yang sama untuk dokumen yang sama, dan PDF sumber konsisten memakainya (E54). Batch 2.
2. **Prinsip, bukan nama**: siswa/peserta hanya melihat yang sudah terbit dan miliknya (E37) sudah diterapkan IMM dengan mekanisme yang lebih kuat (publikasi snapshot + kepemilikan akun). Tidak ada perubahan nama yang perlu diambil dari prinsip ini.
3. **Pola generate per siswa + cetak ulang satu siswa** (E39) sudah punya padanan fungsi di IMM (unduh perorangan + massal ZIP). Nama tombolnya boleh dicatat sebagai alias glosarium, bukan diganti.
4. **Selebihnya ditolak dengan bukti**: role, semester, mapel, TP, predikat P3/P5, KKM (tidak tertulis), moderasi, snapshot, kirim Dapodik, leger/transkrip/buku induk sebagai nama dokumen IMM — semuanya hanya dekat sebagian atau hanya ada di satu sisi. Mengadopsinya akan mengimpor domain sekolah (rombel, wali kelas, kenaikan kelas, UKK/PKL) yang tidak ada di DAD.

## 13. Resep verifikasi untuk batch nanti (tidak dijalankan sebagai bukti pada tahap rencana ini)

Target pengembangan adalah Windows/PowerShell menurut `AGENTS.md` repo. Perintah yang diminta pengguna untuk batch label/PDF:

```powershell
npm.cmd run check
npm.cmd run build
```

Batch 2 (PDF) tambahan, dengan contoh rapor dari fixture:

```powershell
npm.cmd run test:phase7
# generate PDF dari fixture tests/phase7-files.test.ts ke berkas contoh, lalu:
pdftotext -layout contoh-rapor.pdf contoh-rapor.txt
Select-String -Path contoh-rapor.txt -Pattern "RAPOR PERKEMBANGAN PESERTA DAD IMM"
Select-String -Path contoh-rapor.txt -Pattern "RAPOT PERKEMBANGAN"
```

Hasil yang benar: pola pertama ditemukan, pola kedua tidak ditemukan, dan seluruh angka skor/status (termasuk label Final/Sementara pada `REKAP NILAI PER MATERI`) identik dengan PDF sebelum perubahan pada snapshot yang sama. Tambah baris baru di `docs/baseline-pdf-sha256.csv`; jangan hapus baris lama.

Batch 1 (label UI) tambahan — pengukuran UX sebelum/sesudah pada data yang sama:

- Jalankan aplikasi lawan Supabase lokal/DEV dengan data simulasi yang sama.
- Untuk tiga tugas Bagian 10, catat jumlah klik (metode: hitung dari kode ditambah observasi browser) dan tinggi halaman `document.documentElement.scrollHeight` pada viewport 1280 px dan 390 px, dengan sesi dan kegiatan yang sama sebelum dan sesudah.
- Batch 1 hanya boleh diklaim “lebih pendek” bila kedua angka itu turun atau sama dengan alasan tertulis; bila tinggi/klik naik, label tidak dipasang.

Batch 3 (hanya bila kelak disetujui, tidak direkomendasikan):

```powershell
npm.cmd run check
npm.cmd run build
npm run test:sql
```

ditambah migrasi di `supabase/migrations/`, rollback di `supabase/rollback/`, dan bukti hash `snapshot_data` tidak berubah (Bagian 8).

## 14. Keputusan istilah yang menunggu persetujuan pemilik, satu per satu

Tidak ada butir di bawah yang dianggap sudah diputus. Beri jawab per nomor (“setuju rekomendasi” / “tolak” / pilihan lain).

1. **Ejaan PDF**: ganti judul `RAPOT PERKEMBANGAN PESERTA DAD IMM` menjadi `RAPOR ...` pada Batch 2 dan tulis ejaan tunggal `rapor` di glosarium? Rekomendasi: **ya**. Konsekuensi: PDF Published lama yang dicetak ulang ikut berubah judulnya; baseline PDF bertambah baris baru.
2. **Kepanjangan IoT**: *Instructor of Training* (glosarium) atau *Imam of Training* (kode)? Rekomendasi: belum memilih; putus sebelum Batch 0 menyentuh glosarium.
3. **Label `follow_up`**: pertahankan pendek “Tindak lanjut” di `stageLabels` dan panjang “Rencana Tindak Lanjut” di `stageOrder`, atau samakan ke satu bentuk? Rekomendasi: samakan ke bentuk panjang bila pemilik ingin konsistensi; ini batch terpisah dari eRapor.
4. **Label Admin**: pertahankan “Admin Sistem” (rekomendasi) atau tampilkan “Administrator” hanya sebagai teks, tanpa mengubah nilai `admin_system`? Rekomendasi dokumen: **pertahankan**.
5. **Observer**: pertahankan (rekomendasi), bukan “Guru Mapel”.
6. **Materi**: pertahankan (rekomendasi), bukan “Mata Pelajaran/Mapel”.
7. **Tahap**: pertahankan (rekomendasi), bukan “Semester”.
8. **Peserta**: pertahankan label “Peserta” (rekomendasi); alias glosarium “Siswa (eRapor)” boleh dicatat tanpa mengganti label. Pembukaan akun Peserta tetap menunggu domain/TLS, tidak berubah oleh keputusan istilah ini.
9. **Indikator**: pertahankan (rekomendasi), bukan “Tujuan Pembelajaran”.
10. **Tombol Batalkan terbit**: pertahankan (rekomendasi), bukan “Sembunyikan”.
11. **Pengukuran UX segar**: setuju bahwa sebelum Batch 1, tiga tugas utama diukur ulang pada 1280 px dan 390 px (klik + tinggi, data sama sebelum/sesudah)? Rekomendasi: **ya, syarat gate Batch 1**.
12. **Penyimpanan bahan mentah**: folder `docs/revamp-kajian-erapor-sms/` — simpan lengkap termasuk PDF 55 MB, atau hanya `pdfinfo.txt`/`sha256.txt`/PNG kunci dan teks per halaman yang ringkas? Rekomendasi: jangan commit PDF biner 55 MB; simpan sidik SHA-256 + tautan URL sumber agar orang lain mengunduh ulang dan mencocokkan hash.
13. **Batch 3 skema**: setuju bahwa tidak ada perubahan skema/RLS/RPC pada revamp istilah ini (rekomendasi), sehingga Batch 3 tidak dibuka?

Setelah pemilik menjawab, batch pertama yang boleh mulai adalah yang namanya disebut eksplisit oleh pemilik. Jawaban “lanjutkan” tanpa menyebut butir dianggap belum menyetujui butir mana pun.

### Jawaban pemilik 10 Desember 2026 (dicatat apa adanya)

Pemilik menjawab enam poin. Penafsiran nomornya dicatat eksplisit di sini; bila penafsiran ini keliru, koreksi pemilik menggantikan catatan ini.

1. `rapor` — butir 1 disetujui: judul PDF menjadi `RAPOR PERKEMBANGAN PESERTA DAD IMM`, ejaan tunggal di glosarium. Dikerjakan pada Batch 2.
2. `imam of training` — butir 2 diputus: IoT = *Imam of Training*. Dikerjakan pada Batch 0 (`docs/GLOSARIUM.md` diselaraskan ke kode `lib/instructor-roles.ts:16`).
3. `pertahankan` — butir 3: kedua bentuk label `follow_up` dipertahankan apa adanya (“Tindak lanjut” di `stageLabels`, “Rencana Tindak Lanjut” di `stageOrder`). Tidak ada perubahan kode untuk butir ini.
4. `ya` — ditafsirkan sebagai persetujuan atas rekomendasi mempertahankan label pada butir 4–10 (Admin Sistem, Observer, Materi, Tahap, Peserta, Indikator, tombol Batalkan terbit tetap). Akibatnya Batch 1 kosong. Bila maksud “ya” berbeda, pemilik diminta mengoreksi sebutkan butirnya.
5. `teks ringkas dan hash` — butir 12 diputus: simpan teks ekstraksi ringkas + hash SHA-256 + `pdfinfo`, hapus PDF biner dan PNG dari working tree. Sudah dikerjakan; cara unduh ulang tertulis di `docs/revamp-kajian-erapor-sms/sha256.txt`.
6. `belum tahu, beri rekomendasi` — untuk sisa butir yang belum dijawab satu-satu (11 pengukuran UX segar dan 13 Batch 3, serta penegasan butir 4–10 bila tafsir nomor 4 di atas keliru), rekomendasi dokumen ini: **(a)** pertahankan semua label IMM butir 4–10; **(b)** pengukuran UX segar 1280/390 px hanya wajib bila pemilik kelak membuka batch label/navigasi baru — karena Batch 1 kosong, pengukuran itu tidak menghalangi Batch 0 dan Batch 2 yang sudah disetujui; **(c)** Batch 3 tidak dibuka. **Disetujui pemilik pada 10 Desember 2026** (“setuju” atas rekomendasi nomor 6), termasuk tafsiran nomor 4 di atas.

## 15. Berkas dibuat/diubah pada tahap ini dan pemeriksaan yang benar-benar dijalankan

Dibuat pada tahap ini:

- `docs/revamp-kajian-erapor-sms/Panduan-Lengkap-eRapor-SMK.pdf` (unduhan, 267 halaman, SHA-256 di atas).
- `docs/revamp-kajian-erapor-sms/pdfinfo.txt`, `docs/revamp-kajian-erapor-sms/sha256.txt`.
- `docs/revamp-kajian-erapor-sms/erapor-penuh-layout.txt`.
- `docs/revamp-kajian-erapor-sms/pages-txt/hal-001.txt` … `hal-267.txt` (267 berkas).
- `docs/revamp-kajian-erapor-sms/png-kunci/hal-*.png` (20 berkas).
- `docs/RENCANA-REVAMP-ISTILAH-ERAPOR-SMK.md` (dokumen ini).

Tidak diubah pada tahap ini: kode aplikasi, skema/migrasi basis data, `BLUEPRINT.md`, `HANDOVER.md`, glosarium, dan produksi. Perubahan isi working tree hanya penambahan dua folder/dokumen di atas (`git status`: `docs/revamp-kajian-erapor-sms/` dan dokumen ini belum ter-commit).

Pemeriksaan yang benar-benar dijalankan pada tahap ini:

- Unduh PDF (`curl -L --fail`) dan `pdfinfo`: 267 halaman, A4, 56.944.601 byte.
- `pdftotext -layout` penuh dan per halaman (267 berkas), `pdftoppm -r 150` untuk 20 halaman kunci, `sha256sum` PDF.
- Baca gambar PNG kunci (antara lain PDF 241 layout cetak, PDF 160 input nilai, PDF 33 dashboard admin, PDF 249 download rapor, PDF 155 dashboard guru, PDF 109 status penilaian) untuk elemen UI pada Bagian 6 dan inventaris subagent 1.
- Grep hitung pada `pages-txt/`: `rapor/rapot`, KKM/Kriteria Ketuntasan/remedial/Kompetensi Dasar/bobot/moderasi/snapshot = 0 pada lapisan teks; cek offset halaman cetak dari footer (PDF − 14).
- Grep inventaris IMM pada `lib/roles.ts`, `lib/instructor-roles.ts`, `lib/navigation.ts`, `lib/stage-labels.ts`, `lib/phase7-files.ts`, `components/phase7-report-workspace.tsx`, `supabase/migrations/` (73 berkas), `tests/phase7-files.test.ts`, dan dokumen otoritas yang disebut di Bagian 2.
- Hitung glob dashboard: 19 `app/dashboard/*/page.tsx` + 1 root.

Belum dijalankan pada tahap rencana awal (jangan diklaim untuk tahap itu): `npm run check`, `npm run build`, `npm run test:sql`, pengukuran browser 1280/390 untuk tiga tugas, dan generate PDF contoh dari fixture. Resepnya ada di Bagian 13 untuk batch yang nanti disetujui.

### Pelaksanaan Batch 0 dan Batch 2 (10 Desember 2026, setelah jawaban pemilik)

Berkas berubah: `docs/GLOSARIUM.md` (IoT = *Imam of Training*, ejaan tunggal `rapor`, subbagian false friend e-Rapor), `docs/MATRIKS-RPC-AKSES.md` (definisi akhir `publish_assessment_report` ke migrasi `20261205090000`), `lib/phase7-files.ts:406` (`RAPOT` → `RAPOR`), `tests/phase7-files.test.ts:59` (harapan judul baru). Tidak ada perubahan skema, RLS, RPC, atau produksi. `BLUEPRINT.md` tidak ditulis ulang: penyebutan `RAPOT` di sana adalah catatan keputusan historis bertanggal, bukan judul aktif.

Bahan mentah disesuaikan dengan keputusan butir 5: `Panduan-Lengkap-eRapor-SMK.pdf` (55 MB) dan folder PNG dihapus dari working tree; `erapor-penuh-layout.txt`, `pages-txt/`, `pdfinfo.txt`, dan `sha256.txt` (hash + cara unduh ulang) dipertahankan.

Pemeriksaan yang dijalankan sesudah perubahan (Linux; perintah Windows ekuivalennya `npm.cmd run check` dan `npm.cmd run build` di PowerShell):

- `npm run test:phase7`: 52 tes lolos, 0 gagal.
- PDF fixture (`sample` dari `tests/phase7-files.test.ts`) digenerate ke berkas contoh, lalu `pdftotext -layout`: baris judul `RAPOR PERKEMBANGAN PESERTA DAD IMM` ditemukan, `RAPOT PERKEMBANGAN` 0 kali, skor tetap `80.0/100` dan keputusan `Lulus`. SHA-256 PDF fixture: `0046c280ade94d3cb56c38b72022652ded53f8d92b233af6bb6e5623c54a4173`.
- `npm run check`: exit 0 (typecheck, lint, format check, dan 153 tes: 17 + 23 + 61 + 52, semua lolos).
- `npm run build`: exit 0.

Belum dilakukan: baris baru di `docs/baseline-pdf-sha256.csv` untuk snapshot produksi nyata (fixture di atas adalah data simulasi tes, bukan snapshot produksi dengan `audit_id`; baris baseline produksi ditambah pada ekspor nyata pertama sesudah deploy, dengan protokol Bagian 8). `npm run test:sql` tidak relevan untuk Batch 0/2 karena tidak ada perubahan skema. Pengukuran browser 1280/390 untuk tiga tugas belum dijalankan (rekomendasi Bagian 14 butir 6: hanya wajib bila batch label/navigasi baru dibuka).

## 16. Hal yang belum selesai

1. Pengukuran tinggi halaman segar pada 1280 px dan 390 px untuk tiga tugas utama (K9/butir 11): selesai 10 Desember 2026 — Observasi dan Evaluasi terukur read-only di produksi, Penilaian Admin terukur di stack lokal yang dihidupkan kembali untuk sesi UI/UX (tabel di Bagian 10). Klik terverifikasi nyata untuk ketiganya.
2. Keputusan pemilik atas 13 butir di Bagian 14. Batch apa pun menunggu jawaban itu.
3. Label UI kecil pada screenshot PDF yang belum terpetakan (daftar 10 kelompok di akhir Bagian 3). Tidak satu pun yang operasional untuk IMM pada pemeriksaan awal, tetapi daftar itu tetap dinyatakan belum selesai.
4. Pembaruan `docs/MATRIKS-RPC-AKSES.md` baris `publish_assessment_report` (K2) adalah pekerjaan Batch 0, belum dikerjakan pada tahap rencana ini.
5. Penyelesaian pertentangan lama IoT (K3) dan label `follow_up` (K4) menunggu pemilik; keduanya bukan berasal dari eRapor dan tidak diputus oleh dokumen ini.
