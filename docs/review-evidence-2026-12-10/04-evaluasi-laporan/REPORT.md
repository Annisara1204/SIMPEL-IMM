# Review 04: Evaluasi Kolektif, Laporan & Rapor, Peringkat Peserta, PDF Rapor

**Tanggal:** 10 Desember 2026 (malam, sesi browser lokal)
**Produksi:** `b2d6522` di `http://43.173.33.195:8080/`
**Akun:** QA Prod Instruktur (MoT) dan QA Prod Bidang Kader dari `.env.qa-test`. Tidak ada akun Admin QA produksi dan tidak ada akun IoT QA produksi di berkas itu.
**Sifat uji:** baca saja. Tidak ada klik Simpan, Setujui, Finalisasi, Terbitkan, Batalkan terbit, atau Hapus. Satu unduhan PDF Published dilakukan lewat tombol unduh baca. Satu klik tombol PDF sebagai Kader dilakukan untuk membuktikan perilaku tombol itu. Klik itu gagal dan tidak menghasilkan berkas.

## Jawaban singkat

Baseline Evaluasi tidak berubah. Formulir peserta tampil setelah 4 klik nyata, persis baseline. Tinggi halaman 2.483 px di 1280 dan 3.478 px di 390, persis baseline BC.

Tiga temuan baru yang terbukti di permukaan pengguna:

1. **P2** Bidang Kader dapat membuka Grup rincian indikator di Evaluasi dan melihat rata-rata per indikator, jumlah penilai valid, dan Min–Maks. Pada sel berisi 1 penilai, Min–Maks sama dengan skor penilai itu.
2. **P2** Tombol PDF per peserta tetap aktif untuk Bidang Kader di Laporan. Klik menghasilkan pesan error teknis mentah, bukan penjelasan izin. Tidak ada berkas yang terunduh dan data privat tidak bocor lewat jalur ini.
3. **P3** Label aksesibilitas tombol PDF dan checkbox masih memuat teks lama `Pelatihan v1 · AIK`. Teks yang terlihat hanya `PDF`, jadi dampaknya terbatas pada pembaca layar.

Ada juga catatan lama yang bukan regresi: skor 1–5 di halaman 1 PDF tampil 2 desimal. Hash PDF yang diunduh persis sama dengan hash baseline produksi di HANDOVER, jadi format itu sudah ada sebelum `b2d6522`.

## Metode dan batas

- Tinggi diukur dengan `document.documentElement.scrollHeight` setelah halaman selesai dimuat dan menunggu stabil.
- Lebar horizontal diperiksa dengan `scrollWidth` berbanding `innerWidth`.
- Klik Koordinator dihitung dari Dashboard yang sudah masuk: 1 sidebar Evaluasi Kolektif, 2 kegiatan, 3 `Pilih peserta`, 4 peserta.
- Zoom 200% disimulasikan dengan viewport CSS 640×400, yaitu setengah dari 1280×800. Ini bukan zoom bawaan browser, jadi dicatat sebagai metode setara, bukan uji zoom asli.
- Teks halaman diambil lewat DOM untuk pencarian `session:`, `Pelatihan v`, `Materi 1`, `[DRAF OTOMATIS]`, `0,0%`, dan pola persen lain.
- PDF diperiksa dengan `pdftotext -layout`, `pdfinfo`, SHA-256, dan render PNG per halaman.
- Tes terkait dijalankan ulang di repo lokal: `npm run test:phase7` lulus 52 dari 52.

## Tabel ukur baru berbanding baseline

| Permukaan | Keadaan | 1280×800 baru | Baseline wajib | Selisih |
|---|---|---:|---:|---:|
| Evaluasi Kolektif | Formulir peserta tampil, semua grup tertutup | 2.483 px | 2.483 px | 0 |
| Evaluasi Kolektif | Sama, viewport 390×844 | 3.478 px | 3.478 px | 0 |
| Evaluasi Kolektif | Grup Moderasi dibuka (+1 klik) | 2.524 px | tidak ada baseline tinggi terbuka di BC | +41 px dari tertutup |

Klik nyata ke formulir peserta: **4 klik**, sama dengan baseline. Membuka grup Moderasi adalah **+1 klik**. Grup Moderasi tertutup secara default. Tinggi kotak Moderasi tertutup 56 px pada 1280 dan pada 390. Isinya saat dibuka: `Tidak ada indikator dengan selisih skor yang melewati ambang moderasi.` untuk peserta sampel.

| Permukaan | 1280 | 390 | 320 | 360 | 428 |
|---|---:|---:|---:|---:|---:|
| Laporan & Rapor, Instruktur, FEB, filter semua | 4.766 px | 5.278 px | 5.422 px | 5.312 px | 5.222 px |
| Peringkat Peserta, Instruktur, FEB terpilih | 974 px | 1.182 px | tidak diukur | tidak diukur | tidak diukur |
| Evaluasi Kolektif, formulir peserta | 2.483 px | 3.478 px | 3.739 px | 3.566 px | 3.396 px |

Overflow horizontal: semua pengukuran di atas `scrollWidth == innerWidth`, termasuk 320, 360, 390, dan 428 untuk Evaluasi dan Laporan.

Zoom setara 200% (viewport 640×400):

| Permukaan | Tinggi | Overflow |
|---|---:|---|
| Evaluasi Kolektif, formulir peserta | 3.159 px | tidak ada, `scrollWidth` 640 |
| Laporan & Rapor, FEB | 5.043 px | tidak ada, `scrollWidth` 640 |

## Temuan

### P2-04-A. Kader dapat membuka rincian indikator per peserta

- **Route/peran/viewport/langkah:** `/dashboard/evaluasi?eventId=<HKI>&participantId=<Akhthaf>` sebagai Bidang Kader, 1280×800 dan 390×844. Klik `Pilih peserta`, pilih peserta, lalu buka grup `Rincian indikator per cakupan (107 baris)`.
- **Terbukti:** grup terbuka dan menampilkan kolom Indikator, Cakupan, Rata-rata, Penilai valid, Min–Maks, Rentang, N/O, Pending, Moderasi. Contoh baris pertama: rata-rata 3,0, penilai valid 1, Min–Maks `3–3`. Bukti visual: `kader-evaluasi-1280.png`.
- **Dampak:** Bidang Kader menerima rekap agregat, bukan skor mentah. Pada sel 1 penilai, Min–Maks menyingkap skor tunggal penilai itu. Status moderasi per indikator juga ikut terlihat, walau grup Moderasi sendiri tertutup untuk Kader.
- **Yang sudah benar:** formulir keputusan tidak tampil untuk Kader. Tidak ada tombol Simpan, Finalisasi, atau Isi otomatis. Ada pemberitahuan bahwa bukti pribadi, moderasi, dan catatan pembahasan hanya untuk Admin Sistem dan koordinator. Isinya sesuai teks di `app/dashboard/evaluasi/page.tsx:1451`.
- **Bukti kode:** halaman Evaluasi memang mengizinkan peran `bidang_kader` di `app/dashboard/evaluasi/page.tsx:84`. Grup Moderasi dibungkus syarat moderator di `:1051`. Grup rincian indikator di `:997` sampai `:1050` tidak dibungkus syarat itu.
- **Dasar penilaian:** `BLUEPRINT.md:56` menyebut Kader menerima rekap agregat tanpa data rinci. `BLUEPRINT.md:68` membatasi skor mentah ke Admin Sistem dan koordinator. BC tugas ini juga menulis Kader hanya rekap tanpa bukti, catatan, dan ekspor.
- **Catatan jujur:** ini bukan regresi `b2d6522`. Gerbang peran dan pemberitahuan batas di atas tampak disengaja. Perlu keputusan pemilik apakah rincian indikator agregat, termasuk Min–Maks 1 penilai, termasuk `rekap` yang boleh dilihat Kader atau termasuk data rinci yang harus ditutup.

### P2-04-B. Tombol PDF aktif untuk Kader, klik menghasilkan error mentah

- **Route/peran/viewport/langkah:** `/dashboard/laporan` sebagai Bidang Kader, kegiatan HKI, 1280×800. Klik tombol `PDF` pada baris peserta berstatus Diterbitkan, misalnya Akhthaf Atssauri.
- **Terbukti:** tombol tidak disabled. Setelah klik, halaman menampilkan pesan persis: `Cannot read properties of null (reading 'snapshotId')`. Folder Unduh tidak berubah. Tidak ada PDF baru.
- **Dampak:** pengguna Kader melihat tombol yang tampak bisa dipakai, lalu menerima pesan teknis mentah. Ini bertentangan dengan pola tombol terblokir yang menjelaskan alasan. Di permukaan yang sama, ZIP untuk Kader tampil disabled dengan hitungan `(0)`, jadi perilaku tombol per peserta tidak konsisten.
- **Privasi:** tidak terbukti bocor. Server juga menolak ekspor Kader di `app/dashboard/laporan/actions.ts:140`. Fungsi pemuatan snapshot penuh hanya untuk moderator di `app/dashboard/laporan/actions.ts:160`.
- **Bukti kode:** tombol PDF dirender dari status terbit saja, tanpa syarat peran, di `components/phase7-report-table.tsx:193`. Klik memanggil `toReport(...)!` di `:201`. `toReport` mengembalikan null bila `snapshot_data` kosong di `components/phase7-report-workspace.tsx:1408`. Ekspor lalu membaca `report.snapshotId` di `:494` dan menampilkan pesan error mentah di `:588`.
- **Bukti visual:** `kader-laporan-1280.png` dan `kader-laporan-390.png` menunjukkan tabel Kader dengan sel aksi `PDF`, skor tampil `—/100`, dan `Coverage belum tersedia`.

### P3-04-C. Aria-label tombol PDF dan checkbox masih memakai label versi lama

- **Route/peran/viewport/langkah:** `/dashboard/laporan` sebagai Instruktur (FEB) dan sebagai Kader (HKI). Baris Published pertama.
- **Terbukti di DOM:** aria-label tombol adalah `Unduh PDF rapor Albian Nagata Putra Dhafiro · Pelatihan v1 · AIK` untuk Instruktur, dan pola yang sama untuk Kader. Teks terlihat pada tombol hanya `PDF`. Aria-label checkbox memakai potongan `· Pelatihan v1 · AIK` yang sama.
- **Dampak:** pengguna umum tidak melihat teks itu. Pengguna pembaca layar mendengar label versi beku lama, bukan nama materi bersih. Ini sisa lapisan label, bukan regresi visual.
- **Bukti kode:** label versi dibuat di `app/dashboard/laporan/page.tsx:242`. Label itu dipakai sebagai aria-label di `components/phase7-report-table.tsx:213` dan `:300`.
- **Dasar:** keputusan 10 Desember 2026 meminta nama materi tampil dibersihkan di lapisan tampilan lewat `lib/material-label.ts:32`. Permukaan terlihat sudah bersih. Permukaan aria-label ini belum ikut dibersihkan.

### P3-04-D. Skor 1–5 di halaman 1 PDF tampil 2 desimal

- **Route/langkah:** unduh PDF Published Albian dari Laporan sebagai Instruktur, lalu baca teks halaman 1. Contoh: aspek `2.25`, materi `1.55`, rata-rata keseluruhan `1.55`.
- **Dampak:** bertentangan dengan aturan umum BC bahwa skor tampil 1 desimal. Skor 0–100 di PDF yang sama tampil 1 desimal, misalnya `31.0/100`.
- **Bukti kode:** format 2 desimal untuk skor 1–5 ada di `lib/phase7-files.ts:537`, `:544`, `:573`, dan `:586`.
- **Bukan regresi:** SHA-256 PDF yang diunduh adalah `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`. Nilai yang sama dicatat HANDOVER untuk baseline produksi `b2d6522` di `HANDOVER.md:21`. Jadi format ini sudah ada pada baseline. Tetap dicatat sebagai P3 lama yang perlu keputusan, bukan temuan regresi baru.

## Clean berbukti

### Baseline ukur ulang

- Evaluasi 1280: **2.483 px**, sama dengan baseline.
- Evaluasi 390: **3.478 px**, sama dengan baseline.
- Klik Koordinator ke formulir peserta: **4 klik nyata**. Tambahan 1 klik membuka grup Moderasi tertutup default. Tinggi summary Moderasi 56 px.
- Overflow bersih pada 320, 360, 390, dan 428 untuk Evaluasi dan Laporan. Pada 390, Peringkat juga bersih.
- Zoom setara 200% pada Evaluasi dan Laporan tidak menghasilkan overflow horizontal pada lebar CSS 640.

### Nama materi

- Tabel Materi Pelatihan di Evaluasi Instruktur (FEB, peserta Albian) menampilkan nama per kegiatan: Islamic Technopreneur, IMM, Character Building, AIK, Menumbuhkan Rasa Memiliki dan Menciptakan Komitmen Dalam Organisasi, Ke-IMM-an.
- Dropdown `Materi/sesi` di Laporan menampilkan `Semua sesi`, `AIK`, dan nama panjang penuh `Menumbuhkan Rasa Memiliki dan Menciptakan Komitmen Dalam Organisasi`.
- Pencarian teks Evaluasi dan Laporan: `session:` 0, `Pelatihan v` 0 pada teks terlihat, `Materi 1` posisional 0. Pengecualian aria-label dicatat sebagai P3-04-C.
- Sumber bersih itu sesuai `lib/material-label.ts:14` untuk fallback `Nama materi belum tercatat` dan `lib/material-label.ts:32` untuk pembersihan label beku.

### Status Final dan Sementara

- Di Evaluasi Instruktur, tabel Materi Pelatihan untuk Albian menampilkan AIK sebagai **Final 31.0** dan materi lain **Sementara**, dua di antaranya belum memiliki skor sehingga tampil `—` dan `Belum lengkap`.
- Di PDF Published yang sama, REKAP menampilkan AIK **Final** dan lima materi lain **Sementara**. Urutan dan angka cocok dengan tabel Evaluasi.
- Catatan kaki PDF membedakan nilai sementara dari hasil resmi di `lib/phase7-files.ts:780`. Untuk snapshot gabungan yang diterbitkan, teks kaki berbeda ada di `:779`. Jalur gabungan itu masuk daftar belum teruji di bawah karena PDF sampel bukan snapshot gabungan.

### Angka 0% dan coverage kosong

- Pencarian persen di Laporan Instruktur hanya menemukan persen sah: `20%` untuk bobot aspek, `94%` untuk progres kiriman, dan ekor dari `100.0%` pada coverage. Tidak ada `0%` berdiri sendiri dan tidak ada `0,0%`.
- Baris provisional di Laporan menampilkan teks `Coverage belum tersedia`, bukan 0%. Sampel Kader HKI juga menampilkan teks itu untuk baris final dan sementara.
- Teks `Bobot belum tersedia` ada di kode untuk bobot aspek gabungan yang kosong, di `components/phase7-report-workspace.tsx:1049` dan `:1081`. Sampel FEB yang diuji mempunyai bobot 20%, jadi cabang kosong itu tidak terpicu secara live pada sampel ini.
- Teks coverage penyebut 0 ada di `app/dashboard/evaluasi/page.tsx:967` dan pesan ringkasnya di `lib/phase6-scoring.ts:289`. Tidak ada peserta sampel live dengan semua indikator N/O yang dibuka, jadi cabang ini terbukti lewat kode, bukan lewat klik live.

### PDF rapor Published yang diunduh

- Berkas: `rapor-albian-published.pdf`, 2 halaman A4, di folder ini.
- SHA-256: `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`.
- Ini persis sama dengan hash baseline produksi `b2d6522` yang dicatat di `HANDOVER.md:21`. Unduhan ini menambah audit ekspor normal. Angka audit baru tidak dihitung langsung pada sesi ini.
- Judul utama: `RAPOR PERKEMBANGAN PESERTA DAD IMM`. Pencarian `RAPOT` 0. Sumber judul ada di `lib/phase7-files.ts:406`.
- Hanya satu tabel materi logis: `REKAP NILAI PER MATERI`. Teks `RINGKASAN PER MATERI` 0. Tabel terpotong lintas halaman dengan header lanjutan, lalu kaki tabel tetap satu rangkaian. Sumber tabel ada di `lib/phase7-files.ts:700`. Kolomnya Materi, Nilai (0-100), Perubahan, Status, Aspek.
- Nilai tampil 1 desimal untuk skor 0–100, misalnya `57.0/100`, `+1.0`, `-44.0`. Materi tanpa nilai tampil `Belum tersedia`, bukan 0.
- Nama materi di grafik, legenda, dan tabel tidak memakai `session:`, `Pelatihan v1 ·`, atau `Materi 1`.
- Bagian RINGKASAN BUKTI tidak muncul pada PDF sampel ini. Penyebabnya snapshot lama tidak mempunyai ringkasan bukti yang disetujui. Ini bukan bukti bahwa anggaran bukti gagal. Lihat bagian kode dan tes di bawah.
- Render halaman ada di `rapor-albian-published-p-1.png` dan `rapor-albian-published-p-2.png`. Halaman 2 diperiksa visual: tabel rapi, nama panjang terbungkus, status Final dan Sementara terbaca.

### Ringkasan bukti lewat kode dan tes

- Anggaran final ada di `lib/evidence-summary.ts:11`: maksimal 900 karakter. Maksimal poin ada di `:13`: 6 poin.
- Renderer PDF membaca poin bukti dan hanya menampilkan bagian itu bila ada persetujuan, di `lib/phase7-files.ts:874`. Tiap poin diawali `- ` di `:887`.
- Tes PDF lama yang berisi dinding teks dan `[DRAF OTOMATIS]` ada di `tests/phase7-files.test.ts:194`. Tes itu menegaskan penanda draf hilang di `:221`.
- Hasil jalankan ulang: `npm run test:phase7` lulus 52 dari 52 pada repo lokal `ff6e250`. Ini satu commit dokumen di atas `b2d6522`, tanpa perubahan kode sejak baseline menurut `git log`.

### Tombol terblokir dan tombol konfirmasi

- Tombol PDF untuk rapor Final yang belum diterbitkan, sebagai Instruktur, dapat diklik dan membuka penjelasan: PDF belum tersedia karena snapshot final belum diterbitkan, tekan Terbitkan rapor untuk mengaktifkannya. Komponennya ada di `components/blocked-action-button.tsx:17`. Pemakaiannya di tabel ada di `components/phase7-report-table.tsx:221`.
- Terbitkan dan Batalkan terbit memakai konfirmasi di `components/phase7-report-table.tsx:240` dan `:258`. Komponen konfirmasi submit ada di `components/confirm-submit-button.tsx:12`.
- Finalisasi semua evaluasi gabungan memakai `ConfirmFormAction` di `app/dashboard/evaluasi/page.tsx:1433`. Komponennya ada di `components/confirm-form-action.tsx:13`.
- Tombol-tombol berat ini tidak diklik pada review ini, sesuai batas baca saja.

### Peringkat Peserta

- Sebagai Instruktur pada FEB, Peringkat menampilkan 2 peserta yang memenuhi syarat minimal dua nilai materi final: 66.3 dan 59.5. Skor tampil 1 desimal.
- Peserta dengan nilai materi final kurang dari dua dikeluarkan. Halaman menampilkan pengingat bahwa 1 peserta belum memenuhi syarat atau belum memiliki snapshot final.
- Tombol yang tampil hanya unduhan Excel. Isi berkas Excel tidak diunduh pada review ini.
- Sebagai Kader, akses langsung ke `/dashboard/peringkat-peserta` dialihkan ke Dashboard. Guard peran ada di `app/dashboard/peringkat-peserta/page.tsx:54`. Ini cocok dengan aturan bahwa Kader tidak mendapat Peringkat.
- Kode Peringkat mengizinkan Instruktur berdasarkan penugasan kegiatan, tanpa membedakan subrole, di `app/dashboard/peringkat-peserta/page.tsx:76`. Itu cocok dengan pengecualian IoT pada keputusan 28 November 2026, tetapi akun IoT tidak diuji live. Lihat daftar belum teruji.

### Kader di Laporan

- Sebagai Kader pada HKI, Laporan menampilkan nama peserta, NIM, kelompok, komisariat, dan status. Skor tampil `—/100`. Keputusan tampil `Belum ditetapkan`. Coverage tampil `Coverage belum tersedia`.
- Tidak ada tombol Excel ekspor pada tampilan Kader yang diambil. ZIP tampil disabled dengan hitungan `(0)`.
- Pengecualian tombol PDF per peserta dicatat sebagai P2-04-B.
- DTO Kader memang disiapkan tanpa indikator, catatan kolektif, bukti, keputusan rinci, dan rekomendasi di `lib/report-snapshot-dto.ts:108`. Pada sampel live, `snapshot_data` sampai ke komponen tampak kosong untuk baris Kader, karena skor tidak terisi.

## Belum teruji dan alasan

| Item | Alasan | Bukti pengganti |
|---|---|---|
| IoT live di Evaluasi, Laporan, dan Peringkat | Tidak ada akun IoT QA produksi di `.env.qa-test`. Akun IoT yang ada hanya untuk DEV. | Kode: Instruktur non-moderator diarahkan keluar dari Evaluasi pada `app/dashboard/evaluasi/page.tsx:121`. Laporan menolak Instruktur non-pengelola pada `app/dashboard/laporan/page.tsx:114`. Peringkat mengizinkan Instruktur tertugaskan pada `app/dashboard/peringkat-peserta/page.tsx:76`. |
| Admin Sistem live | Akun Admin produksi bukan akun QA, sesuai `HANDOVER.md:59`. | Instruktur MoT QA dipakai sebagai koordinator. Permukaan khusus admin, misalnya tautkan akun peserta, tidak diuji. |
| Isi Excel rekap, rekap per materi, internal Observer, evaluasi akhir, dan Peringkat | Review ini tidak mengunduh Excel. | Label dropdown dan tombol diperiksa live. Isi berkas belum teruji. |
| PDF laporan kegiatan | Tombol `Unduh PDF laporan kegiatan` tidak diklik. | Judul kode untuk laporan kegiatan ada di `lib/phase7-files.ts:405`. |
| Ringkasan bukti pada PDF live | PDF Published yang diunduh berasal dari snapshot lama tanpa ringkasan bukti yang disetujui. | Kode dan tes di bagian Clean. Tes phase7 lulus 52 dari 52. |
| PDF gabungan Published dengan semua baris Final | PDF sampel adalah snapshot per materi AIK dengan rekap campuran Final dan Sementara. | Cabang gabungan ada di `lib/phase7-files.ts:610` dan label Final gabungan di `:715`. Belum terbukti lewat unduhan live pada review ini. |
| Peserta dengan coverage 0/0 di Evaluasi | Peserta sampel yang dibuka tidak mempunyai keadaan semua indikator N/O. | Teks kode ada di `app/dashboard/evaluasi/page.tsx:967` dan `lib/phase6-scoring.ts:289`. |
| Cabang `Bobot belum tersedia` secara live | Sampel FEB mempunyai bobot aspek 20%. Sampel Kader kosong karena DTO ringkas, bukan karena bobot gabungan kosong pada tampilan Instruktur. | Kode ada di `components/phase7-report-workspace.tsx:1049` dan `:1081`. |
| Publik agregat ambang 10 | Halaman publik berada di luar permukaan tugas 04. | Tidak diuji pada review ini. |
| Zoom browser asli 200% | Metode yang dipakai adalah viewport CSS 640×400. | Screenshot zoom setara ada untuk Evaluasi dan Laporan. |

## Dugaan

Tidak ada temuan yang hanya berupa dugaan tanpa reproduksi. P2-04-A, P2-04-B, P3-04-C, dan P3-04-D semuanya terbukti lewat klik live, teks DOM, teks PDF, atau hash berkas.

Dua catatan lama ditandai terang-terangan sebagai bukan regresi:

- P3-04-C adalah sisa aria-label, bukan teks terlihat.
- P3-04-D sudah ada pada hash baseline `b2d6522`.

## Berkas bukti di folder ini

- `instruktur-evaluasi-1280.png`
- `instruktur-evaluasi-390.png`
- `instruktur-evaluasi-320.png`
- `instruktur-evaluasi-zoom200.png`
- `instruktur-laporan-1280.png`
- `instruktur-laporan-390.png`
- `instruktur-laporan-zoom200.png`
- `instruktur-peringkat-1280.png`
- `instruktur-peringkat-390.png`
- `kader-evaluasi-1280.png`
- `kader-evaluasi-390.png`
- `kader-laporan-1280.png`
- `kader-laporan-390.png`
- `rapor-albian-published.pdf`
- `rapor-albian-published-p-1.png`
- `rapor-albian-published-p-2.png`

## Kesimpulan

Permukaan utama Instruktur bersih terhadap baseline wajib. Ukuran Evaluasi persis sama, klik tetap 4, nama materi bersih, status Final dan Sementara jujur, PDF satu tabel, dan judul memakai ejaan RAPOR.

Dua hal perlu tindakan pemilik sebelum permukaan Kader dianggap selesai:

1. Putuskan apakah rincian indikator Min–Maks boleh dilihat Bidang Kader. Bila tidak boleh, grup itu perlu syarat yang sama dengan grup Moderasi.
2. Sembunyikan atau buat tombol PDF per peserta menjelaskan izin untuk Kader. Jangan menampilkan error mentah JavaScript kepada pengguna.

Satu perbaikan kecil lain adalah membersihkan potongan `Pelatihan v1 ·` dari aria-label tombol PDF dan checkbox.
