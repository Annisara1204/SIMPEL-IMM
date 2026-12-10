# Rencana Revamp UI/UX SIMPEL-IMM Pasca-Review 10 Desember 2026

**Tanggal:** 11 Desember 2026
**Status:** RENCANA — belum disetujui, belum ada kode yang diubah, belum ada commit, belum ada deploy.
**Dasar:** `docs/REVIEW-FRONTEND-UIUX-2026-12-10.md` (produksi `b2d6522`, HEAD dokumen `ff6e250`), 12 `REPORT.md` di `docs/review-evidence-2026-12-10/01-*` s.d. `12-verifikasi-p1/` beserta 212 screenshot, `BLUEPRINT.md`, `HANDOVER.md` sesi `b2d6522`, `docs/STATUS-PRODUKSI-SATU-VERSI.md`, `docs/RENCANA-VISUAL-ERAPOR-SMK.md`, `docs/RENCANA-PERAPIAN-VISUAL-UIUX.md`.

**Bukti HEAD aktual (diperiksa 11 Desember 2026, bukan asumsi):** `git rev-parse --short HEAD` = `ff6e250`, sama dengan HEAD saat review. Tiga commit di atas `b2d6522` (`ffa8566`, `9932ab4`, `ff6e250`) hanya dokumen. Working tree hanya berisi berkas review yang belum ter-commit (`docs/REVIEW-FRONTEND-UIUX-2026-12-10.md`, `docs/review-evidence-2026-12-10/`). Produksi `http://43.173.33.195:8080/` membalas HTTP 200 pada pemeriksaan baca-saja sesi planning ini. Baris kode yang dirujuk review diverifikasi ulang pada HEAD ini (contoh: `app/styles/tokens.css:6-7`, `app/styles/base.css:77-86`, `app/styles/shell.css:11,230`, `components/app-shell.tsx:147,254-270`, `app/dashboard/page.tsx:117-134,203-215`, `app/dashboard/kerangka/page.tsx:44,66,227-228`, `app/dashboard/evaluasi/page.tsx:84,995-1051`, `components/phase7-report-workspace.tsx:494,1408`).

Cara membaca rencana ini: setiap batch hanya dibuka setelah batch sebelumnya dinyatakan selesai oleh pemilik. Label Batch A–H mengikuti usulan review 10 Desember agar mudah ditelusuri; isinya diuji ulang di bawah (ada pemecahan internal F dan E, dan Gate 0 di depan). Tidak ada batch yang boleh dimulai sebelum Gate 0 untuk keputusan yang memblokirnya selesai dicatat.

---

## 1. Batas revamp — yang tidak berubah

Hal berikut adalah batas keras rencana ini. Melanggar satu pun berarti rencana berhenti dan kembali ke pemilik, bukan dilanjutkan diam-diam.

1. **Brand maroon tetap.** `--color-primary: #8b1e3f` dan `--color-primary-dark: #64142d` di `app/styles/tokens.css:6-7` tidak berubah, kecuali bila pemilik secara eksplisit memilih kulit biru pada titik keputusan 1 (bagian 3) — dan itu pun berarti batch baru terpisah dengan pengukuran ulang, bukan suntingan diam-diam di batch A–H.
2. **Label kanonik IMM tetap:** Admin Sistem, Observer, Materi, Tahap, Peserta, Indikator, "Batalkan terbit" (`lib/navigation.ts`, `lib/instructor-roles.ts`, `docs/GLOSARIUM.md`). Istilah domain sekolah eRapor (Guru/Wali Kelas, Semester, Mapel, Tujuan Pembelajaran, KKM) tidak masuk.
3. **Skor dan rumus tetap:** skor indikator bulat 1–5; N/O bukan nol dan dibuang dari penyebut coverage; tampilan 1 angka desimal; snapshot 2 angka desimal; kategori 0–100 (60/75/90); coverage minimal 80%; moderasi manual rentang ≥2; rumus `(skor aspek / 5) × bobot` tanpa normalisasi tersembunyi. Pengecualian satu-satunya yang dibahas adalah desimal skala 1–5 di PDF (P3-09) dan itu pun hanya bila pemilik memutuskannya (titik keputusan 3).
4. **Privasi per peran tetap:** Bidang Kader hanya rekap (tanpa `snapshot_data`, bukti, catatan rinci, `evaluate`, ekspor); IoT/Vice IoT mengisi Observasi tetapi tidak melihat rekap penilaian lengkap, dengan pengecualian satu-satunya Peringkat Peserta; publik hanya agregat aman dengan ambang 10 per komisariat dalam satu kegiatan; Peserta hanya miliknya bila kelak dibuka.
5. **Tidak ada perubahan schema/RLS/RPC.** Tidak ada migrasi baru, tidak ada perubahan policy, tidak ada RPC baru atau diubah. Konsekuensinya penting untuk Batch F: dashboard hanya boleh memakai data dari tabel/RPC yang sudah ada; bila spike membuktikan kebutuhan data menuntut kolom/RPC baru, pekerjaan itu **berhenti di keputusan pemilik** dan keluar dari revamp ini.
6. **Tidak ada dependency baru.** Tidak ada paket npm, font, atau ikon baru.
7. **Tidak ada komponen baru tanpa pemakai kedua.** Batch hanya memakai pola/komponen yang sudah ada (`ConfirmFormAction`, `ConfirmSubmitButton`, `BlockedActionButton`, `statusBadgeClass`, pola `role=region`+`tabIndex=0`, `<details>`, panel simulasi sebagai referensi desain). Komponen TSX baru hanya boleh bila ada dua pemakai nyata dan dicatat alasannya di batch yang bersangkutan.
8. **Akun/rapor Peserta tetap ditunda** sampai ada domain/TLS. Tidak ada pekerjaan login Peserta, tautan akun Peserta, atau halaman rapor Peserta dalam revamp ini.
9. **Snapshot lama tidak ditulis ulang.** Label materi beku lama dibersihkan hanya di lapisan tampilan (`lib/material-label.ts`), tidak dengan UPDATE ke `assessment_snapshots.snapshot_data`.
10. **Uji tulis hanya di Supabase lokal data simulasi.** Semua uji yang menulis (impor tes, dialog arsip, konflik autosave, centang checklist) dijalankan di stack lokal. Di produksi dilarang klik Kirim/Simpan/Finalisasi/Terbitkan/Batalkan terbit/Setujui/Hapus untuk pengujian; akun Admin produksi asli tidak dipakai untuk uji tulis.

## 2. Kategorisasi temuan review

Review 10 Desember menghasilkan 6 kandidat P1 (5 terbukti, 1 tidak bisa diverifikasi browser), 18 P2, 31 P3 unik, dan 5 dugaan. **Hitungan yang bisa diaudit:** P3 awal dari sebelas laporan berjumlah 35; empat pasangan adalah temuan yang sama dan digabung di review (placeholder `/login` 320px 06+09; skip-link login 06+08; label portal `/` 06+01; desimal PDF 1–5 04+11), sehingga 35 − 4 = **31 P3 unik** (disajikan sebagai 30 baris karena P3-11 membundel dua temuan subagent 05). Total terhitung: 5 P1 terbukti + 1 P1 kandidat + 18 P2 + 31 P3 = **54 temuan**, ditambah **5 dugaan terpisah** yang tidak dihitung sebagai fakta. Lampiran di akhir dokumen ini memetakan setiap ID ke batch/kategori persis satu kali.

**Audit keputusan terbuka lama (`BLUEPRINT.md:292-304`):** butir yang di barisnya sudah ditandai "Sudah diputuskan … bukan lagi terbuka" (297 pembulatan/rumus tampilan, 299 arsip materi, 300 cakupan Komisariat/ambang publik, 303 metode akses Peserta) tidak dibuka lagi oleh rencana ini. Butir yang masih tertulis terbuka di sana (296 rubrik/indikator final, 298 kapan Observer selesai, 301 format ekspor/impor ulang, 302 retensi resmi) bukan pekerjaan revamp UI/UX ini: rencana tidak mengarang jawabannya dan tidak ada batch yang bergantung padanya. Rencana ini membaginya menjadi empat kategori. ID memakai penomoran review (`P1-01`…, `P2-01`…, `P3-01`…); asal subagent dicantumkan di matriks bagian 5.

### (a) Temuan terbukti yang siap dikerjakan (tanpa keputusan produk baru)

Terbukti di sini berarti: terverifikasi browser produksi oleh subagent awal dan, untuk P1, lulus pula verifikasi independen subagent 12 pada buka ulang. Daftar lengkap per batch ada di bagian 5; ringkasnya:

- **P1 terbukti (5):** P1-01 dashboard Observer (12 P1-A), P1-02 dashboard Admin (12 P1-B, kini lewat browser), P1-03 publik tanpa jadwal/profil (12 P1-C), P1-05 fokus tak terlihat di maroon (12 P1-E), P1-06 drawer mobile tanpa manajemen fokus (12 P1-F). Catatan: P1-01/P1-02/P1-03 siap dikerjakan **setelah** spike data Batch F (bagian 4) membuktikan sumber datanya — "siap" di sini berarti tidak butuh keputusan produk, bukan boleh langsung koding tanpa spike.
- **P2 terbukti (18):** semuanya, termasuk yang buktinya kode dengan arah salah aman (P2-04 arsipkan versi dari kode; P2-10 `canSave` impor dari kode) — keduanya dinyatakan jujur sebagai bukti kode pada review, dan perbaikan/ujinya memang hanya boleh di lokal (Batch H).
- **P3 terbukti (selain yang masuk (b)/(c)):** P3-01 s.d. P3-08, P3-10 s.d. P3-20, P3-22 s.d. P3-28, P3-30. Di dalamnya P3-21 (risiko fokus konflik) hanya terbukti sebagai **risiko dari kode**, bukan kejadian — perlakuannya di (c).

### (b) Temuan yang berhenti di keputusan pemilik

Tidak ada kode yang disentuh untuk butir berikut sebelum keputusan tertulis pemilik tercatat (di `BLUEPRINT.md` atau dokumen keputusan yang dirujuknya):

| Butir | Keputusan yang dibutuhkan | Batch yang terblokir |
|---|---|---|
| Kulit biru eRapor vs maroon `b2d6522` (harapan stakeholder) | **Dijawab 11 Des 2026 via mockup tiga kolom + `question`: M1 Maroon tetap** | Batch V **tertutup**. A–H terbuka dengan asumsi maroon |
| P2-05 rincian indikator untuk Bidang Kader, termasuk Min–Maks sel 1 penilai (`app/dashboard/evaluasi/page.tsx:997-1050` tanpa syarat moderator, bandingkan `:1051`) | **Dijawab 11 Des 2026 via `question`: tutup rincian untuk Kader** (dibungkus syarat moderator seperti grup Moderasi) | D1 terbuka (sesudah C). Kata tampil yang tidak mengubah yang terlihat/tertutup (P2-17, P2-18) tetap di Batch C |
| P2-06 tombol PDF per peserta untuk Kader (aktif lalu error `snapshotId` di `components/phase7-report-workspace.tsx:1408,494`) | **Dijawab bersama P2-05 (11 Des 2026): ekspor Kader tidak boleh**, tombol menjadi terblokir beralasan di D1 | D1 |
| P3-09 desimal skor 1–5 di PDF (2 desimal sekarang vs aturan umum 1 desimal) | **Dijawab 11 Des 2026 via `question`: tetap 2 desimal sebagai pengecualian tercatat** | Batch desimal khusus **tertutup**; hash `2173c721…` invariant |
| P2-04 jalan pulih versi rubrik terarsip (kartu tidak menyediakan pulih; hanya "buat versi baru") | **Dijawab 11 Des 2026 via `question`: pulih ke Draf di kartu** (tidak langsung Aktif) | H terbuka termasuk bagian pulih (aksi server baru tanpa schema/RPC baru) |
| P3-21/P2-12 klaim pengumuman ganda `aria-live` Observasi (281 `role=status`) | Bukan keputusan produk, melainkan bukti: perlu uji pembaca layar. Bila alat tidak tersedia, keputusan pemilik menerima perbaikan berbasis kode+DOM atau menunda klaim | E2 (bagian aria-live) |

### (c) Dugaan / belum terverifikasi

Butir berikut **tidak** boleh ditulis di laporan implementasi sebagai fakta dan tidak boleh dikerjakan seolah terbukti sebelum dibuktikan di lokal:

1. **P1-04 Komisariat (panel statis hardcoded).** Vonis 12: TIDAK BISA DIVERIFIKASI di browser karena kredensial Komisariat yang tersedia ditolak login produksi. Kode yang dibaca ulang 12 mendukung klaim (`components/simulated-panels.tsx:205-256`, tipe hardcoded `:222-224`; tanpa cabang komisariat di `app/dashboard/page.tsx:117-131`), tetapi klaim ini tetap **kandidat**, bukan fakta tampilan. Pekerjaan prasyaratnya adalah bagian dari Batch F (bagian 4): buat akun Komisariat QA di Supabase lokal, tautkan ke satu komisariat simulasi, buka dashboardnya, baru vonis.
2. **Dugaan 1 (01 F-05): menu Evaluasi/Laporan untuk IoT/Vice IoT diduga memantulkan ke dashboard.** Hanya bukti kode (`components/app-shell.tsx:113-121` menu tidak mengenal subrole; pantulan di `app/dashboard/evaluasi/page.tsx:118-122`, `app/dashboard/laporan/page.tsx:112-114`). Prasyarat: akun IoT/Vice IoT QA lokal (bagian 4).
3. **Dugaan 2: selisih tinggi Observasi @1280 (baseline 2.871 vs ukur baru 2.831/2.854).** Diduga keadaan banner kesiapan antar-sesi. Perlakuannya prosedural (catat keadaan banner pada setiap pengukuran gate), bukan pekerjaan kode.
4. **Dugaan 3: badge Realtime tetap "tersambung" sesaat setelah offline.** Belum cukup bukti; uji offline terencana hanya di lokal.
5. **Dugaan 4: sesi berakhir satu kali di tengah review.** Penyebab tidak diketahui; dicatat agar tidak hilang. Terkait catatan lama AUTH-005 di `docs/QA_PHASE8_TEST_PLAN.md`, tetapi tidak direproduksi sesi review. Tidak ada batch/code change untuk dugaan ini kecuali bila ter-reproduksi di lokal.
6. **P3-21 risiko hilang fokus saat konflik autosave (kode saja).** Dari kode, `readOnly` tidak mengambil fokus; konflik sengaja tidak dipicu di produksi. Wajib dibuktikan dengan dua akun di lokal sebelum ada perubahan (Batch H/E2).

### (d) Ditunda by design (bukan temuan, bukan pekerjaan revamp ini)

- Akun dan rapor Peserta, domain/TLS (keputusan blueprint 24 November 2026; produksi tetap IP polos `http://43.173.33.195:8080/`).
- Batch 3 skema pada revamp istilah eRapor SMK (ditutup pemilik 10 Desember 2026; tidak dibuka lagi oleh rencana ini).
- Relabel Batch 1 istilah eRapor (kosong; label kanonik IMM dipertahankan).
- Fitur domain eRapor yang tidak punya padanan IMM (Dapodik, Backup & Restore, Semester/Mapel, Wali Kelas): tidak diadopsi, sesuai `docs/GLOSARIUM.md` dan `docs/RENCANA-VISUAL-ERAPOR-SMK.md`.
- Rotasi PAT/service-role key (keputusan pemilik: tidak dilakukan, bukan tunggakan revamp).

## 3. Titik keputusan 1 — harapan stakeholder tentang look & feel eRapor SMK

Stakeholder berharap IMM mirip eRapor SMK (PDF 267 halaman, `smk.kemendikdasmen.go.id`) dari UI/UX dan look & feel. Bukti tertulis menunjukkan batas yang sudah diputus pemilik, dan dua hal itu harus dibedakan secara eksplisit agar tidak ada yang dikerjakan diam-diam maupun diabaikan tanpa keputusan:

**Yang sudah diadopsi di `b2d6522` (bukan usulan baru):**
- Alur kerja per peran: siapkan data/rujukan → penilaian → periksa/laporan (grup seragam MENU UTAMA → KEGIATAN → PENILAIAN → LAPORAN → PENGATURAN & MASTER → INFORMASI → AKUN, terverifikasi 01 pada semua peran yang teruji).
- Nama modul pendek berorientasi tugas dengan satu nama menu = judul halaman = breadcrumb (`lib/navigation.ts:25-152`, `components/app-shell.tsx:44-162`; 21 destinasi ter-resolve, 01).
- Panel status/pengingat kesiapan dan pengelompokan metrik dashboard (Operasional & Partisipasi / Progres & Keputusan Rapor, 05).

**Yang sengaja dikembalikan (bukan kelalaian):**
- Kulit warna biru eRapor (`#043874`, `#032c5c`, `#0b5cad`, `#028ea3`): sempat diadopsi pada `66e294d`/`64d58a7`, lalu dikembalikan persis ke maroon pada `10b4c7d` atas koreksi pemilik ("yang disorot adalah alur kerja, tata letak sidebar, dan nama modul — bukan kulit warna"), dan `b2d6522` menyusun ulang sidebar di atas warna maroon itu. Review 10 Desember membuktikan ulang: biru 0 hit di seluruh CSS/palet PDF, `--color-primary` terkomputasi `#8b1e3f` (01, 05, 10).
- Menu/domain sekolah dan angka akhir ketik 0–100 eRapor: false friend yang sudah diputus (`docs/GLOSARIUM.md`, `docs/RENCANA-VISUAL-ERAPOR-SMK.md` bagian batas).

**Gerbang mockup (mengikuti pola gerbang mockup 4 Desember, sebelum Batch A dibuka):** dibuat mockup statis berdampingan tiga kolom — eRapor asli (render halaman kunci PDF, dirujuk nomor halaman PDF/halam cetak) | IMM deployed `b2d6522` sekarang | usulan — untuk permukaan yang sama: dashboard Admin, dashboard Observer, login, dan satu halaman kerja (Observasi atau Evaluasi). Mockup hidup di folder dokumen (HTML + PNG, bukan di aplikasi) dan ditutup dengan keputusan tertulis pada salah satu opsi:

- **Opsi M1 — Maroon tetap (keadaan sekarang dipertahankan):** Batch A–H berjalan apa adanya; tidak ada Batch V.
- **Opsi M2 — Kulit biru penuh:** berarti menggantikan koreksi pemilik 10 Desember. Konsekuensinya bukan sekadar token: shell, tabel, kartu metrik, dan palet PDF (`lib/phase7-files.ts`) ikut berubah, seluruh pengukuran kontras/fokus Batch A harus diulang pada palet biru, dan hash baseline PDF harus dibuat baru secara eksplisit. Karena itu M2, bila dipilih, menjadi **Batch V terpisah sesudah Batch H**, bukan sisipan di Batch A.
- **Opsi M3 — Layout saja lebih jauh ke eRapor, warna maroon:** hanya bila mockup menunjukkan perubahan tata letak konkret (mis. panel status kerja di dashboard) yang tidak tercakup temuan review; perubahan itu masuk Batch F sebagai bagian dashboard, bukan batch baru.

Keputusan dicatat dengan tanggal dan opsi terpilih. Tanpa catatan itu, tidak ada pekerjaan warna yang boleh disentuh.

**Mockup gerbang sudah dibuat 11 Desember 2026** di `docs/revamp-mockup-erapor-2026-12-11/` (`mockup-3kolom.html` + render `mockup-3kolom.png`): kolom eRapor dari crop dashboard Administrator halaman PDF 33 (cetak 19, `erapor-admin-pdf33.png`) dan dashboard Guru PDF 155 (cetak 141, `erapor-guru-pdf155.png`) pada render 150 dpi; kolom IMM sekarang dari tangkapan produksi `b2d6522` review 10 Desember (`imm-admin-sekarang.png`, `imm-instruktur-sekarang.png`); kolom kanan berisi opsi M1/M2/M3 beserta akibatnya. PDF sumber diverifikasi ulang sesi audit ini: SHA-256 `9ef4abed4947f94f8a54264538af0587396dbd1fbd2efbf93baa94c876669d49` cocok dengan `docs/revamp-kajian-erapor-sms/sha256.txt`, `pdfinfo` 267 halaman A4. Pilihan warna diajukan ke pemilik lewat tool `question` sesudah mockup ini ada (log di bagian 11), bukan sebelumnya.

## 4. Prasyarat dan spike (Gate 0) — sebelum Batch A dibuka

Gate 0 adalah pekerjaan dokumen dan data simulasi lokal. Tidak ada kode aplikasi yang diubah di Gate 0; tidak ada klik tulis di produksi. Gate 0 terdiri dari empat jalur paralel:

### 4.1 Keputusan tertulis (dokumen, bukan kode)
1. Titik keputusan 1 (mockup eRapor, bagian 3). **Diputus 11 Desember 2026: M1 maroon tetap** (log bagian 11) — tidak ada pekerjaan warna biru yang boleh disentuh.
2. Keputusan D (P2-05/P2-06, bagian 2b) dicatat sebelum D1 dibuka; boleh dicatat selama A–C berjalan, tetapi D tidak dibuka sebelum catatan ada.
3. Keputusan desimal PDF (P3-09) dan pulih versi terarsip (P2-04). **Keduanya diputus 11 Desember 2026** (log bagian 11): desimal tetap 2, pulih ke Draf. Tidak ada lagi yang menggantung dari Gate 0 selain akun lokal, spike F0, dan harness ukur.

### 4.2 Akun QA lokal yang hilang (data simulasi lokal, bukan produksi)
Stack lokal yang pernah dipakai sesi revamp UI/UX 10 Desember (Supabase lokal dari direktori temp di luar repo, 73 migrasi bersih, akun QA lokal Admin/Observer/Instruktur di basis data lokal saja) wajib dihidupkan dan dibuktikan dulu (port Supabase dan Next merespons) sebelum batch tulis apa pun. Bila stack tidak bisa hidup, Batch H dan uji konflik tidak dibuka; batch baca-saja (visual A–G) memakai produksi baca-saja sebagai selama ini ditambah screenshot lokal bila stack hidup. Akun/bahan yang harus ada di lokal:

| Bahan lokal yang dibutuhkan | Untuk batch/temuan | Bukti selesai |
|---|---|---|
| Admin Sistem lokal (sudah pernah dibuat sesi 10 Des; verifikasi ulang masih jalan) | F (dashboard Admin), H, ukur Penilaian Admin produksi-pengganti | Login lokal sebagai Admin; dashboard dan Penilaian terbuka pada data simulasi |
| Observer lokal kedua (dua akun ditugaskan ke kegiatan sama) | H (konflik autosave, P3-21), E2 (aria-live) | Dua sesi browser berbeda dapat membuka Observasi kegiatan yang sama |
| Instruktur Vice MoT, Master Observer, Vice Observer (jalur staf/moderator) | F (dashboard subrole), dugaan 1 | Tiap subrole punya penugasan pada kegiatan simulasi yang sama; dashboardnya terbuka |
| Instruktur IoT dan Vice IoT (jalur personal non-moderator) | F, dugaan 1, batas rekap IoT | Dashboard personal terbuka; menu Observasi + Peringkat ada; buka Evaluasi/Laporan tercatat perilakunya (pantulan atau isi) |
| Komisariat lokal tertaut ke satu komisariat simulasi + satu kegiatan dengan peserta komisariat itu | P1-04, F-Kom | Dashboard Komisariat terbuka di lokal; vonis P1-04 diperbarui dari bukti lokal (browser) sebelum F-Kom dikerjakan |
| Bidang Kader lokal (bila belum ada, buat di lokal) | D1, F-Kader | Laporan/Evaluasi Kader lokal terbuka untuk uji sesudah perbaikan |
| Kegiatan simulasi lokal dengan: rubrik aktif berisi indikator, versi draf kosong, versi aktif, peserta ≥2 komisariat, snapshot Published untuk uji PDF (di lokal, bukan produksi) | H (arsip versi, impor), B/C bila perlu fixture teks | Daftar keadaan ini tertulis di laporan Gate 0 dengan ID kegiatannya |

Kredensial tidak ditebak dan tidak dicatat di dokumen rencana; disimpan dengan cara yang sama seperti sesi-sesi sebelumnya (di luar repo). Akun produksi asli (termasuk Admin produksi di vault) hanya untuk baca-saja dan tidak pernah untuk uji tulis.

### 4.3 Spike data Batch F (F0) — membuktikan sumber data sebelum menjanjikan panel

Panel mati di `components/simulated-panels.tsx` adalah referensi desain internal; spike F0 memetakan tiap panel ke sumber data nyata yang sudah ada, atau menyatakannya diganti/dihapus. Spike adalah dokumen + kueri baca-saja (lokal; produksi hanya bila kueri baca sudah terbukti aman pada review). Spike membaca cabang nyata `app/dashboard/page.tsx:117-134` (pemilihan loader) dan `:203-221` (render), `lib/phase7-home.ts` (`loadStaffPhase7Home:126`, `loadPersonalProgressPhase7Home:143`, `loadParticipantReportPhase7Home:187`), dan `lib/dashboard-results.ts:56-61` (loader hasil per peserta yang saat ini tak terjangkau). Hasil spike wajib menjawab per peran terhadap kebutuhan `BLUEPRINT.md:220-230`:

| Peran | Kebutuhan blueprint | Panel mati / keadaan nyata sekarang | Sumber data nyata yang harus dibuktikan spike | Keputusan spike (dihubungkan / diganti / dihapus) |
|---|---|---|---|---|
| Observer | Daftar kegiatan ditugaskan + jadwal hari ini sebagai bagian utama | Panel `simulated-panels.tsx:71-129` tak terjangkau; nyata hanya progres personal (`loadPersonalProgressPhase7Home`, `lib/phase7-home.ts:143-184`) | Penugasan Observer per kegiatan sudah dipakai halaman Kegiatan/Observasi (kueri penugasan di halaman itu); jadwal: kolom `events.starts_on/ends_on/status` **terbukti ada** sejak `supabase/migrations/20261029010000_events_participants.sql:7-9` (`planned/ongoing/completed`) dan sudah dipakai loader (`lib/phase7-home.ts:133` mengurutkan `starts_on`; `lib/supabase-rows.ts:184-185`) — spike tinggal membuktikan filter "hari ini" (`starts_on ≤ hari ini ≤ ends_on`) dari kolom yang ada, tanpa schema baru | Dihubungkan: daftar kegiatan dari penugasan nyata di atas progres personal; jadwal dihubungkan dari kolom yang sama |
| Instruktur (semua subrole) | Tugas subrole, daftar peserta, hasil/kategori nilai, pilihan Profil Peserta + Profil Instruktur per kegiatan ditugaskan | Checklist + peserta nyata di bawah lipatan (`InstructorDutyDashboard`); hasil per peserta tak terjangkau karena loader hanya jalan bila `phase7Home` kosong (`app/dashboard/page.tsx:132-134,203-214`), sedangkan semua cabang Instruktur mengisi `phase7Home` | `lib/dashboard-results.ts` (`loadDashboardAssessmentData`) + `components/dashboard-assessment-results.tsx` sudah ada tetapi mati jalur; tugas/peserta dari penugasan akun (`app/dashboard/page.tsx:162-180` menurut review 05) | F-I: naikkan tugas+peserta; hubungkan loader hasil per peserta ke cabang Instruktur yang tepat (moderator/personal dibedakan) atau hapus kode mati itu dengan alasan tertulis. IoT/Vice IoT tetap personal tanpa rekap staf (hanya Observasi + Peringkat + tugas + nama peserta) |
| Admin Sistem | Ringkasan jumlah pengguna menurut peran + status konfigurasi sistem | Panel `simulated-panels.tsx:303-372` tak terjangkau; nyata = komponen staf sama dengan Kader | Hitungan pengguna per peran: spike membuktikan kueri yang sudah dipakai halaman Pengguna (profil + role) dapat dihitung per peran tanpa membaca data pribadi di luar nama/role yang memang tampil di Pengguna; status konfigurasi: hanya status yang benar-benar ada sumbernya (mis. versi rubrik aktif, aturan pengingat aktif) — bukan panel statis | F-A: hubungkan hitungan nyata; bagian yang tidak punya sumber nyata diganti daftar status nyata yang ada atau dihapus dari janji dashboard (keputusan spike tertulis, bukan diam-diam) |
| Bidang Kader | Daftar kegiatan DAD + status, ringkasan peserta dan progres penilaian (hanya rekap) | Sebagian besar sudah nyata (`Phase7DashboardHome`); kurang: status kegiatan menurut waktu, tile "Kiriman asesmen 0" menyesatkan (P2-09) | Loader staf yang sama (`loadStaffPhase7Home`); status waktu dari `events.status` + tanggal `starts_on/ends_on` yang terbukti ada (tanpa schema baru); spike membuktikan loader staf yang ada dapat menampilkannya | F-K: perbaiki semantik tile kiriman (0 dari bacaan kosong vs tidak tersedia, `lib/phase7-home.ts:95-121`); status waktu masuk hanya bila sumber terbukti |
| Komisariat | Daftar kegiatan terkait komisariatnya + rekap/laporan yang diizinkan | Panel `simulated-panels.tsx:205-256` statis hardcoded (`:222-224`); RPC `get_commissariat_event_summary` ada (`supabase/migrations/20261124103000_…:4`, grant `authenticated` saja) tetapi **tidak dipakai dashboard mana pun** (grep sesi planning: hanya definisi migrasi) | RPC mengembalikan `total_participants, average_score, distribution` per kelompok komisariat dalam satu kegiatan, dengan filter `current_commissariat_id()` untuk non-admin/non-moderator (`:14-24`) — sesuai batas privat. Spike juga membuktikan cara mendaftar kegiatan yang terkait komisariat akun dari tabel yang sudah ada (mis. kegiatan yang punya peserta komisariat itu) tanpa schema baru | F-Kom (setelah vonis lokal P1-04): ganti panel statis dengan daftar kegiatan terkait + hasil RPC per kegiatan terpilih. Bagian "laporan yang diizinkan" hanya yang RPC itu memang sediakan |
| Publik | Info/jadwal DAD telah/sedang/akan + profil instruktur (placeholder simulasi diperbolehkan, berlabel simulasi) | Halaman nyata hanya agregat ambang-10 (`app/page.tsx:30-120`, RPC `get_public_event_aggregate`); panel jadwal/profil `simulated-panels.tsx:374-440` tak terpakai | Jadwal: kolom `events.status` (`planned/ongoing/completed`) memetakan telah/sedang/akan dan `starts_on/ends_on` sudah ada (bukti sama seperti Observer) — yang wajib dibuktikan spike adalah **akses baca publiknya**: halaman publik sekarang hanya memanggil RPC agregat (`app/page.tsx:30-56`); bila baris `events` tidak terbaca anon karena RLS, panel jadwal publik berhenti di keputusan pemilik (RPC/kebijakan baca baru = di luar batas bagian 1.5), bukan dikerjakan diam-diam. Profil instruktur publik: blueprint mensyaratkan persetujuan pemilik foto/profil — spike tidak boleh mengasumsikan persetujuan; tanpa persetujuan, yang boleh tampil hanya placeholder simulasi yang dilabeli jelas, atau tidak sama sekali | F-Pub: profil hanya placeholder berlabel simulasi bila persetujuan belum ada; jadwal hanya bila sumber terbukti. Agregat ambang-10 tidak berubah |

### 4.4 Harness pengukuran (dipakai semua batch)

Satu cara ukur yang sama untuk semua gate, agar angka sebelum/sesudah sebanding:

- Data dan konteks sama dengan review: Observasi — kegiatan `DAD PK IMM FEB 2026`, materi Ke-IMM-an, jenis Observasi, kartu pertama yang sama; Evaluasi — kegiatan dan peserta yang sama dengan pengukuran `b2d6522`; Penilaian — lokal Admin draf simulasi yang sama (1 kegiatan, 1 materi, draf kosong) bila stack lokal hidup, bila tidak maka dinyatakan belum terukur dengan bukti port, bukan memakai angka Kader sebagai pengganti.
- Keadaan banner kesiapan (terbuka/tertutup/"Memuat…") dicatat pada setiap pengukuran tinggi (menutup dugaan 2).
- Klik dihitung dari titik yang sama: Observasi dari dashboard klik nyata sampai grid + membuka 1 kartu; Penilaian 4 klik wizard dalam halaman sampai kartu rubrik; Evaluasi 4 klik sampai formulir peserta tampil.
- `scrollHeight` sesudah halaman selesai dimuat (±2 detik, banner selesai), bukan shell "Memuat…".
- Screenshot sebelum batch diambil pada permukaan yang akan disentuh batch itu, lebar 1280×800 dan 390×844, ditambah 320/360/428 untuk permukaan responsive; sesudah batch diambil pada data yang sama.

## 5. Matriks keterlacakan per batch

Ukuran pekerjaan: **S** = satu permukaan/satu jenis perubahan, bukti lokal cukup; **M** = beberapa berkas/permukaan dalam satu tema; **L** = banyak permukaan atau perubahan perilaku, butuh sapuan ulang penuh. Risiko regresi dinilai dari luas permukaan yang disentuh dan kedekatan dengan data/privasi.

### Gerbang verifikasi bersama (berlaku untuk setiap batch, tidak bergantung pada penilaian pelaksana)

Sebuah batch hanya boleh dinyatakan selesai bila semua butir yang relevan terpenuhi dengan bukti tersimpan di folder bukti batch itu (pola nama mengikuti review: `docs/review-evidence-2026-12-10/`), dan diverifikasi ulang oleh pemeriksa independen yang membuka ulang aplikasi (pola subagent 12). Bila butir tidak bisa dijalankan, tulis "BELUM TERUJI + alasan" — jangan diganti klaim.

- **V1 Klik dan tinggi:** klik nyata dan `scrollHeight` pada data/viewport yang sama dengan baseline review tidak regresi — Observasi tertutup/terbuka 2.871/4.278px @1280 dan 3.102/5.280px @390 (toleransi selisih keadaan banner dicatat eksplisit, bukan ditoleransi diam-diam); Evaluasi 2.483px @1280, 3.478px @390; Penilaian lokal 1.640px @1280, 2.082px @390. Tinggi boleh turun; naik tanpa alasan data = gagal gate.
- **V2 Screenshot sebelum/sesudah:** 1280×800, 390×844, 320, 360, 428px pada permukaan yang disentuh, nama `<peran>-<route>-<viewport>.png`, data yang sama.
- **V3 Keyboard/fokus/sentuh/kontras:** uji Tab nyata (urutan, terlihat, skip-link, drawer), `getBoundingClientRect` target sentuh terukur (utama ≥44px, mandiri ≥24px), kontras terhitung: teks ≥4,5:1, indikator fokus ≥3:1 terhadap latar bersebelahan.
- **V4 Nama:** sapuan menu = h1 = breadcrumb untuk 21 destinasi `lib/navigation.ts`; tepat satu menu aktif per route.
- **V5 Overflow:** `scrollWidth - clientWidth = 0` pada 320/360/390/428px di route batch itu (luapan di dalam wadah tabel yang memang bisa digulir bukan kegagalan, halaman yang meluber adalah kegagalan).
- **V6 Kode:** `npm run check` exit 0 dan `npm run build` exit 0 dengan output ditempel di laporan batch (acuan review: 153 tes).
- **V7 PDF:** unduh PDF Published yang sama (tombol baca) dan bandingkan SHA-256 terhadap `docs/baseline-pdf-sha256.csv` baris `2173c721…` — harus identik, kecuali bila titik keputusan 3 (desimal) diubah pemilik, maka baris baseline baru ditambahkan eksplisit (baris lama tidak ditimpa) dan teks PDF didiff-kan.
- **V8 Pemeriksa independen:** subagent/reviewer yang tidak mengerjakan batch membuka ulang aplikasi pada data yang sama dan memberi vonis per temuan batch (TERBUKTI/TIDAK TERBUKTI/TIDAK BISA DIVERIFIKASI). Untuk klaim `aria-live` (Batch E2), uji pembaca layar nyata hanya bila alatnya tersedia di mesin pelaksana; bila tidak, verifikasi berhenti di DOM/Tab dan klaim bunyi dinyatakan BELUM TERUJI apa adanya.

### Batch A — Fokus keyboard dan drawer shell (aksesibilitas P1)

| Aspek | Isi |
|---|---|
| ID temuan | P1-05 (A11Y-01), P1-06 (A11Y-02); P3-03 sidebar Admin terpotong fold (keperluan shell yang sama, lihat catatan); P3-20 bingkai fokus `<main>` sesudah skip-link |
| Berkas:baris yang disentuh | `app/styles/base.css:77-86` (aturan fokus bersama); `app/styles/shell.css:11,130-138,180-184,230` (gradien + aturan sidebar/topbar; tambah outline terang khusus `.sidebar`/`.topbar`); `components/app-shell.tsx:147,254-297` (burger `aria-expanded`/`aria-controls`, pindah fokus saat buka, Escape menutup, urutan Tab drawer); target skip-link di berkas yang sama untuk P3-20 |
| Ketergantungan | Sesudah Gate 0 mockup (asumsi maroon M1 dinyatakan). Harus selesai sebelum F (dashboard baru tidak boleh mewarisi fokus tak terlihat) dan sebelum G menyentuh `shell.css` (hex) |
| Ukuran | **M** — dua berkas perilaku (CSS fokus + manajemen fokus drawer), tetapi gerbang ujinya (Tab nyata desktop/mobile, 320px) luas |
| Risiko regresi | Sedang — perubahan urutan Tab drawer dan outline terang dapat mengubah tampilan aktif vs fokus; wajib screenshot fokus vs aktif pada 1280 dan 390/320 |
| Kriteria selesai khusus | Tab nyata: fokus terlihat di sidebar dan topbar di semua gradien (rasio terhitung ≥3:1 dari computed style); setelah burger dibuka fokus berada di menu (atau tombol tutup), Tab tidak mencapai konten di belakang scrim sebelum seluruh menu, Escape menutup dan fokus kembali ke burger; `aria-expanded` berubah benar |
| Catatan P3-03 | Sidebar Admin 955px pada viewport 800px dicatat di batch ini karena berkasnya sama (`components/app-shell.tsx`, `shell.css`), tetapi perbaikannya (kerapatan item/grup) tidak boleh mengubah urutan grup `b2d6522` tanpa keputusan; bila perbaikannya ternyata menuntut perubahan urutan, bagian itu berhenti dan dilaporkan, tidak diam-diam |

### Batch B — Satu nama: menu = h1 = breadcrumb (regresi + sisa label)

| Aspek | Isi |
|---|---|
| ID temuan | P2-01 (REG-1, regresi parsial `b2d6522`), P3-01, P3-02, P3-08 |
| Berkas:baris yang disentuh | `app/dashboard/kerangka/page.tsx:228` (h1 cabang utama memakai `{framework.name}` DB; nama DB tetap boleh menjadi konteks/eyebrow, judul modul disamakan ke "Kerangka DAD") — wajib grep semua pemakai `framework.name` sebelum diubah; `lib/navigation.ts:145` + `components/app-shell.tsx:271-275` (breadcrumb ganda `/dashboard`); `components/home-hero.tsx:5-13,29` **tidak diubah untuk P3-01**: judul hero per peran dipertahankan sebagai pengecualian tercatat (peta judul per peran itu disengaja; menu dan breadcrumb sudah "Dashboard") — yang diperbaiki Batch B hanya breadcrumb ganda `/dashboard` di `lib/navigation.ts:144-145` + `components/app-shell.tsx:271-275`; aria-label Laporan lewat `lib/material-label.ts:32-71` di `app/dashboard/laporan/page.tsx:242`, `components/phase7-report-table.tsx:213,300` |
| Ketergantungan | Sesudah A (berkas `app-shell.tsx` disentuh berurutan, tidak paralel). Sebelum F (judul dashboard F tidak boleh membuka nama baru) |
| Ukuran | **S** — perubahan baris label, tetapi sapuan verifikasinya 21 destinasi × peran |
| Risiko regresi | Rendah–sedang — risiko utama menyentuh nama DB yang dipakai permukaan lain; grep pemakai wajib di laporan batch |
| Kriteria selesai khusus | V4 lulus 21/21 pada semua peran yang bisa dibuka (browser untuk yang punya akun QA produksi/lokal, replika kode untuk sisanya dinyatakan); h1 Kerangka = breadcrumb = menu pada 4 peran; aria-label PDF/checkbox tanpa "Pelatihan v1 ·" |

### Batch C — Bahasa tampilan yang benar (status, kalimat, kata jalur privat)

| Aspek | Isi |
|---|---|
| ID temuan | P2-16 (label Inggris sisa), P2-17 (kalimat gabungan FEB), P2-18 (kata Laporan Kader), P3-07 (badge "trial"), P3-17 (label jenis akun Profil), P3-28 (label definisi angka antar-permukaan), P3-29 (`?? 0` riwayat snapshot — hanya bila fixture lokal membuktikan tampilan salah) |
| Berkas:baris yang disentuh | `components/phase7-dashboard-home.tsx:67,181,185,189` (tile Draft/Submitted/Finalized/Provisional); `components/phase7-report-workspace.tsx:1038,1179,1339,1350` dan `components/phase7-report-table.tsx:84-89`; `lib/report-status.ts:8-11` (fallback semua status tak dikenal → "Status belum dikenal"); `app/dashboard/evaluasi/page.tsx:839-841` dibuat bersyarat mengikuti pola PDF `lib/phase7-files.ts:487`; kata jalur Kader di workspace/tabel Laporan (P2-18); `app/dashboard/kerangka/page.tsx:231-234` (badge status); `app/dashboard/profil/page.tsx:192-199` (label hanya untuk Instruktur) |
| Ketergantungan | Sesudah B. Batas dengan D: Batch C hanya mengubah **kata** yang menjelaskan data yang terlihat/tertutup apa adanya; ia tidak mengubah data apa yang terlihat. Perubahan isi terlihat di Evaluasi/Laporan Kader tetap menunggu keputusan D (bagian 2b) |
| Ukuran | **M** — banyak string di beberapa berkas, satu tema bahasa |
| Risiko regresi | Rendah untuk data (tidak ada nilai berubah), sedang untuk tes teks: assertion tes yang mengharapkan string lama harus diubah karena perilaku yang dimaksud memang berubah, dan daftar assertion itu wajib disebut di laporan batch (mengikuti pola env 4 Desember) — bukan dilemahkan diam-diam |
| Kriteria selesai khusus | Grep teks layar sampel (ekstrak 1280/390) 0 hit untuk `Draft/Submitted/Finalized/Provisional/Published` mentah di permukaan yang disentuh; kalimat gabungan cocok dengan tabelnya pada kegiatan FEB **dan** HKI (ada dan tanpa Peribadahan); V7 PDF tidak berubah hash |

### Batch D — Keputusan privasi Kader lalu perbaikan permukaan (D0→D1)

| Aspek | Isi |
|---|---|
| ID temuan | P2-05 (rincian indikator Kader), P2-06 (tombol PDF Kader error `snapshotId`) |
| Gate D0 | **Terpenuhi 11 Desember 2026** (log bagian 11): rincian indikator ditutup untuk Kader, ekspor Kader tidak boleh. D1 boleh dibuka sesudah C; tanpa catatan itu batch ini tidak boleh dimulai — termasuk perbaikan tombolnya, agar satu permukaan diputus sekali jalan |
| Berkas:baris yang disentuh (D1, mengikuti D0) | Bila rincian ditutup untuk Kader: `app/dashboard/evaluasi/page.tsx:997-1050` dibungkus syarat yang sama dengan grup Moderasi di `:1051` (pola `isModerator` yang sudah ada; peran yang diizinkan masuk tetap `:84`). Tombol PDF: `components/phase7-report-table.tsx:193,201` (syarat peran + pola `BlockedActionButton` dengan alasan), jaga null di `components/phase7-report-workspace.tsx:1408` (pemanggil) dan `:494` (pembaca `snapshotId`) agar tidak ada pesan mentah; penolakan server yang sudah ada (`app/dashboard/laporan/actions.ts:140,160`) dipertahankan sebagai lapisan kedua |
| Ketergantungan | D0 di Gate 0. D1 sesudah C (kata jalur Kader dari C sudah benar, D1 mengubah isi/bungkusnya) dan sebelum E menyentuh target tabel Laporan (checkbox/link) agar tidak dua kali menyapu tabel yang sama |
| Ukuran | D0 **S** (dokumen); D1 **S** (dua permukaan, perubahan bungkus + guard) |
| Risiko regresi | **Tinggi bila direalisasikan terbalik** (menutup yang seharusnya rekap, atau membuka yang privat) — karena itu arah keputusan dibuat eksplisit dan uji lintas peran di lokal adalah gate-nya. Risiko kode rendah |
| Kriteria selesai khusus | Browser lokal (dan baca-saja produksi bila akun Kader QA tersedia): Kader tidak lagi melihat Min–Maks/rata-rata per indikator bila D0=ditutup (atau melihatnya secara sah dan tercatat bila D0=boleh — tidak ada keadaan di tengah); tombol PDF Kader tampil terblokir beralasan dan klik tidak menghasilkan error mentah maupun berkas; Instruktur/Admin tidak berubah perilakunya (screenshot sebelum/sesudah peran pembanding); V7 hash PDF tetap |

### Batch E — Sasaran sentuh, tabel keyboard, pengumuman, dan halaman masuk (aksesibilitas luas)

Dipecah menjadi E1 (ukuran) dan E2 (perilaku) dengan gate masing-masing, karena keduanya menyentuh berkas yang sama tetapi kriteria selesainya berbeda. Pemecahan ini adalah penyimpangan sadar dari "satu batch satu commit" yang tidak dipecah di review: E1 dan E2 tetap satu batch untuk tujuan persetujuan, tetapi dua commit berurutan dengan gate antara (lihat bagian 8).

| Aspek | E1 — ukuran | E2 — perilaku |
|---|---|---|
| ID temuan | P2-02 (summary Observasi 36px, select 38px, sub-summary 29px), P2-03 (Bank rubrik Kerangka 7.284px/27 kartu), P2-13 (target <24px), P3-19 (target utama 24–43px), P3-04 (teks 10px), P3-15 (teks publik 9px), border input P3-22 (bila token border diubah, dicatat) | P2-11 (wadah tabel tanpa `tabindex`/`role`/`aria-label`), P2-12 (aria-live ganda Observasi), P3-12 (placeholder login 320px), P3-13 (tombol "Tampilkan" 28px), P3-14 (skip-link login/daftar), P3-18 (petunjuk geser tabel Peserta di desktop) |
| Berkas:baris | `app/styles/views.css:1271,1397,2241,1477,2259,711-716` (min-height 44px mengikuti pola benar `:1060-1072`); kerapian Bank rubrik Kerangka mengikuti pola `<details>` yang ada (`components/rubric-preview.tsx:18-76`, render di `app/dashboard/kerangka/page.tsx:281-296` — lipat badan kartu per indikator, bukan sistem baru); checkbox Laporan + link `<th>` (`app/styles/base.css:23-25`, `components/phase7-report-table.tsx:161-167`); token border bila perlu (`app/styles/tokens.css` — hanya token border, bukan brand) | Salin pola benar `components/phase7-report-table.tsx:109-114` dan `components/competency-material-mapping.tsx:164-169` ke wadah di `app/dashboard/evaluasi/page.tsx:657,707,858,896,944,1000`, `components/phase7-report-workspace.tsx:1071,1127,1173`, `components/phase7-dashboard-home.tsx:196`, dan semua `.table-wrap` (`app/styles/primitives.css:338-343` hanya may diberi kelas bersama bila dipakai banyak situs — tetap tanpa komponen baru); satu kebijakan status di `app/dashboard/observasi/assessment-rating-cell.tsx:105-111,378-380` + `observer-notes.tsx:115-121,310-315` + `components/autosave-status-region.tsx:11` |
| Ketergantungan | Sesudah D1. Sebelum F (dashboard baru lahir dengan ukuran yang benar) | Sesudah E1. P2-12 hanya boleh diklaim selesai dari sisi bunyi pengumuman bila pembaca layar tersedia; bila tidak, perubahan kode+DOM boleh selesai dengan status "bunyi BELUM TERUJI" tertulis |
| Ukuran | **M** (banyak selector, satu tema) | **L** (banyak wadah tabel + kebijakan pengumuman satu halaman + dua halaman masuk) |
| Risiko regresi | Sedang — menaikkan min-height mengubah tinggi halaman; V1 wajib membuktikan tidak lewat baseline tanpa alasan | Sedang — menambah `tabindex` mengubah urutan Tab; wajib uji Tab nyata per halaman tabel |
| Kriteria selesai khusus | `getBoundingClientRect`: summary/select utama ≥44px, target mandiri ≥24px pada 1280 dan 390; V1/V5 lulus | Semua wadah tabel gulir batch ini punya peran+nama+tabindex (atau tercatat pengecualiannya); Tab nyata masuk/keluar wadah tanpa lompat; hitungan wilayah status Observasi turun ke kebijakan satu sumber; skip-link login/daftar berfungsi (Enter → konten) |

Catatan P2-02: pola 44px yang benar sudah ada untuk panel Penilaian/Evaluasi (`views.css:1060-1072`); Batch E1 memperluas pola itu, bukan menciptakan sistem baru.

### Batch F — Dashboard per peran dari data nyata (paling besar; didahului spike F0)

Batch F tidak dikerjakan sebagai satu commit besar. Setelah spike F0 (bagian 4.3) disetujui, F dipecah per peran menjadi F-O (Observer), F-I (Instruktur), F-A (Admin), F-K (Kader), F-Kom (Komisariat), F-Pub (Publik) — tiap pecahan satu commit dan satu gate persetujuan. Urutan pecahan mengikuti ketergantungan data: F-O dan F-Kom lebih dulu dibuktikan by spike; F-I menyusul karena menyentuh loader hasil per peserta.

| Aspek | Isi |
|---|---|
| ID temuan | P1-01, P1-02, P1-03, P1-04 (setelah vonis lokal), P2-07, P2-08, P2-09, P3-10, P3-11 |
| Berkas:baris yang disentuh | `app/dashboard/page.tsx:117-134,162-180,193-221` (pemilihan loader + urutan render); `lib/phase7-home.ts:95-121,126,143` (semantik tile + loader staf/personal); `lib/dashboard-results.ts:56-214` + `components/dashboard-assessment-results.tsx:27-150` (hubungkan atau hapus jalur mati — keputusan spike); `components/phase7-dashboard-home.tsx:7-159` (tile/monitoring); `components/instructor-duty-dashboard.tsx:33-42,71-174` (urutan tugas); panel simulasi `components/simulated-panels.tsx:71-129,205-256,303-372,374-440` (diganti per peran setelah penggantinya hidup; tidak dihapus sebelum pengganti terverifikasi); publik `app/page.tsx:30-120`; Komisariat memakai RPC yang sudah ada `get_commissariat_event_summary` (`supabase/migrations/20261124103000_…`) dari server page — tanpa migration/RPC baru |
| Ketergantungan | Spike F0 selesai dan disetujui (Gate 0). Sesudah A (fokus), B (nama), E1 (ukuran). Akun lokal semua subrole + Komisariat tersedia (4.2) |
| Ukuran | **L per pecahan** (bukan L untuk seluruh F sekaligus): tiap peran satu sumber data + satu permukaan + sapuan peran lain sebagai pembanding |
| Risiko regresi | **Tinggi** — permukaan dengan data paling sensitif per peran; risiko utama adalah (i) membuka data peran lain lewat loader bersama, (ii) dashboard kosong bila panel mati dihapus sebelum pengganti hidup, (iii) angka berubah definisi tanpa label. Mitigasi: data hanya dari loader/RPC yang sudah ada; uji lintas peran lokal (termasuk IoT tanpa rekap, Kader tanpa nama peserta di dashboard); panel lama hanya dihapus pada pecahan yang penggantinya sudah lulus gate |
| Kriteria selesai khusus | Per peran: screenshot dashboard peran itu (1280/390) menunjukkan kebutuhan blueprint bagian itu dari data nyata; tidak ada panel simulasi yang masih tampil sebagai isi utama; tidak ada nama/skor individu di permukaan Kader/publik; IoT tetap tanpa rekap staf tetapi dengan tugas + nama peserta; V1 tinggi dashboard peran itu tercatat sebelum/sesudah; loader mati (`dashboard-results`) berakhir dalam keadaan jelas: terhubung dan teruji, atau terhapus dengan alasan |

Peran yang panelnya **dihubungkan** vs **diganti** (hasil spike, diringkas; detail di laporan F0): Observer dihubungkan ke penugasan nyata (panel simulasi diganti); Instruktur dihubungkan (tugas/peserta sudah nyata, hasil per peserta dihubungkan dari loader yang ada); Admin dihubungkan untuk hitungan yang sumbernya terbukti dan diganti untuk sisanya (tidak ada panel statis yang dipertahankan sebagai isi); Kader sebagian besar sudah nyata (perbaikan semantik + posisi); Komisariat diganti dari panel statis ke RPC `get_commissariat_event_summary`; Publik diganti sebatas sumber yang terbukti + persetujuan profil (bagian 4.3).

### Batch G — Design system: token, badge, tombol, dan CSS responsive

| Aspek | Isi |
|---|---|
| ID temuan | P2-14 (badge `done/live/next` tanpa gaya, 5 situs), P2-15 (hex brand hardcode di `shell.css`), P3-23 (`--shadow-lg` hijau), P3-24 (`responsive.css` terfragmentasi — parsial, lihat risiko), P3-25 (token mati + hardcode `views.css`), P3-26 (sistem tombol `.export-button` paralel), P3-27 (awalan badge ganda kartu observasi) |
| Berkas:baris yang disentuh | Situs badge literal ke `statusBadgeClass` yang sudah ada (`lib/badge-class.ts:24-31`): `components/competency-material-mapping.tsx:98`, `components/rubric-preview.tsx:25`, `components/dashboard-assessment-results.tsx:86`, `components/rubric-version-card.tsx:107` (situs `simulated-panels.tsx:123` hanya bila panel itu masih hidup sesudah F; bila sudah diganti F, situs ini hilang bersama panelnya — jangan diperbaiki sebagai pekerjaan terpisah); hex `app/styles/shell.css:11,12,38,230,231` → `var(--color-primary)`/`-dark`; `app/styles/tokens.css:74` (shadow netral), `:14,29` (token mati); tombol ekspor `app/styles/views.css:3188-3218` + pemakai `components/phase7-report-workspace.tsx:1336`, `components/phase7-report-table.tsx:221-228` → varian `.btn` yang sudah ada; `components/observation-participant-card.tsx:104` (hapus awalan ganda); `app/styles/responsive.css` (konsolidasi bertahap, bukan tulis ulang sekaligus) |
| Ketergantungan | Sesudah F (badge di panel yang mati/survive diputus F) dan sesudah D (tombol PDF Kader sudah final bentuknya). `shell.css` sesudah A |
| Ukuran | **L** — menyentuh keenam berkas CSS dan banyak komponen; alasan L adalah luas sapuan screenshot before/after-nya, bukan kesulitan satu perubahan |
| Risiko regresi | **Tinggi untuk konsolidasi `responsive.css`** (27 blok `@media`): karena itu konsolidasi hanya dilakukan per kelompok breakpoint dengan screenshot 320/360/390/428/1280 pada route yang memakai blok itu, dan blok yang tidak terbukti konflik tidak wajib digabung pada revamp ini. Sisa G (badge/token/tombol) risikonya rendah–sedang dan dapat dipisahkan: bila waktu/risiko tidak cukup, G1 (badge+token+tombol, tanpa konsolidasi responsive) boleh selesai dan P3-24 dicatat sebagai sisa terencana, bukan kegagalan diam-diam |
| Kriteria selesai khusus | Computed style produksi/lokal: tidak ada badge status transparan pada situs batch ini; `--color-primary` tetap token yang sama (bila M1); grep hex brand di `shell.css` 0; tombol ekspor terblokir tampil terblokir (bukan maroon aktif); screenshot before/after per route yang disentuh pada lima lebar; V1/V5 lulus |

### Batch H — Jalur tulis yang dijanjikan UI (hanya bukti lokal)

| Aspek | Isi |
|---|---|
| ID temuan | P2-04 (arsipkan versi tanpa konfirmasi; bukti kode), P2-10 (`canSave` impor manual; bukti kode), P3-05 (tombol Aktifkan `disabled`), P3-06 (hapus/lepas/salin draf tanpa dialog; kode), P3-16 (peringatan duplikat Peserta/Pengajuan tidak ada), P3-30 (inventaris tombol berat tanpa `Confirm*`), P3-21 (risiko fokus konflik — uji dulu), dugaan 3 (badge Realtime offline — uji lokal) |
| Berkas:baris yang disentuh | `components/rubric-version-card.tsx:111-129` (arsip → `ConfirmFormAction`); **pulih ke Draf yang diputus 11 Des 2026**: tombol pulih pada kartu versi arsip + aksi server baru `restoreRubricVersion` di `app/dashboard/penilaian/rubric-actions.ts` (di samping ekspor `archiveRubricVersion` `:1594`; hanya mengubah status arsip→draf, tidak pernah langsung aktif, tanpa schema/RPC baru — guard satu-versi-aktif dibuktikan di DB lokal dulu), `:198-210,360-397` (hapus/lepas draf), `:477-485` (→ `BlockedActionButton`); `app/dashboard/impor-tes/import-wizard.tsx:73-81` (selaraskan `canSave` dengan pilihan manual `components/import-review-table.tsx:97-102`; sumber `candidates` di `app/dashboard/impor-tes/actions.ts:199-203` tidak diubah datanya); peringatan duplikat di `app/dashboard/peserta/page.tsx:125-213` dan `components/submission-card.tsx:103-153` (peringatan, bukan penolakan); situs inventaris P3-30 per REPORT 11 |
| Ketergantungan | Sesudah D (permukaan Laporan/Evaluasi sudah final) dan sesudah G1 bila menyentuh kartu versi yang sama (badge) — kerjakan berurutan, bukan paralel pada berkas yang sama. Stack lokal + akun lokal wajib hidup (4.2) |
| Ukuran | **M** — logika kecil di beberapa formulir, tetapi pembuktiannya menuntut uji tulis lokal menyeluruh |
| Risiko regresi | Sedang — menyentuh jalur simpan nyata (impor, arsip). Karena itu dilarang menguji di produksi; regresi data lokal tidak apa-apa, regresi produksi tidak boleh terjadi karena tidak pernah disentuh |
| Kriteria selesai khusus | Di lokal: baris tak cocok yang dipilih manual dapat disimpan (dan yang tidak cocok tetap tidak tersimpan diam-diam); dialog arsip muncul, Escape membatalkan, fokus kembali; konflik autosave dua akun tampil dan dapat dipilih tanpa kehilangan fokus yang merusak (hasil uji P3-21 tertulis apa adanya); duplikat memicu peringatan tetapi tetap dapat disimpan bila memang orang berbeda; tidak ada klik tulis di produksi pada seluruh batch (log sesi dilampirkan) |

## 6. Urutan eksekusi yang diusulkan (uji ulang terhadap A–H review)

Urutan label batch dipertahankan dari review (A–H) agar pemilik dapat menyetujui per label, dengan tiga penyesuaian:

1. **Gate 0 di depan** (bagian 3–4): mockup keputusan warna, keputusan D0, akun QA lokal, spike F0, harness ukur. Seluruh Gate 0 adalah dokumen/data lokal — boleh dikerjakan paralel internal, tetapi tidak ada kode aplikasi.
2. **E dipecah E1→E2 dan F dipecah per peran** (F-O, F-I, F-A, F-K, F-Kom, F-Pub), masing-masing dengan gate persetujuan sendiri. Ini penyimpangan dari satu-commit review yang disengaja: F sebagai satu commit akan terlalu besar untuk ditinjau dan rollback-nya terlalu kasar.
3. **G sesudah F** (bukan sebelum): situs badge di panel simulasi mungkin hilang bersama panelnya di F, dan tombol ekspor sudah final bentuknya di D. Konsolidasi `responsive.css` adalah bagian terakhir G dan boleh ditunda sebagai sisa terencana (G1 selesai tanpa itu).

Urutan akhir: **Gate 0 → A → B → C → D (D0 sudah di Gate 0; D1 di sini) → E1 → E2 → F0-confirm → F-O → F-I → F-A → F-K → F-Kom → F-Pub → G (G1; konsolidasi responsive bertahap/opsional) → H**. H ditaruh terakhir bukan karena tidak penting, melainkan karena ia satu-satunya batch yang butuh uji tulis dan paling tidak bergantung pada perubahan visual; bila pemilik ingin kemenangan kecil lebih dulu, H boleh dimajukan sesudah D asalkan stack lokal terbukti hidup — perpindahan itu harus dicatat, bukan diam-diam.

### Apakah ada jalur pintas yang lebih aman?

Tidak ada jalan pintas yang menghilangkan Gate 0, A sebelum F, D0 sebelum D1, atau spike F0 sebelum F. Yang ada adalah pemendekan yang aman:

- **Paralelkan yang tidak saling menyentuh:** Gate 0 (dokumen + akun lokal + spike) boleh berjalan sambil Batch A dikerjakan, selama asumsi maroon M1 dinyatakan tertulis dan tidak ada pekerjaan warna yang dimulai.
- **Pakai pola yang sudah terbukti** daripada membuat baru: outline terang mengikuti aturan fokus yang ada (`base.css`), pola wadah tabel mengikuti dua situs benar yang sudah ada, `statusBadgeClass`/`BlockedActionButton`/`ConfirmFormAction` yang sudah ada, panel simulasi sebagai referensi desain F (bukan kode yang dipertahankan).
- **Kecilkan F dan E dari dalam** (pecahan per peran / E1–E2) agar tiap commit dapat ditinjau dan di-rollback sendiri; ini memendekkan waktu antar-persetujuan tanpa memendekkan verifikasi.
- **Jangan "memperbaiki" panel simulasi badge (P2-14 situs `simulated-panels.tsx:123`)** bila F akan mengganti panel itu; perbaiki hanya situs yang hidup sesudah F.

Yang **tidak** boleh dipercepat: keputusan D0 (privasi Kader), mockup warna, pembuktian akun Komisariat/subrole lokal, spike sumber data F, dan uji tulis lokal untuk H. Melewati satu pun dari itu mengulang persis kesalahan yang review ini catat (klaim dari kode diperlakukan sebagai fakta tampilan).

## 7. Titik keputusan pemilik (empat, memblokir batch terkait)

1. **Biru eRapor vs maroon — DIPUTUS 11 Des 2026: M1 Maroon tetap.** Batch V tertutup; A–H berjalan dengan asumsi maroon. Alasan dan bukti: log bagian 11.
2. **Rincian indikator Bidang Kader (P2-05) + tombol PDF Kader (P2-06) — DIPUTUS 11 Des 2026: rincian ditutup untuk Kader.** D0 terpenuhi; D1 terbuka sesudah C.
3. **Desimal PDF skala 1–5 (P3-09) — DIPUTUS 11 Des 2026: tetap 2 desimal.** Batch desimal khusus tertutup; hash `2173c721…` invariant di semua batch (V7 normal).
4. **Jalan pulih versi rubrik terarsip (P2-04) — DIPUTUS 11 Des 2026: pulih ke Draf di kartu.** Bagian pulih pada H terbuka; guard satu-versi-aktif wajib dibuktikan di lokal sebelum implementasi.

Keputusan dicatat dengan tanggal, opsi, dan satu kalimat alasan, di `BLUEPRINT.md` (bila mengubah keputusan produk) atau dokumen keputusan yang dirujuk `BLUEPRINT.md`. Tanpa catatan, pelaksana mengasumsikan keadaan review apa adanya.

## 8. Commit, deploy, backup, dan rollback (prosedur; tidak dijalankan pada sesi planning ini)

Pola lama repo adalah satu batch/worktree satu commit dengan pesan pendek bahasa Indonesia tanpa atribusi AI (contoh riwayat: `Kembalikan warna brand ke maroon IMM`, `Susun ulang sidebar mengikuti alur dan samakan nama modul`). Untuk revamp ini:

- **Satu batch (atau satu pecahan F/E) = satu commit.** Commit dibuat hanya setelah gate batch itu lulus di lokal dan pemilik menyetujui batch dinyatakan selesai. Tidak ada commit "sekalian" lintas batch.
- **Deploy per batch hanya setelah persetujuan pemilik untuk batch itu.** Prosedur per deploy mengikuti `docs/STATUS-PRODUKSI-SATU-VERSI.md` (pola deploy `b2d6522` menjadi acuan):
  1. Backup penuh ke `/home/ubuntu/imm-deploy-backups/<timestamp>/`: aplikasi, `.env.production` (mode 600, catat hash — hash tidak boleh berubah), dump `postgres.dump` + `auth.dump`, keduanya diverifikasi terbaca (`pg_restore -l`). Catat hitungan data sebelum deploy (peserta, snapshot, publikasi, evaluasi, audit ekspor).
  2. Di server: `git pull --ff-only` ke commit batch itu, `npm ci --include=dev`, `npm run build`, `pm2 restart imm --update-env`.
  3. Smoke baca-saja: `/`, `/login`, `/dashboard`, dan route yang disentuh batch itu membalas 200 lewat port 8080; hash env tidak berubah; tidak ada 5xx baru; hitungan data sesudah deploy sama kecuali audit ekspor normal dari unduhan QA.
  4. Bila batch menyentuh PDF (hanya batch desimal bila diputus): unduh PDF Published yang sama sebelum/sesudah, tambah baris baseline baru di `docs/baseline-pdf-sha256.csv` (baris lama tidak ditimpa, mengikuti pola audit 72→74).
  5. Pengguna wajib Ctrl+F5 setelah deploy agar bundle baru termuat.
- **Rollback per deploy:** pulihkan direktori `app/` dari backup pasangan deploy itu, lalu build + restart (`pm2 restart imm --update-env`). Karena revamp ini tanpa migrasi, tidak ada rollback data; bila suatu batch ternyata butuh migrasi, batch itu berhenti di keputusan pemilik (batas bagian 1.5) dan prosedur rollback migrasi ditulis baru — tidak diasumsikan.
- **Tanpa migrasi** berlaku untuk seluruh A–H sebagaimana direncanakan: tidak ada berkas baru di `supabase/migrations/`, tidak ada perubahan RLS/RPC, dan `npm run test:sql` tetap tidak relevan kecuali spike membuktikan sebaliknya (yang bila terjadi, berhenti).

## 9. Yang tidak boleh dikerjakan sama sekali pada revamp kali ini

1. Mengganti brand ke biru eRapor (atau warna brand apa pun) tanpa keputusan pemilik tertulis (titik keputusan 1) — termasuk "coba dulu" lewat token.
2. Membuat akun/rapor Peserta, halaman login Peserta, atau tautan berbagi rapor peserta (menunggu domain/TLS).
3. Mengubah schema, RLS, RPC, atau menambah kolom (termasuk kolom jadwal kegiatan baru untuk dashboard) — kebutuhan seperti itu berhenti di keputusan pemilik sebagai pekerjaan di luar revamp.
4. Menambah dependency npm/font/ikon baru, atau komponen baru yang hanya dipakai satu kali.
5. Mengubah rumus skor, kategori, coverage, moderasi, snapshot, atau label status DB; menulis ulang `snapshot_data` lama; mengubah arti "Final/Sementara/Diterbitkan".
6. Membuka data privat ke Bidang Kader/publik/Komisariat lain demi "mengisi" dashboard (termasuk menampilkan skor tunggal lewat Min–Maks, nama peserta di publik, atau bukti/catatan di permukaan yang salah).
7. Menghapus panel simulasi sebelum pengganti data nyatanya terverifikasi (dashboard kosong), atau mempertahankan panel statis sebagai isi utama setelah F.
8. Menguji tulis di produksi dalam bentuk apa pun (termasuk "klik sekali untuk melihat dialognya" pada aksi berat, mengisi skor untuk memicu autosave/konflik, mengunggah berkas impor, menandai checklist produksi).
9. Memakai kredensial Admin produksi asli untuk uji tulis, menebak kredensial, atau mencatat kredensial di dokumen/repo.
10. Melemahkan, menghapus, atau meng-hardcode assertion tes agar batch terlihat lulus. Assertion yang berubah karena perilaku yang memang diubah batch wajib didaftarkan alasannya di laporan batch.
11. Menggabungkan seluruh `responsive.css` dalam satu commit besar, atau mengubah urutan grup sidebar `b2d6522` tanpa keputusan.
12. Menyatakan temuan dugaan (bagian 2c) sebagai fakta di laporan implementasi, atau menaikkan P1-04 Komisariat menjadi terbukti tanpa bukti browser lokal.

## 10. Aturan berhenti

Satu batch dinyatakan selesai hanya bila: gate V1–V8 yang relevan lulus dengan bukti tersimpan, pemeriksa independen memberi vonis, dan pemilik menyetujuinya. Pada saat itu batch berhenti (commit dibuat; deploy hanya bila pemilik menyetujui deploy batch itu), dan batch berikutnya baru dibuka setelah persetujuan itu. Bila di tengah batch ditemukan kebutuhan di luar batas bagian 1 (schema/RPC/dependency/komponen baru/data privat baru), batch berhenti pada titik itu dan kembali ke pemilik dengan temuan tertulis — bukan diteruskan dengan asumsi. Bila stack lokal tidak bisa dihidupkan, batch tulis (H, dan bagian tulis E2) tidak dibuka; batch visual boleh lanjut dengan bukti baca-saja produksi + lokal sebatas yang hidup, dan kekurangannya dicatat sebagai belum teruji.

---

## 11. Log keputusan pemilik

Ditanyakan satu per satu lewat tool `question` (sesuai `BLUEPRINT.md:294`), hanya untuk keputusan yang tidak terjawab di repo. Setiap jawaban dicatat di sini: opsi terpilih, alasan satu kalimat, dan batch yang terbuka/tertutup karenanya. Bila pemilik menunda, default tertulis dipakai dan batch terkait ditandai terblokir — bukan dikerjakan dengan asumsi diam-diam.

| # | Keputusan | Status | Opsi terpilih / default | Alasan satu kalimat | Akibat ke batch |
|---|---|---|---|---|---|
| 1 | Biru eRapor vs maroon (mockup tiga kolom di `docs/revamp-mockup-erapor-2026-12-11/mockup-3kolom.png`) | **Dijawab 11 Desember 2026** | **M1 Maroon tetap** | Alur/tata letak eRapor sudah teradopsi di `b2d6522`; biru penuh tidak memberi manfaat tugas tambahan dan mengganti koreksi pemilik. | Batch V tertutup. Batch A–H terbuka dengan asumsi maroon; hash PDF tidak berubah |
| 2 | Rincian indikator untuk Bidang Kader (P2-05) | **Dijawab 11 Desember 2026** | **Tutup rincian untuk Kader** (dibungkus syarat moderator seperti grup Moderasi) | Rata-rata sel 1 penilai sama dengan skor tunggal, jadi menutup sebagian tetap membuka data yang sama; sesuai batas "Kader hanya rekap" di STATUS §3. | D1 terbuka: bungkus grup `evaluasi/page.tsx:997-1050` + tombol PDF Kader terblokir beralasan (P2-06). Ukuran S, PDF tidak berubah |
| 3 | Desimal PDF skala 1–5 (P3-09) | **Dijawab 11 Desember 2026** | **Tetap 2 desimal (diputus)** sebagai pengecualian tercatat untuk skala 1–5 | Rata-rata 1–5 dari penilai sedikit kehilangan makna di 1 desimal; aturan 1 desimal di STATUS §3 tertulis untuk skor 0–100. | Batch desimal khusus tertutup; hash PDF `2173c721…` tetap invariant di semua batch (V7 normal) |
| 4 | Jalan pulih versi rubrik terarsip (P2-04) | **Dijawab 11 Desember 2026** | **Pulih ke Draf di kartu** (tidak langsung Aktif; dengan dialog konfirmasi) | Dialog mencegah salah klik tetapi tidak membantu arsip yang terlanjur disengaja; pulih ke Draf memberi jalan balik tanpa menciptakan dua versi aktif. | Bagian pulih pada H terbuka (aksi server baru di `rubric-actions.ts`, tanpa schema/RPC baru; guard satu-versi-aktif dibuktikan di lokal). Ukuran bagian ini M di dalam H; PDF tidak berubah |

### Perubahan terhadap versi rencana 11 Desember 2026 (sebelum audit sesi ini)

Audit sesi planning lanjutan (11 Desember 2026) memperbaiki rencana ini terhadap bahan mentah, bukan menulis dokumen baru:

1. **Kolom jadwal `events` dinyatakan terbukti ada** (`supabase/migrations/20261029010000_events_participants.sql:7-9`, sudah dipakai `lib/phase7-home.ts:133` dan `lib/supabase-rows.ts:184-185`); spike F tidak lagi berbunyi "bila kolom tidak ada, berhenti", melainkan membuktikan filter hari ini/status dan akses baca publik per peran. Baris publik menambahkan batas RLS anon yang harus dibuktikan spike.
2. **Mockup gerbang warna kini benar-benar ada** sebagai berkas (`docs/revamp-mockup-erapor-2026-12-11/`) dari render PDF terverifikasi SHA-256, menggantikan kalimat rencana lama yang masih berbunyi seolah mockup akan dibuat.
3. **P3-01 diputus dari repo, bukan dibiarkan menggantung:** judul hero per peran di `components/home-hero.tsx:5-13` dipertahankan sebagai pengecualian tercatat; Batch B hanya memperbaiki breadcrumb ganda dan h1 Kerangka.
4. **Bukti hitungan 54+5 dan audit keputusan terbuka usang** (`BLUEPRINT.md:292-304`) ditambahkan di bagian 2, termasuk alasan penggabungan 35→31 P3.
5. **Log keputusan (bagian 11) ditambahkan** sebagai satu-satunya tempat jawaban `question` dicatat, dengan default tertulis bila pemilik menunda.

Lampiran pemetaan cepat ID review → kategori: P1-01/02/03/05/06 → (a) Batch F/A; P1-04 → (c) prasyarat F-Kom; P2-01→B, P2-02→E1, P2-03→E1 (kerapian Bank rubrik mengikuti pola `<details>` yang ada di `components/rubric-preview.tsx:49` — dicatat di sini karena review menempatkannya di luar A–H eksplisit), P2-04→H, P2-05/06→(b) D, P2-07/08/09→F, P2-10→H, P2-11/12/13→E, P2-14/15→G, P2-16/17/18→C; P3-01/02/08→B, P3-03→A, P3-04→E1, P3-05/06→H, P3-07→C, P3-09→(b) keputusan 3, P3-10/11→F, P3-12/13/14→E2, P3-15→E1, P3-16→H, P3-17→C, P3-18→E2, P3-19→E1, P3-20→A, P3-21→(c) uji H, P3-22→E1, P3-23/24/25/26/27→G, P3-28→C, P3-29→C, P3-30→H. Dugaan 1→prasyarat F (akun IoT/Vice IoT lokal), dugaan 2→prosedur ukur semua gate, dugaan 3/4→(c) tanpa batch kecuali ter-reproduksi di lokal.

## Status implementasi (11 Desember 2026)

Rencana ini **sudah dilaksanakan** pada 11 Desember 2026: Gate 0 lokal (akun QA lokal lengkap; vonis P1-04 naik menjadi terbukti di lokal), spike F0 (`docs/implementation-evidence-2026-12-11/gate0/SPIKE-F0.md`), lalu Batch A (`3f11c40`), B (`a920785`), C (`b697c15`), D1 (`0a5b292`), E1 (`5dabdbc`), E2 (`64aab8e`), F-O (`feb21bf`), F-I (`6a9cfab`), F-A (`6980b3e`), F-K (`f86ceb1`), F-Kom (`4583023`), F-Pub (`4a97174`), G1 (`f6f3d47` + pelengkap `2ebe690`), H (`07000ad`) — tiap batch satu commit, deploy dengan backup penuh, smoke 200, verifikasi independen (folder `batch-*/verifier/`). Hash PDF Published tetap `2173c721…`.

Deviasi dari rencana awal yang tercatat jujur: (1) pulih versi terarsip menjadi **draf baru hasil salinan** karena RLS UPDATE `rubric_versions` hanya mengizinkan baris draft/active (0 baris ter-update tanpa error, terbukti di lokal) — bukan perubahan status baris arsip; (2) jadwal publik (P1-03 sebagian) **tidak dikerjakan** karena anon terbukti tidak dapat membaca `events` dan RPC/kebijakan baca publik baru di luar batas — profil placeholder selesai; (3) konsolidasi penuh `responsive.css` (P3-24) ditunda; (4) bunyi pembaca layar, konflik autosave, dan fokus saat pending **belum teruji** dengan alasan di `HANDOVER.md` sesi 11 Desember 2026. Tinggi Observasi naik karena target 44px (tercatat di bukti E1) dengan klik tetap.
