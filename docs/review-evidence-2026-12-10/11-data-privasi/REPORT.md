# 11 — Kebenaran data tampil & kebocoran privat lewat UI (produksi b2d6522)

Tanggal audit: 10 Desember 2026. Target: `http://43.173.33.195:8080/`.
Repo lokal: diff `b2d6522..HEAD` untuk `app/`, `components/`, `lib/` kosong
(tiga commit sesudahnya hanya dokumen), jadi nomor baris kode di laporan ini
adalah kode yang sama dengan produksi `b2d6522`, kecuali bila ditulis lain.

## Cara audit

- Grep kode permukaan (`code-grep-raw.txt`): `session:`, penanda posisional
  `Materi {…}`/`M1`, `Pelatihan v…`, semua `toFixed(`, `?? 0`, status mentah
  Inggris, footer `simulasi`, pemakaian `BlockedActionButton` /
  `ConfirmFormAction` / `ConfirmSubmitButton`, dan semua form/tombol bernama
  Terbitkan/Finalisasi/Hapus/Setujui/Kirim/Batalkan terbit di `app/dashboard`
  + `components` (`forms-inventory.txt`).
- Browser baca-saja, akun QA produksi (Observer A, Instruktur MoT, Bidang
  Kader; kredensial dari `.env.qa-test`, tidak ditulis di laporan ini).
  Screenshot `@1280` dan `@390` disimpan sebagai `<peran>-<route>-<vp>.png`
  di folder ini, teks terlihat diekstrak ke `.txt` sepasang, lalu digrep ulang
  (`text-pattern-analysis.txt`: 19 PNG, 23 TXT termasuk 3 berkas analisis).
  Hanya navigasi/pilihan kegiatan-peserta; tidak ada skor diisi, tidak ada
  Kirim/Finalisasi/Terbit/Simpan diklik, tidak ada unduhan PDF/Excel diklik
  (unduhan menambah audit ekspor). Atribut tombol terblokir dibaca dari DOM.
- Bug lama yang sudah ditutup hanya dilaporkan bila buktinya tampil lagi di
  layar `b2d6522`; hit kode tanpa bukti layar ditandai eksplisit.

## Ringkasan temuan

- **P1 (kebenaran data salah / kebocoran privat terbukti): tidak ada.**
  Tidak ditemukan nama/skor individu di publik, tidak ditemukan bukti/catatan
  privat di layar Kader, tidak ditemukan angka 0% palsu / skor 0,0 palsu /
  progres >100% di teks layar (lihat tabel CLEAN).
- **P2: 3 temuan** — (1) sisa label status Inggris yang masih tampil,
  (2) kalimat penjelasan gabungan yang salah konteks untuk kegiatan FEB,
  (3) penampakan “data disembunyikan untuk peran” di Laporan Kader yang
  tertulis seolah data kosong/tidak ada.
- **P3: 4 temuan** — label angka beda definisi antar-permukaan, desimal 2 di
  PDF skala 1–5 (kode, belum terunduh sesi ini), fallback `?? 0` di riwayat
  snapshot (kode), dan tombol berat tanpa Confirm* (inventaris di bawah).
- **BELUM TERUJI:** browser IoT produksi, klik tombol terblokir, offline/
  konflik/Realtime-putus live, isi unduhan PDF/Excel, permukaan Admin.

## P2-1. Label status Inggris mentah masih tampil (bukan di kolom badge)

Kolom badge status sendiri sudah benar memakai `reportStatusLabel`
(`components/phase7-report-table.tsx:188-190`, label di `lib/report-status.ts:2-6`),
dan di layar tampil sebagai `Diterbitkan`/`Final`/`Sementara`. Sisa Inggris
berada di tempat lain dan terbukti di screenshot teks sesi ini:

| Bukti layar (txt: baris) | Teks terlihat | Sumber kode |
|---|---|---|
| `observer-dashboard-1280.txt:55,57,59` | Kartu metrik `Draft` / `Submitted` / `Finalized` (angka 0 adalah hitungan kiriman akun sendiri, sah) | `components/phase7-dashboard-home.tsx:181,185,189` |
| `instruktur-dashboard-1280.txt:83` + `kader-dashboard-1280.txt:63` | Kartu `Provisional 32/33`, padahal pill di layar yang sama menulis `32 sementara` | `components/phase7-dashboard-home.tsx:67`, bandingkan `:127-129` |
| `instruktur-laporan-1280.txt:118` (juga 390) | Kepala kolom progres: `Target \| Draft \| Terkirim \| Final \| Belum mulai` | `components/phase7-report-workspace.tsx:1179` |
| `instruktur-laporan-1280.txt:82,122,124,263` (juga 390 + kader) | `Masih provisional: 32 peserta.` · `Draft/Submitted tidak dihitung…` · `Centang rapor Published…` · `PDF massal hanya berisi rapor Published.` | `components/phase7-report-workspace.tsx:1038,1339,1350`; `components/phase7-report-table.tsx:84-89` |

Masih ada jalur kode yang belum tampil pada sampel sesi ini (perlu_attention
kosong di FEB, Excel/PDF tidak diunduh): status antrean perhatian
`components/phase7-report-workspace.tsx:422` ditampilkan di `:1151`; kolom
Excel `Status Rapor` di `:708-712`; kalimat ringkasan PDF kegiatan di `:854`
dan catatan metodologi `lib/phase7-files.ts:931`; pratinjau
`components/phase7-report-workspace.tsx:1360-1362` (`Rapor Published`).
Catatan jujur: ini sisa permukaan, bukan regresi commit sidebar `b2d6522`
sendiri (string yang sama ada di `b2d6522`). Pengaruhnya pemahaman dan
konsistensi bahasa, bukan angka salah; karena itu P2, bukan P1.

Terkait, fallback di `lib/report-status.ts:8-11` hanya mengembalikan
`Status belum dikenal` untuk null/kosong; status tak dikenal non-kosong
dikembalikan mentah (`?? status`). Bila suatu saat ada kode status baru,
label mentahnya bisa bocor ke badge. Ini bagian dari temuan yang sama
(perbaikan cukup: kembalikan `Status belum dikenal` untuk semua yang tidak
ada di peta).

## P2-2. Kalimat gabungan Evaluasi tidak benar untuk kegiatan FEB

Di Evaluasi Kolektif peserta Albian (Instruktur dan Kader, `@1280`/`@390`)
kalimat yang sama tampil:

> “Nilai akhir gabungan adalah rata-rata 6 materi Pelatihan yang memiliki
> penilaian, termasuk Peribadahan. Aspek Peribadahan tetap tampil di tabel
> tersendiri. …” (`instruktur-evaluasi-peserta-1280.txt:74`)

Padahal tabel materi tepat di bawahnya hanya berisi 6 materi FEB
(Islamic Technopreneur, IMM, Character Building, AIK,
Menumbuhkan Rasa Memiliki…, Ke-IMM-an) — **tidak ada Peribadahan** — dan
hanya 4 yang berskor (57,0; 58,0; 75,0; 31,0), dua lainnya `— / Belum lengkap`.
Rata-rata 4 angka itu = 55,25 ≈ `Skor agregat 55.3 / 100` yang tampil, jadi
frasa “rata-rata 6 materi … yang memiliki penilaian” tidak cocok dengan
hitungannya sendiri. Sebabnya teks tetap untuk semua gabungan:
`app/dashboard/evaluasi/page.tsx:839-841` menulis klausa Peribadahan tanpa
syarat dan memakai `trainingVersions.length`. Versi PDF sudah benar
bersyarat `hasPeribadahan` (`lib/phase7-files.ts:487`) — layar web tertinggal.
Tabel di bawah kalimat itu benar dan lengkap, jadi koordinator masih bisa
melihat kebenaran dari tabel; karena itu P2.

## P2-3. Laporan Kader: data yang disembunyikan tertulis seolah tidak ada

Arah privasinya benar (lihat CLEAN), tetapi cara tampilnya menyesatkan
untuk peran Kader. Bukti `kader-laporan-1280.txt` + screenshot:

- Semua baris final tampil `—/100 · Coverage belum tersedia` dan keputusan
  `Belum ditetapkan`, termasuk Albian yang statusnya `Diterbitkan`
  (Instruktur: `31.0/100 · Coverage 100.0% · Perlu Pembahasan Lanjutan`).
- Kartu ringkasan: `Asesmen final 3` tetapi `Rata-rata final —` dan
  `Keputusan 0/0/0`; `Rata-rata aspek` tertulis `Belum cukup data snapshot
  final…`, padahal snapshot finalnya ada — ia hanya tidak dikirim ke peran ini.
- Tombol ZIP tertulis `Unduh semua rapor (0) (ZIP)` sementara teks di atasnya
  (`kader-laporan-1280.txt:83`) berkata tombol itu mengunduh semua rapor
  Published, dan tabelnya sendiri punya 1 baris `Diterbitkan`.
- Tombol `PDF` pada baris terbit/kader tampak aktif. Tombol ini **tidak
  diklik** pada audit; dari kode, ekspor akan ditolak server
  (`app/dashboard/laporan/actions.ts:140-145` untuk audit ekspor dan
  `:172-177` mewajibkan moderator), jadi tidak ada kebocoran terbukti —
  tetapi dari permukaan, tombolnya tidak menjelaskan bahwa peran ini memang
  tidak boleh mengunduh. Ini pola yang sama dengan P3 tombol terblokir.

DTO-nya sendiri sudah benar dan terpisah: `compactReportSummarySnapshot`
hanya membawa `materialScores`, `aspects`, `overall`
(`lib/report-snapshot-dto.ts:104-124`), dipakai khusus `bidang_kader` di
`app/dashboard/laporan/page.tsx:122-125,207-213`. Perbaikan yang disarankan
hanya kata tampil: “tidak ditampilkan untuk peran Anda” menggantikan
`—/100`, `0/0/0`, dan “belum cukup data” pada jalur Kader.

## P3-1. Angka sama, peran/permukaan berbeda — label belum membedakan definisi

- Angga Wahyudin: Peringkat `66.3` dan Evaluasi `66.3 Final`, tetapi Laporan
  `63.0/100` (Peta kompetensi dan tabel status). Fadilla Marta Kusuma:
  Peringkat/Evaluasi `59.5`, Laporan `57.0`.
- AIK milik Albian: Instruktur `Final 31.0`, Kader `Sementara 31.0`
  (`kader-evaluasi-peserta-1280.txt:73` vs `instruktur-evaluasi-peserta-1280.txt:89`).

Angka-angka ini **tidak terbukti salah**: definisi kodenya memang beda —
Laporan merata-rata **seluruh** snapshot final peserta
(`lib/participant-summary.ts`, diringkas di teks PDF kegiatan
`components/phase7-report-workspace.tsx:854`), Peringkat merata-rata nilai
materi final versi terpilih (`lib/participant-ranking.ts:60-75`), dan Kader
tidak menerima snapshot final sehingga labelnya jatuh ke agregat sementara
(`lib/material-recap.ts:145-155`). Masalahnya permukaan memakai label yang
mirip (`Nilai akhir`, `Skor`, `Rata-rata`) tanpa menyebut definisi di tempat
angka itu dibaca, dan label Final/Sementara untuk angka yang sama berubah
antar-peran tanpa penjelasan. Klasifikasi: dugaan/klarifikasi label (P3),
bukan angka palsu. Albian konsisten 31,0 di semua permukaan Instruktur
karena hanya punya satu snapshot final.

## P3-2. PDF skala 1–5 memakai 2 desimal (kode; PDF tidak diunduh sesi ini)

`lib/phase7-files.ts:537,544,573,586` memformat skor aspek/materi skala 1–5
dan rata-ratanya dengan `toFixed(2)` pada tabel `RINGKASAN HASIL OBSERVASI`
(halaman 1, kepala `SKOR (1-5)` di `:515-519`). Target audit adalah tampilan
1 desimal (penyimpanan snapshot 2 desimal memang by design, mis.
`lib/combined-evaluation.ts:84,101`). Di semua layar web sampel, pasangan
skor tampil konsisten 1 desimal (mis. `3.2` dan `64.0`), jadi temuan ini
hanya untuk PDF. Belum teruji dengan unduhan baru sesi ini.

## P3-3. Fallback `?? 0` yang tersisa di riwayat snapshot (kode)

`app/dashboard/evaluasi/page.tsx:1484-1486`: skor riwayat snapshot ditampilkan
`Number(snapshot.snapshot_data?.overall?.score ?? 0).toFixed(1)`, dan tanggal
dari `new Date(snapshot.finalized_at)` tanpa penjaga null (`:1480-1482`);
kuerinya (`:276-281`) tidak memfilter `finalized_at` non-null. Pada sampel
sesi ini bagiannya kosong (hanya judul `Riwayat snapshot final`), jadi belum
terbukti tampil `0.0/100` atau tanggal 1970. Kandidat `?? 0` lain yang
diperiksa dan **dibersihkan** alasannya: `lib/phase7-files.ts:398`
(tidak tercapai karena penjaga `:397`), `lib/scoring.ts:75` (sesudah penjaga
penyebut `:71-72`), lebar bilah `components/phase7-report-workspace.tsx:1484`
(hanya lebar grafis; labelnya memakai `—` di `:1477-1479`).

## P3-4. Tombol berat tanpa Confirm* dan tombol terblokir setengah pola

Inventaris lengkap dari grep semua form/tombol berat di `app/dashboard` +
`components` ada di `forms-inventory.txt` dan `code-grep-raw.txt`. Ringkas:

Sudah memakai Confirm (contoh terbukti di kode, bukan diklik):

| Aksi | Pelindung | Lokasi |
|---|---|---|
| Terbitkan rapor (tabel) | `ConfirmSubmitButton` | `components/phase7-report-table.tsx:240-245` |
| Batalkan terbit | `ConfirmSubmitButton` | `components/phase7-report-table.tsx:258-263` |
| Terbitkan rapor ini (pratinjau) | `ConfirmFormAction` | `components/phase7-report-workspace.tsx:1366-1375` |
| Finalisasi dan simpan snapshot | `BlockedActionButton` + `confirmMessage` | `components/evaluation-decision-form.tsx:219-229` |
| Setujui, finalisasi, terbitkan… | `ConfirmSubmitButton` | `components/evaluation-decision-form.tsx:230-238` |
| Finalisasi semua gabungan | `ConfirmFormAction` | `app/dashboard/evaluasi/page.tsx:1433-1448` |
| Setujui/Tolak draf bukti | `ConfirmFormAction` | `app/dashboard/analisis-bukti/page.tsx:465,497` |
| Hapus peserta permanen | `ConfirmFormAction` | `app/dashboard/peserta/page.tsx:345-362` |
| Arsip/Pulih kegiatan, materi; Cabut akses/tugas | `ConfirmFormAction` | `app/dashboard/kegiatan/page.tsx:238`; `app/dashboard/penilaian/page.tsx:476,559,789` |
| Hapus aturan pengingat; Mulai tinjauan; Terbitkan hasil administrasi | `ConfirmFormAction` | `app/dashboard/pengaturan-pengingat/page.tsx:176`; `app/dashboard/seleksi-komisariat/page.tsx:151,259` |
| Hapus/Kirim/Batalkan pengajuan | `ConfirmFormAction` | `components/submission-card.tsx:254,283,308` |

Tanpa Confirm* (tidak diklik pada audit; permukaan Admin/Instruktur saja):

| Aksi | Lokasi | Catatan |
|---|---|---|
| Arsipkan versi (aktif) | `components/rubric-version-card.tsx:112-123` | form polos; ada teks kecil penjelasan, tanpa konfirmasi |
| Aktifkan versi | `components/rubric-version-card.tsx:475-485` | form polos; label tombol sendiri berubah menjelaskan syarat saat belum valid |
| Hapus aspek ini / Hapus indikator dari aspek ini (draf) | `components/rubric-version-card.tsx:200-208,380-396` | hanya draf, di dalam `<details>`; tanpa konfirmasi |
| Setujui rekomendasi | `app/dashboard/evaluasi/page.tsx:1416-1427` | form polos; tidak konsisten dengan Setujui draf bukti yang memakai Confirm |
| Kirim penilaian peserta ini / Buka kembali untuk revisi | `app/dashboard/observasi/submission-controls.tsx:51-68` | dapat dibalik; ada pesan status sesudahnya |
| Simpan role; Simpan status permintaan akun (Setujui/Tolak) | `app/dashboard/pengguna/page.tsx:247-261,295-313` | aksi Admin; tanpa konfirmasi |
| Salin ke materi terpilih | `app/dashboard/penilaian/page.tsx:1063-1123` | membuat draf baru; sumber tidak diubah |

Tombol terblokir: hanya 3 pemakaian `BlockedActionButton` yang benar
(bisa difokus, klik membuka alasan, `components/blocked-action-button.tsx:36-42`):
finalisasi evaluasi (`components/evaluation-decision-form.tsx:219-229`),
PDF rapor belum terbit (`components/phase7-report-table.tsx:221-228`), dan
PDF laporan kegiatan (`components/phase7-report-workspace.tsx:1335-1343`).
Dua tombol lain memakai `disabled` asli + alasan statis di sebelahnya —
bisa dipahami tanpa klik, tetapi tidak memenuhi pola “tetap terlihat,
`aria-disabled`, jelaskan saat diklik” di blueprint:
`Setujui, finalisasi, terbitkan…` (`components/evaluation-decision-form.tsx:234`,
alasan di `:240-250`) dan `Kirim pengajuan`
(`components/submission-card.tsx:288-304`). Klik tombol terblokir
**BELUM TERUJI** di browser: pada 3 peserta yang dibuka sesi ini tombol
finalisasi/terbit berstatus enabled (`aria-disabled=null`, dibaca dari DOM),
jadi sengaja tidak diklik. ZIP laporan pada layar Kader termasuk pola ini
(lihat P2-3).

## Tabel permukaan × pola (teks layar sesi ini)

| Permukaan | Pola dicari | Hasil layar (konteks) | Kode |
|---|---|---|---|
| Publik `/` @1280/@390 | nama/skor individu; ambang; `simulasi` | BERSIH: hanya `data belum tersedia`, tanpa nama/skor. `simulasi` hanya footer dan tidak ada agregat tampil | `app/page.tsx:37-38,78,105,125` |
| Dashboard Observer | `Draft/Submitted/Finalized` mentah | HIT (P2-1): tiga kartu metrik Inggris; angka 0 sah (hitungan kiriman sendiri) | `components/phase7-dashboard-home.tsx:181,185,189` |
| Dashboard Instruktur/Kader | `Provisional` mentah; footer simulasi | HIT (P2-1) kartu `Provisional`, pill di layar sama `sementara`. Footer `simulasi` BERSIH (tidak tampil bila `phase7Home`) | `components/phase7-dashboard-home.tsx:67,127-129`; `app/dashboard/page.tsx:226-228` |
| Observasi (nama materi, Realtime) @1280/@390 | `session:`; `Materi N`; N/O; Realtime | BERSIH untuk pola itu: nama asli (Ke-IMM-an, Islamic Technopreneur, dst.), teks `N/O = Tidak teramati dan bukan skor 0`, badge `Realtime tersambung` tampil di grid | `lib/material-label.ts:44`; `app/dashboard/observasi/assessment-realtime.tsx:97-100` |
| Evaluasi daftar + peserta (Instruktur) | status; bobot; 0%; desimal; kalimat gabungan | Status `Final/Sementara` dan skor 1 desimal BERSIH; aspek kosong `—`. HIT (P2-2) kalimat Peribadahan/angka 6 | `app/dashboard/evaluasi/page.tsx:396-399,839-841` |
| Evaluasi peserta (Kader) | bukti/catatan/moderasi privat | BERSIH: hanya agregat + catatan `Bukti pribadi, moderasi, dan catatan pembahasan hanya tersedia bagi…`. HIT kecil (P3-1): AIK `Sementara` vs Instruktur `Final` | `app/dashboard/evaluasi/page.tsx:1451-1455` |
| Laporan (Instruktur) @1280/@390 | dropdown materi; status; coverage; progres | Dropdown BERSIH (`Semua sesi`, `AIK`, nama panjang; tanpa `session:`). Badge `Diterbitkan/Final/Sementara`, `Coverage 100.0%`/`belum tersedia`, progres `94%` BERSIH. HIT (P2-1) teks Draft/Submitted/Published/provisional | `lib/material-label.ts:20-23,49-54`; `lib/report-status.ts:2-11`; `components/phase7-report-table.tsx:84-89` |
| Laporan (Kader) | DTO rekap; ekspor; skor tersembunyi | Privasi BERSIH (tanpa indikator/kolektif/bukti/Excel internal; Peringkat redirect). HIT (P2-3): `—/100`, `0/0/0`, ZIP `(0)` tertulis seolah data kosong | `lib/report-snapshot-dto.ts:108-124`; `app/dashboard/laporan/page.tsx:94-95,123` |
| Peringkat (Instruktur) @1280/@390 | sumber final; desimal; syarat 2 materi | BERSIH: hanya 2 peserta final ≥2 materi (`66.3`, `59.5`, 1 desimal), `1 peserta belum memenuhi syarat…` | `lib/participant-ranking.ts:60-65,102`; `app/dashboard/peringkat-peserta/page.tsx:54-55,146,248` |
| Peringkat (Kader) | akses terlarang | BERSIH: URL langsung me-redirect ke `/dashboard` (terbukti `get url`) | `app/dashboard/peringkat-peserta/page.tsx:54-55` |

## CLEAN berbukti (layar sesi ini, bukan hanya kode)

- **Nama materi asli, bukan kode:** nol hit `session:`, `Materi 1–9`
  posisional, penanda `M1 =/-`, dan `Pelatihan v…` di seluruh teks layar
  (`text-pattern-analysis.txt` baris 2-8). Dropdown Materi/sesi Laporan
  menampilkan nama asli; resolvernya `lib/material-label.ts:20-23,49-71`
  dengan fallback `Nama materi belum tercatat` (`:14`).
- **Tidak ada 0% / 0,0% / skor 0.0 palsu:** nol hit pola mandiri. Hitungan
  manual atas konteks: `80%` (ambang coverage), `100.0%` (coverage penuh),
  `94%` progres (197/210, Final 0 sehingga tidak ada hitung ganda pada
  sampel ini), bobot hanya `10%/20%/25%`. Coverage yang belum ada tertulis
  `Coverage belum tersedia`, bukan 0/0. Skor hilang tertulis `—`.
- **Desimal tampilan 1:** semua skor layar sampel 1 desimal pada skala 1–5
  maupun 0–100 (`3.2`/`64.0`, `31.0/100`, `66.3`, `50.3`, `71.5`). Satu-satunya
  hit 2 desimal adalah jam `22.06.48`. Penyimpanan snapshot 2 desimal tetap
  di kode (`lib/combined-evaluation.ts:84,101`) dan tidak tampil sebagai skor.
- **N/O bukan nol**, tertulis eksplisit di Observasi dan Evaluasi
  (`N/O bukan nol`); indikator belum diamati dikeluarkan dari skor oleh
  kode skor, dan di Observasi peserta berstatus `Draf · dapat diedit`.
- **Label Final/Sementara pada badge** jujur pada sampel Instruktur:
  materi berlabel `Final` hanya yang punya snapshot dengan `finalized_at`
  (`app/dashboard/evaluasi/page.tsx:396-399`; Laporan hanya dari snapshot
  Published, `app/dashboard/laporan/actions.ts:267-284`), Peringkat hanya
  dari snapshot final (`lib/participant-ranking.ts:60-65`).
- **Publik aman pada sampel:** tidak ada nama/skor; agregat tampil hanya
  bila RPC mengembalikan groups, dan `groups=null` (ambang 10 tidak tercapai)
  menyembunyikan semua angka (`app/page.tsx:37-38,104-105`). Footer
  `simulasi` pada publik tidak berdampingan dengan angka nyata pada sampel
  ini (agregat null); footer dashboard internal tidak tampil bila data nyata
  (`phase7Home`) — nol hit `simulasi` di semua dashboard terautentikasi.
- **Tidak ada teks profil “bisa dilihat Admin”** pada permukaan sampel
  (pola ini tidak muncul di teks yang diekstrak; tidak dibuka halaman profil
  pada subagent ini).

## BELUM TERUJI / DUGAAN

- **IoT di browser: BELUM TERUJI.** Tidak ada akun QA IoT produksi di
  `.env.qa-test`; kredensial IoT DEV dicoba sekali ke produksi dan ditolak
  (“Email atau kata sandi tidak cocok, atau akun belum aktif”). Kode
  memperlihatkan pengecualian Peringkat tetap terbuka untuk semua subrole
  Instruktur yang ditugaskan (`app/dashboard/peringkat-peserta/page.tsx:54,76-85`),
  Evaluasi/Laporan untuk Instruktur non-moderator me-redirect
  (`app/dashboard/evaluasi/page.tsx:121-122`; `app/dashboard/laporan/page.tsx:114`),
  dan Observasi memang untuk semua subrole (`app/dashboard/observasi/page.tsx:280-281`).
  Ini bukti kode, bukan bukti layar IoT.
- **Klik tombol terblokir: BELUM TERUJI di browser** (alasan di P3-4);
  perilaku alasan hanya terbukti dari kode `BlockedActionButton`.
- **Offline/konflik/Realtime putus: BELUM TERUJI live** dan sengaja tidak
  dipicu. Label kodenya lengkap dan berbahasa Indonesia: `Realtime
  tersambung` / `terputus · simpan otomatis tetap aktif`
  (`app/dashboard/observasi/assessment-realtime.tsx:97-100`), `Offline ·
  draf disimpan di perangkat ini`, `Konflik… Pilih salah satu…`,
  `Tersimpan · <jam>` (`app/dashboard/observasi/assessment-rating-cell.tsx:77,85,130,185,250`;
  catatan serupa `app/dashboard/observasi/observer-notes.tsx:110,163,253,330`).
  Yang terbukti di layar sesi ini hanya badge tersambung dan teks umum
  “perubahan tersimpan otomatis”.
- **Loading/kosong/error yang benar-benar tampil:** loading `Memuat…`
  + `Mohon tunggu sebentar, data sedang diambil.` (dashboard/evaluasi Kader,
  tertangkap sebelum isi termuat); kosong: `Belum ada form penilaian yang
  disimpan.` (Observer), `data belum tersedia` (publik), `belum ada` untuk
  aktivitas terakhir, `Tidak ada indikator yang ditandai perlu review…`
  (Laporan). Tidak ada halaman error yang dipicu sengaja; pesan error
  ekspor tidak tampil karena tidak ada ekspor diklik.
- **Isi PDF/Excel: BELUM TERUJI sesi ini** (tidak diunduh agar tidak menulis
  audit). Temuan PDF/Excel di laporan ini berlabel kode (P2-1 sisa jalur,
  P3-2 desimal).
- **DUGAAN P3-1** (angka beda definisi) belum diverifikasi melawan data
  mentah; diturunkan dari definisi kode + angka layar.
- Permukaan Admin (Pengguna, Penilaian, Kerangka) hanya diaudit dari kode
  untuk inventaris tombol; tidak ada akun Admin QA produksi yang dipakai.

## Berkas bukti di folder ini

- `REPORT.md` (ini), `code-grep-raw.txt`, `forms-inventory.txt`,
  `text-pattern-analysis.txt`.
- PNG: `publik-root-{1280,390}.png`, `observer-dashboard-1280.png`,
  `observer-observasi-materi-{1280,390}.png`, `observer-observasi-grid-1280.png`,
  `instruktur-dashboard-1280.png`, `instruktur-evaluasi-daftar-1280.png`,
  `instruktur-evaluasi-peserta-{1280,390}.png`, `instruktur-laporan-{1280,390}.png`,
  `instruktur-peringkat-{1280,390}.png`, `kader-dashboard-1280.png`,
  `kader-laporan-1280.png`, `kader-evaluasi-1280.png`,
  `kader-evaluasi-peserta-1280.png`, `kader-peringkat-redirect-1280.png`.
  Setiap PNG punya `.txt` ekstrak teks `body` dengan nama dasar sama
  (kecuali redirect Kader: `kader-peringkat-redirect.txt`).

Tidak ada kode diubah. Tidak ada aksi tulis diklik.