# Revamp Visual Mengikuti eRapor SMK — Token dan Pemetaan Halaman

Tanggal: 10 Desember 2026. Sumber visual: screenshot di Panduan Lengkap eRapor SMK (267 halaman, SHA-256 `9ef4abed…49`, disimpan sebagai teks+hash di `docs/revamp-kajian-erapor-sms/`). Halaman cetak = halaman PDF − 14.

## Koreksi 10 Desember 2026: warna tetap maroon, yang diadopsi adalah alur sidebar

Keputusan biru pada revisi pertama dokumen ini **digantikan**. Yang disorot pemilik dari eRapor adalah alur kerja per peran, tata letak sidebar, dan pola nama modul (urutan tugas, nama pendek berorientasi pekerjaan, satu nama untuk satu modul di menu = judul halaman = breadcrumb). Kulit warna eRapor (navy `#043874`, gradien topbar biru-teal) **tidak diadopsi**. Identitas brand tetap maroon IMM: `--color-primary: #8b1e3f`, `--color-primary-dark: #64142d` (nilai asli sebelum commit `66e294d`, terverifikasi dari `git show 66e294d^:app/styles/tokens.css` dan `app/icon.svg`). Warna status bermakna (`--color-success`, `--color-warning`, `--color-danger`) tetap. Tile metrik solid berwarna dikembalikan netral beraksen maroon. Palet PDF kembali ke pita maroon; teks, skor, dan status PDF tidak berubah.

Transkrip sidebar eRapor (dari gambar, bukan teks): Administrator (PDF 109/95 dan 33/19) — Dashboard, Profil, Web Service Dapodik, Ambil Data Dapodik, Data Pengguna, Data Referensi, Data Kokurikuler, Ref. Skill Pas & UKK, Nilai Skill Passport, Nilai UKK, Referensi PKL, Status Penilaian (aktif), Perkembangan Nilai, Buku Induk & TNR, Cetak Nilai, Kirim Nilai Ke Dapodik, Backup & Restore, Keluar; dashboardnya menampilkan kartu rekap, panel status input dibuka/ditutup, dan tabel Status Kerja (Sudah dikerjakan/Belum dikerjakan + %). Guru (PDF 155/141) — Dashboard, Profil, Tujuan Pembelajaran, Input Nilai Rapor, Nilai Tersimpan, Nilai Kokurikuler, Cek Penilaian; grup MENU WALI KELAS (Input Kelengkapan, Cek Penilaian Kelas, Perkembangan Nilai, Buku Induk & TNR, Cetak Nilai); Keluar; dashboard menampilkan kartu rekap dan STATUS KERJA GURU DAN WALI KELAS. Siswa (PDF 247/233) — Dashboard, Profil, Rekap Capaian, Download Rapor; Keluar. Polanya: siapkan data/rujukan → input → periksa status → cetak/terbit.

## Inventaris sidebar IMM saat ini per peran (dari kode dan screenshot)

Sumber kode: `menuByRole` di `components/app-shell.tsx:44-135`, tambahan otomatis Profil Instruktur/Profil saya di `:150-167`, `navDestinations` di `lib/navigation.ts:25-127`. Menu terlihat bukan bukti akses; guard tiap halaman yang menentukan.

| Peran | Urutan sidebar saat ini (grup → item) |
|---|---|
| Admin Sistem (16 item daftar + 2 otomatis = 18 tampil) | MENU UTAMA: Dashboard · Kegiatan DAD · Peserta · Seleksi Komisariat — PENILAIAN & LAPORAN: Observasi · Evaluasi Kolektif · Laporan & Rapor · Peringkat Peserta · Analitik & Rekap · Analisis Bukti · Impor Hasil Tes — PENGATURAN & MASTER (lipat): Pengguna · Komisariat · Pengaturan Penilaian · Kerangka DAD · Pengaturan Pengingat — INFORMASI: Profil Instruktur — AKUN: Profil saya |
| Observer | MENU UTAMA: Dashboard · Kegiatan DAD · Peserta — PEMANTAUAN: Observasi · Peringkat Peserta · Kerangka DAD · Seleksi Komisariat — INFORMASI/AKUN otomatis |
| Instruktur | MENU UTAMA: Dashboard · Profil Peserta · Profil Instruktur — PENILAIAN: Observasi · Evaluasi Kolektif · Peringkat Peserta · Laporan & Rapor · Kerangka DAD — AKUN: Profil saya (Profil Instruktur dari daftar sendiri, bukan jalur otomatis) |
| Bidang Kader | MENU UTAMA: Dashboard — PEMANTAUAN: Pengaturan Penilaian · Kerangka DAD — DATA & LAPORAN: Evaluasi Kolektif · Analitik & Rekap · Laporan & Rapor — INFORMASI/AKUN otomatis |
| Komisariat | MENU UTAMA: Dashboard · Pengajuan Peserta — INFORMASI/AKUN otomatis |
| Peserta | MENU UTAMA: Dashboard — INFORMASI PRIBADI: Laporan & Rapor |
| Publik | INFORMASI: Dashboard |

Masalah alur yang terkonfirmasi:

1. Kosakata grup tidak konsisten untuk modul yang sama: Admin `PENILAIAN & LAPORAN`, Instruktur `PENILAIAN`, Bidang Kader `PEMANTAUAN`+`DATA & LAPORAN`, Observer `PEMANTAUAN`.
2. Urutan Admin terbalik: Observasi/Evaluasi/Laporan tampil sebelum Pengaturan Penilaian dan Kerangka DAD, padahal rubrik harus disiapkan dulu sebelum penilaian berjalan (kebalikan daftar kerja Administrator eRapor PDF 32/18).
3. Hanya `PENGATURAN & MASTER` yang bisa dilipat (`app-shell.tsx:231-242`); grup harian selalu terbuka.
4. `Profil Instruktur` punya dua jalur kode: di dalam daftar Instruktur (`:116`) dan ditambahkan otomatis untuk peran lain (`:157-165`).
5. Nama menu tidak selalu sama dengan judul halaman: menu “Evaluasi Kolektif” vs h1 “Rekap dan Evaluasi DAD”; “Analisis Bukti” vs “Analisis Bukti Observasi”; “Profil Instruktur” vs “Daftar Instruktur”; “Pengguna” vs “Pengguna dan role”; “Komisariat” vs “Daftar Komisariat”; “Kerangka DAD” vs “Kerangka Kompetensi DAD”; “Laporan & Rapor” vs “Laporan dan Rapor”. Breadcrumb `/dashboard` berbunyi “Ringkasan”, bukan label menunya “Dashboard” (`lib/navigation.ts:145`).

Usulan susunan (grup satu kosakata, urutan alur): Dashboard → KEGIATAN (Kegiatan DAD, Peserta, Seleksi Komisariat, Pengajuan Peserta, Profil Peserta) → PENILAIAN (Kerangka DAD, Pengaturan Penilaian, Observasi, Evaluasi Kolektif) → LAPORAN (Analitik & Rekap, Analisis Bukti, Peringkat Peserta, Laporan & Rapor, Impor Hasil Tes) → PENGATURAN & MASTER terlipat (Pengguna, Komisariat, Pengaturan Pengingat) → INFORMASI (Profil Instruktur) → AKUN (Profil saya). Tiap peran hanya melihat potongannya sesuai `navDestinations` yang sudah ada; tidak ada `href` yang berubah.

## Pemetaan modul: eRapor → label IMM sekarang → label usulan

| Modul eRapor (verbatim + PDF) | Label IMM sekarang | Label usulan | Alasan |
|---|---|---|---|
| Dashboard (33, 155, 247) | Dashboard | Dashboard (tetap) | Sama persis |
| Ambil Data Dapodik / Data Referensi / Data Pengguna (33) | Kegiatan DAD, Peserta, Kerangka DAD, Pengaturan Penilaian | Tetap, dipindah ke urutan siapkan-dulu (KEGIATAN lalu PENILAIAN) | Pola urutan diadopsi, nama domain sekolah tidak |
| Input Nilai Rapor (160–161) | Observasi | Observasi (tetap) | False friend E33: tetap skor indikator 1–5, N/O, autosave, moderasi |
| Cek Penilaian / Status Penilaian (108–109, 196) | (tidak ada modul menu; progres di Observasi, rekap di Analitik/Laporan) | Tidak diadopsi sebagai modul baru | Siklus submission IMM beda; Analitik & Rekap + Laporan & Rapor sudah menutup fungsi pantau |
| Cetak Nilai / Download Rapor (240–241, 249) | Laporan & Rapor | Laporan & Rapor (tetap); judul halaman disamakan ke label ini | Satu nama di menu = judul = breadcrumb |
| Profil (semua sidebar) | Profil saya, Profil Instruktur | Tetap, satu jalur otomatis untuk semua peran non-publik | Menghapus jalur ganda Profil Instruktur |
| Administrator, Guru Mapel, Wali Kelas, Siswa, Semester, Mapel, Tujuan Pembelajaran, KKM, Kepala Sekolah | — | **Sengaja tidak diadopsi** | False friend yang sudah diputus (`docs/GLOSARIUM.md` bagian akhir); melanggar label Batch 1 yang dipertahankan |
| Backup & Restore, Kirim Nilai Ke Dapodik, Web Service Dapodik (33) | — | **Sengaja tidak diadopsi** | Tidak ada fungsi padanan; tombol mati dilarang (komentar `app-shell.tsx:6`) |

## Pemetaan halaman

| Halaman eRapor | Halaman IMM | Diadopsi | Sengaja tidak diadopsi |
|---|---|---|---|
| Dashboard Administrator (PDF 33/19) | Dashboard Admin Sistem | Urutan sidebar mengikuti alur siapkan → nilai → periksa → terbit; panel kesiapan/status kerja yang ada dipakai sebagai pintu alur | Warna biru, menu Dapodik/Backup, domain sekolah — tidak diadopsi (koreksi pemilik) |
| Dashboard Guru (PDF 155/141) | Dashboard Observer/Instruktur | Pengelompokan modul per tahap pekerjaan dengan kosakata grup yang sama di semua peran | Kartu Rombel/Mapel/Ekskul, Menu Wali Kelas — false friend (glosarium) |
| Input Nilai (PDF 160–161, 165) | Observasi | Urutan modul Observasi sesudah Kerangka/Pengaturan di sidebar | Ketik nilai akhir 0–100 dan checklist TP — tetap skor indikator 1–5, N/O, autosave, moderasi |
| Status/Statistik (PDF 108–109, 196) | Penilaian + progres Laporan | Penempatan Analitik, Peringkat, Laporan dalam grup LAPORAN sesudah Evaluasi | Tombol hiasan Copy/Excel/Pdf/Print/Show rows — hanya ekspor IMM nyata yang terpasang; Semester/Mapel tidak diadopsi |
| Cetak Rapor (PDF 240–241, 249) | Laporan & Rapor + PDF | Nama modul tunggal Laporan & Rapor di menu = judul = breadcrumb | Pengaturan kertas/margin dan TTD Kepala Sekolah/Wali — domain sekolah; warna PDF kembali maroon |

## Batas yang tidak berubah oleh revamp visual

Label Batch 1 (Admin Sistem, Observer, Materi, Tahap, Peserta, Indikator, “Batalkan terbit”, dua bentuk `follow_up`), skor 1–5, N/O bukan nol, coverage ≥80%, rumus `(skor aspek / 5) × bobot`, tampilan 1 desimal, snapshot 2 desimal, kategori 60/75/90, moderasi manual selisih ≥2, keputusan manual, snapshot immutable, Bidang Kader hanya rekap, IoT tidak melihat rekap lengkap (pengecualian Peringkat), publik ambang 10, akun Peserta menunggu domain/TLS. Tidak ada Batch 3 skema/RLS/RPC dan tidak ada dependency baru.
