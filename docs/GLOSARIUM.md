# Glosarium IMM Observer

Daftar istilah yang dipakai di aplikasi ini. Ditulis dengan bahasa sederhana supaya mudah diikuti saat menggunakan halaman Evaluasi, Penilaian, dan Laporan.

## Orang dan peran

| Istilah | Arti sederhana |
|---|---|
| **Admin Sistem / Super Admin** | Pengelola utama. Boleh mengatur kegiatan, akun, rubrik, menilai, memfinalisasi, dan menerbitkan rapor. |
| **Observer** | Penilai yang ditugaskan ke satu kegiatan. Mengisi skor dan catatan untuk peserta. |
| **Instruktur** | Pengajar kegiatan. Juga bisa menilai bila ditugaskan. Punya subrole sesuai jabatan. |
| **MoT** | *Master of Training*. Memimpin koordinasi tim instruktur. Boleh memfinalisasi evaluasi. |
| **Vice MoT** | Wakil MoT. Membantu koordinasi dan siap menggantikan MoT. |
| **IoT** | *Imam of Training*. Mengoordinasikan agenda ibadah dan ruhiyah. Tetap mengisi penilaian, tetapi tidak melihat rekap penilaian lengkap. |
| **Vice IoT** | Wakil IoT. Membantu kesiapan petugas dan agenda IoT. |
| **Master of Observer** | Koordinator Observer. Memantau progres penilaian dan menyampaikan ringkasan ke MoT. |
| **Vice Observer** | Wakil Master of Observer. Membantu memantau penilaian yang belum selesai. |
| **Bidang Kader** | Penerima rekap agregat. Tidak melihat skor mentah, bukti, catatan rinci, atau ekspor. |
| **Komisariat** | Unit asal peserta, misalnya PK IMM UNISBA. |
| **Peserta** | Orang yang mengikuti DAD dan dinilai. Akun peserta belum dibagikan saat ini. |

## Kegiatan dan tahap

| Istilah | Arti sederhana |
|---|---|
| **Kegiatan / Event** | Satu pelatihan DAD, misalnya `DAD PK IMM HKI UM Bandung`. Semua data melekat pada kegiatan ini. |
| **Tahap** | Bagian alur kegiatan: **Screening**, **Pelatihan**, dan **Rencana Tindak Lanjut**. |
| **Screening** | Tahap seleksi awal. Tidak memakai materi, hanya status Lolos/Tidak Lolos. |
| **Pelatihan** | Tahap utama. Setiap materi punya rubrik dan penilaian sendiri. |
| **Rencana Tindak Lanjut** | Tahap tindak lanjut setelah pelatihan. Tidak memakai materi. |
| **Materi** | Topik dalam Pelatihan, misalnya AIK, IMM, Critical Thinking, FGD, atau Peribadahan. |

## Aturan penilaian

| Istilah | Arti sederhana |
|---|---|
| **Rubrik** | Aturan penilaian: daftar aspek, indikator, bobot, dan uraian perilaku untuk tiap skor. |
| **Versi rubrik** | Rubrik disimpan berversi. Statusnya **Draf**, **Aktif**, atau **Diarsipkan**. Perubahan dibuat sebagai versi baru agar nilai lama tidak berubah. |
| **Aspek** | Kelompok besar kompetensi, misalnya Disiplin & tanggung jawab atau Komunikasi & kerja sama. |
| **Indikator** | Perilaku spesifik yang diamati di dalam aspek, misalnya "Menjaga komitmen selama rangkaian kegiatan". |
| **Bobot** | Besaran pengaruh. Total bobot aspek dalam satu rubrik harus 100%. Total bobot indikator di dalam aspek juga 100%. |
| **Skor** | Nilai bulat 1 sampai 5 untuk satu indikator. Tidak memakai pecahan. |
| **N/O** | *Not Observed* / **Belum diamati**. Indikator ini tidak diberi skor dan tidak ikut dihitung. |
| **Coverage / cakupan** | Persentase indikator yang benar-benar dinilai. Minimal 80% per aspek sebelum evaluasi boleh difinalisasi. |
| **Submission** | Formulir penilaian dari satu Observer. Statusnya **Draf**, **Terkirim** (*submitted*), atau **Selesai** (*finalized*). Hanya yang Terkirim/Selesai yang dihitung. |
| **Rating** | Satu skor dari satu Observer untuk satu indikator. |
| **Agregasi** | Rata-rata skor dari beberapa Observer yang valid. |

## Evaluasi dan keputusan

| Istilah | Arti sederhana |
|---|---|
| **Moderasi** | Peninjauan manual bila selisih skor Observer mencapai 2 poin atau lebih. Statusnya bisa Perlu ditinjau, Minta klarifikasi, Jadwalkan pembahasan, Sudah ditinjau, atau Selesai. Nilai Observer tidak ditimpa. |
| **Evaluasi kolektif** | Catatan dan keputusan koordinator untuk satu peserta. Isinya: kekuatan, area pengembangan, bukti, catatan pembahasan, kesimpulan, rekomendasi, keputusan, dan alasan. |
| **Jenis penilaian / scope** | Dua macam evaluasi: **materi** (satuan, untuk satu versi rubrik) dan **gabungan** (*combined*, untuk seluruh materi Pelatihan yang dipilih). |
| **Draf otomatis** | Teks yang diisi otomatis pada kolom yang masih kosong. Ditandai `[DRAF OTOMATIS]` dan wajib diperiksa. Keputusan kelulusan tidak pernah diisi otomatis. |
| **Keputusan kelulusan** | Pilihan manual: **Lulus**, **Tidak Lulus**, atau **Perlu Pembahasan Lanjutan**. |
| **Alasan keputusan** | Penjelasan wajib, minimal 10 karakter, agar keputusan bisa dipertanggungjawabkan. |
| **Rekomendasi ringkas** | Saran pendampingan. Harus ditinjau dan disetujui koordinator sebelum masuk rapor. |
| **Bukti pendukung** | Referensi bukti observasi. Data rincinya hanya untuk panitia/koordinator. |

## Hasil akhir

| Istilah | Arti sederhana |
|---|---|
| **Snapshot** | Hasil penilaian yang dibekukan saat evaluasi difinalisasi. Tidak bisa diedit atau dihapus. Isinya berisi aspek, indikator, skor, dan catatan kolektif. |
| **Finalisasi** | Mengunci evaluasi menjadi snapshot. Syaratnya: cakupan minimal 80%, moderasi selesai, keputusan dan alasan terisi. |
| **Publikasi / Terbit** | Membuka snapshot agar PDF rapor bisa diunduh. Snapshot **Sementara** tidak boleh diterbitkan. |
| **Rapor** | PDF hasil observasi peserta. Hanya memakai snapshot yang sudah diterbitkan. Ejaan tunggal yang dipakai aplikasi adalah `rapor` (bukan `rapot`). |
| **Sementara** | Nilai yang dihitung dari penilaian terkini. Bukan hasil resmi dan tidak mengubah snapshot. |
| **Final** | Nilai dari snapshot yang sudah diterbitkan untuk versi itu. |
| **Rata-rata keseluruhan** | Nilai akhir peserta. Bisa berupa rata-rata aspek atau rata-rata nilai materi. |
| **Skor 0–100** | Skor 1–5 diubah ke skala 0–100. Kategorinya: 0–<60 **Perlu pengembangan**, 60–<75 **Cukup**, 75–<90 **Baik**, 90–100 **Sangat baik**. |
| **Rekap nilai per materi** | Tabel di PDF yang menampilkan semua materi Pelatihan dengan status Final atau Sementara. |
| **Grafik per materi** | Grafik garis yang muncul bila snapshot yang dipakai memuat minimal dua nilai materi. |

## Halaman utama

| Halaman | Fungsi singkat |
|---|---|
| **Dashboard** | Ringkasan sesuai peran dan pengingat kesiapan data. |
| **Observasi** | Tempat Observer mengisi skor dan catatan. |
| **Penilaian** | Tempat Admin mengatur rubrik, bobot, dan penugasan. |
| **Evaluasi Kolektif** | Tempat koordinator menulis catatan, menyelesaikan moderasi, memfinalisasi, dan menerbitkan. |
| **Laporan & Rapor** | Tempat melihat rekap dan mengunduh PDF/Excel. |
| **Peringkat Peserta** | Urutan peserta berdasarkan nilai materi yang sudah final. |
| **Analisis Bukti** | Rekap deterministik atas catatan bukti observasi; hasilnya harus disetujui. |
| **Pengaturan Penilaian** | Aturan skala, aspek, indikator, bobot, dan target. |
| **Pengingat kesiapan data** | Banner yang memberitahu pekerjaan yang belum selesai, misalnya rapor belum diterbitkan. |

## Pasangan istilah yang sering tertukar

- **Draf** = belum dikirim, masih bisa diubah. **Terkirim** = sudah masuk dan dihitung. **Final** = sudah dikunci.
- **Finalisasi** = mengunci hasil menjadi snapshot. **Terbit** = membuka snapshot agar PDF bisa diunduh.
- **Snapshot** = hasil yang disimpan aplikasi. **Rapor** = tampilan PDF dari snapshot itu.
- **Nilai materi** = hasil satu materi. **Nilai gabungan** = rata-rata beberapa materi Pelatihan.
- **Moderasi** = keputusan manusia atas selisih skor. **Revisi** = perubahan yang dicatat dalam riwayat.
- **Sementara** = boleh dilihat, bukan hasil resmi. **Final/Published** = hasil resmi yang dapat dibagikan.

## Istilah e-Rapor SMK yang bukan padanan istilah IMM

Sumber: Panduan Lengkap eRapor SMK (267 halaman). Istilah di bawah muncul di panduan itu, tetapi artinya di IMM berbeda atau tidak ada. Jangan memakai padanan ini untuk mengganti label aplikasi tanpa keputusan pemilik. Rincian bukti per halaman ada di `docs/RENCANA-REVAMP-ISTILAH-ERAPOR-SMK.md`.

- **Administrator** (e-Rapor) tidak boleh menginput nilai guru. **Admin Sistem** (IMM) justru moderator yang boleh menilai, memfinalisasi, dan menerbitkan.
- **Guru Mapel** (e-Rapor) adalah satu guru per kelas/mata pelajaran yang mengetik nilai akhir 0–100. **Observer** (IMM) menilai indikator perilaku secara independen per penilai.
- **Wali Kelas** (e-Rapor) mengelola satu kelas binaan dan boleh mencetak rapor kelasnya. IMM tidak punya wali kelas. **Bidang Kader** hanya menerima rekap, bukan wali kelas.
- **Siswa** (e-Rapor) terikat rombel dan semester 1–6. **Peserta** (IMM) terikat satu kegiatan DAD.
- **Semester** (e-Rapor) adalah periode kalender sekolah. **Tahap** (IMM) adalah fase dalam satu kegiatan: Screening, Pelatihan, Rencana Tindak Lanjut.
- **Mata Pelajaran/Mapel** (e-Rapor) adalah subjek kurikulum sekolah. **Materi** (IMM) adalah topik sesi Pelatihan dalam satu kegiatan.
- **Tujuan Pembelajaran/TP** (e-Rapor) adalah target per mata pelajaran yang menjadi dasar deskripsi. **Indikator** (IMM) adalah perilaku teramati yang dinilai 1–5.
- **Instruktur** pada data UKK/PKL (e-Rapor) adalah nama orang dari DUDI, bukan akun penilai. **Instruktur** (IMM) adalah akun login per kegiatan dengan enam subrole.
- **Sembunyikan dari siswa** (e-Rapor) menyembunyikan berkas hasil generate. **Batalkan terbit** (IMM) mencabut publikasi snapshot dan menulis audit, tanpa mengubah snapshot.
- **Rapor** adalah ejaan yang dipakai di seluruh panduan e-Rapor. Aplikasi ini memakai ejaan tunggal **rapor**.
