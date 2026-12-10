# Audit Kemiripan Peran: Guru/Wali Kelas eRapor vs Observer/Instruktur IMM

Tanggal: 10 Desember 2026. Sifat: audit bukti saja. Tidak ada kode, role, label DB, skor, atau hak akses yang diubah oleh audit ini.

## Identifikasi sumber gambar

- [Image 1] dari teman = **Gambar 228**, PDF 154 (cetak 140): “Daftar kerja guru pada aplikasi e-Rapor”.
- [Image 2] dari teman = **Gambar 292**, PDF 199 (cetak 185): “Daftar kerja wali kelas pada aplikasi e-Rapor”.
- Keduanya cocok dengan render ulang sesi ini dari PDF resmi terverifikasi SHA-256 `9ef4abed…49` (267 halaman A4, `docs/revamp-kajian-erapor-sms/sha256.txt`).

## Transkrip eRapor dari gambar (bukan teks olahan)

| Aspek | Guru (PDF 19/5, 154–155, 160–161, 165) | Wali Kelas (PDF 19/5, 155, 199, 205–206) |
|---|---|---|
| Sidebar atas→bawah | Dashboard, Profil, Tujuan Pembelajaran, Input Nilai Rapor, Nilai Tersimpan, Nilai Kokurikuler, Cek Penilaian; grup **MENU WALI KELAS**: Input Kelengkapan, Cek Penilaian Kelas, Perkembangan Nilai, Buku Induk & TNR, Cetak Nilai; KELUAR | Menu yang sama; grup wali muncul **hanya bila guru mendapat tugas tambahan wali kelas** (PDF 199: “akan mendapat tambahan menu wali kelas pada saat login”) |
| Dashboard | Kartu rekap (Rombel, Siswa, Mapel, Pembelajaran, Ekskul, Peserta Ekskul); panel **STATUS KERJA GURU DAN WALI KELAS** berisi daftar pekerjaan utama, status Sudah/Belum dikerjakan, dan Progress % (Gambar 229, PDF 155) | Berbagi dashboard guru yang sama |
| Ruang lingkup | Mapel dan kelas yang diampu (PDF 19) | Satu kelas binaan: “mengelola seluruh data rapor siswa pada kelas yang menjadi binaannya” (PDF 19) |
| Input nilai | Ketik nilai akhir rapor 0–100 + checklist TP optimal/minimal (T/R saat import); deskripsi capaian tertinggi/terendah digenerate otomatis dan bisa diedit; atau import Excel format aplikasi (PDF 160–161 Gambar 237–238; 165 untuk P3) | Bukan penginput utama nilai mapel; mengisi kelengkapan: update data siswa, rekap kehadiran per semester, nilai ekskul bila pembina belum mengisi, catatan wali kelas, kenaikan kelas, deskripsi sikap K13 |
| Cek sebelum cetak | Cek Status Penilaian = hitungan data terinput per kelas/aspek (PDF 108–109); Nilai Tersimpan bisa dihapus (PDF 169) | Cek Status Penilaian Guru + Statistik Nilai Rapor untuk kelasnya; cek perkembangan |
| Siapa mencetak untuk siapa | Guru hanya untuk mapel/kelasnya sendiri | Wali Kelas dan Administrator mencetak untuk **seluruh siswa sekelas**: Cetak langsung 1 PDF atau Generate per siswa (PDF 240–241 Gambar 355–357); juga leger, pelengkap, transkrip ijazah |

## Tabel 1: Guru eRapor vs Observer IMM

| Dimensi | eRapor (bukti) | IMM Observer (bukti kode/browser) | Sama atau beda |
|---|---|---|---|
| Siapa membatasi ruang lingkup | Guru inti atas mapel/kelas ampuan dari data guru/Dapodik (PDF 19) | Penugasan per kegiatan: `observer_assignments` dibaca di `app/dashboard/observasi/page.tsx:61-66`; daftar kegiatan hanya yang ditugaskan. Teruji: Observer QA produksi punya 2 penugasan, satu kegiatan terarsip tersaring, hanya 1 kegiatan aktif tampil | **Beda mendasar**: kelas tetap per mapel vs penugasan kegiatan pendek |
| Siapa yang boleh mengisi | Hanya Guru Mapel sendiri; Operator/Administrator dilarang (PDF 19) | Observer, Instruktur yang ditugaskan, **dan Admin Sistem** boleh membuka Observasi (guard `observasi/page.tsx:43-48` memuat `admin_system`) | **Beda**: admin IMM justru penilai |
| Penulis dan bentuk nilai | Satu guru per mapel mengetik **satu nilai akhir 0–100** per siswa + checklist TP (PDF 160) | Banyak Observer/Instruktur menilai **indikator 1–5 / N/O secara independen per penulis**, autosave 700 ms, revisi dan konflik eksplisit (`ALUR-PENILAIAN-KANONIK` langkah 4–9) | **Beda mendasar**: input akhir tunggal vs penilaian independen multi-penilai |
| Status kerja/kirim | Simpan eksplisit; tidak ada siklus draf pemisah per penulis; nilai tersimpan masih bisa dihapus | Submission **Draf → Terkirim**, buka-kembali untuk revisi; hanya Terkirim/Selesai dihitung (glosarium Submission; ALUR langkah 9) | Mirip hanya pada ada/tidaknya status tersimpan |
| Melihat nilai orang lain | Status Penilaian hanya hitungan jumlah data per kelas (PDF 109) | Nilai rekan tampil baca-saja di panel sesama penilai pada kegiatan yang sama (ALUR langkah 8); dashboard pribadi hanya hitungan milik sendiri | **Beda**: IMM membuka skor rekan dalam kegiatan tugasnya |
| Import Excel | Format nilai rapor dari aplikasi, diimpor guru sendiri (PDF 162–164) | Impor tes khusus Admin Sistem untuk pretest/posttest; nilai Observasi tidak diimpor sebagai angka akhir | **Beda kegunaan dan wibawa pengimpor** |
| Kaitan ke moderasi/terbit | Tidak ada moderasi multi-penilai; cetak bila semua guru selesai input (PDF 240) | Moderasi manual selisih ≥2, Evaluasi Kolektif, finalisasi snapshot immutable, terbit hanya dari snapshot Published | **Beda mendasar**: IMM berlapis kolektif, eRapor satu penulis lalu cetak |

Kesimpulan Tabel 1: kemiripannya hanya pada permukaan — sama-sama “orang yang mengisi penilaian untuk peserta yang ditugaskan”, sama-sama punya menu input dan cek status, sama-sama dibatasi ruang lingkup tugas. Isi pekerjaannya berbeda pada penulis, bentuk nilai, status kirim, visibilitas ke rekan, import, dan moderasi.

## Tabel 2: Wali Kelas eRapor vs Instruktur IMM

| Dimensi | eRapor (bukti) | IMM Instruktur (bukti kode/browser) | Sama atau beda |
|---|---|---|---|
| Peran tambahan dalam satu login | Guru biasa; bila ditugasi wali, grup **MENU WALI KELAS** tambahan muncul di sidebar yang sama (PDF 155 Gambar 229; PDF 199) | Satu `AppRole = instruktur`; subrole per kegiatan (`instructor_event_assignments.position`, 6 nilai di `lib/instructor-roles.ts:1-40`) menentukan hak: 4 subrole koordinator jadi moderator, IoT/Vice IoT hanya duties. Dashboard bercabang staf vs pribadi di `app/dashboard/page.tsx:117-131` | **Mirip polanya**: satu login menumpuk peran kedua. Isi lapisannya beda (lihat baris berikut) |
| Lapisan kedua itu isinya apa | Mengelola kelengkapan rapor **satu kelas binaan**: update data siswa, rekap kehadiran, nilai ekskul cadangan, catatan wali kelas untuk orang tua/siswa, kenaikan kelas, deskripsi sikap, cek perkembangan, cetak leger/rapor/transkrip (PDF 19, Gambar 292 PDF 199, PDF 205–206) | Lapisan kedua = wewenang penilaian kolektif atas **peserta kegiatan yang ditugaskan**: moderator memoderasi selisih ≥2, menulis Evaluasi Kolektif, memfinalisasi, menerbitkan; semua subrole juga punya checklist tugas (`components/instructor-duty-dashboard.tsx`, `is_done`) | **Beda mendasar**: kelengkapan administratif satu kelas vs wewenang keputusan kolektif satu kegiatan |
| Ruang lingkup binaan | Satu rombel, sepanjang tahun ajaran/semester (kenaikan kelas tiap genap) | Peserta pada kegiatan yang ditugaskan; panel “Peserta kegiatan” per kegiatan penugasan (terlihat pada tangkapan IoT lokal) | Mirip bentuknya (daftar binaan terbatasi), beda satuan dan masa |
| Tugas harian | Input kelengkapan per siswa dari Dapodik (perbaikan data master kembali ke Dapodik, PDF 199) | Observasi bila ditugaskan + checklist tugas subrole yang bisa ditandai selesai | Sama-sama punya checklist, isinya tidak sama |
| Siapa mencetak untuk siapa | Wali Kelas dan Administrator mencetak rapor **seluruh sekelas** (PDF 240–241) | PDF hanya dari snapshot Published; unduh perorangan/ZIP oleh Admin/moderator, Peserta hanya miliknya. Bidang Kader tidak boleh ekspor/terbit | **Beda**: cetak massal sekelas oleh wali vs terbit per snapshot peserta oleh koordinator |

## Konflik dengan glosarium — apakah klaim teman bertabrakan?

`docs/GLOSARIUM.md:100-113` memutuskan tiga hal: Guru Mapel bukan padanan Observer; Wali Kelas bukan Bidang Kader; Instruktur eRapor (nama orang dari DUDI di data UKK/PKL) bukan Instruktur IMM. Klaim “Wali Kelas mirip Instruktur” **tidak bertabrakan bila dibaca sebagai kemiripan pola** (peran tambahan menempel pada akun yang sama, punya grup menu/checklist sendiri, bekerja atas daftar binaan yang dibatasi). Klaim itu **bertentangan bila dibaca sebagai padanan peran** (tugas, ruang lingkup, dan wewenang yang sama). Glosarium menolak padanan; audit ini menemukan pola struktur yang memang mirip. Keduanya bisa benar bersamaan karena objeknya beda: glosarium soal identitas peran, teman soal pola penumpukan peran.

## Uji browser sesi audit (data sama, 1280×800 dan 390×844)

| Uji | Hasil terukur |
|---|---|
| Observer QA produksi ditugaskan (2 penugasan, 1 terarsip) | Dashboard pribadi: Total form/Draft/Submitted/Finalized semua 0 — sama persis dengan hitungan DB sesi ini (0 submission untuk akun itu). Observasi hanya menampilkan 1 kegiatan aktif yang ditugaskan |
| Observer lokal tanpa penugasan | Sidebar tetap menampilkan menu Observasi, tetapi halaman Observasi menampilkan **0 tautan kegiatan** — menu bukan bukti akses, guard penugasan yang menentukan |
| Instruktur lokal tanpa penugasan → IoT → moderator (DB lokal diubah antar-tangkapan) | Tanpa penugasan: dashboard pribadi. IoT: “Tugas sesuai subrole / Imam of Training (IoT)” + panel Peserta kegiatan, tetap varian pribadi. Moderator (mot): varian staf (ringkasan + Monitoring per kegiatan). Produksi: duty items mot 10 (0 selesai), vice_observer 5 (0 selesai), IoT/Vice IoT 0 baris tugas ter-seed |
| Bidang Kader QA produksi (kontrol) | Sidebar tanpa Observasi; URL langsung `/dashboard/observasi` dialihkan ke `/dashboard`. Pola Wali Kelas (mengelola dan mencetak sekelas) secara nyata **tidak** dimiliki Kader |

Screenshot: `/tmp/opencode/audit-observer-dash-1280.png`, `audit-observer-unassigned-1280/390.png`, `audit-instruktur-iot-1280/390.png`, `audit-instruktur-mot-1280/390.png`, `audit-kader-dash-1280.png`.

## Yang bisa ditiru: Adopsi / Adaptasi / Tolak

### Adopsi (tiru polanya, tetap terjemahkan ke istilah IMM)

| Pola | Bukti eRapor | Bukti IMM sekarang | Alasan domain | Risiko dan pagar |
|---|---|---|---|---|
| Panel **Status Kerja** di dashboard: daftar kerja selesai/belum + persentase + tautan lanjutkan | Dashboard Guru PDF 155 Gambar 229; Dashboard Administrator PDF 33/19 | Bahan mentahnya sudah ada tetapi tersebar: pengingat kesiapan bertautan (`components/readiness-notices.tsx:77-80`), hitungan pribadi Draft/Submitted/Finalized (`phase7-dashboard-home.tsx:160-194`), ringkasan staf, checklist `is_done` subrole. Dashboard Observer kini hanya angka + “Belum ada form” (tangkapan audit) | Menjawab “kerja saya berikutnya apa” dalam satu panel per peran, persis fungsi Status Kerja eRapor, tanpa data baru | Sedang: panel wajib memakai data yang sudah diizinkan per peran (Observer hanya miliknya; Kader tidak mendapat panel kerja input). Mockup gerbang: `/tmp/opencode/erapor-visual/mockup-status-kerja.html` |

### Adaptasi (pola sama, isi disesuaikan IMM)

| Pola | Adaptasinya di IMM |
|---|---|
| (a) Peran ganda satu login dengan area tugas khusus | Sudah ada dalam bentuk subrole per kegiatan + panel “Tugas sesuai subrole”. Adaptasi yang layak: gabungkan panel tugas itu ke Status Kerja di atas, bukan tambah grup sidebar “wali” baru. Sidebar tetap mengikuti alur, bukan nama peran tambahan |
| (c) Ruang lingkup binaan | Sudah ada sebagai Profil Peserta + panel Peserta kegiatan per penugasan. Dipertahankan; jangan diganti rombel/semester |
| (d) Cek kelengkapan sebelum cetak | Sudah ada sebagai pengingat kesiapan + alasan tombol belum tersedia. Dipertahankan; jangan tambah gate admin global buka/tutup input ala eRapor (IMM memakai penugasan + status submission per penulis) |

### Tolak (dengan alasan)

| Yang ditolak | Alasan |
|---|---|
| Label/role Guru Mapel, Wali Kelas, Siswa; grup MENU WALI KELAS sebagai nama grup | False friend yang sudah diputus di glosarium; Batch 1 dipertahankan |
| Semester, Mapel, Rombel, Dapodik | Domain sekolah multi-semester; IMM satu kegiatan DAD pendek |
| Ketik nilai akhir 0–100, checklist TP, import nilai observasi Excel | Menghancurkan skor indikator 1–5, N/O, autosave multi-penulis, dan moderasi |
| Kenaikan kelas, rekap kehadiran semester, transkrip ijazah, TTD Kepala Sekolah | Tidak ada domainnya di DAD; mencetaknya berarti mengarang fitur |
| Catatan Wali Kelas bersama per peserta (terlihat orang tua/siswa) | Bertabrakan dengan `observer_notes` per penulis yang privat dan catatan kolektif yang hanya masuk snapshot setelah disetujui. Kebutuhan narasi perkembangan sudah dipenuhi ringkasan bukti/evaluasi kolektif |
| Wali Kelas mencetak untuk sekelas sebagai hak wali | IMM mencetak hanya dari snapshot Published per peserta oleh Admin/moderator; hak cetak sekelas oleh peran binaan akan melonggarkan gerbang terbit |

## Jawaban langsung untuk teman

Mirip di bagian ini: guru di eRapor punya **peran ganda dalam satu login** — tugas utama mengisi nilai, lalu bila ditugasi wali, menu dan panel kerjanya bertambah untuk satu kelompok binaan; dashboardnya menampilkan daftar kerja selesai/belum. Instruktur IMM juga begitu bentuknya: satu akun, subrole per kegiatan menentukan lapisan wewenang dan checklist tugasnya di atas daftar peserta yang ditugaskan. Observer juga mirip guru pada permukaan: mengisi penilaian untuk peserta yang menjadi tugasnya dan punya cek status.

Tidak mirip di bagian ini: guru mengajar satu mapel/kelas dan mengetik satu nilai akhir; Observer menilai perilaku per indikator bersama banyak penilai lain dengan moderasi dan keputusan kolektif. Wali Kelas mengelola kelengkapan administratif satu kelas sepanjang semester dan mencetak untuk sekelas; Instruktur IMM tidak mengelola kelas, kehadiran, atau kenaikan kelas — lapisannya adalah moderasi, evaluasi, finalisasi, dan terbit atas peserta satu kegiatan.

Yang layak kita tiru hanya satu pola: **panel Status Kerja di dashboard** (selesai/belum + persentase + tautan lanjutkan), dibangun dari data IMM yang sudah ada dan sudah diizinkan per peran. Sisanya tidak ditiru karena domain sekolahnya tidak ada di DAD. Pola peran-ganda, binaan, dan cek-sebelum-cetak sebenarnya sudah ada padanannya di IMM dengan nama dan aturan IMM sendiri.
