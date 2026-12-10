# Blueprint Website Observer Pelatihan Kader IMM Kota Bandung

Dokumen ini menjadi acuan utama agar sesi Codex lain dapat meneruskan proyek tanpa bergantung pada riwayat percakapan. **Sesi baru: baca dokumen ini terlebih dahulu, periksa berkas kerja terkini, lalu lanjutkan hanya tahap yang diizinkan pengguna.** Perbarui blueprint jika keputusan atau status berubah.

## Tujuan dan cara bekerja

Membangun website untuk mendukung observasi dan evaluasi Pelatihan Kader IMM Kota Bandung, fokus awal Darul Arqam Dasar (DAD). Target akhirnya menyatukan kegiatan, peserta, penilaian Observer, pretest/posttest, dashboard, analisis, dan rapor.

Pengguna pemula; gunakan bahasa Indonesia sederhana dan jelaskan istilah teknis sebelum digunakan. Pengembangan/pengujian dilakukan di laptop Windows terlebih dahulu. Gunakan data simulasi, bukan data peserta sebenarnya. Sebelum setiap tahap, jelaskan berkas yang berubah, perintah Windows, hasil yang diharapkan, dan cara menangani kesalahan umum. Pastikan satu tahap bisa diperiksa sebelum lanjut.

## Keputusan yang disepakati

### Uji coba dan infrastruktur

- Fokus awal: pengujian dengan biaya awal Rp0; belum ada infrastruktur khusus yang diwajibkan.
- Rekomendasi teknologi: Next.js + Supabase/PostgreSQL. **Usang (rancangan awal):** hosting Vercel dan rencana membeli domain; produksi kini self-hosted pada IP tanpa TLS. Paket gratis hanya untuk prototipe/pengujian; batas, jeda layanan, kebijakan pemakaian, dan backup tetap harus ditinjau sebelum penggunaan resmi.
- **Keputusan akhir untuk sementara (24 Nov 2026):** produksi memakai `http://43.173.33.195:8080/` lewat HTTP polos, tanpa domain dan TLS. Port 8080 dipertahankan. Ini keputusan final untuk sementara, bukan rencana pindah ke domain/Vercel; rincian di `docs/STATUS-PRODUKSI-SATU-VERSI.md`.
- **Keputusan 28 Nov 2026 (pemilik, eksplisit):** OpenCode Telegram Bot dipasang di server produksi sebagai asisten debugging. OpenCode V2 dipasang global dan dapat dipakai untuk project IMM maupun WMS; bot berjalan sebagai user `ubuntu` dengan akses penuh. Pemilik menerima bahwa `AGENTS.md` dan `.gitignore` tidak mencegah agent membaca `.env.production`; kredensial bot hanya tersimpan di konfigurasi server berizin `600`. Rincian instalasi dan verifikasi ada di `docs/STATUS-PRODUKSI-SATU-VERSI.md` dan `HANDOVER.md`.
- Tidak memakai data pribadi peserta sebenarnya saat pengembangan awal.

### Kegiatan dan penilaian

- Uji coba pertama memakai satu kegiatan DAD simulasi.
- **Keputusan 25 Nov 2026:** kegiatan tidak dihapus permanen lewat aplikasi. Admin Sistem dapat **mengarsipkan** kegiatan agar hilang dari daftar aktif; peserta, rubrik, dan hasil penilaian tetap utuh serta dapat dipulihkan. Observer yang ditugaskan tidak boleh mengarsipkan atau memulihkan.
- Pelatihan lazimnya 2–3 hari, 6–9 materi. Tiap materi dapat memuat aspek kognitif/perilaku dengan sejumlah indikator.
- Gambar yang diberikan pengguna adalah referensi struktur (KPI/aspek/indikator, bobot/target, dan lembar Observer); angka dan bobot dalam gambar hanya contoh, bukan ketentuan final.
- Perlu halaman **Pengaturan Penilaian** untuk mengatur skala, aspek/indikator, bobot, target dan aturan sesuai kesepakatan instruktur.
- Pengaturan rubrik dipisah menurut kegiatan, tahap, dan jenis penilaian. Super Admin dapat menambahkan jenis penilaian pada setiap tahap, dan masing-masing jenis memiliki rubrik berversi sendiri.
- Pada tahap Pelatihan, setiap materi memiliki rubrik dan status penilaian sendiri. Screening tidak memakai materi.
- **Keputusan 10 Desember 2026:** jenis penilaian tahap Pelatihan dapat dibatasi ke satu materi lewat `rubric_assessment_types.material_id` (null = semua materi). Jenis khusus satu materi hanya tampil dan hanya dapat dipakai pada materi itu; jenis global tetap tampil di semua materi. Backfill migrasi membatasi jenis yang versinya selama ini hanya ada pada satu materi, misalnya Setoran Hafalan untuk Peribadahan pada kegiatan HKI.
- Rencana Tindak Lanjut memakai rubrik dan skor bulat 1–5 seperti Screening; tahap ini tidak memakai materi.
- Konfigurasi disimpan sebagai versi pada kegiatan; perubahan baru tidak boleh mengubah hasil lama.
- ~~Skor tiap peserta-indikator merupakan satu nilai bersama~~ **(Digantikan Phase 5, 11 Nov 2026):** setiap Observer/Instruktur yang ditugaskan menyimpan nilai independen per peserta/indikator/versi rubrik, dengan bukti, revisi, status, dan riwayat sendiri; nilai observer lain ditampilkan baca-saja. Konflik tetap memakai pemeriksaan revisi dan pilihan eksplisit; pelaku, waktu, dan nilai sebelum/sesudah tersimpan. Lihat `docs/archive/HANDOVER-2026-11-12.md` (bagian Phase 5) untuk alasan penggantian keputusan.
- Catatan observasi dipisah per penulis dan kategori (observasi/bukti, kekuatan, pengembangan, khusus); perubahan catatan seorang penulis tidak menimpa catatan penulis lain. Catatan privat tidak otomatis masuk rapor.
- Satu indikator boleh dipetakan ke lebih dari satu aspek. Bobot indikator ditetapkan untuk setiap pemetaan dan total bobot pemetaan dalam tiap aspek harus 100%; bobot aspek dalam satu rubrik juga harus 100%.
- Rubrik tidak memakai alur review/approval di aplikasi untuk saat ini. Super Admin mengaktifkan versi; hasil dapat ditinjau manual setelahnya.
- Setiap indikator memiliki uraian perilaku untuk skor bulat 1–5. Label skala uji terbaru: 1 Sangat Kurang, 2 Kurang, 3 Cukup, 4 Baik, 5 Sangat Baik. Rubrik aktif baru wajib mengisi uraian spesifik tiap skor; rubrik historis tetap dibaca tanpa perubahan.
- Sinkronisasi antarperangkat menggunakan Supabase Realtime bila tersedia. Konflik tidak diselesaikan diam-diam: nilai terbaru dipertahankan sampai pengguna memilih tindakan eksplisit.
- Bobot enam aspek dan indikator contoh hanya starter/configuration draft, bukan standar resmi; tidak diaktifkan sebagai ketentuan final tanpa keputusan instruktur.
- Skor akhir memakai rata-rata berbobot dan rumus harus ditampilkan. Validasi bobot/rentang wajib dilakukan sebelum konfigurasi dipakai.
- Skala indikator uji terbaru: 1 = Sangat Kurang, 2 = Kurang, 3 = Cukup, 4 = Baik, 5 = Sangat Baik. Label ini tidak mengubah batas kategori agregat 0–100.
- Kerangka awal DAD akan diuji dengan enam aspek berbobot dan 27 indikator dari prompt 11 November 2026. Ini rancangan trial, bukan standar resmi IMM; aspek, indikator, bobot, rubrik, dan pemetaan materi perlu divalidasi Koordinator Instruktur terhadap silabus.
- Kerangka trial mula-mula menjadi template tetap yang disimpan berversi di basis data, lalu disalin ke rubrik per kegiatan/materi. Fase berikutnya boleh menyediakan opsi custom aspek, indikator, bobot, rubrik, dan pemetaan materi; perubahan memakai versi baru agar hasil historis tetap.
- **Keputusan 27 November 2026:** rubrik dapat disalin dari satu versi resmi/arsip ke banyak materi dalam satu kegiatan. Aksi membuat draf versi berikutnya di tiap materi tujuan tanpa mengubah versi sumber atau hasil lama. Hanya Admin Sistem; materi terarsip dan tujuan yang masih memiliki draf ditolak. Draf hasil salinan tetap diaktifkan satu per satu.
- **Keputusan 28 November 2026:** judul versi rubrik memakai status (`Draf`/`Aktif`/`Diarsipkan`), bukan penanda resmi/percobaan. Penanda resmi atau percobaan menjadi badge atau teks tambahan, agar versi draf tidak tampak sudah berlaku.
- Phase 2 menambahkan master `competency_frameworks`, `competency_framework_versions`, `competency_aspects`, `competency_indicators`, dan `competency_indicator_aspects`; rubrik per kegiatan tetap menjadi snapshot dan dapat merujuk ke master asal.
- Catatan tetap ditulis per Observer dan tidak digabung otomatis. Penggabungan dengan atribusi nama penulis dapat dipertimbangkan setelah ada alur pengiriman/submission yang disepakati; review/finalisasi aplikasi belum termasuk trial.
- Skor Observer berupa bilangan bulat saja, tanpa pecahan.
- Bobot indikator di dalam setiap aspek harus berjumlah 100%.
- Bobot antar-aspek pada satu konfigurasi juga harus berjumlah 100%.
- Observer dapat memilih `Belum diamati`; indikator tersebut tidak diberi skor dan bobotnya tidak ikut dihitung untuk peserta itu.
- Jika hanya sebagian indikator dalam aspek berstatus `Belum diamati`, bobot indikator yang memiliki skor dinormalisasi ulang agar aspek tetap berjumlah 100% untuk hasil peserta tersebut.
- Jika seluruh indikator dalam aspek berstatus `Belum diamati`, aspek dikeluarkan dari nilai keseluruhan dan bobot aspek yang diamati dinormalisasi ulang.
- Nilai untuk setiap jenis penilaian menjadi resmi setelah seluruh Observer yang ditugaskan menyelesaikan jenis penilaian tersebut. Status selesai dicatat terpisah per jenis. **Usang sebagian (25 Nov 2026):** aturan "seluruh Observer selesai" tidak lagi dipakai sebagai gate finalize; lihat `docs/MATRIKS-KEPUTUSAN-PRODUK.md:56-57`. Status per jenis tetap dicatat.
- **Keputusan 4 Desember 2026:** progres penilaian hanya memerlukan **satu peran**, Observer atau Instruktur, bukan keduanya. Satu slot penilaian (peserta × versi rubrik aktif) dihitung sekali bila ada nilai dari penilai mana pun yang ditugaskan. RPC `get_event_assessment_progress` mengembalikan satu baris ringkasan dengan target slot unik, bukan satu baris per penilai. Halaman Laporan memakai ringkasan itu; angka "penilai" di dashboard berasal dari `evaluator_count`.
- **Keputusan 25 Nov 2026:** angka ringkasan kegiatan menghitung **peserta unik**. Final dan published dihitung sekali per peserta memakai snapshot terbaru. Bidang Kader menerima rekap agregat yang sama dengan Admin, tanpa data rinci.
- Kategori nilai 0–100: 0–<60 **Perlu pengembangan**, 60–<75 **Cukup**, 75–<90 **Baik**, dan 90–100 **Sangat baik**.
- Persetujuan/review Bidang Kader pada rapor ditunda dari versi awal sederhana; dapat ditambahkan pada pengembangan selanjutnya.

### Phase 6 — scoring dan evaluasi kolektif (MVP)

- Setiap Observer/Instruktur tetap memberi nilai independen pada Phase 5. Phase 6 menghitung rata-rata hanya dari rating berstatus Submitted/Finalized; draf tidak dihitung dan N/O tidak dianggap nol. **Aturan N/O terbaru (24 Nov 2026):** N/O dibuang dari denominator coverage, jadi tidak ikut menambah jumlah penilai yang dihitung. Lihat `docs/STATUS-PRODUKSI-SATU-VERSI.md` §3.
- Agregasi dibuat per peserta, indikator, dan cakupan. Cakupan sesi dipisahkan dari cakupan `cross_session`. Sistem menampilkan jumlah rating valid, minimum, maksimum, rentang, N/O, pending, dan status moderasi.
- Rentang skor minimal 2 memerlukan moderasi manual oleh Admin Sistem atau koordinator Instruktur yang ditugaskan (MoT, Vice MoT, Master Observer, Vice Observer). Rating Observer tidak ditimpa oleh moderasi.
- Coverage minimal 80% berlaku untuk setiap aspek. Nilai aspek memakai bobot indikator; nilai keseluruhan memakai `Σ(nilai aspek / 5 × bobot aspek)`, tanpa menormalisasi ulang bobot aspek. Data yang belum memenuhi aturan tetap provisional.
- **Aturan skor dan tampilan (24 Nov 2026):** skor 0–100 dihitung `(skor aspek / 5) × bobot`. Tampilan memakai **satu angka desimal**; snapshot menyimpan **dua angka desimal**. Kategori 0–100 pada bagian "Kegiatan dan penilaian" tetap dipakai. Rincian di `docs/STATUS-PRODUKSI-SATU-VERSI.md` §3.
- Keputusan lulus/tidak lulus/perlu pembahasan lanjutan ditetapkan manual oleh koordinator, bukan oleh aturan skor otomatis. Finalisasi menyimpan snapshot bernomor dan sumber privat; snapshot tidak dapat diedit atau dihapus.
- **Usang sebagian (24 Nov 2026):** "agregat dan snapshot yang aman" diganti. Bidang Kader hanya menerima rekap, tanpa `snapshot_data`, bukti, catatan rinci, `evaluate`, atau ekspor. Skor mentah, bukti, dan pembahasan privat tetap dibatasi ke Admin Sistem dan koordinator kegiatan.
- Rekomendasi pengembangan perlu disetujui sebelum masuk snapshot/rekap yang boleh dibagikan.
- **Diubah (23 Nov 2026):** draf rekomendasi kini **satu teks per peserta per jenis penilaian**, bukan satu per indikator/cakupan. Teks menyebut semua indikator dengan rata-rata di bawah 3/5 tanpa menulis angkanya, berupa saran latihan umum per aspek, tidak menyimpulkan karakter peserta, dan tetap harus ditinjau serta disetujui koordinator. Fitur ini deterministik, bukan AI; penggunaan AI tetap ditunda. **Usang:** unit rekomendasi lama per indikator/cakupan.
- Data profil peserta untuk pencocokan laporan dapat memuat NIM dan kelompok; NIM unik per kegiatan bila diisi.

### Phase 7 — dashboard, rapor, dan ekspor

- Dashboard/report resmi memakai snapshot Fase 6; Draft/Submitted tidak menjadi hasil final. Dashboard menampilkan status provisional/finalized/published, progres submit penilai, distribusi keputusan, dan agregat aspek.
- **Keputusan 26 November 2026:** tabel ringkas "Peta kompetensi peserta" menampilkan satu baris per peserta. Nilai akhir peserta adalah rata-rata sederhana dari semua snapshot finalnya, dan keputusan diambil dari snapshot terbaru. Aspek disatukan berdasarkan nama, bukan ID unik versi rubrik. Snapshot per jenis dan isi rapor PDF tidak diubah.
- **Keputusan 26 November 2026:** halaman Evaluasi Kolektif menampilkan "Peta kompetensi otomatis" untuk semua peserta tanpa finalisasi manual. Peserta dengan snapshot final memakai nilai rapor; peserta lain memakai agregasi penilaian terkini berstatus sementara. Materi terarsipkan tidak ikut agregasi sementara karena RPC hanya membaca rubrik aktif. Angka sementara bukan hasil resmi dan tidak mengubah snapshot.
- **Keputusan 28 November 2026:** nilai sementara dihitung per versi rubrik lalu digabungkan dengan aturan eksplisit, bukan normalisasi bobot tersembunyi. Status tetap Sementara; snapshot dan isi rapor tidak diubah.
- **Gate publikasi keras (24 Nov 2026):** snapshot `provisional` tidak boleh diterbitkan; publikasi hanya untuk snapshot yang sudah Finalized. **Penjelasan (25 Nov 2026):** guard lunak berlaku untuk **simpan draf** evaluasi, coverage dan moderasi yang belum selesai menjadi peringatan serta status sementara. **Finalisasi tetap keras**: coverage dan moderasi harus selesai sebelum snapshot dibuat. Lihat `docs/STATUS-PRODUKSI-SATU-VERSI.md` §3.
- Rapor peserta hanya tersedia setelah snapshot final diterbitkan secara eksplisit. Bila akses Peserta dibuka kelak, akun role Peserta ditautkan Admin Sistem ke satu record peserta; akses rapor diperiksa lagi di basis data dan RPC hanya mengembalikan rapor Published miliknya. Untuk sementara akun dan rapor Peserta **tidak dibagikan** karena produksi memakai IP tanpa domain/TLS.
- Tema dan penyelenggara kegiatan bersifat opsional sampai datanya diisi. Nama pengesah diambil dari akun yang menerbitkan rapor bila datanya tersedia; PDF tidak mengarang identitas.
- **Keputusan 27 November 2026:** format rapot memakai judul `RAPOT DAD KADER`, lini Pimpinan Cabang IMM Kota Bandung, profil peserta, tabel aspek, grafik rata-rata per materi, tabel indikator, empat bagian feedback, dan pengesahan. **Penyesuaian 27 November 2026:** tabel aspek hanya memuat `ASPEK` dan `HASIL SKOR (0-100)`; kolom `BOBOT` dan `GAMBAR` dihapus. **Enhancement 27 November 2026:** grafik rata-rata per materi memakai garis dengan titik, sumbu x `Materi 1 … Materi n`, sumbu y 0–100, garis putus-putus rata-rata, legenda nama materi, dan tabel `RINGKASAN PER MATERI` berisi nilai serta perubahan. Radar mencakup maksimal lima aspek sebagai gambaran bentuk profil; angka pasti tetap pada tabel. `FOKUS PENGEMBANGAN` memuat tiga indikator dengan rata-rata terendah. Grafik indikator dan grafik perkembangan per aspek tidak dipakai lagi. **Keputusan 29 November 2026:** rapor juga memuat `REKAP NILAI PER MATERI` untuk semua versi rubrik Pelatihan aktif, termasuk Peribadahan yang memakai aspek sendiri (`Nilai Hafalan`, `Nilai Keibadahan`); tiap baris diberi label **Final** (snapshot Published terbaru untuk versi itu) atau **Sementara** (agregat penilaian terkini) dan dinyatakan bukan hasil resmi. Rekap ini tidak mengubah snapshot yang immutable. Rincian di `docs/RENCANA-REKAP-MATERI-RAPOR.md`.
- **Keputusan 29 November 2026 (rapor gabungan):** rapor resmi peserta memakai satu evaluasi kolektif dan satu snapshot final **gabungan seluruh materi Pelatihan aktif** (8 materi; Screening dan Rencana Tindak Lanjut tidak ikut). Bagian catatan, bukti, rekomendasi, dan keputusan ditulis sekali untuk gabungan ini, bukan per materi. Tab per materi tetap dipakai sebagai rekap baca-saja. Aspek Peribadahan (`Nilai Hafalan`, `Nilai Keibadahan`) ikut dihitung ke nilai akhir gabungan sebagai rata-rata nilai materi, dan tetap tampil di tabel tersendiri. Nilai akhir gabungan adalah rata-rata sederhana nilai materi yang memiliki penilaian. Snapshot per materi lama tetap immutable; evaluasi dan snapshot gabungan dibuat sebagai baris/versi baru. Rincian di `docs/RENCANA-RAPOR-GABUNGAN-MATERI.md`.
- **Keputusan 29 November 2026 (tampilan rapor):** bagian `CAKUPAN PENILAIAN` dihapus dari PDF. Rapor memakai tata letak **Lembar Kader Editorial**: banner atas penuh dengan penanda jenis dokumen, masthead resmi, panel belah dua (`PROFIL PESERTA` di kiri, kartu skor `RINGKASAN NILAI` beserta pill kategori/keputusan di kanan), bilah skor 0–100 berpenanda angka `0/60/75/90/100` dan zona warna bertingkat, `ASPEK PENILAIAN` berdampingan dengan radar `PETA KOMPETENSI ASPEK` pada halaman 1, meter 5-blok pada indikator/fokus pengembangan, pengulangan header tabel `(lanjutan)` saat pecah halaman, kotak sorotan `KEKUATAN`/`AREA PENGEMBANGAN`/`RINGKASAN BUKTI OBSERVASI`, serta kartu `PENGESAHAN` 3 kolom yang utuh dalam satu halaman. Tidak ada angka, status, atau klaim karakter baru; radar, rekap materi berlabel `Final`/`Sementara`, dan tabel indikator tetap dipertahankan.
- **Keputusan 29 November 2026 (format rapor individu, menggantikan radar/tabel indikator pada butir sebelumnya):** PDF rapor individu mengikuti contoh `Instrumen Penilaian DAD 2026.xlsx` sheet `Rapot Individu`: judul `RAPOT PERKEMBANGAN PESERTA DAD IMM` dan subjudul hasil pengamatan DAD, profil `Nama`/`NIM`/`Komisariat-Unit`/`Nama DAD`, `RINGKASAN HASIL OBSERVASI` berupa dua tabel bersebelahan (aspek dengan skor 1–5 dan interpretasi, materi dengan skor 1–5, masing-masing memuat rata-rata keseluruhan), lalu `RINGKASAN PERKEMBANGAN`, `KEKUATAN UTAMA`, `AREA PENGEMBANGAN`, dan `REKOMENDASI PENDAMPINGAN`, catatan bahwa hasil menggambarkan perilaku teramati selama DAD bukan label permanen serta N/O bukan nol, dan `PENGESAHAN` tiga kolom `Observer`/`Penilai`/`Instruktur`. Tabel `NILAI PER INDIKATOR`, radar `PETA KOMPETENSI ASPEK`, dan angka pada `FOKUS PENGEMBANGAN` dihapus dari PDF karena data per indikator bersifat privat bagi panitia; tiga indikator prioritas tetap disebut tanpa angka. Grafik rata-rata per materi beserta `RINGKASAN PER MATERI` dan `REKAP NILAI PER MATERI` dipindah ke halaman 2 sebagai lampiran. Untuk Akhtaf, pemilik memilih enam materi tanpa AIK dan Peribadahan. Snapshot dan isi rapor lama tidak diubah.
- **Keputusan 10 Desember 2026 (satu tabel materi di lampiran rapor):** `RINGKASAN PER MATERI` dan `REKAP NILAI PER MATERI` digabung menjadi satu tabel `REKAP NILAI PER MATERI` dengan kolom Materi, Nilai (0-100), Perubahan, Status, dan Aspek, karena kedua tabel sebelumnya menampilkan daftar nilai yang sama. Perubahan adalah selisih terhadap materi sebelumnya yang memiliki nilai. Grafik rata-rata per materi tetap tampil sebelum tabel. Bila rekap materi tidak tersedia (misalnya laporan kegiatan), tabel `RINGKASAN PER MATERI` lama tetap dipakai. Snapshot dan data penilaian tidak diubah.
- **Keputusan 10 Desember 2026 (label nama materi pada tampilan):** di semua permukaan yang dibaca peserta/panitia (PDF rapor halaman 1 dan lampiran, tabel Evaluasi, dropdown ekspor, Excel rekap), nama materi yang tampil adalah `rubric_materials.name` per kegiatan. Kode master (`competency_materials.code`) hanya boleh menjadi keterangan kecil sesudah nama pada halaman admin (Kerangka/Penilaian). Label posisional `Materi 1`/`M1` dan kunci `session:<rubric_version_id>` tidak boleh menjadi label pengguna; sumbu grafik, legenda, dan tabel rekap harus menunjuk nama yang sama untuk titik yang sama. Snapshot lama yang label bekunya berawalan versi (mis. `Pelatihan v1 · AIK` pada `materialScores[].label`) **tidak** ditulis ulang: label dibersihkan/dipetakan dari `versionId` ke nama saat ini pada lapisan tampilan (`lib/material-label.ts`). Bila nama per kegiatan kosong, tampilkan fallback jujur `Nama materi belum tercatat` (bukan kode), dengan kode pendamping hanya pada permukaan admin. Label indikator/aspek (mis. `REL-01`) tidak berubah oleh keputusan ini.
- **Keputusan 10 Desember 2026 (ejaan rapor, revamp istilah eRapor SMK):** judul PDF rapor individu memakai ejaan tunggal `rapor` — `RAPOR PERKEMBANGAN PESERTA DAD IMM` — menggantikan ejaan `RAPOT` pada keputusan 29 November 2026 untuk judul aktif. Catatan historis bertanggal yang menyebut `RAPOT` tidak ditulis ulang. Istilah eRapor SMK lain **tidak diadopsi**: label Admin Sistem, Observer, Materi, Tahap, Peserta, Indikator, dan tombol Batalkan terbit dipertahankan; `docs/GLOSARIUM.md` mencatat padanan semu (false friend) seperti Wali Kelas, Semester, Mata Pelajaran, dan Tujuan Pembelajaran. Kepanjangan IoT diputus pemilik sebagai *Imam of Training*, selaras dengan `lib/instructor-roles.ts`. Tidak ada perubahan skema/RLS/RPC. Rincian kajian 267 halaman dan matriks bukti: `docs/RENCANA-REVAMP-ISTILAH-ERAPOR-SMK.md`; teks ekstraksi dan hash sumber di `docs/revamp-kajian-erapor-sms/`. Batch 0 dan Batch 2 ter-commit sebagai `c78699e` (10 Desember 2026); deploy produksi selesai 10 Desember 2026 sebagai `c3a6c60` setelah pemilik memilih scope A (deploy ditunda lalu baris baseline produksi pertama ditambah dari ekspor nyata sesudah deploy, audit `72`). **Keputusan 10 Desember 2026 (identitas visual, dikoreksi):** warna brand tetap maroon IMM (`#8b1e3f`/`#64142d`) untuk shell, tabel, dan PDF. Yang diadopsi dari eRapor SMK adalah alur kerja per peran, tata letak sidebar mengikuti urutan pekerjaan, pengelompokan modul yang seragam, dan pola nama modul pendek berorientasi tugas dengan satu nama di menu = judul halaman = breadcrumb — diterjemahkan ke istilah kanonik IMM, bukan nama domain sekolah. Keputusan biru sebelumnya pada tanggal yang sama digantikan oleh koreksi ini (commit `10b4c7d` mengembalikan warna, `b2d6522` menyusun ulang sidebar dan menyamakan nama; deploy koreksi selesai 10 Desember 2026 sebagai `b2d6522`, baris baseline produksi ketiga audit `74` byte-identik dengan baris audit `72`). Semua label yang dipertahankan, skor, rumus, kategori, moderasi, snapshot, dan aturan akses pada blueprint ini tetap berlaku. Rincian inventaris, mockup, token, dan pemetaan: `docs/RENCANA-VISUAL-ERAPOR-SMK.md`.
- PDF resmi dan ZIP massal hanya memuat rapor Published. Excel dan event report memakai data yang diizinkan per role; ekspor skor individual/evidence hanya untuk Admin Sistem/koordinator. Catatan deliberasi dan sumber privat tidak masuk snapshot publik.
- Publikasi dan ekspor dicatat di audit table. Snapshot Phase 6 tetap immutable; rapor revisi menggunakan snapshot baru. **Keputusan 29 November 2026:** tombol terbit meminta konfirmasi; tersedia aksi **Batalkan terbit** untuk Admin Sistem/koordinator yang hanya menghapus baris publikasi dan mencatat `unpublished` di audit, tanpa mengubah snapshot atau evaluasi final. Status kembali menjadi **Final**, bukan Sementara. PDF yang sudah terunduh tidak dapat ditarik kembali. Rincian di `docs/RENCANA-PENGAMAN-PENERBITAN-RAPOR.md`.
- PDF dibuat di browser memakai generator internal ringan dan ZIP tanpa kompresi; tidak menambah dependency. Excel menggunakan `xlsx` yang sudah terpasang. **Usang:** rencana akun/token sementara untuk Peserta; metode akses sudah diputuskan sebagai username dan kata sandi biasa, dan rapor Peserta tidak dibagikan sampai ada domain/TLS.

### Akses dan privasi

- **Observer dan Instruktur yang ditugaskan** dapat melihat nilai bersama, riwayat perubahan, dan catatan per penulis untuk kegiatan tugasnya.
- **Bidang Kader hanya menerima rekap.** **Usang:** akses lama ke "nilai untuk pemantauan" dan `snapshot_data`. Bidang Kader tidak menerima `snapshot_data`, bukti, catatan rinci, `evaluate`, atau ekspor. Catatan observasi rinci tetap privat bagi Observer/Instruktur yang ditugaskan dan Admin Sistem. Lihat `docs/STATUS-PRODUKSI-SATU-VERSI.md` §3.
- **Peserta (keputusan 24 Nov 2026):** akses memakai username dan kata sandi biasa, tanpa SMTP, TOTP, atau penyedia pihak ketiga. **Usang:** akses sementara/token dengan masa berlaku. Karena produksi memakai IP tanpa domain/TLS, akun dan rapor Peserta tidak dibagikan; Fase 3d serta RPT-001 sampai RPT-005 ditunda. Bila dibuka kelak, Peserta melihat hanya miliknya: ringkasan nilai sementara (bukan data mentah Observer) dan catatan pengembangan/perhatian, dengan penanda bahwa nilai masih sementara.
- **Publik** hanya melihat agregat yang aman: tanpa nama peserta, nilai individual, atau catatan privat. Tinjau ambang minimum agregat agar orang tidak bisa dikenali dari kelompok kecil.
- **Komisariat** hanya mendapat informasi/laporan yang diizinkan. **Sudah diputuskan (24 Nov 2026):** kelompok ambang 10 adalah komisariat dalam satu kegiatan; RPC `get_commissariat_event_summary` tersedia, tetapi dashboard Komisariat belum memakainya.
- Hak akses wajib diverifikasi di server dan basis data, bukan hanya dengan menyembunyikan menu.

### Pretest/posttest dan AI/laporan

- Uji coba awal memakai Google Forms. Hasil diimpor dari ekspor Google Sheets.
- Pencocokan sementara menggunakan nama + komisariat karena kode unik belum dikumpulkan. Baris tak cocok/ambigu harus ditinjau dan dikonfirmasi Admin Sistem/Super Admin sebelum hasil disimpan. **Usang:** peninjauan oleh Bidang Kader; impor dan konfirmasi kini hanya Admin Sistem.
- Tahap 5 memakai berkas Excel `.xlsx` sesuai pilihan pengguna. Aturan terbaru pengguna: fitur impor ditunda untuk role Bidang Kader dan hanya tersedia bagi Admin Sistem/Super Admin. Jika peserta/jenis tes yang sama sudah memiliki nilai, impor baru disimpan sebagai riwayat dan Admin Sistem harus memilih dengan eksplisit nilai mana yang dipakai.
- Tes langsung di website ditunda.
- AI opsional hanya untuk draf narasi/insight; tidak menghitung skor, menentukan kelulusan, mengarang angka, atau menyimpulkan karakter dari skor. Minimalkan/anonymize data; API key hanya di server.
- **Keputusan 28 November 2026 (pengisian otomatis evaluasi):** halaman Evaluasi Kolektif mendapat tombol "Isi otomatis (draf)" yang mengisi **hanya kolom yang masih kosong**: Kekuatan, Area pengembangan, Bukti pendukung, Catatan pembahasan instruktur, Kesimpulan kolektif, dan Rekomendasi ringkas. Sumbernya data yang sudah ada: agregat indikator/aspek, catatan moderasi, rekomendasi yang sudah disetujui, dan draf bukti yang sudah disetujui. Teks diawali penanda `[DRAF OTOMATIS]` dan penanda itu dihapus saat draf disimpan atau difinalisasi, termasuk pada daftar bukti pendukung. **Tambahan 29 November 2026:** bila baris draf belum ada, tombol membuat baris draf kosong terlebih dahulu (status `draft`, hanya Admin Sistem/koordinator berwenang) lalu mengisi kolom kosong; evaluasi yang sudah final tetap ditolak. Keputusan kelulusan dan alasan keputusan **tidak pernah** diisi otomatis. Tidak ada AI dan tidak ada klaim karakter. Rincian di `docs/RENCANA-ISI-OTOMATIS-EVALUASI.md`. **Tambahan 29 November 2026:** agar keenam kolom tetap terisi bila sumber utama kosong, Bukti pendukung memakai bukti mentah `assessment_ratings` sebagai cadangan, Catatan pembahasan instruktur memuat teks status bila tidak ada moderasi, dan Rekomendasi ringkas memakai draf deterministik bila belum ada rekomendasi tersetujui. Teks status tidak mengarang pembahasan manusia; draf rekomendasi tetap memerlukan persetujuan sebelum masuk rapor.
- **Keputusan 28 November 2026 (ranking peserta):** halaman Peringkat Peserta menampilkan urutan peserta berdasarkan rata-rata nilai materi Pelatihan yang sudah **final**. Sumbernya `get_ranking_sources` yang hanya membaca snapshot final; agregasi sementara tidak masuk. Peserta wajib memiliki minimal dua nilai materi; nilai sama mendapat peringkat sama. Tampilan ringkas berisi peringkat, nama, komisariat, dan rata-rata; unduh Excel tersedia dengan hak akses yang sama. Observer, Instruktur (termasuk IoT dan Vice IoT), dan Admin Sistem boleh melihat untuk kegiatan yang ditugaskan. Ini merupakan **pengecualian** terhadap aturan IoT di bawah: IoT tetap tidak melihat rekap penilaian lengkap di Evaluasi Kolektif, tetapi boleh melihat halaman peringkat ini sesuai keputusan pemilik 28 November 2026. Bidang Kader, Peserta, dan publik tidak mendapat akses. Rincian di `docs/RENCANA-PERINGKAT-PESERTA.md`.
- **Keputusan 28 November 2026:** analisis bukti observasi memakai pencocokan kata deterministik (bukan AI), menghasilkan rekap kode per kegiatan dan draf ringkasan per peserta. Kode berasal dari aspek/indikator versi rubrik terpilih, bukan daftar tetap. Kutipan rekap diredaksi nama peserta dan NIM; kutipan asli tetap tersimpan untuk perbandingan koordinator. Hasil hanya untuk Admin Sistem dan koordinator kegiatan. Draf wajib disetujui sebelum finalisasi; hanya teks tersetujui yang masuk snapshot dan rapor. Rapor lama immutable tidak berubah. Rincian di `docs/RENCANA-ANALISIS-BUKTI-OBSERVASI.md`.
- **Keputusan 10 Desember 2026 (anggaran ringkasan bukti observasi di rapor):** teks final per peserta lintas semua materi memakai satu anggaran bersama `EVIDENCE_SUMMARY_MAX_CHARS = 900` karakter, maksimal 6 poin, dan kutipan final maksimal 90 karakter yang dipotong di batas kata. Angka 900 dipilih dari lebar callout PDF saat ini (490 pt, huruf 9 pt ≈ 95 karakter per baris), yaitu sekitar 9 baris tampil, bukan dinding teks belasan baris. Layar verifikasi koordinator tetap kaya bukti dengan kutipan penuh sampai 240 karakter dan status `uncertain`; yang dipendekkan hanya teks disetujui yang masuk rapor. Draf otomatis tidak lagi membawa penanda `[DRAF OTOMATIS]` atau kalimat "belum disetujui/bukan kesimpulan akhir"; persetujuan menolak teks yang melebihi anggaran, bukan memotong diam-diam. Finalisasi menggabungkan poin identik lintas materi (kode kanonik didahulukan, sinonim lemah hanya mengisi sisa) dan menyimpan provenance per materi di snapshot. Aturan pencocokan dan sinonim tidak berubah, jadi `CODEBOOK_VERSION` tetap `"1"` dan `configHash` tidak berubah; yang berubah hanya template draf, finalisasi, dan renderer.
- Alur rapor lengkap draft-review-approval-publish dan ekspor PDF/Excel ditunda sampai kebutuhan format disepakati.

### Pengajuan dan seleksi peserta oleh Komisariat (rancangan yang disepakati)

- Komisariat mengajukan peserta melalui formulir web pada kegiatan terkait, bukan template Excel. Formulir memuat profil peserta dan unggahan berkas untuk seleksi administrasi.
- Satu pengajuan dapat memuat beberapa peserta sekaligus, memakai satu Surat Mandat Komisariat untuk pengajuan dan satu foto untuk tiap peserta.
- Belum ada batas jumlah peserta tetap per pengajuan untuk satu kegiatan.
- Berkas seleksi administrasi: satu Surat Mandat Komisariat untuk seluruh pengajuan. Foto peserta dan instruktur bersifat opsional; bila diunggah, foto peserta formal (jas IMM, latar putih) dan mengikuti batas/akses privat yang ditetapkan.
- Batas unggahan yang disetujui sebagai rancangan: Surat Mandat PDF maksimal 10 MB; foto JPG/PNG maksimal 5 MB per peserta.
- Surat Mandat digunakan untuk validasi seleksi administrasi dan disimpan sampai hasil seleksi administrasi diterbitkan. Foto dibutuhkan untuk halaman penilaian dan rapor, lalu disimpan selama rapor peserta masih tersedia.
- Foto formal ditampilkan pada halaman penilaian peserta dan rapor dengan akses terbatas sesuai daftar role yang ditetapkan di bawah.
- Foto dapat dilihat peserta yang bersangkutan pada rapornya, Observer yang ditugaskan, Admin Sistem, dan Bidang Kader berwenang. Komisariat lain dan publik tidak dapat melihatnya.
- Pengguna menyetujui lima kolom profil peserta: nama lengkap, asal komisariat, jurusan/program studi, tahun angkatan, dan jabatan. Data kontak hanya ditambahkan bila ada kebutuhan operasional yang jelas.
- Keputusan wajib isi: nama lengkap, asal komisariat, jurusan/program studi, dan tahun angkatan wajib diisi; jabatan opsional.
- Tahun angkatan menggunakan tahun kalender empat angka, misalnya `2024`.
- Jabatan diisi sebagai teks bebas dan opsional, bukan pilihan dari daftar tetap.
- Asal komisariat dipilih dari daftar resmi, bukan teks bebas. Karena daftar nama belum tersedia, diperlukan halaman khusus Admin Sistem/Super Admin untuk menambah dan mengedit komisariat. Setiap komisariat memakai ID tetap agar penggantian nama tidak memutus tautan data terkait.
- Komisariat yang tidak aktif ditandai nonaktif, bukan dihapus permanen, agar riwayat data tetap utuh.
- Beberapa akun pengguna boleh ditautkan ke Komisariat yang sama; pengaitan akun-ke-komisariat dikelola Admin Sistem/Super Admin.
- Semua akun yang ditautkan ke Komisariat yang sama dapat membuat dan membatalkan pengajuan sebelum Observer mulai meninjau. Setelah mulai ditinjau, semua akun terkait hanya dapat melihat status dan unduhan.
- Satu akun Komisariat hanya ditautkan ke satu Komisariat; beberapa akun tetap dapat berbagi Komisariat.
- Satu Komisariat hanya memiliki satu pengajuan aktif untuk setiap kegiatan; sebelum ditinjau pengajuan dapat dibatalkan dan dikirim ulang.
- Jika kolom wajib kosong/salah format, preview memberi peringatan per baris dan pengajuan tidak dapat dikirim sebelum Komisariat memperbaikinya.
- Hasil per peserta pada seleksi administrasi dan screening hanya memiliki status `Lolos` atau `Tidak Lolos`; tidak ada status cadangan.
- Untuk peserta berstatus `Tidak Lolos`, Observer dapat mengisi alasan singkat yang dapat dilihat Komisariat di web dan unduhan. Alasan ini opsional; catatan internal Observer tetap terpisah dan tidak dibagikan.
- Hasil tiap tahap tidak terlihat Komisariat sampai Observer meninjau seluruh peserta lalu menekan aksi eksplisit `Terbitkan hasil`.
- Hasil seleksi yang diterbitkan dapat diunduh Komisariat dalam format Excel dan PDF.
- File hasil untuk seleksi administrasi dan screening memuat profil (nama, Komisariat, jurusan/program studi, tahun angkatan, jabatan), status, dan alasan bila diisi. Foto dan Surat Mandat tidak disertakan.
- Saat screening, Observer boleh menambahkan peserta baru dan menetapkan hasil screening peserta tersebut sebagai `Lolos` atau `Tidak Lolos`.
- Asal Komisariat untuk peserta baru saat screening dipilih dari daftar Komisariat resmi.
- Peserta tambahan saat screening tetap memerlukan profil wajib lengkap; foto opsional.
- Jika peserta tambahan belum tercantum dalam Surat Mandat awal, diperlukan Surat Mandat tambahan.
- Komisariat dapat mengirim Surat Mandat tambahan melalui aksi khusus pada halaman status, tanpa membuka kembali daftar peserta yang telah ditinjau.
- Saat Komisariat mengisi formulir web, nama lengkap dan komisariat yang sama pada satu kegiatan memicu peringatan kemungkinan duplikat. Komisariat boleh tetap mengajukan keduanya jika memang orang berbeda; duplikat tidak otomatis dihapus atau ditolak.
- Validasi formulir web menunjukkan kolom wajib yang kosong atau tidak sesuai. Pengajuan tidak dapat dikirim sebelum profil wajib lengkap. Kebutuhan preview lima baris dari rancangan unggah Excel tidak lagi berlaku setelah pengajuan dialihkan ke formulir web.
- Sebelum Observer mulai meninjau, Komisariat dapat membatalkan pengajuan lalu memperbaiki dan mengajukan ulang. Ketika status berubah menjadi ditinjau, pengajuan terkunci: Komisariat tidak dapat mengedit atau membatalkannya. Komisariat dapat melihat status dan mengunduh hasil pada tahap yang sudah diterbitkan.
- Tahap pertama: Observer memvalidasi berkas dan menyeleksi peserta untuk seleksi administrasi. Hasil seleksi diumumkan pada halaman web Komisariat dan dapat diunduh.
- Hanya peserta berstatus `Lolos` pada seleksi administrasi diteruskan ke screening.
- Tahap kedua: Observer/instruktur melakukan screening. Peserta dapat berkurang atau bertambah sesuai hasil screening. Perubahan jumlah harus dicatat; peserta tambahan perlu memiliki asal/status yang jelas (misalnya dari daftar cadangan atau penambahan manual tercatat), bukan mengganti angka tanpa jejak.
- Hasil screening yang sudah diterbitkan dapat diunduh Komisariat. Halaman role Komisariat menampilkan status saat ini, jumlah peserta tiap tahap, dan unduhan hasil yang tersedia.
- Observer yang ditugaskan dan Admin Sistem dapat meninjau/memperbaiki kolom profil serta mencatat keputusan seleksi. Komisariat hanya melihat pengajuan miliknya sendiri dan tidak dapat mengubah data setelah diajukan.
- Berkas pribadi disimpan privat; hanya akun Komisariat terkait, Observer yang ditugaskan, dan Admin Sistem yang berwenang dapat membukanya. Jangan gunakan tautan berkas publik.
- Masa penyimpanan berkas perlu diputuskan sebelum implementasi. Alur pengajuan ini terpisah dari impor nilai pretest/posttest.

## Role pengguna

1. Pengunjung publik: dashboard agregat aman.
2. Admin sistem: akun, role, konfigurasi.
3. Bidang Kader: **hanya menerima rekap**, tanpa `snapshot_data`, bukti, catatan rinci, `evaluate`, atau ekspor. **Usang:** konfigurasi penilaian dan penugasan oleh Bidang Kader; rancangan lama ini diganti keputusan 24 Nov 2026. Impor pretest/posttest tetap khusus Admin Sistem. Pengelolaan kegiatan dan peserta dilakukan Observer dan Super Admin.
4. Observer: penilaian bersama dan catatan per penulis sesuai penugasan.
5. Instruktur: subrole diberikan per kegiatan. Keenam subrole dapat mengubah skor bersama dan membuat catatan masing-masing hanya untuk kegiatan yang ditugaskan. Akses penilaian membuka identitas peserta dan riwayat perubahan untuk kegiatan itu; catatan tidak dapat diakses dari kegiatan lain. Semua subrole memiliki dashboard peserta dan hasil penilaian kegiatan yang ditugaskan. Menu Profil Peserta dan Profil Instruktur menyediakan pemilihan kegiatan sesuai penugasan akun. MoT/Vice MoT mendapat checklist koordinasi; IoT/Vice IoT mendapat checklist agenda ruhiyah; Master of Observer/Vice Observer mendapat checklist koordinasi Observer.
6. Komisariat: informasi/laporan yang diizinkan.
7. Peserta: akses direncanakan dengan username dan kata sandi biasa. **Usang:** akses sementara/token yang dapat diatur masa berlakunya. Untuk sementara akun dan rapor Peserta tidak dibagikan karena produksi memakai IP tanpa domain/TLS.

Admin Sistem, Bidang Kader, Observer, Instruktur tetap, dan Komisariat memakai login email + kata sandi. Instruktur perbantuan memakai username + kata sandi. **Metode akses Peserta sudah diputuskan (24 Nov 2026):** username dan kata sandi biasa, tanpa SMTP/TOTP; status "masih terbuka" itu usang. Akun Peserta belum ada dan tidak dibagikan sampai ada domain/TLS.

### Pendaftaran akun Instruktur

- Ada dua jenis akun Instruktur: **permanen** untuk instruktur tetap dan **sementara** untuk instruktur perbantuan.
- **Keputusan 28 November 2026:** akun permanen tidak mendaftar sendiri. Halaman `/daftar` diubah menjadi formulir permintaan akun yang diproses Admin Sistem, dengan `DISABLE_SIGNUP=true` tetap berlaku. **Usang:** akun permanen mendaftar sendiri dengan email dan kata sandi.
- Akun sementara dibuat secara manual oleh Superadmin menggunakan username dan kata sandi.
- Kedua jenis akun dapat mengedit profil miliknya sendiri.
- Profil berisi nama lengkap, tempat lahir, tanggal lahir, jenis kelamin, nomor handphone, dan alamat domisili sebagai kolom wajib; foto terbaru opsional.
- Data pribadi profil disimpan terpisah dari ringkasan profil yang dapat dibaca role lain. Hanya pemilik dapat membaca dan mengubah detail pribadi; nama lengkap dan foto terlihat semua akun ber-role. Foto disimpan privat tetapi dapat dibaca akun ber-role. Foto memakai batas awal yang sama dengan foto peserta: JPG/PNG maksimal 5 MB.
- Semua akun ber-role yang sudah login dapat melihat nama lengkap dan foto Instruktur melalui daftar Profil Instruktur; tidak mendapat tempat/tanggal lahir, jenis kelamin, nomor handphone, atau alamat. Pengunjung publik belum termasuk dalam akses ini; tampilan profil publik tetap menunggu persetujuan pemilik foto/profil sesuai aturan privasi publik.
- Akun baru tidak mendapat akses dashboard sampai Superadmin menetapkan role dan subrole. Halaman dashboard sebelum penetapan boleh kosong/tidak berisi fitur berwenang.
- Pemilihan kegiatan dan subrole Instruktur tetap mengikuti penugasan yang sudah ada per kegiatan.
- Login username dipetakan di server ke alamat internal non-email pada Supabase Auth; profil menyimpan username terpisah. Pada versi awal, pemilik mengedit nama tampilan sendiri; kredensial, role, subrole, dan username tidak dapat diedit dari profil.

### Subrole Instruktur per kegiatan

- Superadmin menetapkan satu dari enam subrole pada setiap penugasan kegiatan. Akun yang sama dapat mendapat subrole berbeda pada kegiatan berbeda.
- **MoT:** memimpin koordinasi tim, memastikan rencana program/jadwal/target siap, mencatat kendala, dan mengoordinasikan evaluasi pasca kegiatan. Dashboard menampilkan checklist tugas dan ringkasan hasil.
- **Vice MoT:** membantu koordinasi MoT, menindaklanjuti delegasi dan siap menggantikan saat diperlukan. Dashboard menampilkan checklist dukungan dan ringkasan hasil.
- **IoT:** mengoordinasikan agenda ibadah dan pembinaan ruhiyah, petugas, jadwal, dan evaluasinya. Dashboard berisi checklist agenda. IoT tetap mengisi Observasi (melihat daftar peserta untuk mengisi penilaian), tetapi **tidak melihat rekap penilaian**. **Usang:** anggapan bahwa IoT tidak terlibat pengisian penilaian sama sekali.
- **Vice IoT:** membantu kesiapan petugas/perlengkapan dan kelancaran agenda IoT. Dashboard berisi checklist tugas.
- **Master of Observer:** mengoordinasikan pembagian tugas Observer, memastikan rubrik dipahami, memantau progres, dan menyampaikan ringkasan hasil kepada MoT. Dashboard berisi checklist dan rekap agregat tanpa catatan privat.
- **Vice Observer:** membantu pemantauan penilaian yang belum selesai dan menyiapkan ringkasan untuk Master of Observer. Dashboard berisi checklist dan rekap agregat tanpa catatan privat.
- Semua daftar tugas merupakan checklist operasional yang dapat ditandai selesai.
- **Observer** tetap role terpisah dengan alur input yang sudah dijalankan. Observer yang ditugaskan dan semua subrole Instruktur yang ditugaskan dapat mengisi skor/catatan.
- Riwayat perubahan menyimpan skor/catatan sebelum dan sesudah, nama akun pelaku, dan waktu perubahan. Riwayat lama sebelum migrasi pelaku tidak dapat diidentifikasi; aplikasi harus menandainya tanpa mengarang nama.
- **Publik** tetap dapat melihat informasi publik dan agregat yang aman saja. Role Komisariat/Peserta/Bidang Kader yang mendukung fitur lama tetap dipertahankan; perubahan ini tidak menghapusnya.
- Dasar rujukan yang ditemukan: Sistem Perkaderan Ikatan IMM (2011) menjelaskan MoT sebagai pemimpin dan penanggung jawab keinstrukturan, Vice MoT membantu atau menggantikan, IoT memandu syariat/akhlak, Observer mengevaluasi perkembangan peserta, dan Koordinator Observer mengelola laporan serta mengoordinasikan konsolidasi. Tugas Vice IoT serta pembagian detail Master/Vice Observer di aplikasi ini adalah rancangan operasional yang diturunkan dari kebutuhan pengguna, bukan definisi baku resmi.

## Preferensi visual yang sudah disepakati

- **Keputusan 29 November 2026:** pengingat kesiapan data memakai banner persisten yang menjelaskan alasan dan langkah berikutnya, bukan toast atau modal. Pengingat tampil di dashboard dan halaman Evaluasi, Laporan, serta Peringkat; dapat ditutup untuk sesi browser. Aturan teks, peran, halaman, prioritas, dan status aktif dikelola Admin Sistem lewat tabel `readiness_notice_rules`. Tombol yang belum tersedia tetap terlihat, memakai `aria-disabled`, dan memberi penjelasan saat diklik. Modal dipertahankan hanya untuk aksi berat seperti terbit dan batal terbit. Rincian di `docs/RENCANA-PENGINGAT-KESIAPAN.md`.
- Warna hijau utama dashboard diganti menjadi merah marun sebagai interpretasi visual keluarga warna merah IMM. Acuan yang ditemukan menyebut merah, tetapi tidak memberikan kode hex marun digital yang baku.
- Hijau boleh tetap dipakai untuk status sukses/selesai agar makna status tetap mudah dikenali.

## Halaman dan navigasi target

- Dashboard publik; dashboard internal sesuai role.
- Kegiatan DAD dan detail; peserta; penugasan Observer.
- Form observasi bersama; Pengaturan Penilaian; status simpan dan riwayat.
- Impor hasil tes; Analitik & Rekap; Rapor.
- Pengguna/konfigurasi untuk Admin; profil dan keluar.

## Alur per role

- Publik: buka dashboard → lihat agregat aman.
- Admin: login email → kelola akun, role, konfigurasi.
- Bidang Kader: **hanya menerima rekap**, tanpa `snapshot_data`, bukti, catatan rinci, `evaluate`, atau ekspor. **Usang:** alur lama "atur penilaian → tugaskan Observer → sediakan laporan". Impor tes tetap dilakukan Admin Sistem.
- Observer: login → buka kegiatan tugas → isi indikator/catatan → cek status simpan → selesaikan penilaian.
- Komisariat: login → lihat informasi/laporan yang diizinkan.
- Peserta: **Usang:** "akses sementara". Akses direncanakan memakai username dan kata sandi biasa; untuk sementara akun dan rapor tidak dibagikan. Bila dibuka: lihat nilai ringkas sementara dan catatan pengembangan miliknya → akses rapor sesuai izin.

## Umpan balik tampilan dashboard per role

Masukan pengguna yang sudah diterima:

- **Observer:** bagian utama dashboard adalah daftar kegiatan yang ditugaskan dan jadwal kegiatan hari ini.
- **Instruktur:** dashboard menampilkan tugas subrole, daftar peserta, hasil/kategori nilai, serta pilihan Profil Peserta dan Profil Instruktur untuk kegiatan yang ditugaskan. Semua subrole dapat membaca nama dan profil peserta; rincian catatan tetap tersedia melalui Observasi sesuai kegiatan.
- **Bidang Kader:** bagian utama dashboard adalah daftar kegiatan DAD beserta statusnya, serta ringkasan jumlah peserta dan progres penilaian.
- **Komisariat:** bagian utama dashboard adalah daftar kegiatan DAD yang berkaitan dengan komisariatnya dan rekap/laporan yang memang diizinkan untuk diakses.
- **Peserta:** bila akses dibuka kelak, bagian utama dashboard adalah nilai sementara miliknya dalam bentuk ringkasan dan catatan pengembangan/perhatian. Tidak menampilkan nilai mentah Observer. Saat ini akun dan rapor Peserta tidak dibagikan (IP tanpa domain/TLS).
- **Admin Sistem:** bagian utama dashboard adalah ringkasan jumlah pengguna menurut peran dan status konfigurasi sistem.
- **Pengunjung Publik:** tampilkan informasi/jadwal DAD yang telah, sedang, dan akan diselenggarakan, serta profil instruktur (foto, nama, media sosial). Foto dan akun profil nyata perlu persetujuan instruktur; gunakan placeholder simulasi selama prototipe.

## Arsitektur dan teknologi

- Tampilan browser (frontend): Next.js + TypeScript.
- Backend/basis data: Supabase + PostgreSQL, autentikasi, storage, dan kebijakan akses baris (RLS).
- **Usang (rancangan awal):** hosting frontend prototipe di Vercel. Produksi berjalan di server sendiri pada `43.173.33.195:8080` melalui HTTP polos, tanpa domain/TLS, menurut keputusan 24 Nov 2026. Rincian di `docs/STATUS-PRODUKSI-SATU-VERSI.md`.
- Pengembangan: Node.js/npm di Windows, PowerShell untuk perintah.
- Jangan memasukkan API key/kredensial rahasia ke kode frontend.
- Harga/kuota paket gratis dapat berubah; periksa ulang sebelum publikasi.

## Rancangan data awal

Nama tabel masih konsep dan dapat disesuaikan saat implementasi data dimulai:

- `users`, `user_roles`; `commissariats`; `events`; `participants`.
- `participant_access`: **usang** sebagai rancangan akses token/akun sementara. Akses Peserta diputuskan memakai username dan kata sandi biasa, tanpa SMTP/TOTP; akun dan rapor tidak dibagikan sampai ada domain/TLS.
- `observer_assignments`: cakupan tugas Observer.
- `rubric_versions`, `indicators`: versi rubrik, aspek, indikator, skala, bobot, target, aturan hitung.
- `observations`, `observation_revisions`: nilai/catatan dan riwayat revisi.
- `test_imports`, `test_results`: sumber impor, baris hasil, status pencocokan, konfirmasi pasangan peserta.
- `reports`, `report_reviews`: untuk alur rapor lanjutan.
- `audit_logs`: aktor, waktu, objek, dan perubahan penting.

## Aturan keamanan dan integritas

- Periksa akses pada server dan RLS; uji antar-role, kegiatan, peserta, dan komisariat.
- Peserta tidak boleh membaca nilai mentah Observer atau catatan privat.
- Dashboard publik hanya dari agregasi yang aman; tanpa identitas/skor individu/catatan.
- **Usang:** aturan token Peserta (sukar ditebak, kedaluwarsa, bisa dicabut). Peserta memakai username dan kata sandi biasa; jangan simpan password terbuka.
- Rubrik berversi dan tidak ditimpa setelah dipakai. Tiap hasil mengacu ke versi rubriknya.
- Validasi bobot dan rentang skala. Rumus, aturan pembulatan dan nilai kosong harus eksplisit.
- Form observasi bersama perlu autosave, indikator status simpan, penanganan konflik perubahan, serta riwayat.
- Impor spreadsheet menampilkan kecocokan ambigu sebelum menyimpan.
- AI hanya menerima data minimum/anonim dan hasilnya tetap draf untuk tinjauan manusia.

## Tahapan implementasi dan kriteria

1. Tampilan dasar dan navigasi dashboard — halaman responsif, menu/pratinjau role jelas.
2. Login, role, pembatasan akses — akses URL/API langsung pun tidak melewati izin.
3. Manajemen satu kegiatan dan peserta simulasi — data tertaut tepat dan terbatas.
4. Pengaturan penilaian berversi dan observasi bersama — bobot/skala valid, hasil lama tetap, autosave/riwayat/konflik dapat diperiksa.
5. Impor Google Sheets — format, peserta tidak cocok, duplikat/ambigu diuji sebelum simpan.
6. Analitik, ringkasan peserta dan rapor sederhana — cocok dengan data simulasi dan akses tiap role.
7. Uji keamanan, privasi, rumus, integritas dan alur penuh.
8. Persiapan publikasi — dependensi, rahasia, backup, biaya, domain, dan pemeriksaan akhir.

## Status proyek saat ini

Keadaan produksi dan branch kerja per 24 November 2026 menjadi otoritas tunggal di `docs/STATUS-PRODUKSI-SATU-VERSI.md`. Untuk status, rujuk ke dokumen itu, bukan ke ringkasan lama di `HANDOVER.md`. Riwayat sesi verifikasi dan migrasi (9 Oktober–12 November 2026) tersimpan di `HANDOVER.md` dan `docs/archive/BLUEPRINT-status-2026-11-12.md`. Dokumen ini hanya memuat keputusan dan rancangan; aturan yang sudah diganti diberi penanda "Usang".

### Berkas penting

- `app/page.tsx` — portal publik.
- `app/login/page.tsx` — form login email/kata sandi.
- `app/dashboard/page.tsx` — verifikasi sesi dan role server.
- `app/auth/signout/route.ts` — keluar dan menghapus sesi.
- `proxy.ts` — pembaruan cookie dan pemeriksaan klaim sesi.
- `lib/supabase/` — pembuat klien browser dan server.
- `.github/workflows/ci.yml` — verifikasi otomatis (typecheck, lint, format, tes, build).
- `.env.example`, `README.md` — format dan panduan pengaturan lokal.

## Keputusan yang masih terbuka

Jangan mengarang keputusan di bawah. Tanyakan satu per satu saat diperlukan:

- Rubrik/indikator final dan contoh data simulasi untuk rubrik.
- **Sudah diputuskan (24 Nov 2026), bukan lagi terbuka:** pembulatan dan rumus tampilan nilai agregat. Skor 0–100 memakai `(skor aspek / 5) × bobot`, tampilan satu angka desimal, snapshot dua angka desimal. Lihat `docs/STATUS-PRODUKSI-SATU-VERSI.md` §3.
- Kapan setiap Observer dianggap selesai dan bagaimana tugas tidak lengkap ditangani.
- **Sudah diputuskan 26 November 2026, bukan lagi terbuka:** arsip materi Pelatihan memakai aturan di `docs/RANCANGAN-ARSIP-MATERI.md`. Materi hanya diarsipkan bila tidak ada rubrik aktif; master Kerangka DAD tidak ikut diarsipkan; materi terarsipkan tetap bisa dibaca lewat URL langsung dan tidak dihapus permanen.
- **Sudah diputuskan (24 Nov 2026), bukan lagi terbuka:** cakupan akses Komisariat dan ambang agregat publik. Lihat `docs/STATUS-PRODUKSI-SATU-VERSI.md` §3.
- Format ekspor Google Sheets, impor ulang/duplikat, dan format rapor.
- Retensi/penghapusan data dan backup untuk penggunaan resmi.
- **Sudah diputuskan (24 Nov 2026), bukan lagi terbuka:** Peserta memakai username dan kata sandi biasa, tanpa SMTP/TOTP. Untuk sementara akun dan rapor Peserta tidak dibagikan karena produksi memakai IP tanpa TLS.

## Koreksi alur 23 November 2026

Keputusan pemilik atas koreksi alur tercatat lengkap di `docs/KEPUTUSAN-KOREKSI-ALUR.md` dan mengubah sebagian rancangan di atas: sinkronisasi tampilan antar penilai tanpa penyatuan nilai, pelaku persetujuan dibatasi Admin dan empat subrole koordinator, satu rekomendasi per peserta per jenis penilaian, aksi setuju hingga terbit rapor digabung, satu tombol finalisasi semua materi dengan snapshot tetap per jenis, perapian rapor hanya di web, serta cara input nilai tidak diubah. Beberapa hal masih terbuka dan tercantum di dokumen tersebut. Status penerapan per 24 November 2026 (DEV versus PROD) ada di `docs/STATUS-PRODUKSI-SATU-VERSI.md`.


