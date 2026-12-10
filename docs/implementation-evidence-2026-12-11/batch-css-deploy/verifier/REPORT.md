# Verifikasi independen deploy Batch CSS-1 sampai CSS-5

Pemeriksa: subagen independen (tidak ikut deploy). Waktu periksa: 11 Desember 2026 sekitar 07:28–07:42 WIB di server (23:28–23:42 UTC), sesudah restart ke-106 pukul 07:29:37 WIB.

Cara periksa: membaca ulang folder bukti `batch-css-deploy/`, SSH baca-saja ke server `43.173.33.195` (repo `/home/ubuntu/imm-app`), query baca-saja ke basis data, dan sesi browser baru ke `http://43.173.33.195:8080` dengan akun QA produksi (Observer A, Instruktur, Kader). Tidak ada deploy, restart, push, atau penulisan data produksi. Klik hanya login dan navigasi. Tombol unduh PDF, kirim, finalisasi, dan terbit tidak diklik. Kredensial dan isi `.env.production` tidak dicetak; hanya hash, mode file, dan satu nilai flag yang diminta.

Berkas bukti milik verifier di folder ini: `dashboard-observer-390-verifier.png`, `publik-1280-verifier.png`, `gaps-verifier-observer-dashboard.json`, `gaps-verifier-instruktur-laporan.json`, `gaps-verifier-kader-laporan.json`, `gaps-verifier-analisis-bukti.json`, `gaps-verifier-peringkat.json`.

## Tabel vonis

| Klaim | Vonis | Bukti ringkas |
|---|---|---|
| D1 Keadaan server | TERBUKTI | HEAD `78b195b9db2d6be091fe8ddd300034b1e77c66a7`, branch `main`, origin `https://github.com/Annisara1204/SIMPEL-IMM.git`, status hanya `?? HANDOVER.md.bak-2026-11-13-1430`, BUILD_ID `-TN7E-XI71a4nfKOGrEd-`, pm2 `imm` online restart 106. Reflog server membuktikan pull sebelum deploy berhenti di `fc1edce`. Catatan koreksi hitungan commit ada di detail. |
| D2 Backup | TERBUKTI | `/home/ubuntu/imm-deploy-backups/20261211-072826/` berisi `app/`, `.env.production`, `postgres.dump`, `auth.dump`. `pg_restore -l` lewat `docker exec -i supabase-db` menghasilkan 1649 baris (postgres) dan 299 baris (auth), exit 0. Hash env backup sama dengan env aktif. |
| D3 Hitungan data | TERBUKTI | Query baca-saja saya: participants 59, assessment_snapshots 18, assessment_report_publications 14, collective_evaluations 95, assessment_export_audit 83. Audit terakhir: id 81, 82, 83, semua `individual_pdf`. |
| D4 Env | TERBUKTI | sha256 `.env.production` aktif berawalan `0e854f9c` (lengkap `0e854f9c9305f95a9...` cocok di dua file), mode `600`. `GOTRUE_DISABLE_SIGNUP=true` pada container supabase-auth. |
| D5 PDF | TERBUKTI | `pdf-before.pdf` dan `pdf-after.pdf` sama-sama sha256 `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`. Diff `pdftotext -layout` kosong, termasuk hasil generate ulang saya. Baris baseline 72 dan 74 di `docs/baseline-pdf-sha256.csv` memuat hash yang sama untuk snapshot `839d1f89...`. |
| D6 Smoke dan log | TERBUKTI | Curl langsung (tanpa follow) memberi 200 untuk `/`, `/login`, `/daftar`, `/dashboard`, `/dashboard/laporan`, `/dashboard/evaluasi`, `/dashboard/observasi`. Log nginx `imm`: 0 status 5xx dari 334 request sesudah restart 07:29:37. `imm-error.log` pm2 terakhir tertulis 07:18:23, sebelum restart. |
| D7 Diff visual terklasifikasi | TERBUKTI | Rerun `compare-deploy.py`: TOTAL DIFF 2261, file `compare-result.json` tidak berubah (sha sama sebelum/sesudah). Semua 2261 masuk keluarga yang disengaja. Rerun `compare -metric AE` untuk 19 pasangan PNG sama persis dengan `pixel-diff.txt`. Tangkapan saya sendiri identik byte-per-byte dengan `after/` pada dua permukaan wajib. Ada catatan keadaan tangkapan observasi-1280 di detail. |
| D8 Celah live | TERBUKTI untuk butir yang diuji hidup; TIDAK BISA DIVERIFIKASI untuk sisa daftar | Hidup teruji: PDF baris Final pada Instruktur wash + not-allowed, PDF Kader wash + not-allowed, badge warning pengganti temporary-pill di analisis-bukti dan peringkat, signout topbar 44px. Daftar yang tetap belum teruji hidup ditulis apa adanya di bawah. |

## Detail per klaim

### D1 Keadaan server

Perintah SSH baca-saja di `/home/ubuntu/imm-app` memberi:

- `HEAD=78b195b9db2d6be091fe8ddd300034b1e77c66a7`, branch `main`, origin `https://github.com/Annisara1204/SIMPEL-IMM.git`.
- `git status --short` hanya satu baris: `?? HANDOVER.md.bak-2026-11-13-1430`.
- `.next/BUILD_ID` = `-TN7E-XI71a4nfKOGrEd-`.
- pm2: `imm online restarts=106 unstable=0`, `created at 2026-12-10T23:29:37.740Z`. Dicek dua kali (07:37 dan 07:40 WIB), tidak berubah.

Soal perbedaan dari brief deploy awal: `git reflog` server membuktikan urutan pull fast-forward: `07000ad` pukul 05:29:07, `03a4cb8` 05:31:12, `f742d3b` 05:33:42, `d212dbf` 05:43:36, `fc1edce` 05:44:38, lalu `78b195b` pukul 07:28:40 dengan catatan pull dari `fc1edce`. Jadi HEAD sebelum pull pada deploy memang `fc1edce`, bukan `07000ad`.

Koreksi kecil terhadap bunyi brief: antara `07000ad` dan `fc1edce` ada 4 commit, bukan 2. Isinya: `03a4cb8` dokumentasi dan HANDOVER, `f742d3b` bukti verifikasi, `d212dbf` kode tombol ciutkan bilah sisi (`app/styles/shell.css`, `components/app-shell.tsx`), `fc1edce` bukti PNG sidebar. Diff kode non-dokumentasi hanya HANDOVER.md dan dua berkas kode itu.

Penilaian kesetaraan: baseline sebelum deploy ditangkap dari produksi yang sudah berada di `fc1edce`, karena commit sidebar sendiri sudah ditarik ke server pukul 05:43. Jadi baseline itu adalah kode produksi sebelum deploy yang sebenarnya. Asumsi brief yang menyebut `07000ad` sudah kedaluwarsa, tetapi tidak membuat baseline kotor. Perbandingan visual tetap `fc1edce` ke `78b195b`, yaitu Batch CSS-1 sampai CSS-5 saja.

### D2 Backup

Folder `/home/ubuntu/imm-deploy-backups/20261211-072826/` berisi `app/` (867M), `.env.production`, `postgres.dump` (1.7M), `auth.dump` (140K). Kedua dump bertipe PostgreSQL custom dump v1.16.

Saya menjalankan `pg_restore -l` sendiri lewat `docker exec -i supabase-db pg_restore -l` dengan dump disalurkan lewat stdin, karena berkas dump berada di host dan tidak terpasang di dalam container. Hasil: postgres 1649 baris, auth 299 baris, keduanya exit 0 tanpa error. Angka ini persis sama dengan klaim, termasuk baris header dalam daftar isi.

Hash salinan env di backup sama dengan env aktif: `0e854f9c9305f95a9e308877ae99631fa4ef4f528fb8b33c4786f25733282563` pada kedua berkas.

### D3 Hitungan data

Query baca-saja saya pada `supabase-db` memberi: `participants=59`, `assessment_snapshots=18`, `assessment_report_publications=14`, `collective_evaluations=95`, `assessment_export_audit=83`. Empat tabel pertama sama dengan angka sebelum deploy yang dicatat implementer. Audit ekspor berakhir di 83, sama dengan keadaan sesudah dua unduhan PDF QA.

Baris audit terakhir: id 81 pukul `2026-12-10 21:41:46 UTC`, id 82 pukul `23:28:19 UTC`, id 83 pukul `23:30:05 UTC`, semuanya `individual_pdf`. Folder backup dibuat 07:28:26 WIB (23:28:26 UTC) dan restart ke-106 pukul 23:29:37 UTC. Urutan ini konsisten: id 82 adalah unduhan sebelum deploy tepat sebelum backup, id 83 adalah unduhan sesudah deploy. Saya tidak mengklik PDF apa pun, jadi hitungan tidak bertambah karena pemeriksaan ini.

### D4 Env

sha256 `.env.production` aktif berawalan `0e854f9c` sesuai klaim. Mode file `600` pada berkas aktif dan pada salinan backup. Pemeriksaan flag hanya mengambil satu variabel: `docker exec supabase-auth printenv GOTRUE_DISABLE_SIGNUP` menghasilkan `true`.

### D5 PDF

`sha256sum` pada `baseline/pdf-before.pdf` dan `after/pdf-after.pdf` sama-sama `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`. Diff antara dua berkas txt yang tersimpan kosong. Saya juga menjalankan ulang `pdftotext -layout` pada kedua PDF: hasil generate ulang saling identik dan sama dengan txt tersimpan. Di `docs/baseline-pdf-sha256.csv`, hash ini muncul pada baris audit 72 dan 74 untuk snapshot `839d1f89-ec63-463c-81be-5919aca572ed` revisi 1. Baris 73 berbeda karena deploy palet yang lain; baris 72 dan 74 adalah garis baseline yang relevan.

### D6 Smoke dan log

Curl dari mesin saya ke origin 8080, tanpa follow redirect, memberi `200` untuk ketujuh rute: `/`, `/login`, `/daftar`, `/dashboard`, `/dashboard/laporan`, `/dashboard/evaluasi`, `/dashboard/observasi`.

Log nginx `imm.access.log` hari ini berisi 2317 baris saat dibaca. Sesudah restart ke-106 (11/Dec/2026 07:29:37), ada 334 request dan 0 status 5xx. Sebelum restart pada hari yang sama ada 10 status 5xx: tujuh kali 505 dan tiga kali 502. Yang 505 adalah probe `GET /` dengan HTTP tidak dikenal, termasuk pukul 07:25:34 dari pola `HTTP/99.99` yang disebut brief, dan probe serupa pukul 01:26, 01:41, 03:26, 03:40, 05:26, 05:41. Tiga 502 pukul 04:46:59 adalah kejadian lama sebelum restart CSS. Tidak ada 5xx berulang sesudah restart dalam jendela periksa sekitar 11 menit itu.

Log error pm2 `imm-error.log` terakhir tertulis pukul 07:18:23, sebelas menit sebelum restart, dan tidak bertambah sesudahnya. Isi terakhirnya hanya probe lama (Server Reference ID `"x"`, refresh token tidak valid). `imm-out.log` tertulis pukul 07:29:38 saat proses baru mulai. Selama periksa, SSH sempat menolak koneksi dua kali lalu pulih sendiri tanpa tindakan saya; HTTP tidak terganggu.

### D7 Diff visual terklasifikasi

Saya menjalankan ulang `python3 compare-deploy.py` di folder bukti. Hasil: TOTAL DIFF 2261, dengan rincian per berkas sama dengan hitungan implementer. Hash `compare-result.json` sebelum dan sesudah rerun sama (`8bb2d7f1a7224c7671759610932cc0a3d6e25153bf6679a52fe379daf37f09f2`), jadi rerun tidak mengubah berkas bukti.

Klasifikasi ulang saya atas 2261 entri, dikelompokkan menurut keluarga elemen pada path diff:

- Keluarga tombol: `btnOutline` 1073, `btnPrimary` 221, `signoutButton` 96, `buttons` 72, `loginSubmit` 72, `btnLgPrimary` 32, `periodButton` 18. Ini adalah tombol termigrasi, termasuk signout menjadi `btn btn--outline btn--lg` 44px, tombol submit login menjadi `btn btn--primary`, dan tombol periode publik yang berpindah keluarga selector. Perubahan urutan elemen pertama (misalnya `btnOutline.first` berganti dari tombol lain menjadi tombol Keluar) ikut di sini.
- Keluarga panel: `eventCard` 138, `panelFirst` 77. Kelas berubah menjadi `panel event-manage-card`, padding 22px menjadi 20px, tinggi kotak dan posisi ikut bergeser.
- Keluarga badge dan pill: `badge` 97, `badgeWarning` 48, `temporaryPill` 16. Ini penggantian temporary-pill menjadi `badge badge--warning`, termasuk jumlah yang berubah dan elemen pertama yang berganti identitas.
- Keluarga eyebrow: `eyebrow` 37, `eyebrowSpan` 33. Isinya letterSpacing 1.1px menjadi 1.32px dan lebar teks ikut berubah.
- Keluarga h2: `h2Title` 40, `h2Panel` 17, `h2All` 8. Isinya fontSize 18px menjadi 16px. Delapan diff fontFamily pada `h2Title` observasi adalah pendamping penyatuan h2 yang sama.
- Serialisasi alpha: `navLink` 33 dan `navLinkActive` 57, total 90 entri, semua pola `rgba(255, 255, 255, alpha)` menjadi `color(srgb 1 1 1 / alpha)` dengan alpha yang sama.
- Sisa adalah efek turunan posisi dan ukuran: `doc.scrollHeight` 28, `selectFirst` 14, `summaryFirst` 11, `textareaFirst` 11, `metricArticle` 6, `h1` 5, `loginEyebrow` 1. Semua adalah pergeseran `rect.y`, tinggi scroll, atau lebar akibat perubahan padding panel, tinggi tombol 44px, dan lebar eyebrow di atasnya.

Tidak ditemukan keluarga elemen di luar kelompok di atas.

Saya menjalankan ulang `compare -metric AE` untuk semua pasangan PNG yang ada di `baseline/` dan `after/`. Jumlahnya 19 pasangan, bukan sembilan; brief menyebut sembilan, tetapi berkas buktinya memuat 19. Ke-19 nilai AE hasil rerun saya sama persis dengan `pixel-diff.txt`, termasuk login 1280 dan 390 bernilai 0.

Tangkapan saya sendiri: dashboard Observer 390 (viewport 390x844) dan publik 1280 (viewport 1280x800). Keduanya byte-identik dengan berkas `after/` implementer (sha256 dashboard `e8fe1dd0109111ae5b27b6c06dca50a4165f37d0bf8a34f48dd421cb0e853da8`, publik `5e752be8a17f99abb4707ca929ea5ce7435586bb81845a723703c0f9035c61b4`). AE tangkapan saya melawan baseline: dashboard Observer 390 = 2404.19, publik 1280 = 658.681, sama dengan pixel-diff.txt.

Catatan keadaan tangkapan: pada observasi-1280, baseline ditangkap saat halaman tergulir sekitar 106px dan satu detail peserta terbuka, sedangkan after ditangkap dari atas dengan detail tertutup. Itu sebabnya AE observasi-1280 paling besar (33945.6) dan sebagian diff `rect.y` di permukaan itu membesar. Ini perbedaan keadaan tangkapan, bukan perubahan CSS. Keluarga diff-nya tetap masuk klasifikasi tombol, badge, dan panel di atas.

### D8 Celah live

Saya menjalankan `gaps.js` implementer apa adanya pada sesi live saya. Hasil saya byte-identik dengan berkas implementer untuk Instruktur di laporan, Kader di laporan, analisis-bukti, peringkat, dan dashboard Observer.

Yang teruji hidup oleh saya:

- PDF Final Instruktur: pada `/dashboard/laporan` sesi Instruktur, tombol PDF pada baris berstatus Final berklasa `btn btn--outline btn--sm btn--blocked`, `aria-disabled=true`, cursor `not-allowed`, latar `rgb(251, 246, 248)`. Tombol PDF pada baris berstatus Diterbitkan tetap normal dengan cursor `pointer`. Saya tidak mengklik tombol mana pun.
- PDF Kader: keempat tombol PDF pertama pada `/dashboard/laporan` sesi Kader berklasa `btn--blocked` dengan nilai wash dan `not-allowed` yang sama, `aria-disabled=true`. Pengukuran pertama saya memberi rect 0x0 karena halaman belum stabil; pengukuran ulang memberi hasil byte-identik dengan berkas implementer.
- Badge warning pengganti temporary-pill: di `/dashboard/analisis-bukti` ada teks `PRIVAT · DRAF` dengan kelas `badge badge--warning`, latar `rgb(255, 245, 232)`, warna `rgb(138, 90, 29)`. Di `/dashboard/peringkat-peserta` ada teks `SNAPSHOT FINAL` dengan gaya yang sama. Jumlah `.temporary-pill` pada kedua halaman adalah 0.
- Signout topbar: pada sesi Observer, Instruktur, dan Kader, tombol Keluar berklasa `btn btn--outline btn--lg`, ukuran 69.27x44, `minHeight` 44px. Nilai ini sama pada semua berkas gaps saya dan implementer.

## Hal yang tetap belum teruji hidup

Butir berikut dinyatakan apa adanya sebagai belum teruji hidup, sama seperti catatan implementer. Pada semua berkas gaps (punya implementer dan punya saya) selector untuk butir ini bernilai null atau kosong pada halaman yang dikunjungi:

- Badge Arsip pada daftar (selector `.badge` berteks `Arsip` selalu kosong).
- Tombol Kirim pengajuan.
- Tombol Aktifkan versi.
- Tombol Hubungkan akun.
- Radius `.rubric-selected-description`.
- Tombol pada `.application-event-row` dan `.application-file-form` (application-*).
- Tombol keputusan observer (`Simpan keputusan`).
- Pengaturan pengingat (tidak ada di `gaps.js` sama sekali).
- Login Admin dan Komisariat produksi (saya hanya login sebagai Observer A, Instruktur, dan Kader QA). Karena itu permukaan khusus Admin dan Komisariat, termasuk kerangka Admin, tidak terverifikasi hidup oleh saya.

Batasan lain: jendela pantau log sesudah restart hanya sekitar 11 menit dan 334 request; bukti `after/` implementer tetap menjadi sumber utama untuk permukaan yang tidak saya tangkap ulang; keadaan scroll pada tangkapan baseline observasi-1280 berbeda seperti dicatat di D7.

## Kesimpulan

Deploy rangkaian Batch CSS-1 sampai CSS-5 dinyatakan selesai dan tidak perlu rollback, karena keadaan server, backup, hitungan data, env, PDF, smoke test, klasifikasi diff visual, dan butir celah live yang diuji hidup semuanya terbukti pada pemeriksaan ulang ini, dengan sisa daftar belum teruji hidup di atas tetap terbuka apa adanya.
