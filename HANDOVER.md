# Handover — IMM Observer

**Terakhir diperbarui:** 10 Desember 2026 (penggabungan tabel materi di lampiran rapor menjadi satu tabel)
**Lokasi proyek:** `C:\Users\Lenovo\Documents\project` (dev Windows); salinan kerja sesi ini: `/home/ibaysander/Documents/Freelance/SIMPEL-IMM` (Linux)

Dokumen ini hanya mencatat kondisi terkini. Riwayat sesi dan bukti verifikasi lama tersimpan verbatim di `docs/archive/`:

- `docs/archive/HANDOVER-2026-11-12.md` — log sesi lengkap sampai 12 November 2026
- `docs/archive/BLUEPRINT-status-2026-11-12.md` — status proyek yang semula di BLUEPRINT.md

Keputusan produk tetap di `BLUEPRINT.md`; urutan fase dan ketergantungan di `IMPLEMENTATION_PLAN.md`. Dokumen di root proyek: `AGENTS.md` (aturan kerja), `README.md` (cara menjalankan), `docs/QA_PHASE8_TEST_PLAN.md` (rencana uji), `docs/TRIAL_DAD_COMPETENCY_FRAMEWORK.md` (spesifikasi trial).

Alur lengkap proses rapor HKI sampai 5 Desember 2026 ada di `docs/ALUR-PROSES-RAPOR-HKI-DESEMBER-2026.md`.

## Sesi 10 Desember 2026 — Ruang lingkup materi jenis penilaian (Setoran Hafalan, Opsi B)

- Akar penyebab terbukti dari screenshot, kode, dan query read-only produksi: `rubric_assessment_types` sejak migrasi `20261106140000` tidak punya kolom materi (unik per `event_id, stage, name`), sedangkan materi hanya ditambahkan ke `rubric_versions` oleh migrasi `20261106170000`. Daftar jenis di Observasi dan Pengaturan Penilaian hanya disaring per kegiatan dan tahap (`eventTypes`), label aktif per materi ditentukan versi active pada materi terpilih. Data produksi HKI: Setoran Hafalan hanya punya satu versi di seluruh database, yaitu Peribadahan v1 berstatus **archived** (9 rating scored, 9 submission submitted, 0 evaluasi, 0 snapshot, 0 snapshot gabungan memuat versinya); tidak ada versi di tujuh materi lain. Observasi active di kedelapan materi. Jadi tidak ada nilai salah materi; hanya tampilan yang menyesatkan. Keputusan pemilik: Opsi B (kolom ruang lingkup + backfill), dicatat di `BLUEPRINT.md`.
- Perubahan sesi ini: helper `lib/assessment-type-scope.ts` (`assessmentTypeAppliesToMaterial`) dan tesnya di `tests/assessment-type-scope.test.ts` (didaftarkan ke `test:rubric`); migrasi `20261210120000_assessment_type_material_scope.sql` + rollback + tes SQL `supabase/tests/assessment_type_material_scope.sql` (didaftarkan ke `scripts/run-sql-tests.sh`); penegakan server di `createAssessmentTypeImpl` (form menerima materi terpilih atau checkbox semua materi), `createRubricVersionImpl` (tolak jenis khusus materi lain), dan `copyRubricToMaterialsImpl` (tolak salin jenis khusus satu materi) pada `app/dashboard/penilaian/rubric-actions.ts`; penyaringan daftar per materi di `app/dashboard/observasi/page.tsx` dan `app/dashboard/penilaian/page.tsx` (badge “Materi ini saja”, panel salin disembunyikan untuk jenis khusus).
- Migrasi: `material_id` nullable pada `rubric_assessment_types` (null = semua materi), FK `(material_id,event_id)` ke `rubric_materials(id,event_id)` on delete restrict, check tahap non-training wajib null, unik lama diganti dua index unik parsial per ruang lingkup. Backfill membatasi jenis yang versinya selama ini hanya ada pada satu materi training; pada data HKI hasilnya Setoran Hafalan ke Peribadahan dan Observasi tetap null. Rollback gagal bila sudah ada nama sama di lebih dari satu ruang lingkup.
- Verifikasi sesi ini sebelum commit gabungan: `npm run test:rubric` 17/17 lolos; siklus migrasi, tes SQL kontrak, rollback, dan migrasi ulang lolos dua kali di postgres 17 sementara dengan skema tiruan minimal (backfill benar, duplikat dalam satu ruang lingkup ditolak, nama sama lintas ruang lingkup lolos). `npm run test:sql` penuh tidak dijalankan karena Supabase lokal tidak aktif di mesin ini. Urutan deploy wajib: pasang migrasi di prod **sebelum** kode, karena kode men-select `material_id`.

## Sesi 10 Desember 2026 — Satu tabel materi di lampiran rapor

- Masukan pemilik dari screenshot PDF: bagian `RINGKASAN PER MATERI` dan `REKAP NILAI PER MATERI` terasa tidak ada bedanya. Pemeriksaan kode membenarkan: keduanya menampilkan daftar nilai per materi yang sama; bedanya hanya kolom Perubahan pada tabel pertama dan kolom Status/Aspek pada tabel kedua. Sumbernya juga sama untuk snapshot gabungan (`combinedMaterialData` mengisi `materialHistory` dan `materialRecap` dari `materialScores` yang sama).
- Diubah: `lib/phase7-files.ts` dan `tests/phase7-files.test.ts` (satu tes baru). Bila rekap materi tersedia, lampiran hanya menampilkan grafik dan satu tabel `REKAP NILAI PER MATERI` dengan kolom Materi, Nilai (0-100), Perubahan, Status, dan Aspek. Perubahan adalah selisih terhadap materi sebelumnya yang memiliki nilai, mengikuti arti kolom lama. Tabel `RINGKASAN PER MATERI` lama tetap dipakai hanya bila rekap materi tidak tersedia (misalnya laporan kegiatan). Catatan kaki rekap kini dibungkus teks (`wrapWidth`) karena kalimat penjelasan Perubahan membuatnya melewati tepi halaman sebagai satu baris.
- Ukuran hasil: PDF contoh simulasi delapan materi sebelum perubahan 3 halaman dengan rekap terpotong (5 baris di halaman 2, 3 baris di halaman 3); sesudah perubahan tetap 3 halaman, tetapi rekap delapan materi kini utuh di halaman 2 dan nilai Perubahan sama dengan tabel lama (+14.0, -7.0, +8.0, +10.0, -8.0, +0.0, -10.0 pada contoh). Halaman 2 dan 3 dirender ke PNG dan diperiksa visual: tidak ada teks terpotong atau tumpang tindih kolom.
- Verifikasi: `npm run check` exit 0 (134 tes lolos: 14 + 23 + 55 + 42). Tidak ada migrasi, perubahan snapshot, atau data produksi. Keputusan dicatat di `BLUEPRINT.md`.
- **Deploy selesai 10 Desember 2026 sebagai commit `782ebef`.** Backup `/home/ubuntu/imm-deploy-backups/20261210-113918/` (aplikasi 773 MB, `.env.production` hash `0e854f9c` mode 600, dump `postgres.dump` 1646 entri dan `auth.dump` 299 entri, keduanya diverifikasi `pg_restore -l`). Server `git pull --ff-only origin main` ke `782ebef`, `npm ci --include=dev`, `npm run build`, `pm2 restart imm --update-env` → restart ke-77 online. Smoke: `/`, `/login`, `/dashboard`, `/dashboard/laporan`, dan `/dashboard/evaluasi` balas 200 lewat 8080; root dan login juga 200 dari luar server; hash env tidak berubah; bundle klien memuat teks catatan kaki baru. Belum ada QA unduh PDF dengan akun produksi setelah deploy; pengguna wajib Ctrl+F5, lalu unduh PDF satu peserta dari Laporan & Rapor dan periksa halaman 2 hanya memuat satu tabel materi berisi Nilai, Perubahan, Status, dan Aspek. Rollback: pulihkan `app/` dari backup di atas, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`.

## Sesi 5 Desember 2026 — Peningkatan visual UI/UX (berdasarkan audit live)

- Audit visual langsung di `http://43.173.33.195:8080/` menemukan empat penyebab utama tampilan masih terasa datar/kasar meski `RENCANA-PERAPIAN-VISUAL-UIUX.md` sudah diterapkan: (1) link menu sidebar (`.nav-link`) dan tombol `.period-button` masih bergaris bawah; (2) `<select>` pada Laporan & Rapor dan Peringkat Peserta tampil mentah tanpa padding/border; (3) 11 kartu metrik di Dashboard seragam tanpa pengelompokan/aksen status; (4) banyak teks keterangan 9–10 px dan kartu putih hampir menyatu dengan latar `--canvas`.
- Diubah:
  - `app/styles/tokens.css`: kontras kanvas (`#f3eff1`), border (`#e6dde1`), dan elevasi bayangan (`--shadow-sm`, `--shadow-md`) diperjelas.
  - `app/styles/base.css`: gaya global seragam untuk `select`, `input`, dan `textarea` (tinggi minimal 40 px, padding, radius, hover).
  - `app/styles/shell.css`: hilangkan garis bawah `.nav-link` & `.period-button`, perbaiki kontras `.avatar` (marun lembut, bukan hijau), `.topbar` sticky blur, ukuran teks menu/eyebrow/footer dinaikkan.
  - `app/styles/primitives.css`: elevasi `.panel`, ukuran judul/subjudul `.panel-heading`/`.section-heading`, `.badge`, dan `.btn--quiet`.
  - `components/phase7-dashboard-home.tsx` & `app/styles/views.css`: 11 metrik dikelompokkan menjadi **Operasional & Partisipasi** dan **Progres & Keputusan Rapor** dengan aksen warna status; baris *Monitoring per kegiatan* memakai pill ringkas dan tombol `.btn--outline`; perbaikan `.login-page`/`.login-card`, `.event-manage-card`, `.assessment-event-option`, `.rubric-add-form`, `.rubric-editor-grid`, dan `.users-heading`.
- Verifikasi: `npm run check` dan `npm run build` dijalankan setelah perubahan akhir; tangkapan layar lokal `/` dan `/login` diperiksa di browser. **Deploy ke produksi selesai pada commit `c573bae` (backup `20261205-uiux`).**

## Sesi 5 Desember 2026 — Perbaikan layout yang penuh sesak (*cluttered*)

- Audit halaman dalam produksi (`/dashboard/peserta`, `/dashboard/kegiatan`, `/dashboard/evaluasi`, dan sidebar Admin) menemukan form *Tambah* yang terbuka penuh di atas daftar, header tabel `Bobot 20%` yang menempel, link `Analisis bukti observasi` polos, serta sidebar 18 item yang memanjang ke bawah.
- Diubah:
  - `app/dashboard/kegiatan/page.tsx`: tautan *Lihat kegiatan diarsipkan* dipindah ke header sebagai tombol outline; form *Tambah kegiatan* dilipat ke dalam `<details>` (`+ Tambah kegiatan baru`) agar daftar kegiatan menjadi fokus utama.
  - `app/dashboard/peserta/page.tsx`: form *Tambah peserta* dilipat ke dalam `<details>` (`+ Tambah peserta ke ...`) sehingga tabel daftar peserta langsung terlihat di atas.
  - `app/dashboard/evaluasi/page.tsx` & `app/styles/views.css`: tombol `Analisis bukti observasi →` dipindah ke header halaman sebagai `.btn--outline`; `.competency-matrix thead th small` diberi `display: block` agar `Bobot %` turun ke baris kedua di bawah nama aspek; tambah gaya `.collapsible-action-card`, `.collapsible-action-inline`, dan `.heading-actions`.
  - `components/app-shell.tsx` & `app/styles/shell.css`: menu Admin Sistem dikelompokkan ulang dan grup `PENGATURAN & MASTER` dibuat lipat (`<details>`, otomatis terbuka bila halaman aktif ada di dalamnya); tinggi item menu dirapikan (`36px`) agar menu harian muat di layar.
  - `app/dashboard/observasi/page.tsx`, `app/dashboard/observasi/assessment-rating-cell.tsx`, `components/observation-participant-card.tsx`, `app/styles/shell.css`, `app/styles/responsive.css`, & `app/styles/views.css`: tombol kembali di Observasi dirapikan ke `.observation-breadcrumbs` berjarak, header & badge status dikelompokkan dengan garis pemisah, tiap baris peserta menampilkan nama di kiri + badge status berwarna di kanan, `.observation-cell` menempatkan *Nilai Anda* dan *Bukti observasi* berdampingan agar textarea bukti mendapat lebar penuh (tidak terjepit 160 px), dan `.topbar` dibuat solid agar konten scroll tidak tembus di belakangnya.

## Sesi 5 Desember 2026 — Gate terbit rapor gabungan

- Penyebab rapor gabungan gagal terbit: `publish_assessment_report` memeriksa `valid` dan `coverage` pada tiap aspek, tetapi `buildCombinedEvaluation` hanya menyimpan `aspectName`, `score`, dan `scoreOutOf100`. Uji publish menghasilkan `Snapshot belum memenuhi syarat terbit`.
- Perbaikan: migrasi `20261205090000_publish_combined_report_gate_v1.sql` dan rollback-nya. Untuk `aggregationMode='material_average'`, gate kini memeriksa `overall.status` serta `materialScores` yang semuanya `ready`; gate material lama tidak diubah. Migrasi dipasang di produksi, grant `anon` tetap tidak ada.
- Delapan snapshot gabungan berhasil diterbitkan: enam aksi `published` dan dua `republished` untuk Akhthaf dan Anra. Ringkasan produksi: 9 peserta, 8 final, 8 published, 1 provisional (Kafa menunggu nilai pengganti FGD). Total baris publikasi 10 untuk 8 peserta.
- PDF terbaru masih menampilkan `Sementara` pada `REKAP NILAI PER MATERI` karena `combinedMaterialData` memakai `materialScores` yang dibekukan saat finalisasi. Diubah: `lib/phase7-files.ts` dan `tests/phase7-files.test.ts`; untuk snapshot gabungan yang sudah Published, rekap materi ditandai `Final` dan catatan penjelasannya disesuaikan. `npm run check` 41 tes lolos dan `npm run build` lolos.
- **Deploy 5 Desember 2026 sebagai commit `afed525`.** Backup `/home/ubuntu/imm-deploy-backups/20261205-085456/` (aplikasi, `.env.production` hash `0e854f9c` mode 600, dump `postgres.dump` 1646 entri dan `auth.dump` 299 entri, keduanya diverifikasi `pg_restore -l`). Server `git reset --mixed origin/main` ke `afed525`, `npm ci --include=dev`, `npm run build`, `pm2 restart imm --update-env` → restart ke-72 online. Smoke lima halaman balas 200 lewat 8080; hash env tidak berubah. QA browser produksi dengan akun Annisa mengunduh ulang PDF Maulana Ismail: delapan baris rekap materi kini berlabel `Final` dan tidak ada teks `Sementara`.
- Perubahan worktree sebelumnya sempat tidak masuk folder utama (`b9b7034`). Sudah digabung dengan `git merge --ff-only` dan di-push ke `origin/main` di `afed525`, jadi tidak ada drift lagi.

## Sesi 5 Desember 2026 — Integrasi worktree lain

- Pekerjaan perapian visual/UIUX di-commit sebagai `617461b` di branch `refactor/perapian-visual-uiux` (50 berkas) sebelum branch lain diintegrasikan.
- Worktree `fix-evaluasi-gabungan` berisi commit `6d8ec9a` yang mengirim `evaluationScope=combined` dan `versionId=combined` pada form gabungan. Perbaikannya sudah diserap manual ke working tree sebelum commit, lalu worktree dihapus. Metadata worktree mati `/tmp/opencode/imm-progress-satu-peran` dibersihkan dengan `git worktree prune`; branch `refactor/progress-satu-peran` tetap dipertahankan.
- Commit `7fc43d6` ("Satu peran cukup untuk progres penilaian") di-cherry-pick bersih menjadi `7c21677`. Perubahan ini mengganti progres per penilai menjadi satu baris agregat per kegiatan dan menambah migrasi `20261204230000_single_role_assessment_progress_v1.sql` beserta rollback-nya.
- Migrasi diterapkan ke Supabase lokal: fungsi `get_event_assessment_progress` ada satu, grant `anon` nol. Browser lokal menampilkan "Progres penilaian", bukan judul lama, dan console tanpa error.
- Verifikasi setelah integrasi: `npm run check` exit 0 (132 tes) dan `npm run build` exit 0. **Belum ada deploy produksi.**

## Sesi 4 Desember 2026 — Rencana perapian visual dan UI/UX

- Rencana lengkap ditulis di `docs/RENCANA-PERAPIAN-VISUAL-UIUX.md`. Mockup statis ada di `/tmp/opencode/imm-ui-design-preview.html` dan screenshotnya di `/tmp/opencode/imm-ui-design-preview.png`.
- Cakupan peninjauan: 23 halaman, 25 komponen, 7 CSS, 12 `actions.ts`, dan 49 berkas `lib` dibaca oleh sembilan subagent. Empat subagent lain mereview mockup dengan riset web wajib lewat 9Router; satu gagal karena batas pemakaian lalu dijalankan ulang penuh.
- Verifikasi: `npm ci --include=dev` (377 paket) dan `npm run build` exit 0 (28 route). Aplikasi dijalankan dengan `npm run dev -- -p 3000` memakai Supabase lokal, 23 halaman disapu di browser tanpa console error, 390 px tanpa luapan horizontal. Satu akun QA lokal berperan `admin_system` dibuat untuk pengujian; kata sandi tidak disimpan di repo.
- Isi rencana: arah **Lembar Kader Utilitarian** (DFII 15), temuan P1/P2/P3, pemetaan token, enam batch implementasi, kriteria penerimaan, dan referensi web. Tiga hal masih perlu keputusan pemilik: ukuran teks tabel 13 versus 14 px, textarea dua kolom versus lipat, dan persetujuan terpisah untuk Batch 4 yang menyentuh kebenaran data serta privasi.
- Rencana ini sudah diterapkan pada sesi yang sama; lihat bagian di bawah.

## Sesi 4 Desember 2026 — Penerapan seluruh rencana perapian

- Batch 0–5 dari `docs/RENCANA-PERAPIAN-VISUAL-UIUX.md` diterapkan. Perubahan mencakup fondasi CSS, label dan badge status, konfirmasi enam aksi berat, perapian tabel dan wizard impor, kebenaran data serta privasi, dan aksesibilitas responsif.
- Verifikasi: `npm run check` exit 0 (132 tes: 14 + 23 + 55 + 40, 0 error, 0 warning) dan `npm run build` exit 0. Browser lokal dengan akun QA: dialog konfirmasi muncul dan Escape menutupnya, console tanpa error, lebar 320/360/390/428 px tanpa luapan horizontal.
- Pengukuran: Evaluasi kegiatan 3.794 → 2.014 px; detail peserta 2.557 → 2.561 px; teks tabel menjadi `Belum final · Coverage belum tersedia`; unduh PDF otomatis dari `?published=1` dihapus.
- Assertion yang sengaja diubah karena perilaku baru: badge `active`/`live` dan `finalized` per domain, label status tak dikenal, teks autofill, pembulatan satu desimal di PDF, serta tes baru untuk snapshot draft dan DTO rekap Bidang Kader. Rincian di bagian 10 dokumen rencana.
- Penyesuaian: snapshot tetap dua desimal sesuai blueprint; pesan konfirmasi finalisasi massal tidak memuat jumlah yang tidak tersedia tanpa kueri baru; empat field catatan lanjutan dilipat agar tinggi halaman tidak bertambah.
- **Belum ada deploy ke produksi.** Rilis tetap keputusan pemilik.

## Sesi 29 November 2026 — Ringkasan tabel & moderasi lipat di Evaluasi Kolektif

- Masalah dari screenshot produksi (`http://43.173.33.195:8080/dashboard/evaluasi?eventId=...&participantId=...`): tab **Gabungan pelatihan** merender puluhan kartu aspek terpisah (satu kartu per `aspect_id` tiap versi materi) dan membuka penuh semua formulir moderasi sekaligus.
- Diubah: `app/dashboard/evaluasi/page.tsx` dan `app/styles/views.css`.
  - Bagian `1 · Rekap penilaian` pada tab gabungan kini menampilkan tabel ringkas **Aspek gabungan** dan tabel **Materi Pelatihan** (dengan tautan ke tab materi masing-masing), serta tabel ringkas aspek pada tab satuan.
  - Saran aspek pada `buildAutofillSuggestions` memakai aspek gabungan saat tab gabungan aktif agar nama aspek tidak berulang.
  - Bagian `Moderasi` kini memakai daftar lipat `<details>` per indikator dengan lencana status; formulir moderasi dan nilai observer terbuka saat baris diklik.
- Verifikasi: `npm run check` exit 0 (`typecheck`, `lint`, `format:check`, 129 tes lolos) dan `npm run build` exit 0. Uji browser lokal dan deploy ke produksi belum dijalankan.
- Cara uji lokal (PowerShell): `npm run dev`, buka `/dashboard/evaluasi?eventId=...&participantId=...`, periksa tabel aspek gabungan, tabel materi, buka salah satu baris moderasi, lalu simpan.
- **Deploy selesai 29 November 2026 pukul 10:37 CST sebagai commit `f4278b2`.** Backup `/home/ubuntu/imm-deploy-backups/20261129-103758/` (aplikasi 774 MB, env hash `0e854f9c` mode 600, dump `postgres.dump` 1644 entri dan `auth.dump` 299 entri, diverifikasi `pg_restore -l`). Server `git pull --ff-only origin main`, `npm ci --include=dev`, `npm run build` (BUILD_ID `SgeL4TnrvlcKZUxzBgoRm`), `pm2 restart imm --update-env` → restart ke-66 online. Smoke 16 halaman 200 via 8080, bundel memuat `Aspek gabungan` dan `evaluation-moderation-list`, 0 5xx, log error tidak bertambah, hash env tidak berubah, data tidak berubah (59/9/21/5/0). QA browser baca-saja pada kegiatan FEB: 2 tabel ringkas, 0 kartu lama, 1 moderasi tertutup, tab gabungan aktif, tinggi 2581 px. QA pada kegiatan HKI belum dilakukan karena akun QA tidak berwenang; pengguna wajib Ctrl+F5. Rollback: pulihkan `app/` dari backup di atas, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`.

## Sesi 29 November 2026 — Draf evaluasi gabungan untuk lima peserta

- Atas persetujuan pemilik, lima peserta yang saat ini memiliki snapshot final dibuatkan evaluasi `evaluation_scope='combined'`: Albian Nagata Putra Dhafiro, Angga Wahyudin, Fadilla Marta Kusuma (FEB 2026), Akhtaf Atssauri, dan Anra Anbillah Siregar (HKI).
- Dibuat lewat penulisan langsung ke `public.collective_evaluations` memakai SQL di server dengan transaksi terverifikasi. Isi enam kolom naratif dihitung ulang memakai `buildMaterialRecap`, `buildCombinedEvaluation`, dan `buildAutofillSuggestions` dari data produksi yang dibaca secara baca-saja, mengikuti aturan tombol **Isi otomatis (draf)**. Semua baris berstatus `draft`; keputusan dan alasan sengaja dikosongkan.
- Hasil: 5 baris combined baru (sebelumnya 0). Kekuatan 120–143 karakter, kesimpulan 252–263 karakter, referensi bukti 1–30 baris. Agregat gabungan siap: Albian 55,25; Angga 66,60; Fadilla 59,80; Akhtaf 72,13; Anra 67,88; semuanya `ready_for_collective_evaluation`.
- QA browser produksi dengan Instruktur MoT pada kegiatan FEB membuka tab **Gabungan pelatihan** untuk Albian: enam textarea naratif terisi, keputusan masih kosong. Tidak ada finalisasi atau publikasi yang dijalankan.
- Yang masih harus dilakukan koordinator: tujuh indikator `needs_review` (enam pada Akhtaf, satu pada Angga) dan keputusan plus alasan minimal 10 karakter per peserta. Snapshot lama tidak diubah.
- Tidak ada perubahan kode atau deploy pada sesi ini.

## Sesi 29 November 2026 — Nama Instruktur pada unduhan PDF tabel rapor

- QA browser dengan akun Instruktur MoT menunjukkan rekap materi sudah berskor, tetapi kolom `Instruktur` masih `Belum tercatat`. Penyebabnya: `Phase7ReportTable` punya pemanggilan `toReport` sendiri yang belum menerima prop `instructorNames`, berbeda dengan jalur pratinjau dan ekspor massal di workspace.
- Diubah: `components/phase7-report-table.tsx` (prop `instructorNames`, tanda tangan `toReport`, dan pemanggilan pada tombol PDF per baris) serta `components/phase7-report-workspace.tsx` (meneruskan prop ke tabel).
- Verifikasi: `npm run check` exit 0 (129 tes lolos). QA browser produksi dengan akun Instruktur MoT pada kegiatan FEB mengunduh PDF Albian Nagata Putra Dhafiro; kolom `Instruktur` kini menampilkan `QA Prod Instruktur MoT`. Tidak ada perubahan database.
- **Deploy selesai 29 November 2026 pukul 12:55 CST sebagai commit `3b54fff`.** Backup `/home/ubuntu/imm-deploy-backups/20261129-125540/` (aplikasi 767 MB, env hash `0e854f9c` mode 600, dump 1644 dan 299 entri). Server `git pull --ff-only origin main`, `npm ci --include=dev`, `npm run build` (BUILD_ID `Q6UsaoegpwJgO8luWuA57`), `pm2 restart imm --update-env` → restart ke-69 online. Smoke 10 halaman 200 via 8080, 0 5xx pada 200 baris log nginx terakhir, log error PM2 terakhir 12:27 sebelum restart, hash env tidak berubah. Rollback: pulihkan `app/` dari backup di atas, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`.

## Sesi 29 November 2026 — Rekap materi dan nama instruktur di PDF rapor

- Masalah dari PDF produksi Akhtaf: tujuh materi lain tampil `Belum tersedia` dan kolom Instruktur `Belum tercatat`. Grafik masih kosong karena snapshot Published yang dipakai hanya AIK; itu tidak diubah pada sesi ini.
- Diubah: `app/dashboard/laporan/actions.ts` (`loadMaterialRecaps` kini memfilter baris `get_event_assessment_summary` menurut `participant_id` memakai `asRows` + `isAssessmentSummaryRow` sebelum `buildMaterialRecap`), `app/dashboard/laporan/page.tsx` (mengambil nama Instruktur dari `instructor_event_assignments` dan meneruskannya sebagai prop), dan `components/phase7-report-workspace.tsx` (mengirim `instructorNames` ke `toReport` untuk pratinjau, ekspor satuan, ekspor massal, dan unduhan otomatis).
- Verifikasi lokal: dengan seluruh 963 baris ringkasan, rekap menghasilkan `null`; setelah difilter menjadi 107 baris Akhtaf, skor materi menjadi 73, 70, 73, 76, 72, 81. `npm run check` exit 0 (129 tes lolos). Tidak ada migrasi atau penulisan data produksi.
- **Deploy selesai 29 November 2026 pukul 12:44 CST sebagai commit `a07680b`.** Backup `/home/ubuntu/imm-deploy-backups/20261129-124449/` (aplikasi 772 MB, env hash `0e854f9c` mode 600, dump 1644 dan 299 entri terverifikasi). Server `git pull --ff-only origin main`, `npm ci --include=dev`, `npm run build` (BUILD_ID `TZbeoNYBGElXXfTUUJGqW`), `pm2 restart imm --update-env` → restart ke-68 online. Smoke 16 halaman 200 via 8080, 0 5xx pada 200 baris log nginx terakhir, log error PM2 terakhir 12:27 sebelum restart, hash env tidak berubah, data tetap 59/9/21/5. Unduh PDF dengan akun produksi belum diuji; pengguna wajib Ctrl+F5.
- Rollback: pulihkan `app/` dari backup di atas, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`.

## Sesi 29 November 2026 — Format rapor individu mengikuti contoh lama

- Pemilik menunjukkan `/home/ibaysander/Downloads/Instrumen Penilaian DAD 2026.xlsx` sheet `Rapot Individu` sebagai referensi isi rapor, dan memutuskan: enam materi tetap dipakai, grafik tetap ada di halaman 2, tabel per indikator disembunyikan karena data itu untuk panitia.
- Diubah: `lib/phase7-files.ts` dan `tests/phase7-files.test.ts`. Judul menjadi `RAPOT PERKEMBANGAN PESERTA DAD IMM`; profil memakai `Nama`, `NIM`, `Komisariat/Unit`, `Nama DAD`; `RINGKASAN HASIL OBSERVASI` memakai dua tabel 1–5 (aspek + interpretasi, materi) dengan rata-rata; empat callout `RINGKASAN PERKEMBANGAN`/`KEKUATAN UTAMA`/`AREA PENGEMBANGAN`/`REKOMENDASI PENDAMPINGAN`; catatan N/O bukan nol; `PENGESAHAN` tiga kolom `Observer`/`Penilai`/`Instruktur`. Tabel `NILAI PER INDIKATOR`, radar, dan angka fokus dihapus; tiga indikator prioritas tetap disebut tanpa skor. Grafik dan rekap materi dipindah ke halaman 2 lewat baris `pageBreak` baru.
- Diperbaiki pula teks ringkasan yang menyebut Peribadahan bila materi itu tidak ikut, interpretasi rata-rata yang salah konversi 1–5 ke 0–100, dan label `Framework / rubrik` kosong.
- PDF local: `/tmp/opencode/akhtaf-6-materi-v2.pdf` (3 halaman A4, 26 KB); JPG per halaman `/tmp/opencode/akhtaf-v2-1.jpg` sampai `-3.jpg`. Nama Observer, Penilai, dan Instruktur diambil dari database produksi secara baca-saja.
- Verifikasi: `npm run check` exit 0 (129 tes lolos: 14 + 22 + 55 + 38) dan `npm run build` exit 0. Tidak ada perubahan database dan tidak ada snapshot baru yang diterbitkan.
- **Deploy selesai 29 November 2026 pukul 12:23 CST sebagai commit `cb5a961`.** Backup `/home/ubuntu/imm-deploy-backups/20261129-122325/` (aplikasi 770 MB, env hash `0e854f9c` mode 600, `postgres.dump` 1644 entri dan `auth.dump` 299 entri, diverifikasi `pg_restore -l`). Server `git pull --ff-only origin main`, `npm ci --include=dev`, `npm run build` (BUILD_ID `4FFl0UboOAJSW-YUSr3U1`), `pm2 restart imm --update-env` → restart ke-67 online. Smoke 16 halaman 200 via 8080; bundel server memuat `RAPOT PERKEMBANGAN PESERTA DAD IMM`, `REKOMENDASI PENDAMPINGAN`, `LAMPIRAN`, dan `Indikator prioritas`; 0 5xx pada 200 baris log nginx terakhir; log error PM2 terakhir 12:01 sebelum restart; hash env tidak berubah. Hitungan data tetap 59 peserta, 9 snapshot, 21 evaluasi, 5 publikasi, 0 evaluasi combined. Belum ada QA unduh PDF dengan akun produksi setelah deploy; pengguna wajib Ctrl+F5. Rollback: pulihkan `app/` dari backup di atas, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`.
- Keputusan dicatat di `BLUEPRINT.md`. Cara uji lokal (PowerShell): `npm run check`, buka `/dashboard/laporan`, unduh PDF satu peserta, periksa halaman 1 ringkasan, halaman 2 grafik, dan halaman 3 pengesahan.

## Sesi 29 November 2026 — Rapor gabungan seluruh materi Pelatihan

- Permintaan pemilik: halaman Evaluasi dan PDF rapor sebelumnya hanya memakai satu materi. Bagian catatan, rekomendasi, dan keputusan harus merupakan gabungan seluruh materi Pelatihan. Pemilik memilih: (1) hanya 8 materi Pelatihan, tanpa Screening/Rencana Tindak Lanjut; (2) Peribadahan ikut dihitung ke nilai akhir dan tetap tampil di tabel tersendiri.
- Keputusan dicatat di `BLUEPRINT.md` dan `docs/RENCANA-RAPOR-GABUNGAN-MATERI.md`.
- Berkas baru: `lib/combined-evaluation.ts`, `tests/combined-evaluation.test.ts`, `supabase/migrations/20261129120000_combined_training_report_v1.sql`, rollback-nya, dan `supabase/tests/combined_training_report.sql`.
- Diubah: `lib/supabase-rows.ts` (field `aggregationMode`, `materialScores`), `lib/material-recap.ts` (`versionId`, `ready`), `lib/report-snapshot-dto.ts`, `lib/phase7-files.ts`, `components/evaluation-decision-form.tsx`, `components/phase7-report-workspace.tsx`, `app/dashboard/evaluasi/page.tsx`, `app/dashboard/evaluasi/actions.ts`, `package.json`, `scripts/run-sql-tests.sh`.
- Cara kerja: default halaman Evaluasi kini memakai tab **Gabungan pelatihan**. Satu evaluasi `evaluation_scope='combined'` per peserta menghasilkan satu snapshot `aggregationMode='material_average'`. Nilai akhir = rata-rata materi yang memiliki penilaian (termasuk Peribadahan). Aspek disatukan berdasarkan nama untuk tampilan PDF. Tab per materi tetap tampil sebagai rekap baca-saja. `get_event_report_rows` kini mengembalikan satu baris per peserta dan mengutamakan snapshot gabungan.
- Verifikasi: `npm run check` exit 0 (typecheck, lint 0 error, format, 129 tes lolos: 38 di phase7 termasuk 3 penguji gabungan), `npm run build` exit 0. Migrasi dan rollback divalidasi dengan `psql` di Supabase lokal di dalam transaksi yang di-rollback, sehingga skema lokal tidak diubah. Penguji SQL `combined_training_report.sql` lolos dalam transaksi yang sama. Grant `anon` untuk dua fungsi dicabut eksplisit.
- **Deploy selesai 29 November 2026 pukul 10:03 CST sebagai commit `bdadf34`.** Backup `/home/ubuntu/imm-deploy-backups/20261129-100051/` (aplikasi 776 MB, env hash `0e854f9c` mode 600, dump `postgres.dump` 1642 entri dan `auth.dump` 299 entri, diverifikasi `pg_restore -l`). Server `git pull --ff-only origin main`, `npm ci --include=dev`, `npm run build` (BUILD_ID `YIz82JKBXDgJpRQjiZdiw`), `pm2 restart imm --update-env` → restart ke-65 online. Migrasi `20261129120000` dipasang; verifikasi produksi: kolom `evaluation_scope`, dua index unik, 0 grant `anon` pada dua fungsi, dan penguji SQL `combined_training_report.sql` lolos dengan transaksi di-rollback. Smoke 16 halaman 200 via 8080; bundel memuat `Gabungan pelatihan`; 0 5xx pada 200 baris log nginx terakhir; hash env tidak berubah. Hitungan data tidak berubah: 59 peserta, 9 snapshot, 21 evaluasi, 5 publikasi, 0 evaluasi combined. QA browser produksi belum dijalankan; pengguna wajib Ctrl+F5.
- Cara uji lokal (PowerShell): `npm run check`; `npm run build`; setelah migrasi dipasang, `npm run test:sql`; lalu buka `/dashboard/evaluasi`, pilih peserta, pastikan tab **Gabungan pelatihan** aktif, isi catatan dan keputusan, finalisasi, lalu unduh PDF dari `/dashboard/laporan` dan periksa `REKAP NILAI PER MATERI` serta aspek Peribadahan.
- Rollback: jalankan `supabase/rollback/20261129120000_combined_training_report_v1_rollback.sql` dan pulihkan berkas aplikasi dari Git.

## Sesi 29 November 2026 — Deploy antrean draf ke produksi

- Permintaan pemilik: deploy perubahan halaman Analisis Bukti ke produksi.
- Commit `1a36cc7` di-push ke `origin/main`. Backup segar dibuat lebih dulu di `/home/ubuntu/imm-deploy-backups/20261129-080420/`: direktori aplikasi (768 MB), salinan `.env.production` (hash `0e854f9c`, mode 600, sama dengan server), dan `postgres.dump` dari container `supabase-db` (1,4 MB, 1634 entri; diverifikasi dengan `pg_restore -l` di container).
- Server sebelumnya di `882720c` dan bersih kecuali berkas cadangan lama. `git pull --ff-only origin main` berhasil (branch server tidak punya upstream, jadi remote dan branch disebut eksplisit), lalu `npm ci --include=dev`, `npm run build`, dan `pm2 restart imm --update-env` → restart ke-63, online.
- Verifikasi: 14 halaman balas 200 lewat 8080, 0 5xx pada 200 baris log nginx terakhir, hash env tetap `0e854f9c` mode 600, bundel server memuat `Draf berikutnya`, log PM2 tanpa error baru. `git log` server = `1a36cc7`.
- QA browser produksi bersifat baca-saja dengan `qa-prod-instruktur@imm-observer.invalid` (MoT): opsi versi rubrik menampilkan label berbeda, halaman memuat antrean 33 draf menunggu beserta tombol Setujui/Tolak. Tidak ada aksi yang ditulis ke produksi.
- Tidak ada migrasi database. Rollback: pulihkan `app` dari direktori backup di atas, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`. `wms_prod_*`, nginx, dan layanan Supabase lain tidak disentuh.

## Sesi 29 November 2026 — Tampilan rapor: Lembar Kader Editorial

- Permintaan pengguna: evaluasi tampilan PDF rapor (`RAPOT DAD KADER`), usulkan arah desain dengan skor DFII, terapkan perombakan visual pada `lib/phase7-files.ts`, periksa hasil render simulasi PDF/PNG, dan verifikasi `npm run check` + `npm run build`.
- Arah desain terpilih: **Lembar Kader Editorial** (DFII 15/15) — mempertahankan seluruh data, angka, status `Final`/`Sementara`, dan teks tanpa klaim karakter/AI, sambil menata ulang hirarki cetak A4:
  - Banner atas maroon penuh (`IMM OBSERVER | DAD IMM KOTA BANDUNG` + `RAPOR RESMI KADER` / `LAPORAN KEGIATAN`) dan masthead dengan garis ganda.
  - Panel belah dua halaman 1: `PROFIL PESERTA` (atau `RINGKASAN EKSEKUTIF` pada rekap kegiatan) di kiri dan kartu skor `RINGKASAN NILAI` (`62.0 / 100`, pill kategori & keputusan, status terbit) di kanan.
  - Bilah skor `scoreBand` 0–100 dengan angka batas `0`, `60`, `75`, `90`, `100`, penanda posisi vertikal kontras gelap, dan penekanan kategori aktif.
  - Panel berdampingan `ASPEK PENILAIAN` (batang berpatok 60 & 75) dan radar `PETA KOMPETENSI ASPEK` pada halaman 1, dengan penghitung lebar teks Helvetica (`measureText`/`wrapWidth`/`truncateWidth`) agar label tidak keluar kotak.
  - Tabel ber-header ulang otomatis (`(lanjutan)`) saat berpindah halaman, pill status `Final`/`Sementara` pada `REKAP NILAI PER MATERI`, dan meter 5-blok pada `NILAI PER INDIKATOR` serta `FOKUS PENGEMBANGAN`.
  - Kotak sorotan beraksen kiri untuk `KEKUATAN`, `AREA PENGEMBANGAN`, dan `RINGKASAN BUKTI OBSERVASI (DISETUJUI)`, serta kartu `PENGESAHAN` 3 kolom utuh (`keepWithNext` / satu kesatuan blok).
  - Perbaikan grafik `materialTrend`: posisi label skor menghindari tabrakan dengan garis putus-putus rata-rata, serta pencegahan teks ganda "Belum ada rekomendasi yang disahkan." bila `recommendationSummary` terisi.
- Diubah: `lib/phase7-files.ts`, `tests/phase7-files.test.ts` (tambah 2 penguji: pengulangan header tabel indikator panjang & perilaku `recommendationSummary`), `BLUEPRINT.md`, `HANDOVER.md`.
- Verifikasi: `npm run check` dan `npm run build` dijalankan setelah perubahan akhir; PDF simulasi (`/tmp/opencode/rapor-baru.pdf`, `rapor-trend.pdf`, `rapor-event.pdf`) dirender dengan `pdftoppm` dan seluruh halaman PNG diperiksa secara visual (tanpa halaman hampir kosong, tanpa tabrakan footer, tanpa teks terpotong).
- **Status deploy:** di-deploy 29 November 2026 pukul 09:04 CST sebagai commit `7244172`. Backup `/home/ubuntu/imm-deploy-backups/20261129-090415/` (aplikasi, `.env.production` hash `0e854f9c` mode 600, dump `postgres.dump` 1642 entri diverifikasi `pg_restore -l`). Server `git pull --ff-only origin main` ke `7244172`, `npm ci --include=dev`, `npm run build` (`BUILD_ID=hTCyJ4By4xDNWzGaoqRr3`), `pm2 restart imm --update-env` → restart ke-64 online. Smoke 16 halaman balas 200 via port 8080, 0 5xx pada 200 baris log nginx terakhir, bundel klien memuat `RAPOR RESMI KADER` dan `PETA KOMPETENSI ASPEK`, hash `.env.production` tetap `0e854f9c` mode 600. Tidak ada migrasi database. Pengujian unduh PDF langsung lewat browser produksi belum dijalankan pada deploy ini. Rollback: pulihkan `app` dari `/home/ubuntu/imm-deploy-backups/20261129-090415/app`, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`.

## Sesi 29 November 2026 — Review dan perbaikan Analisis Bukti

- Permintaan pengguna: jalankan loop research → plan → review → revisi → implement untuk `/dashboard/analisis-bukti` setelah review screenshot.
- Temuan: `versionId` hilang saat aksi gagal karena `actionErrorUrl` hanya memakai `contextKeys` yang tidak memuat parameter itu; textarea lebar ~205 px karena aturan `width:100%` hanya berlaku untuk `.evaluation-notes-grid textarea`; tombol Setujui melebar penuh dan Tolak berupa tautan 10 px; setujui/tolak tanpa konfirmasi; status kartu masih mentah dan tidak ada ringkasan progres.
- Tindak lanjut atas masukan pengguna bahwa halaman boros ruang: daftar draf diubah jadi antrean dua panel. Kiri berisi satu baris per peserta (~40 px, bisa discroll), kanan berisi editor draf plus bukti terkait. Pemilihan peserta memakai parameter `draftId` di URL; setelah setujui/tolak, aksi mengalihkan ke draf menunggu berikutnya.
- Tindak lanjut kedua atas masukan pengguna: opsi "Versi rubrik" sebelumnya sepuluh label identik `v1 · training · active`. Label kini memuat nama materi, status dalam bahasa Indonesia, dan delapan karakter awal ID, misalnya `v1 · Pelatihan · IMM · Aktif · 552b8c1d`. Sumber nama materi dari `rubric_materials`; tidak ada migrasi baru.
- Diubah: `app/dashboard/analisis-bukti/page.tsx` (antrean, badge status, tanggal lokal, penghitung progres, input `versionId`, konfirmasi, bukti per peserta, label versi), `app/dashboard/analisis-bukti/actions.ts` (`contextKeys` memasukkan `versionId` dan redirect ke draf berikutnya), `app/styles/views.css` (gaya `.draft-workspace`/`.draft-queue`), `lib/badge-class.ts` dan `tests/badge-class.test.ts` (status approved/rejected), `AGENTS.md`, `HANDOVER.md`.
- Tidak diubah: Server Action lain, halaman lain, dan produksi. **Belum ada deploy.**
- Akun QA lokal sintetik dibuat lewat Admin API: `qa-ui-review@qa.imm-observer.invalid`, role `admin_system`, id `8f75841b-f9f4-430c-adc2-ae138e765d71`. Kredensial hanya di `/tmp/opencode/imm-qa-ui.env` mode 600, tidak masuk repo.
- QA browser pada 1280×720 memakai Supabase lokal: 33 baris antrean tampil, editor memuat draf dan bukti, dialog konfirmasi Setujui/Tolak muncul, progres berubah dari 31/1/1 menjadi 29/2/2, dan aksi mengalihkan ke draf menunggu berikutnya. Tiga cacat ditemukan dan diperbaiki saat QA: form flex menyusut sehingga textarea tetap sempit, textarea uncontrolled menampilkan teks peserta sebelumnya saat berpindah draf, dan kutipan bukti tampil tiga kali identik. Dua draf simulasi berubah status di Supabase lokal (Sopar disetujui, Albian ditolak).
- QA lanjutan setelah perbaikan label: dropdown versi menampilkan sepuluh label yang berbeda-beda, termasuk nama materi dan ID singkat. Tidak ada penulisan data tambahan.
- Verifikasi: `npm run check` exit 0 (122 tes lolos), `npm run build` exit 0, konsol browser tanpa error. Tampilan ponsel belum diuji.
- Tidak dikerjakan: kolom alasan penolakan dan pencarian draf. Aturan efisiensi tampilan sudah ditambahkan ke `AGENTS.md` sesuai permintaan pengguna.

## Sesi 29 November 2026 — Isi otomatis enam dari enam kolom

- Permintaan pengguna: tombol "Isi otomatis (draf)" hanya mengisi tiga dari enam kolom karena sumber utama belum tersedia di produksi. Data produksi saat riset: 0 run bukti aktif, 0 draf bukti tersetujui, 0 moderasi, 0 draf rekomendasi, tetapi 735 nilai memiliki teks bukti.
- Keputusan pemilik: pakai bukti mentah dari `assessment_ratings` sebagai cadangan; tulis teks status jujur bila tidak ada moderasi; hasilkan draf deterministik bila belum ada rekomendasi tersetujui; tombol tetap hanya mengisi kolom kosong.
- Diubah: `lib/evaluation-autofill.ts` (sumber cadangan untuk enam kolom), `app/dashboard/evaluasi/page.tsx` (mengirim bukti mentah dan indikator rendah), `tests/evaluation-autofill.test.ts` (tiga penguji baru), `BLUEPRINT.md` tidak diubah karena aturan persetujuan tetap berlaku.
- Penanda `[DRAF OTOMATIS]` tetap dipakai dan dibuang saat draf disimpan/difinalisasi. Rekomendasi yang dihasilkan otomatis tetap harus ditinjau dan disetujui koordinator sebelum masuk rapor.
- Verifikasi: `npm run check` 121 tes lolos, `npm run build` lolos. QA browser: peserta dengan enam kolom kosong menjadi 6/6 terisi; bukti pendukung berisi baris "Observer: bukti"; catatan pembahasan berisi teks status; rekomendasi ringkas berisi draf deterministik tanpa angka skor. Kolom yang sudah berisi "ok" tidak ditimpa.
- Deploy selesai 29 November 2026 pukul 07:23 CST sebagai commit `be7b55e`. Backup `/home/ubuntu/imm-deploy-backups/20261129-072241/`. Tanpa migrasi baru, pm2 restart ke-62 online, hash env tetap `0e854f9c`, 11 halaman smoke 200, tidak ada 5xx baru, Git server sejajar. QA produksi dengan Instruktur MoT: enam kolom terisi dan teks "ok" pada Kekuatan tidak ditimpa.

## Sesi 29 November 2026 — Pengingat kesiapan data

- Keputusan pemilik: pengingat di dashboard dan halaman Evaluasi/Laporan/Peringkat; tombol yang belum tersedia tetap terlihat dan bisa diklik untuk penjelasan; pengingat boleh ditutup untuk sesi browser; aturan disimpan di tabel konfigurasi yang bisa diatur Admin; push dan deploy setelah QA.
- Riset 9router: NN/g (status sistem, cegah error, bantu pulihkan error), LogRocket Modal UX (Nov 2026), Useberry Empty State (Aug 2026), Smart Interface Design Patterns — Disabled Buttons, Accessibility Guide (Aug 2026). Simpulan: banner persisten lebih tepat daripada toast/modal untuk pesan yang perlu ditindaklanjuti.
- Berkas baru: `lib/readiness-notices.ts`, `lib/readiness-server.ts`, `lib/dashboard-readiness.ts`, `components/readiness-notices.tsx`, `components/blocked-action-button.tsx`, halaman dan aksi `app/dashboard/pengaturan-pengingat/`, migrasi `20261129040000` + rollback, penguji SQL, dan `tests/readiness-notices.test.ts`.
- Diubah: navigasi/menu, dashboard, Evaluasi, Laporan, Peringkat, form Evaluasi, tabel rapor, CSS, `package.json`, dan `scripts/run-sql-tests.sh`.
- Sepuluh aturan awal di-seed: penugasan kosong, evaluasi menunggu finalisasi, rapor menunggu terbit, draf belum disimpan, cakupan kurang, rekomendasi belum disetujui, bukti belum disetujui, rapor belum diterbitkan, peserta kurang dari dua materi, dan belum ada snapshot final.
- Verifikasi: `npm run check` 119 tes lolos, `npm run build` lolos, `npm run test:sql` 13/13 lolos. QA browser: kartu dashboard menampilkan dua pengingat; tombol Tutup menyembunyikan untuk sesi dan muncul lagi di sesi baru; Admin mengubah teks aturan dan perubahan tampil; tombol PDF yang diblokir tetap bisa diklik dan menjelaskan alasan; pengingat muncul di Evaluasi (bukti belum disetujui) dan Peringkat (peserta kurang dari dua materi).
- Deploy selesai 29 November 2026 pukul 04:38 CST sebagai commit `f760466`. Backup `/home/ubuntu/imm-deploy-backups/20261129-043731/`. Migrasi `20261129040000` terpasang: satu tabel, sepuluh aturan, tanpa grant `anon`. pm2 restart ke-61 online, hash env tetap `0e854f9c`, 16 halaman smoke 200 termasuk `/dashboard/pengaturan-pengingat`, tidak ada 5xx baru, Git server sejajar di `f760466`. QA produksi dengan Instruktur MoT membuktikan kartu dashboard dan pengingat Laporan tampil.

## Sesi 29 November 2026 — Pulihkan perubahan produksi ke Git dan pasang Git di server

- Pemilik mengubah aplikasi langsung di produksi saat ada permintaan mendesak. Pemeriksaan checksum menemukan 15 berkas berubah dan 3 berkas baru di server yang belum ada di repo lokal.
- Dua set perubahan itu (perbaikan draf otomatis 01:39 CST dan rekap materi rapor 02:38 CST) dipulihkan ke repo lokal, diverifikasi `npm run check` 115 tes lolos dan `npm run build` lolos, lalu di-commit sebagai `7e5cfed` dan di-push. Tidak ada perubahan yang hilang.
- Server produksi kini menjadi repositori Git: branch `main`, remote `origin` ke GitHub, identitas lokal `IMM Operator <operator@imm-observer.invalid>`, `git status` bersih kecuali berkas cadangan lama `HANDOVER.md.bak-2026-11-13-1430`. Hash `.env.production` tetap `0e854f9c` mode 600.
- Repo lokal mendapat remote `prod` ke `/home/ubuntu/imm-app` dengan kunci SSH produksi, sehingga `git fetch prod` bisa menarik perubahan darurat dari server. Panduan lengkap di `docs/PANDUAN-GIT-PRODUKSI.md`.

## Sesi 29 November 2026 — Pengaman penerbitan rapor

- Permintaan: bila tombol terbit terklik tidak sengaja, status berubah menjadi Diterbitkan. Keputusan pemilik: tambah konfirmasi sebelum terbit **dan** tombol Batalkan terbit beraudit.
- Berkas baru: `components/confirm-submit-button.tsx`, `supabase/migrations/20261129030000_unpublish_assessment_report_v1.sql` + rollback, `supabase/tests/unpublish_report_rls.sql`, `docs/RENCANA-PENGAMAN-PENERBITAN-RAPOR.md`.
- Diubah: `app/dashboard/laporan/actions.ts` (aksi `unpublishReport`), `app/dashboard/laporan/page.tsx`, `components/phase7-report-table.tsx`, `components/phase7-report-workspace.tsx`, `components/evaluation-decision-form.tsx` (konfirmasi pada tombol gabungan finalisasi+terbit), `scripts/run-sql-tests.sh`, `BLUEPRINT.md`.
- Aturan: `unpublish_assessment_report(uuid)` hanya untuk Admin Sistem/koordinator; menghapus baris `assessment_report_publications`, tidak menyentuh snapshot/evaluasi, dan menulis audit `unpublished`. Status rapor kembali ke Final. Audit lama `published` tetap tersimpan.
- Verifikasi: `npm run check` exit 0 (115 tes lolos), `npm run build` exit 0. `npm run test:sql` **belum dijalankan** karena tidak ada DEV lokal di mesin ini; penguji SQL disiapkan untuk dijalankan di DEV oleh pemilik.
- Saat pasang migrasi, ditemukan fungsi baru mendapat grant `EXECUTE` untuk `anon` dari default privileges Supabase. Migrasi diperbaiki dengan `revoke ... from anon`; verifikasi produksi menunjukkan grant hanya `authenticated`, `postgres`, `service_role` (tidak ada `anon`).
- **Deploy terkontrol disetujui pemilik** dan dijalankan 29 November 2026 pukul 03:34 CST: backup `/home/ubuntu/imm-deploy-backups/20261129-033406/` (aplikasi + env + dump DB 1621 entri dan `auth` 291 entri), migrasi `20261129030000` dipasang (constraint audit kini menerima `unpublished`), build ID `kiSt03ZkRcmrfaC68MEHK`, `pm2 restart imm --update-env` → restart ke-60, pid `3029486`, online. Smoke 14 halaman 200 di port 3000 dan 8080; bundel memuat `Batalkan terbit`; env `0e854f9c` mode 600; log error tidak bertambah; 5xx `0`. Belum ada QA browser dengan akun setelah deploy.
- Pekerjaan dikerjakan di salinan `/tmp/opencode/imm-unpublish`, lalu disalin ke produksi tanpa `node_modules` dan `.env*`.
- Pemeriksaan lanjutan menemukan satu aksi `unpublished` nyata pada 29 November 03:37 CST untuk snapshot `0b33d188-f7da-45df-b291-07ea85d48ef4` (peserta `f7dc26c3-…`) oleh akun Admin `df9bc9c7-…`. Pemilik memutuskan untuk membiarkannya; status rapor kembali Final dan jejak audit tetap tersimpan. Saat itu masih ada lima rapor Published.
- Perubahan agent ini dipulihkan ke repo lokal dan di-commit setelah verifikasi. Perubahan Telegram bot hanya stempel `readAt`; nginx, WMS, dan layanan opencode tidak berubah.

## Sesi 29 November 2026 — Rekap nilai per materi di rapor

- Permintaan user aplikasi: rapor tidak memuat rekap per materi, Peribadahan tidak ikut terhitung, dan isian yang sudah diisi tidak tampak berubah. Keputusan pemilik: tampilkan **semua materi dengan label status** (Final/Sementara), bukan hanya yang final.
- Pekerjaan dilakukan di salinan `/tmp/opencode/imm-material-recap`, **bukan** di direktori produksi. Produksi belum diubah dan tidak ada penulisan data.
- Berkas baru: `lib/material-recap.ts`, `tests/material-recap.test.ts`, `docs/RENCANA-REKAP-MATERI-RAPOR.md`.
- Diubah: `app/dashboard/laporan/actions.ts` (Server Action `loadMaterialRecaps`, akses hanya Admin/koordinator berwenang), `components/phase7-report-workspace.tsx` (rekap dipasang saat PDF satuan maupun ZIP), `lib/phase7-files.ts` (bagian `REKAP NILAI PER MATERI`), `tests/phase7-files.test.ts`, `package.json`, `BLUEPRINT.md`.
- Aturan: versi dengan snapshot Published memakai angka final terbaru; versi lain memakai agregat penilaian dan diberi status Sementara. Aspek Peribadahan tidak disatukan dengan enam aspek umum. Tanpa migrasi/RPC baru — memakai RPC dan tabel yang sudah ada.
- Verifikasi: `npm run check` exit 0 (115 tes lolos: 14 + 17 + 53 + 31), `npm run build` exit 0. **Deploy terkontrol disetujui pemilik** dan dijalankan 29 November 2026 pukul 02:38 CST dari salinan kerja ke produksi: backup `/home/ubuntu/imm-deploy-backups/20261129-023753/` (aplikasi + env + dump DB 1621 entri dan `auth` 291 entri, keduanya diverifikasi `pg_restore -l`), rsync tanpa `--delete` dan tanpa `node_modules`/`.env*`, build ID `eXUqtY6rFL_wHww-W6P5S`, `pm2 restart imm --update-env` (restart ke-59, pid `2838931`, online). Smoke 14 halaman 200 di 3000 dan 8080; bundel memuat `REKAP NILAI PER MATERI`; env `0e854f9c` mode 600; log error tidak bertambah; 5xx `0`. Belum ada QA browser dengan akun setelah deploy; tidak ada migrasi basis data.
- Cara uji setelah deploy: buka Laporan & Rapor → unduh satu PDF peserta yang beberapa materinya belum final → harus ada `REKAP NILAI PER MATERI` dengan baris AIK (Final) dan Peribadahan (Sementara) beserta aspeknya; ZIP massal juga memuat bagian yang sama.

## Sesi 29 November 2026 — Isi otomatis membuat draf evaluasi

- Masalah: tombol "Isi otomatis (draf)" mengira draf sudah ada karena saran dihitung dari agregat. Bila belum ada baris `collective_evaluations`, aksi lama menolak dengan pesan "Draf evaluasi tidak tersedia atau sudah terkunci."
- Keputusan pemilik: tombol membuat baris draf bila belum ada, lalu mengisi hanya kolom kosong. Tidak menyentuh keputusan kelulusan/alasan; evaluasi final tetap ditolak.
- Diubah: `lib/evaluation-autofill.ts` (`planAutofillUpdates`, `stripAutofillMarkers`), `app/dashboard/evaluasi/actions.ts` (cek peserta, `upsert` draf bila belum ada, penghapusan penanda pada bukti pendukung saat simpan/finalisasi), `components/evaluation-decision-form.tsx` (petunjuk), `tests/evaluation-autofill.test.ts`, `BLUEPRINT.md`, `docs/RENCANA-ISI-OTOMATIS-EVALUASI.md`.
- Verifikasi: `npm run check` exit 0 (111 tes lolos, 0 error lint), `npm run build` exit 0. **Deploy terkontrol disetujui pemilik** dan dijalankan 29 November 2026 pukul 01:39 CST dari direktori produksi `/home/ubuntu/imm-app` (bukan repositori Git, jadi tanpa commit): backup `/home/ubuntu/imm-deploy-backups/20261129-013909/` berisi aplikasi + env + dump DB penuh (1621 entri) dan dump `auth` (291 entri), keduanya diverifikasi `pg_restore -l`. `pm2 restart imm --update-env` → restart ke-58, pid `2640742`, online. Smoke 14 halaman 200 di port 3000 dan 8080; bundel server memuat petunjuk baru; monitoring 5xx `0`; log error tidak bertambah; hash env `0e854f9c` mode 600 tidak berubah. Belum ada QA browser dengan akun setelah deploy; tidak ada migrasi baru; tidak ada penulisan data produksi. Rollback: pulihkan `app/` dari backup di atas, `npm run build`, lalu `pm2 restart imm --update-env` (jangan memakai `git reset`; direktori ini bukan repo).
- Cara uji di lokal: buka Evaluasi Kolektif untuk peserta yang belum punya draf (misalnya agregat 62,0/100) → tekan "Isi otomatis (draf)" → kolom kosong terisi berpenanda draf, pesan "draf tidak tersedia" tidak muncul; tekan sekali lagi → isi tidak berubah; "Simpan draf evaluasi" → penanda hilang termasuk pada bukti pendukung.

## Sesi 28 November 2026 — Isi otomatis Evaluasi Kolektif

- Keputusan pemilik: tombol mengisi hanya kolom kosong; enam kolom narratif; keputusan dan alasan tetap manual; bukti pendukung memakai sumber tersederhana (draf tersetujui bila ada).
- Berkas baru: `lib/evaluation-autofill.ts`, `tests/evaluation-autofill.test.ts`, `docs/RENCANA-ISI-OTOMATIS-EVALUASI.md`.
- Diubah: `app/dashboard/evaluasi/page.tsx` (saran dari agregat, moderasi, rekomendasi tersetujui, draf bukti tersetujui), `components/evaluation-decision-form.tsx` (form kedua dengan tombol), `app/dashboard/evaluasi/actions.ts` (aksi isi dan penghapus penanda saat simpan/finalisasi), `BLUEPRINT.md`, `package.json`.
- Verifikasi: `npm run check` 106 tes lolos, `npm run build` lolos. QA browser: kolom berisi tidak ditimpa, draf terisi, penanda hilang setelah simpan, klik kedua idempoten.
- Deploy pertama selesai 29 November 2026 pukul 00:56 CST sebagai commit `17102a3` (backup `/home/ubuntu/imm-deploy-backups/20261129-005531/`). Pembaruan lanjutan di produksi 29 November 01:39 CST dicatat di bagian "Isi otomatis membuat draf evaluasi". Tidak ada migrasi baru.

## Sesi 28 November 2026 — Peringkat Peserta

- Keputusan pemilik: halaman peringkat untuk Observer, Instruktur (termasuk IoT/Vice IoT), dan Admin Sistem; hanya snapshot final; minimal dua materi; tampilan ringkas; unduh Excel. Rincian di `docs/RENCANA-PERINGKAT-PESERTA.md`.
- Berkas baru: `lib/participant-ranking.ts`, `tests/participant-ranking.test.ts`, `app/dashboard/peringkat-peserta/page.tsx`, `components/participant-ranking-export.tsx`, migrasi RPC `20261129010000` + rollback, penguji SQL `participant_ranking_rpc.sql`, dan perbaikan grant `20261129020000`.
- Diubah: menu/navigasi, `package.json`, `scripts/run-sql-tests.sh`, dan `BLUEPRINT.md` untuk pengecualian IoT.
- RPC `get_ranking_sources` hanya mengembalikan nama, komisariat, versi rubrik, dan skor snapshot final. Observer dan IoT tidak membaca tabel `assessment_snapshots` langsung.
- Verifikasi: `npm run check` 100 tes lolos, `npm run build` lolos, `npm run test:sql` 11/11 lolos. QA browser Admin, Observer, dan IoT menampilkan tabel; Kader dialihkan. Excel berhasil diunduh dan isinya diperiksa.
- Deploy selesai 29 November 2026 pukul 00:32 CST dengan commit `0d77fc3`. Backup `/home/ubuntu/imm-deploy-backups/20261129-002815/`. Dua migrasi terpasang; verifikasi baca saja menemukan fungsi `get_ranking_sources` ada dan tidak ada EXECUTE untuk `anon` pada fungsi itu maupun pada `evidence_analysis_run_guard()`. Smoke 15 halaman 200, pm2 online restart ke-56, hash env tidak berubah, tidak ada 5xx setelah restart. QA browser produksi dengan Observer QA menampilkan peringkat Angga 66,3 dan Fadilla 59,5. SSH sempat ditolak saat deploy dan pulih tanpa perubahan pada persiapan backup.

## Sesi 28 November 2026 — Analisis Bukti Observasi

- Riset memakai 9router (Tavily + Jina Reader): PLOS Digital Health 2026, Sci Rep 2025, DeTAILS, Listen Labs, Privacy International. Simpulan: pendekatan deduktif dengan kode tetap lebih stabil; manusia tetap memeriksa hasil. Rincian dan tautan di `docs/RENCANA-ANALISIS-BUKTI-OBSERVASI.md`.
- Keputusan pemilik: rekap tema **dan** draf ringkasan per peserta; deterministik dulu; akses Admin Sistem dan koordinator saja; push dan deploy setelah QA; data produksi ditarik ke lokal untuk uji.
- Berkas baru: `lib/evidence-analysis-codebook.ts`, `lib/evidence-analysis.ts`, `app/dashboard/analisis-bukti/page.tsx`, `app/dashboard/analisis-bukti/actions.ts`, `tests/evidence-analysis.test.ts`, `supabase/migrations/20261129000000_evidence_analysis_deterministic_v1.sql`, rollback, dan `supabase/tests/evidence_analysis_rls.sql`.
- Berkas diubah: navigasi dan menu, halaman/aksi Evaluasi Kolektif, tipe snapshot, DTO, workspace Laporan, generator PDF, `package.json`, dan `scripts/run-sql-tests.sh`.
- Verifikasi lokal: `npm run check` 94 tes lolos (0 error), `npm run build` lolos, `npm run test:sql` 9/9 lolos. QA browser: 22 bukti → 8 cocok/14 tidak cocok; 6 kode, 24 kutipan, 33 draf; setujui dan tolak draf berhasil; finalisasi tanpa draf tersetujui ditolak dengan pesan eksplisit; Kader dan Observer dialihkan dari URL langsung; Instruktur koordinator melihat tautan di Evaluasi tanpa menu global.
- Data produksi ditarik read-only ke `/tmp/opencode/imm-prod-evidence-20261128.json` (647 bukti, 237 indikator, 59 peserta, 85 aspek; hanya `public.assessment_ratings`, `participants`, `rubric_*`). Validasi offline: 422/647 cocok, 225 tidak cocok (mayoritas teks "tidak terlihat"). Berkas lokal tidak masuk git dan wajib dihapus setelah QA.
- Akun QA lokal sementara `qa-local-admin@imm-observer.invalid` dibuat di Supabase lokal untuk QA (kredensial tidak disimpan di repo). Tidak ada penulisan ke database produksi selama pengujian.
- Deploy selesai: commit `636d0f0` di-push dan di-deploy 28 November 2026 pukul 23:48 CST. Backup `/home/ubuntu/imm-deploy-backups/20261128-234659/`. Migrasi terpasang di produksi; verifikasi baca saja menemukan 4 tabel, 10 policy, 4 kolom, tanpa grant `anon` dan tanpa baris run. Smoke 14 halaman 200, pm2 online, hash env tidak berubah.
- Berkas data produksi lokal `/tmp/opencode/imm-prod-evidence-20261128.json` dan skrip validasi `/tmp/opencode/validate-evidence.ts` dihapus setelah QA. Tidak ada data produksi yang masuk git.
- Tindak lanjut 29 November 2026: pengguna melaporkan dropdown versi rubrik kosong. Kegiatan HKI ternyata memiliki 7 versi di produksi; penyebabnya adalah atribut `required` pada select versi yang memblokir tombol "Tampilkan". Perbaikan di `app/dashboard/analisis-bukti/page.tsx` (commit `971e388`): atribut dihapus dan petunjuk dua langkah ditambahkan. QA lokal membuktikan tombol kini memuat 7 versi. Deploy dari worktree bersih `/tmp/opencode/imm-clean-deploy` agar pekerjaan lain yang belum ter-commit tidak ikut ter-upload; backup `/home/ubuntu/imm-deploy-backups/20261129-001647/`.
- Tindak lanjut kedua 29 November 2026: pengguna masih melihat daftar kosong karena alur dua langkah membingungkan. Form diganti komponen klien `evidence-analysis-filters.tsx` (commit `9159c11`): pilih kegiatan langsung memuat versi, pilih versi langsung menampilkan hasil. QA memakai sesi browser terpisah `immfix` karena sesi bersama dipakai pekerjaan lain; HKI memuat 7 versi, FEB dengan versi `552b8c1d` menampilkan hasil 22 bukti. Deploy pukul 00:26 CST dari worktree bersih pada commit `9159c11`; backup `/home/ubuntu/imm-deploy-backups/20261129-002602/`. Pekerjaan `peringkat peserta` (commit `0d77fc3`) sengaja tidak ikut ter-deploy; migrasi `20261129020000` juga belum dipasang oleh deploy ini.

## Status produksi — satu versi

Otoritas tunggal untuk keadaan aplikasi dan produksi per 24 November 2026 adalah `docs/STATUS-PRODUKSI-SATU-VERSI.md`. Bila ada perbedaan dengan entri di bawah, pakai dokumen itu. Semua entri bertanggal sebelum ringkasan ini dibaca sebagai catatan pada tanggalnya masing-masing, bukan klaim status terkini; entri yang benar-benar bertentangan diberi penanda "Riwayat" dan tidak dihapus.

Narasi yang berlaku sekarang:

- Keadaan produksi, kode aktif, migrasi, dan keputusan pemilik menjadi otoritas tunggal di `docs/STATUS-PRODUKSI-SATU-VERSI.md`. Entri di bawah ini adalah catatan pada tanggal masing-masing; bila bertentangan, pakai dokumen status.
- Deploy 24 November pagi (`0448100`) dan 24 November sore (`69e257f`) adalah riwayat. Kode aktif terakhir tercatat di dokumen status.
- `DISABLE_SIGNUP=true` dan pencabutan grant `anon` sudah dijalankan. Rotasi PAT dan service-role key tidak dilakukan sesuai keputusan pemilik. Rincian backup, verifikasi, dan rollback ada di `docs/HASIL-FASE5-DEPLOY.md`.

## Kondisi saat ini

- Stack: Next.js 16.4.3, React 19.2, TypeScript strict, Supabase (Auth, PostgreSQL RLS, Storage). Dev menggunakan Windows (PowerShell); verifikasi otomatis berjalan di Linux via GitHub Actions (`.github/workflows/ci.yml`).
- Kualitas kode (12 Nov): ESLint 9 flat config + Prettier terpasang; `npm run check` = typecheck + lint + format:check + test. Hasil terakhir: **0 error lint** (18 warning), typecheck lolos, tes **12/12**, `npm run build` lolos di Linux. Build Windows sebelumnya gagal `EPERM` di prerender — belum diuji ulang.
- **Perbaikan UI/UX (12 Nov, sore)** — di-commit 12 Nov 2026 (belum push):
  - Navigasi internal memakai `<Link>` + `usePathname()`; item href kini dapat kelas `.active` dan `aria-current="page"`. Breadcrumb untuk halaman pratinjau konsisten dengan judul.
  - Menu tanpa halaman kini menampilkan empty state ("MENU DALAM PENGEMBANGAN" + "Kembali ke Ringkasan") — sebelumnya banner "Pratinjau navigasi" tampil di atas seluruh isi dashboard.
  - Fokus keyboard global: rule `:focus-visible` (outline maroon) untuk semua elemen interaktif; `outline: none` pada select dihapus.
  - Kontras teks muted dinaikkan ke minimal 4.5:1 (nilai tunggal `#56665d` sage, `#6f5a64` maroon; status selesai/berjalan → `#3e7c57` / `#8a5a1d`).
  - `.signout-button` ("Keluar") dan `.login-footnote a` kini ter-style; logo `.login-mark` dot tidak lagi turun ke bawah kotak; sidebar di layar pendek bisa di-scroll (`overflow-y: auto`); tombol "Login pengguna" tidak pecah baris di mobile.
  - `app/icon.svg` baru (favicon); tautan internal di `app/dashboard/page.tsx`, `app/dashboard/profil/page.tsx`, `components/role-dashboard.tsx` dipindah ke `<Link>`.
- **Design system batch 2 (12 Nov, malam)** — di-commit 12 Nov 2026 (belum push):
  - `next/font/google` (DM Sans + Manrope) menggantikan `@import` Google Fonts; font disajikan self-hosted dari `/_next/static/media` (tidak ada request ke Google; diverifikasi via computed style & tanpa error dev server).
  - `lucide-react@1.72.0` terpasang; glyph Unicode (`▦ ◷ ♧ …` ☰ ×) diganti komponen Lucide di seluruh menu & tombol mobile; `.nav-icon` kini inline-flex SVG.
  - Token warna diperluas di `:root` (`--color-primary(-dark/-soft/-wash)`, `--color-surface(-soft)`, `--color-border(-soft/-input)`, `--color-label`, `--muted-warm`); seluruh `#8b1e3f`, `#64142d`, `#eee8eb`, `#ded7da`, `#62595d`, `#faf8f9`, `#f0ecee`, `#f8f7f8`, `#f8eef1`, `#fbf6f8`, `#fff`, `#56665d`, `#6f5a64` diganti referensi token; variabel menyesatkan `--green`/`--green-dark` (isinya maroon) dihapus. Hex unik: 234 → < 190.
  - Palet hijau halaman Kerangka (`/dashboard/kerangka`) diseragamkan ke brand maroon (aksen status hijau "selesai/diterbitkan" dipertahankan sebagai semantik).
  - 79 `<th>` diberi `scope="col"`/`scope="row"` di 9 berkas; blok `prefers-reduced-motion` ditambahkan; `.chevron`/`.arrow` yang tidak terpakai dihapus.
  - Verifikasi: `npm run check` exit 0 (0 error, 18 warning lint lama, format & tes 12/12); screenshot desktop & iPhone 14 diperiksa (beranda, login, daftar, empty state, drawer mobile, ring fokus); error sesaat "Objects are not valid as a React child" di log dev (01:06) adalah keadaan transien selama edit ikon, tidak berulang setelah state akhir.
  - Belum diverifikasi visual: halaman terautentikasi (butuh kredensial); tombol "Keluar" hanya ditinjau dari CSS. `.sidebar` dan `.empty-state` belum diuji di Windows (target dev pengguna).
- CI belum pernah berjalan (baru ditulis, belum di-push).
- `@typescript-eslint/no-explicit-any` sudah kembali ke aturan default (error) sejak refactor tipe 12 Nov 2026 — pemakaian `any` di seluruh app/components/lib telah dihapus (tipe baris RPC/relasi didefinisikan di `lib/supabase-rows.ts`, batas konversi).
- Dua aturan sengaja masih dijadikan peringatan: `react-hooks/set-state-in-effect` (sel autosave/konflik offline; perlu refactor dengan uji browser) dan `@next/next/no-img-element` (foto privat signed URL). `react-hooks/exhaustive-deps` menyisakan 5 peringatan pada sel yang sama.

## Refactor kode (12 Nov 2026)

- Helper normalisasi relasi Supabase dipusatkan di `lib/relations.ts` (`relatedRows`, `firstRelated`, tipe `Relation`) dan label tahap di `lib/stage-labels.ts` — menggantikan ≥5 salinan sebaris.
- Pemuatan data dashboard (ringkasan staf, progres pribadi, rapor Peserta) dipindah dari `app/dashboard/page.tsx` ke `lib/phase7-home.ts`; tipe `Phase7Home` dipakai bersama `components/role-dashboard.tsx`. Cabang role ganda (admin/bidang_kader vs koordinator Instruktur) diciutkan; tabel ringkasan memakai `MODERATOR_POSITIONS`.
- `components/role-dashboard.tsx`: konten demo statis (agenda, profil instruktur simulasi, kartu kegiatan) dipindah ke `components/simulated-panels.tsx` dengan penanda "KONTEN SIMULASI"; navigasi `label → href` kini tabel data `navDestinations` menggantikan kondisi berantai panjang; lencana jumlah "Observasi 3" yang dikarang dan tidak bersumber data dihapus; `AppRole` dipindah ke `lib/roles.ts`.
- `app/dashboard/penilaian/actions.ts` (±2.200 baris setelah formatting) dipecah per domain: `rubric-actions.ts` (14 action rubrik), `assignment-actions.ts` (7 action penugasan), `assessment-actions.ts` (4 action simpan nilai/catatan), `internal.ts` (staffClient). Situs impor di halaman/komponen diperbarui; file lama dihapus (riwayat ada di git).
- Perbaikan kecil: `app/login/page.tsx` memakai `<Link>`; variabel `snapshotIds` di halaman laporan diganti nama menjadi `rubricVersionIds`.

## Terpasang dan terverifikasi (laporan pengguna)

- Phase 2–4: migration framework kompetensi DAD, rubric engine, mapping materi — migration dan SQL regression dilaporkan lulus di Supabase pengguna; halaman `/dashboard/kerangka` tampil.
- Phase 5: migration `20261111160000_dad_assessment_workspace_v1.sql` terpasang; regression `dad_assessment_phase5.sql` lulus.
- Phase 6: migration `20261112170000_dad_scoring_collective_evaluation_v1.sql` terpasang; regression `dad_scoring_phase6.sql` lulus (setelah perbaikan placeholder `80%%`).
- Phase 7: migration `20261112180000_dad_reporting_publication_v1.sql` terpasang (dijalankan dalam tiga bagian; idempotent); regression `dad_reporting_phase7.sql` dilaporkan berhasil.
- Alur yang sudah diuji browser pengguna: login Admin & Observer, dashboard Admin, Observasi (autosave, submit/buka kembali), perbaikan BUG-001 (RPC ambiguous) dan BUG-002 (indikator tidak tampil) pada 12 Nov pagi.

## Belum diuji (jangan diklaim jalan)

- Dua akun dengan rubrik sama, konflik skor/catatan, Realtime, finalisasi, publikasi rapor, ekspor PDF/ZIP/Excel
- RLS lintas role end-to-end (Observer/Instruktur/Peserta/Bidang Kader/Komisariat)
- Akun Instruktur dan Peserta di browser; impor hasil tes (.xlsx)
- Build di Windows (error `EPERM` lama)
- Data masih simulasi. Jangan masukkan data nyata sebelum tinjauan keamanan, privasi, backup, dan biaya.

## Langkah berikutnya (urutan)

1. Uji browser dua akun dan konflik/Realtime sesuai `docs/QA_PHASE8_TEST_PLAN.md` (penting: semua refactor 12 Nov belum diperiksa di browser sama sekali).
2. Refactor sel autosave/konflik offline (`set-state-in-effect`, 6 titik) agar lulus rule — hanya dengan uji browser; lalu kembalikan aturan tersebut ke `error`.
3. Tinjau pemakaian `<img>` untuk foto privat (6 titik): tetap `<img>` atau optimasi gambar; kembalikan aturan ke `error` bila diputuskan.
4. Build Windows dan jalankan CI setelah push.

## Otomasi `/goal` & akun QA (12 Nov 2026, malam)

- OpenCode terpasang **v2.2.7** — `/goal` bawaan sejak v2.2.1 (release notes anomalyco/opencode); tidak perlu plugin. `docs/GOAL.md` berisi objective paste-ready + kriteria selesai + batas otonom (project DEV saja, data simulasi, tanpa destruktif, rilis tetap keputusan manusia).
- Project dev `thtwrkovcorgxzuqttal` dijangkau dari Linux; `.env.local` berformat **CRLF** — saat load di shell, buang `\r` dulu (`tr -d '\r'`), kalau tidak URL Supabase "Malformed input". Project `production imm` (crrqlwlfndhugcqcnkex) **tidak boleh** disentuh. `SUPABASE_SERVICE_ROLE_KEY` tidak ada di `.env.local`; yang tersedia personal access token (ditempel di chat sesi ini — **rotate setelah selesai**) dipakai hanya via shell env, tidak ditulis ke file/git.
- 5 akun QA sintetik dibuat di project dev (email `qa-auto-*@qa.imm-observer.invalid`, password acak, di **`.env.qa-test`** — di-gitignore lewat `.env*`): admin_system, 2× observer (ditugaskan ke `PK IMM FEB UM Bandung`), instruktur (MoT), bidang_kader. Kelimanya terverifikasi login HTTP 200. Akun lama tidak diubah. `observer_assignments`/`instructor_event_assignments` untuk A & B tercatat.
- `npm run check` exit 0 (typecheck + lint + format + tes 12/12; build Linux lolos). Belum ada Playwright; `agent-browser` (skill) dipakai untuk e2e. Akun Peserta belum ada (metode akses masih terbuka).
- Belum dijalankan di sesi ini: uji browser dua akun/konflik/Realtime, build Windows, dan seluruh isi `docs/GOAL.md` — itu tugas sesi otonom `/goal` berikutnya.

## Cara menjalankan

```powershell
cd "C:\Users\Lenovo\Documents\project"
npm.cmd run dev    # http://localhost:3000
npm.cmd run check  # verifikasi lokal
```

Hentikan server dengan `Ctrl+C`.

## Sesi otomasi & verifikasi browser (13 November 2026)

Tujuan: menindaklanjuti `docs/GOAL.md` (otomasi penyelesaian aplikasi via `/goal`). Sebelum eksekusi, riset menetapkan: `/goal` bawaan OpenCode ≥ v2.2.1 (terpasang: v2.2.7); OpenCode V2 **tidak** memiliki `/goal` sebagai perintah Markdown Bawaan — yang tersedia adalah native goal mode; plugin pihak ketiga (`@prevalentware/opencode-goal-plugin`) tidak diperlukan.

### Yang diselesaikan

- Verifikasi browser dua sesi (Observer A/B): nilai independen, autosave, konflik (lokal & remote), catatan per penulis + riwayat, Evaluasi Kolektif, draf rekomendasi, Realtime (setelah fix BUG-002).
- **BUG-002 (High) diperbaiki:** realtime tidak tiba; token sesi kini di-`setAuth()` sebelum join channel (`assessment-realtime.tsx`). Terverifikasi live.
- **BUG-001 (Low) diperbaiki:** `acceptLatest` tidak membersihkan draf localStorage → konflik berulang. Diperbaiki + terverifikasi.
- **Refactor `set-state-in-effect` (6 titik) selesai** → rule kembali ke `error`: pola lazy initializer untuk draf localStorage + status online, pola render-time guarded "adjust state" untuk sinkronisasi props (observation-cell, observer-notes), `setTimeout(0)` untuk status offline. Verifikasi: `npm run check` exit 0; konflik berulang sudah terbukti hilang di browser.
- **`@next/next/no-img-element` kembali ke `error`**: 6 titik `<img>` (signed URL privat) dipindah ke komponen `components/private-img.tsx` (cerukan tunggal, alt wajib); tidak ada `<img>` bebas lain.
- **Tahap 8 selesai:** `app/dashboard/analitik/page.tsx` (agregat lintas kegiatan; admin_system + bidang_kader; tanpa skor individu/catatan privat). Menu "Analitik & Rekap" aktif; terverifikasi di browser sebagai Kader (3 kegiatan, 10 peserta, semua final=0 sesuai data riil).
- Lint: 0 error; warning tersisa semuanya pra-existing + 2 exhaustive-deps lama.

### Pemblokir (butuh keputusan pengguna)

- **BUG-003 (BLOCKER):** evaluasi final mustahil — agregator mensyaratkan Σ bobot aspek = 100, padahal dua rubrik aktif menyumbang 200 (Screening 100% + Pelatihan 100%). Rapor/ekspor/publish semuanya terblokir sampai skema agregasi diputuskan (per tahap? per scope cross_session? dinormalisasi?). Uji konsistensi sistem (`npm run check` / build) tetap hijau; blokirnya deterministik dan diverifikasi lewat UI + kode (`lib/phase6-scoring.ts`).
- Setelah skema dipilih: moderasi manusia ("Perlu ditinjau", rentang ≥2 poin) harus diselesaikan koordinator via Evaluasi Kolektif; agen tidak mengarang konsensus; finalize juga menuntut evaluasi berstatus `draft` di `collective_evaluations`.
- AUTH-005: sesi kedaluwarsa → "Profil belum tersedia" (bukan redirect login). BUG-004, belum diperbaiki.
- Build Windows `EPERM` dan CI (`.github/workflows/ci.yml`) tetap belum diverifikasi/pernah jalan.
- Token Supabase personal access yang dipakai sesi ini: **rotate setelah selesai** (sudah dicatat; jangan di-commit).

### Akun QA sintetik

`.env.qa-test` (gitignored): `qa-auto-admin@qa.imm-observer.invalid`, `qa-auto-observer-{a,b}@qa.imm-observer.invalid` (ditugaskan `PK IMM FEB UM Bandung`), `qa-auto-instruktur@qa.imm-observer.invalid` (MoT), `qa-auto-kader@qa.imm-observer.invalid`. Semua password acak kuat. Project `production imm` (crrqlwlfndhugcqcnkex) TIDAK disentuh.

## Finalisasi per jenis penilaian (13 November 2026, malam)

Keputusan pengguna 13 Nov 2026: nilai resmi berakhir ("official") **per jenis penilaian** (per rubrik versi aktif per kegiatan — BLUEPRINT §Phase 6: status selesai terpisah per jenis).

Perubahan & alur (diverifikasi end-to-end di browser + DB, data simulasi):

- Migrasi `20261113000000_dad_collective_evaluation_per_penilaian_v1.sql` (terpasang di DEV): `collective_evaluations.rubric_version_id`, unique `(event_id, participant_id, rubric_version_id)` NULLS NOT DISTINCT; `assessment_snapshots` unique key jadi `(collective_evaluation_id, revision)`; `get_event_report_rows` mengembalikan satu baris per snapshot.
- Migrasi `20261113120000_scope_finalize_moderation_to_penilaian_v1.sql` (terpasang di DEV): gate moderasi finalize dibatasi ke penilaian yang difinalisasi (sebelumnya satu selisih di mana pun mengunci semua penilaian).
- Migrasi `20261113130000_publish_latest_per_evaluation_v1.sql` (terpasang di DEV): terbitkan rapor dibandingkan "latest revision" **per evaluasi (per jenis)**, bukan lintas peserta.
- Evaluasi Kolektif: penilaian tabs (Screening · Interview / Pelatihan · Kognitif · AIK · …) per peserta; agregasi/coverage/overall dihitung hanya untuk penilaian terpilih (bobot = 100%, bukan 200%); aksi simpan draf/rekomendasi/finalisasi selalu membawa `rubricVersionId`; snapshot history memuat jenis; panel finalisasi menyebut jenis yang difinalisasi.
- Screening Peserta 01: skor agregat **76.00/100**, coverage 100%, Finalisasi → snapshot revision 1 (decision `pass`). AIK Kognitif: **74.00/100**, moderasi dua selisih ditinjau & dipertahankan rata-rata, Finalisasi → snapshot revision 1 (decision `further_discussion`). Keduanya dipublikasikan (`published_at` 18:59 / 19:02); ekspor individual_pdf, bulk_pdf, assessment_excel×3 klik, observer_excel, event_report_pdf — semua tercatat di `assessment_export_audit`; ZIP "2 rapor Published" terunduh tanpa error.
- Laporan & Rapor: dua baris per peserta per jenis (label "Screening v1" / "Pelatihan v1 · AIK"); checkbox bulk memakai `snapshot_id` (duplicate React key diperbaiki); "Terbitkan rapor" bekerja per snapshot.
- Peserta 02 (B mengisi Screening tanpa sengaja) sengaja dibiarkan — data simulasi, belum difinalisasi.
- Catatan: evaluasi kolektif lama (legacy draft id `02afc62c…`, tanpa versi) dibiarkan, tidak dihapus (terhubung ke `collective_evaluation_revisions`).
- Peserta masih tidak punya akun (metode akses belum diputuskan pengguna) — rapor hanya bisa dibuka Admin/Kader/Instruktur; RPT-001..005 tetap belum teruji end-to-end.
- Consensus: `assessment_moderations` berisi 2 record resolved (retain_average) untuk indikator menyimpang — dilakukan sebagai koordinator (simulasi).

## Role tambahan diverifikasi + lint bersih (13 November 2026, akhir sesi)

- **Akun QA baru (DEV, data simulasi):** `qa-auto-iot@qa.imm-observer.invalid` (instruktur, subrole IoT, penugasan `PK IMM FEB UM Bandung` + 5 duty ter-seed, 1 tercentang selesai) dan `qa-auto-komisariat@qa.imm-observer.invalid` (komisariat, ditautkan `PK IMM FEB UM Bandung`). Kredensial di `.env.qa-test`.
- **DASH-007 IoT** terverifikasi di browser (checklist tampil & persist; `/dashboard/laporan` redirect; agregat penilaian tidak ditampilkan di dashboard IoT). **Komisariat** terverifikasi (menu kosong sesuai peran; menu lain dialihkan; tidak ada data pengajuan milik komisariat lain yang tampil).
- **BUG-005 (Medium, diperbaiki & terverifikasi di browser untuk MoT dan IoT):** `InstructorDutyDashboard` tidak pernah dirender — panel tugas Instruktur kini tampil setelah dashboard phase 7.
- **Lint-debt = 0 peringatan** (perbaikan 2 exhaustive-deps + `location.assign` → `useRouter().push`). `npm run check` hijau; `npm run lint` tanpa output (bersih).
- **Bug riwayat:** legacy evaluation draft (`02afc62c…`, kosong) tetap ada — sengaja tidak dihapus (terhubung ke tabel riwayat).
- Production project `crrqlwlfndhugcqcnkex` TIDAK disentuh; 3 migration baru terpasang hanya di DEV via Management API.

## Deploy produksi (13 November 2026)

- **Live:** http://43.173.33.195:8080/ (IMM Observer; HTTP saja. Pemilik memutuskan tetap memakai IP tanpa TLS; lihat `docs/STATUS-PRODUKSI-SATU-VERSI.md`)
- **Server:** 43.173.33.195 (Ubuntu 24.04) — **workload produksi lain ikut berjalan** (`api-jkstok.my.id` + Docker `wms_prod_backend`); semua config/certificate/container mereka **tidak disentuh**. nginx kini juga mendengarkan 8080 (vhost baru `imm-8080`); ufw kini juga mengizinkan 8080/tcp (Nginx Full sudah diizinkan sebelum).
- **Stack:** Node v22.23.5 (NodeSource), pm2 `imm` di `127.0.0.1:3000` (systemd-managed, `pm2 save` + `pm2 startup`), nginx sebagai reverse proxy, kode di `/home/ubuntu/imm-app`.
- **SSH:** key khusus `~/.ssh/imm_prod_43-173-33-195` (ed25519) — private key tidak keluar dari workstation; password server hanya dipakai sekali untuk memasang key.
- **Database produksi** `crrqlwlfndhugcqcnkex`: kosong sebelum deploy; **39/39 migration terpasang** (via Management API, semua OK). **Belum ada akun admin/user** — aplikasi render tapi login pertama belum mungkin. Halaman publik/login/daftar teruji HTTP 200.
- **Belum ada** service-role key di server (fitur buat akun Instruktur akan gagal); tidak ada backup; tidak ada domain/TLS (sensitif terhadap penyadapan sampai ada TLS); regression SQL belum dijalankan di produksi.
- Detail lengkap + prosedur redeploy/rollback: `docs/DEPLOYMENT.md`.


### Admin produksi dibuat (13 Nov 2026, malam)

- `annisa@swamedia.co.id`, role `admin_system`, password acak (diserahkan ke pemilik, tidak disimpan di repo). Login produksi terverifikasi (dashboard Admin merender, nilai 0 — DB kosong). Regression SQL tetap di DEV.
- TODO tertunda: domain+TLS, backup, service-role key, monitoring, seed data produksi.

## Seed trial PROD (13 Nov 2026)

- PROD kini berisi trial set DEV: kegiatan PK IMM FEB UM Bandung + rubrik aktif (Interview/Screening 10 indikator, Kognitif/AIK Pre-Post 50/50) + 3 peserta simulasi. Tanpa akun/nilai/snapshot.
- DEV tidak berubah (sumber dibaca saja). Apabila DEV perlu diperbarui, terpisah dari prosedur ini.
- Produksi masih kosong untuk: akun penilai, pengajuan, nilai, snapshot.


## Akun sintetik PROD (13 November 2026, malam)

Empat akun uji untuk trial produksi (data simulasi, hapus kapan pun, password acak diserahkan ke pemilik):

| Akun | Role | Penugasan |
|---|---|---|
| `qa-prod-observer-a@imm-observer.invalid` | Observer | `PK IMM FEB UM Bandung` |
| `qa-prod-observer-b@imm-observer.invalid` | Observer | `PK IMM FEB UM Bandung` |
| `qa-prod-instruktur@imm-observer.invalid` | Instruktur (MoT) | `PK IMM FEB UM Bandung`, 5 tugas checklist |
| `qa-prod-kader@imm-observer.invalid` | Bidang Kader | — |

Semuanya login terverifikasi di produksi (Observer melihat kegiatan tugasnya; Instruktur melihat monitoring + checklist MoT; Kader dashboard pemantauan). Kredensial tersimpan lokal di `.env.qa-test` (gitignored). Akun produksi nyata untuk anggota panitia belum dibuat — belum ada daftar email/peran.

## Sesi refactor frontend (13 November 2026, dini hari — otonom)

Instruksi pemilik (tidur): semua keputusan refactor didelegasikan; mulai dari aplikasi yang baru live di PROD dan terbuka untuk uji coba; frontend dinilai "sangat AI slop dan tidak efisien". Tiga subagent audit paralel (arsitektur & kualitas kode, UI/UX & desain, performa & Next.js) → rencana → implementasi. Laporan lengkap: `docs/FRONTEND_REFACTOR.md`.

Hasil (commit di `main`):

- `5dafa37` Konsolidasi: `SCORE_SCALE_LABELS`, `lib/decision-labels.ts`, `lib/validation.ts` (uuidPattern), `stageOrder`/`stageCards`; `categorizeScore` & `isModeratorPosition` dipakai ulang; file mati `observation-cell.tsx` (305 baris) dihapus.
- `c54e546` CSS: ~1.110 baris aturan mati dihapus; duplikat disatukan; `h2` global Manrope 16/700; alias legacy `--ink/--muted/--line` netral-hangat; nav/hover aktif → token maroon; `font: Npx inherit` invalid diperbaiki; halaman `error.tsx`/`loading.tsx`/`not-found.tsx` (id); `<a>` internal → `<Link>` (52 tautan); jargon "migrasi" → pesan ramah; label basi SIMULASI di halaman berbasis DB dihapus; `robots noindex`; `poweredByHeader: false`; glyph Unicode → lucide.
- `8ab9286` Performa: `createSignedUrls` batch (5 halaman, hapus N+1); query laporan diparalelkan (2× Promise.all); `rubric_versions` observasi difilter per event (non-admin); refresh realtime di-debounce 500 ms; derivasi `phase7-report-workspace` di-useMemo + build file ekspor hanya saat ekspor + Map per baris; 3 query instruktur → 1.
- `d43e711` UX: toggle kata sandi login; listener realtime rating-cell tidak berlangganan ulang per ketikan; `redirect()` di luar try/catch; sidebar "Butuh bantuan?" bukan lagi mirip tombol.

Verifikasi: `npm run check` hijau, `npm run build` hijau; browser lokal (3100, DB DEV): publik, login (toggle), dashboard admin, 7 halaman internal, 404 id, alur Observasi sampai grid penilaian + "Realtime tersambung". **Belum dideploy ke PROD** — menunggu keputusan deploy sesi ini (lihat di bawah).

Yang sengaja TIDAK dikerjakan: migrasi shell dashboard ke `app/dashboard/layout.tsx`; pemisahan payload `snapshot_data` → DTO (temuan performa High #1) — keduanya butuh sesi khusus + regresi browser per peran; penyatuan pola `useActionState`; konsolidasi breakpoint; hapus `dashboard-results`; seragamkan lencana. Lihat `docs/FRONTEND_REFACTOR.md`.

**Deploy produksi (13 Nov 2026, dini hari) — selesai & terverifikasi:** `cp -a /home/ubuntu/imm-app /home/ubuntu/imm-app.bak-2026-11-13-0317` (rollback siap) → rsync (tanpa `.git`, `.env*`, `.next`) → file mati `observation-cell.tsx` dihapus di server → `npm ci --include=dev` → `npm run build` OK → `pm2 restart imm` (pid baru, online). Verifikasi: `/`, `/login`, `/dashboard` HTTP 200; header `X-Powered-By` hilang; meta `robots noindex, nofollow` tampil; smoke browser di prod (home, login, dashboard Bidang Kader, Laporan & Rapor, Analitik, Kerangka) — semua merender tanpa galat. Tidak ada perubahan DB; `wms_prod_backend`/nginx/port 80/443 tidak tersentuh. Rollback: `ssh -i ~/.ssh/imm_prod_43-173-33-195 ubuntu@43.173.33.195 'rm -rf /home/ubuntu/imm-app && cp -a /home/ubuntu/imm-app.bak-2026-11-13-0317 /home/ubuntu/imm-app' && npm ci && npm run build && pm2 restart imm`.

**Catatan deploy:** PROD memakai DB `crrqlwlfndhugcqcnkex`; jangan jalankan pengujian yang menulis ke PROD. Regression SQL tetap di DEV. Backup aplikasi di server berupa direktori utuh; belum ada backup DB (masih TODO lama).


## Fix Server Actions lewat port 8080 (13 November 2026, sore — hotfix produksi)

Pemilik melaporkan `/dashboard/kegiatan` tampil "Halaman gagal dimuat". Diagnosis lewat log produksi:

- Semua `GET /dashboard/kegiatan` → 200 (halaman tidak crash); yang 500 adalah **Server Action** (`POST /dashboard/kegiatan`, 13:59:09, 14:00:11, 14:02:01) → `error.tsx` tampil di browser.
- Penyebab: vhost nginx `imm-8080` mem-proxy `proxy_set_header Host $host` — nginx `$host` **tidak membawa port** → Next.js menerima `x-forwarded-host: 43.173.33.195` (default dari `Host`, lihat `base-server.js`), sementara browser mengirim `Origin: http://43.173.33.195:8080`. Next.js menganggap cross-origin → aksi dibatalkan (`Invalid Server Actions request`, digest `3085324822`). **Berdampak ke semua Server Action lewat 8080**, bukan hanya Kegiatan (`POST /dashboard/penilaian` juga 500 pada 14:04:34).
- Fix: satu baris `proxy_set_header X-Forwarded-Host $http_host;` di vhost `imm-8080` (backup `/etc/nginx/imm-8080.bak-2026-11-13-1430`), `nginx -t` + `systemctl reload nginx`. Tidak menyentuh vhost situs lain, tidak perlu rebuild.
- Verifikasi: GET `/login` & `/dashboard/kegiatan` via 8080 → 200; POST uji dengan action ID palsu → 400 di tahap validasi action (bukan di gerbang host; gerbang lolos). Belum diverifikasi dengan submit form asli dari browser (akan menjalankan action sungguhan di PROD).
- Catatan: dua error `Server Reference ID did not match the expected format. Received "x"` di `imm-error.log` (pra-existing) bukan penyebab; kemungkinan probe/request manual.
- Akar jangka panjang (sudah TODO lama): domain + TLS di port standar.

## 500 pada "Buat versi (draf)" di PROD (13 November 2026, sore) — BUKAN bug CSRF

Setelah upload fix `X-Forwarded-Host` terpasang, aksi di `/dashboard/penilaian` berjalan (POST kegiatan 200 pada 14:11:05 → kegiatan baru `48880b89-de78-4e72-a82b-e2bb89f74fbd`; POST penilaian 200 pada 14:13:15 & 14:14:46). Tetapi tombol **"Buat versi 1 (draf)"** gagal dengan 500 berulang (14:15:02, 14:15:09, 14:16:14, 14:16:30, 14:18:14) dan memicu error boundary `error.tsx` ("Halaman gagal dimuat").

- Bukan lagi `Invalid Server Actions request`; yang tampil di `imm-error.log`: `Error: Mapping materi belum lengkap sehingga rubrik draf tidak dapat dibuat.` (digest `4270062910`), asal `createRubricVersion` di `app/dashboard/penilaian/rubric-actions.ts:157`.
- Sebab (deterministik, aplikasi menolak secara sengaja): belum ada `rubric_versions` untuk (event, tahap, jenis, materi); tahap training; materi punya `competency_material_id`; tetapi link master di `competency_material_aspects` / `competency_material_indicators` kosong (atau tidak terbaca), sehingga draf dari data master tidak dapat dibuat. Throw terjadi **sebelum** ada INSERT — tidak ada data setengah jadi.
- UX defect terkait: `createRubricVersion` (dan form aksi lain yang "plain `<form action>`") melempar `Error` untuk kegagalan validasi bisnis yang **diharapkan**; rejection flight ditangkap error boundary terdekat → seluruh halaman tergantikan "Halaman gagal dimuat", bukan pesan inline yang ramah.
- Belum diketahui produk/materi mana yang dipilih pengguna (nama materi tidak tercermin di URL) dan isi pasti master mapping di PROD. Seed PROD sebelumnya menyalin rubrik versi + materi ("AIK" 7 indikator; "Materi umum" kosong) dan menampilkan Kerangka DAD (6 aspek, 27 indikator, 135 anchor), tetapi **belum diverifikasi** bahwa tabel link materi→aspek/indikator terisi di PROD.
- Opsi: (a) diagnosis read-only via SQL Editor Supabase PROD (perlu akses owner atau query yang dijalankan owner); (b) seed/copy mapping dari DEV ke PROD (tulis ke PROD — butuh izin eksplisit + backup); (c) perbaiki UX: aksi mengembalikan error bisnis secara inline/redirect, bukan throw; (d) kerjakan hanya penjelasan.


## Akar penyebab 500 "Buat versi (draf)" — embedded select gagal (13 November 2026, sore)

Diagnosis dengan token personal Supabase (read-only; project PROD `crrqlwlfndhugcqcnkex`, cross-check schema DEV):

- Event `48880b89` material `437e27d5` "Al-Islam Kemuhammadiyahan" → `competency_material_id` = master `KEISLAMAN` (`2c709293-…`, v1 trial). **Master mapping LENGKAP**: 2 aspect link (`REL`, `INT`), 4 indicator link (`REL-01`, `REL-04`, `INT-01`, `INT-02`). RLS: `admin_system` boleh SELECT; FK (aspects→aspects, indicators→indicator_aspects) ada; annisa = admin_system ✓.
- **Embed `competency_indicators(...)` dari `competency_material_indicators` mustahil dieksekusi PostgREST**: tidak ada FK langsung dari `competency_material_indicators` ke `competency_indicators`. FK yang ada: `(indicator_id, aspect_id, framework_version_id)` → `competency_indicator_aspects`. PostgREST balas error (PGRST200 "relationship not found") → `indicatorLinkError` truthy di `createRubricVersion` (`rubric-actions.ts`) → melempar "Mapping materi belum lengkap…" (pesan **menyesatkan**: mapping ada, querynya yang gagal) → flight 500 → `error.tsx` "Halaman gagal dimuat".
- Embed `competency_aspects(...)` di query aspek **valid** (FK langsung `aspect_id+framework_version_id` → `competency_aspects`).
- Schema DEV identik (dicek) — jalur "draf dari master" ini tidak pernah berhasil di mana pun; rubrik seed dibuat di luar jalur UI. Tidak ada write ke PROD sepanjang diagnosis.
- **Fix yang diusulkan (belum disetujui, belum dikerjakan):** ganti embedded select di `createRubricVersion` menjadi two-step fetch (ambil `indicator_id` dari `competency_material_indicators`, lalu `select … in (ids)` ke `competency_indicators`) — konsisten dengan pola `anchorVersions` yang sudah ada di fungsi yang sama. Build + deploy penuh setelahnya. Catatan: pesan error "Mapping belum lengkap" sebaiknya dibedakan (query error vs memang kosong). Follow-up terpisah: kegagalan validasi bisnis tidak seharusnya meruntuhkan halaman (error boundary), melainkan tampil inline.

## Fix buat draf rubrik dari master ter-deploy (13 November 2026, sore)

Persetujuan pemilik: Opsi A. Perubahan kode `0a823b4`: `createRubricVersion` (`app/dashboard/penilaian/rubric-actions.ts`) membaca indikator master dengan two-step fetch (`competency_material_indicators` → `.in("id", indicatorIds)` ke `competency_indicators`), menggantikan embedded select yang selalu gagal di PostgREST (lihat entri "Akar penyebab"). Jika query master gagal, kini dicatat ke log server (`console.error "createRubricVersion indicator master query"`) dan tetap menempuh jalur error yang sama. `npm run check` exit 0 (5 warning pra-existing di berkas lain; 0 error). Build penuh di server: backup `imm-app.bak-2026-11-13-1436-full` → rsync → `npm ci --include=dev` → `npm run build` OK → `pm2 restart imm` (pid 954697, restart ke-6) → smoke 200 (`/`, `/login`, `/dashboard`, `/dashboard/kegiatan`, `/dashboard/penilaian`) via 8080; `wms_prod_*` tidak tersentuh. **Belum diverifikasi di browser**: pemilik perlu menekan ulang "Buat versi 1 (draf)" sendiri (tombol akan membuat draf = tulis ke PROD); bila masih gagal, cek `imm-error.log` untuk baris `indicator master query`.

## Deploy penuh (13 November 2026, sore)

Pemilik meminta deploy penuh. Prod saat itu tanpa perubahan kode (hanya docs sejak deploy `f83bf7e`); tetap dijalankan sesuai prosedur `docs/DEPLOYMENT.md`: backup `/home/ubuntu/imm-app.bak-2026-11-13-1430-full` (765M) → rsync → `npm ci --include=dev` (376 paket, OK; 8 moderate vulnerabilities, belum ditindak) → `npm run build` OK → `pm2 restart imm` (pid 940896, restart ke-5) → smoke 200 untuk `/`, `/login`, `/daftar`, `/dashboard`, `/dashboard/kegiatan`, `/dashboard/peserta`, `/dashboard/kerangka` via 8080; header `X-Powered-By` tetap absen; `wms_prod_*` di Docker tidak tersentuh (semua healthy). Disk server tinggal ~15 GB (89%) — kandidat pembersihan backup lama, **belum dihapus**.

## Shell bersama untuk semua halaman (13 November 2026, pagi — otonom sesi kedua)

Instruksi pemilik: "terkait sidebar dan halaman menurut saya ini aneh, inspect" (kelanjutan refactor semalam). Diagnosis dikonfirmasi di browser: hanya `/dashboard` yang memakai app-shell; 17 sub-halaman polos tanpa navigasi (hanya "← Kembali ke dashboard"), item menu tanpa halaman adalah tombol mati, breadcrumb statis `Ruang kerja / {state}`.

Yang dikerjakan (commit `5d985aa`, lihat juga `docs/FRONTEND_REFACTOR.md`):

- `components/app-shell.tsx` + `app/dashboard/layout.tsx`: shell sidebar+topbar membungkus seluruh `/dashboard/*`; portal publik `/` memakai shell yang sama. Breadcrumb diturunkan dari `usePathname()`. Semua item menu adalah `<Link>` nyata; item tanpa halaman (Jadwal DAD, Profil Instruktur publik, Pengaturan Sistem) disembunyikan.
- Menu dead-end dihapus sesuai guard halaman: Bidang Kader kehilangan "Kegiatan DAD", "Peserta", "Observasi" (halaman menolak role-nya; nilai mentah memang bukan untuk Bidang Kader); Komisariat kehilangan "Analitik & Rekap" (khusus Admin Sistem/Bidang Kader).
- `role-dashboard.tsx` dipecah → `app-shell.tsx` / `home-hero.tsx` / `phase7-dashboard-home.tsx` / `simulated-panels.tsx` (`onNavigate` dihapus; tombol internal jadi `<Link>`).
- 15 back-link generik "← Kembali ke dashboard" dihapus; `.users-page` menyesuaikan shell; `/dashboard/profil` memakai `.login-page.embedded`.
- Verifikasi: `npm run check`, `npm run build` hijau; browser lokal (3100): publik, dashboard, 6 halaman, mobile 390px + drawer; PROD: backup `imm-app.bak-2026-11-13-0818` → rsync → file sisa `role-dashboard.tsx` di server dihapus → build OK → pm2 restart → smoke browser (publik + login QA Kader + `/dashboard/penilaian` render dalam shell; menu bidang_kader tanpa dead-end). Prod sehat; `wms_prod_backend` tidak tersentuh.
- Pelajaran: server deploy memakai rsync tanpa `--delete` — berkas yang dihapus dari repo tetap ada di server dan dapat menggagalkan build (stale TS error). Setelah setiap refactor yang menghapus berkas, cek `ls` di server atau hapus manual.

## Service-role key terpasang di PROD (13 November 2026, sore)

- Pemicu: pemilik mengirim screenshot `/dashboard/pengguna?akun=setup` — banner merah "Pembuatan akun sementara perlu SUPABASE_SERVICE_ROLE_KEY di konfigurasi server." (redirect dari `createTemporaryInstructor` saat `createAdminClient()` melempar karena env belum ada).
- Pemilik memberikan `service_role` key project PROD `crrqlwlfndhugcqcnkex` (disalin dari Supabase Dashboard → Settings → API). Key **tidak** ditulis ke repo/git/frontend; hanya ditambahkan ke `/home/ubuntu/imm-app/.env.production` di server lewat stdin (mode tetap 600, nilai tidak dicetak). **Key terekam di riwayat chat** — jangan dibagikan; rotate dari dashboard Supabase bila perlu, lalu perbarui file yang sama.
- `pm2 restart imm --update-env`; aplikasi online, log bersih (error lama `refresh_token_not_found` pra-existing, tidak terkait). Tidak ada perubahan DB/kode.
- Belum diuji end-to-end: tombol "Buat akun perbantuan" belum ditekan (akan membuat akun Instruktur nyata di PROD — butuh keputusan pemilik). Catatan: banner merah `?akun=setup` tampil murni dari query param URL — setelah perbaikan, mengunjungi URL itu tetap menampilkan banner; yang menentukan berhasil/gagal adalah hasil submit formulir.

## Fix Kerangka overflow (13 November 2026, pagi — follow-up sesi kedua)

Pemilik mengirim screenshot `/dashboard/kerangka` (prod): baris kartu aspek terpotong di tepi kanan (horizontal overflow). Diagnosis: `.competency-aspect-grid` memintakan **1527px** (min-content memaksa 6 kolom 1 baris) sementara kolom `.users-page` hanya **1100px**. Fix: `.competency-framework-page > * { min-width: 0; }` (commit `5a3464b`) — kartu aspek kini wrap 2 baris; `html.scrollWidth == clientWidth == 1920`. Build OK, pm2 restart, verifikasi prod (Kader QA, 1920px): grid 1058px, kartu "Kedisiplinan dan Tanggung Jawab" & "Komitmen dan Tindak Lanjut" tampil utuh di baris 2; tidak ada scroll horizontal. `.competency-matrix-scroll` memang sudah overflow:auto sejak awal.

## Sweep layout serupa (13 November 2026, pagi — follow-up Kerangka fix)

Permintaan pemilik: "sweep lagi untuk mencari masalah serupa" (overflow/grid-blowout ala Kerangka). Metode: ukur `document.documentElement.scrollWidth` vs `clientWidth` + scan seluruh elemen (`el.scrollWidth > el.clientWidth`, kecuali `overflow-x:auto/scroll/hidden`) di browser — 17 halaman × 5 peran × viewport 390/1280/1920 px; plus audit selector `minmax()` di `globals.css` dan semua `<table>` (semua punya wrapper scroll).

Hasil: satu-satunya temuan page-level sebelumnya (Kerangka) sudah diperbaiki di `5a3464b`. Sweep ini menemukan dua titik `.participant-edit-form` (di editor baris `/dashboard/peserta`) yang menyembul secara visual:

- `<input type="file">` punya min-width:auto → min-content ~256px memaksa label grid meluber 94px keluar track (`grid-template-columns: minmax(0,1fr)` + `input { min-width: 0 }` + anak form `min-width: 0`).
- `white-space: nowrap` diwariskan dari `.participant-table td` ke `small` catatan → override scoped `white-space: normal`.
- `participant-delete-form` tombol 110px menempel keluar form 49px → tombol diubah jadi "Hapus" (+aria-label), form `width: max-content`.

Verifikasi (lokal 3100 & PROD): peserta 0 overflow di 3 viewport; kerangka (41 details terbuka) 0 overflow di 3 viewport; halaman lain bersih; tabel peserta/laporan tetap di dalam wrapper overflow-x:auto sesuai desain. Commit `f83bf7e`; prod: backup `imm-app.bak-2026-11-13-0856` → rsync → build OK → pm2 restart → smoke 3 viewport (peserta/kader-kerangka) bersih.

Catatan desain peran: tidak ada regresi akses — sweep hanya membaca halaman sesuai izin role (observer/peserta/kader); tidak ada penulisan data.

## Insiden error massal saat demo (14 November 2026, pagi) — investigasi read-only

Lapor pemilik: banyak error hari ini ~jam 11 siang (WIB), kemarin malam nampak aman. Screenshot: banner "Data belum dapat dibaca" + "Kegiatan tidak ditemukan" di Observasi & `/dashboard/penilaian` (akun Annisa admin, 10:51/11:51 WIB).

**Tidak ada kerusakan permanen** — diverifikasi hari ini (14 Nov, ~15:00 WIB): database sehat (3 kegiatan, 46 peserta, 5 observer_assignments, 15 rubric_versions, 7 profil), data utuh; kunci API (legacy anon/service + sb_publishable/secret) **tidak diputar** sejak 10 Nov; kedua project Supabase ACTIVE_HEALTHY; login QA sintetik PROD + replay kueri persis halaman Observasi (termasuk embed rubrik lengkap) semuanya 200; koneksi VPS→Supabase ~16 ms connect / 65–90 ms total; halaman (GET) mayoritas 200.

**Gejala hari ini (log nginx `imm.access.log`, server UTC+8):**
- 00:29 (+0800): POST `/dashboard/penilaian` → 500 (189 B).
- 11:03:26 (+0800; = 10:03 WIB): POST `/dashboard/observasi` (eventId `48880b89-…`) → **502** "upstream sent too big header" (166 B).
- 12:00–12:09 (+0800; = 11:00–11:09 WIB): **1.345 request semuanya 200** — sistem sehat tepat jam 11 WIB.
- 12:42–12:44 (+0800; = 11:42–11:44 WIB, bertepatan chat WhatsApp 11.44): burst POST autosave Observasi → **500 bertubi** (×6, 252 B) dari beberapa laptop Windows (IP 114.10.145.85 / .148.85) dan Mac Safari (114.10.146.10: 12:43/12:44 500; 499 12:40).
- Error berselang dengan 200 setelahnya (13:17–13:21 200, 13:33 200, 13:42 500, 13:55 ×4 500, 15:56/16:10 200); 499 = klien menutup koneksi duluan. Total hari ini: 14 × 500, 1 × 502, 4 × 499, 13 × 400.
- 502 yang sama juga terjadi kemarin 23:04 (+0800) pada POST `/dashboard/penilaian`; 500 pada penilaian 00:29 hari ini → masalah sudah ada sejak kemarin malam, baru terasa saat demo.

**Akar penyebab:** sesi Supabase — access token berlaku **3600 detik**; setelah kedaluwarsa, SETIAP request perlu refresh token (single-use/rotasi). Autosave yang konkuren (per indikator/ketikan, plus tab ganda di laptop demo — screenshot menunjukkan dua tab Observasi) memicu **race refresh**: request yang menang me-rotasi refresh token; yang kalah mendapat `Invalid Refresh Token: Refresh Token Not Found` (8× di `imm-error.log`, terselang dengan 13× `Error: Akses ditolak.` dari `staffClient` di `app/dashboard/penilaian/internal.ts`). Client lalu mengirim kueri PostgREST dengan JWT kedaluwarsa/invalid → 401 → kueri error → banner "Data belum dapat dibaca"; `observer_assignments`/events yang 401 menghasilkan list kosong tanpa error → teks "Kegiatan tidak ditemukan atau Anda tidak ditugaskan padanya."; aksi server gagal → 500. Kueri GET tetap 200 karena halaman merender apa adanya (banner adalah hasil query error, bukan crash).

**Penyebab pendukung:**
1. `proxy_buffer_size` default nginx (vhost `imm-8080`) terlalu kecil untuk response Server Action yang membawa cookie sesi hasil refresh → "upstream sent too big header" (502). Terjadi 2× total (13 Nov 23:04, 14 Nov 11:03).
2. Insiden Supabase 13 Nov 03:35–06:40 WIB ("Database Connection Errors", semua region, Postgres) + "Elevated Error rates for All Supabase project APIs" 05:13 WIB — mungkin turut memperburuk stabilitas sesi; jam 11 WIB hari ini tidak ada di status page (sehat).
3. App kurang ramah kegagalan sesi: banner tidak menyebut penyebab (kueri mana/401), aksi server melempar Error polos → 500 tanpa fallback inline.
4. Autosave tidak di-debounce cukup (burst cepat).
5. Tab ganda pada satu akun menggandakan race.

**Belum terbukti/berarti:** bukan rotasi kunci, bukan penghapusan data, bukan RLS berubah, bukan disk penuh (60G bebas, pm2 online 21 jam, tidak ada restart 11:00), bukan error kode build terbaru (deploy 13 Nov sore sehat; `npm run check` hijau sebelumnya).

**Status:** diagnosis read-only; BELUM ada perbaikan yang diterapkan. Pemulihan sementara bagi pengguna: tutup tab ganda, login ulang (sesi fresh bekerja — diverifikasi). Usulan perbaikan (menunggu persetujuan pemilik): (a) perpanjang `exp` JWT di settings Supabase (mis. 8–12 jam untuk periode trial) → refresh jauh lebih jarang → race hampir hilang; (b) debounce autosave ~700 ms + serialisasi refresh/retry-once di `staffClient`; (c) nginx `proxy_buffer_size 32k; proxy_buffers 8 32k;` (hilangkan 502); (d) banner/500 inline yang menyebut "sesi kedaluwarsa — muat ulang/login ulang"; (e) rotasi PAT & service-role key (terekspos di output sesi ini & riwayat chat 13 Nov).

## Perbaikan insiden demo + deploy (14 November 2026, sore)

Konteks lengkap investigasi: lihat entri "Insiden error massal saat demo" di atas. Ringkasan eksekusi:

**A1 — JWT expiry tetap 3600 s** (keputusan pemilik; rekomendasi dokumen Supabase). Tidak ada perubahan.

**A2 — RS256 DIBATALKAN: signing key ES256 `in_use` sudah aktif sejak project dibuat (10 Nov 2026; HS256 = `previously_used`)**. Diverifikasi via Management API (`GET /config/auth/signing-keys`), login QA PROD (header token: `alg=ES256, kid=d4af74c2-…`), dan JWKS (`/.well-known/jwks.json` terbit). `getClaims()` sudah terverifikasi **lokal** (WebCrypto + JWKS edge-cache) — tidak ada network call per request seperti yang diasumsikan di investigasi awal. Membuat key baru hanya menambah perubahan tanpa manfaat — tidak dilakukan.

**A3 — nginx `imm-8080`**: `proxy_buffer_size` 16k→**32k**, `proxy_buffers 8 16k`→**8 32k**, `proxy_busy_buffers_size` 32k→**64k** (backup `/etc/nginx/imm-8080.bak-2026-11-14-1701`). `nginx -t` OK + reload. (Mencatat: buffer 16k sudah ada di vhost tapi 502 tetap terjadi 2× — penyebab persis besarnya header tidak bisa diukur dari luar; jika 502 berulang, langkah berikutnya adalah mengukur ukuran cookie sesi atau menaikkan buffer lagi.)

**B1 — `app/dashboard/penilaian/internal.ts` (`staffClient`)**: kueri profil kini `retry 1×` (300 ms) saat error; error kueri (±bukan "tidak berhak") melempar `Layanan data sedang bermasalah. Muat ulang halaman; bila masih gagal, keluar lalu login ulang.` + `console.error` detail; `"Akses ditolak."` hanya jika profil memang tidak berhak/tidak ada. Semua Server Action nilai/catatan (`assessment-actions.ts`) lewat sini.

**B2 — banner "Data belum dapat dibaca" disatukan ke komponen bersama `components/data-unavailable.tsx`** (`<DataUnavailable />`, `role="alert"`): teks kini "…Sesi atau layanan mungkin bermasalah — muat ulang halaman; bila masih gagal, keluar lalu login ulang. Hubungi Admin sistem bila masalah berulang." 21 kemunculan di 17 berkas diganti; teks "muat ulang halaman" adalah link reload (`href=""`). `proxy.ts` sengaja tidak diubah.

**Verifikasi**
- `npm run check` exit 0 (typecheck OK, lint 0 error/5 warning pra-ada — termasuk `analitik`/`eventError` yang tidak disentuh), format OK, tes **12/12**. Build lokal OK.
- **Uji sesi kedaluwarsa di DEV** (`jwt_exp` DEV → 60 s sementara, lalu **dikembalikan ke 3600**, terverifikasi via GET config): dev server lokal, login QA `qa-auto-observer-a`, buka Observasi (Kognitif PK IMM FEB & Screening Interview), token sudah kedaluwarsa → klik skor Screening Peserta 02 → **"Tersimpan · 16.11.11"**; halaman sebelum/sesudah tanpa banner/error boundary. Sel dikembalikan ke "Belum dinilai". TIDAK ADA perubahan data permanen di DEV.
- **PROD deploy**: backup `/home/ubuntu/imm-app.bak-2026-11-14-1705-full` → rsync → `npm ci --include=dev` → `npm run build` OK → `pm2 restart imm` (restart #9, pid 1903175). Smoke 8080: `/`, `/login`, `/dashboard`, `/dashboard/observasi`, `/dashboard/penilaian` → **200**; POST dengan action ID palsu → 400 (gerbang validasi, bukan 502). Build memuat `muat ulang halaman` (kode baru live). Tidak ada error baru di `imm-error.log`/`imm.error.log` setelah restart.
- **Kecelakaan deploy yang harus diperhatikan**: rsync deploy pertama memakai `--delete-excluded` (menyimpang dari prosedur) → **menghapus `.env.production` (+`.env.example`, `HANDOVER.md.bak-2026-11-13-1430`) di server**. Semua **dipulihkan dari backup** (`.env.production` sha256 cocok persis, mode 600 utuh); `node_modules`/`.next` terhapus juga tapi itu memang di-rebuild. Pelajaran: **JANGAN PERNAH pakai `--delete`/`--delete-excluded` pada deploy rsync PROD**; ikuti prosedur `docs/DEPLOYMENT.md` (tanpa delete). Baru setelah build di-verify, pm2 restart.

**Sisa risiko / tindak lanjut pemilik**
- Akar-detail mengapa sebagian kueri gagal saat burst 11:42 (sejauh ini: race refresh token + kemungkinan degradasi mikro Supabase) tidak bisa dibuktikan dari luar secara definitif; kedua jalur sudah ditangani (B1/B2 + R4 fix). Pantau 24 jam: `grep -E " (500|502) " /var/log/nginx/imm.access.log`.
- Setelah demo/ujian berikutnya, cek `auth.refresh_tokens` yang `revoked` (reuse detection) — bila masih sering, evaluasi SOP satu-tab-per-akun.
- **Rotasi PAT + service-role key** (keduanya terekspos di output sesi ini & riwayat chat 13 Nov).
- 502 tidak dijamin hilang bila header sesi jauh lebih besar dari 32k — jika terulang, naikkan buffer / ukur cookie.
- SOP pemakaian: satu tab per akun; bila banner muncul → tombol "muat ulang halaman"; bila masih gagal → keluar & login ulang.

## Sapuan & perbaikan lanjutan (14 November 2026, sore/malam)

**Tinjauan pasca-insiden (read-only):** DB 17 MB (jauh di bawah batas 500 MB paket gratis); 53 tabel public **semuanya RLS-aktif** (126 policy); 4 bucket storage **semuanya privat** + policy ada; grants anon SELECT di 2 tabel moderasi (`assessment_moderation_revisions`, `collective_evaluation_revisions`) — RLS menahan (`set role anon` → 0 baris; dua tabel kosong) → tidak bocor, tapi grant tetap sebaiknya dicabut (belum disetujui, menunggu pemilik); `disable_signup: false` di Auth PROD (siapa pun bisa mendaftar akun tanpa role — menunggu keputusan pemilik, juga A1 usulan yang belum dikerjakan).

**Serangan sampah hari ini:** 4 probe (`/etc/passwd`, `/wp-*`, `.env`) — semuanya 400/404; `wms_prod_frontend/backend/postgres` healthy; disk 19% (setelah pembersihan); logrotate nginx harian ×14; tidak ada error 5xx baru di log setelah deploy sore (409 = stale action ID tab lama setelah deploy, sembuh setelah refresh — 1 laptop Safari, 36× 409 jam 17:15, **bukan** bug kode).

**Selesai dikerjakan (persetujuan pemilik):**
- A4 — symlink duplikat `sites-enabled/imm-8080.bak-2026-11-14` (→ `sites-available/imm-8080`, memicu warning `conflicting server name "_" ignored`) dihapus; `nginx -t` bersih; reload; 8080 tetap 200.
- A3 — 4 backup aplikasi tertua di server dihapus (`imm-app.bak-2026-11-13-0317/0818/0856/1430-full`, ~3 GB); tersisa `imm-app.bak-2026-11-13-1436-full` dan `imm-app.bak-2026-11-14-1705-full`. `.env.production` aman (dipulihkan saat insiden rsync — sha256 cocok).
- Backup database **harian 03:15** dipasang: `/etc/cron.d/imm-db-backup` (user `ubuntu`) → `/home/ubuntu/imm-db-backup.py` → `/home/ubuntu/imm-db-backups/imm-prod-YYYY-MM-DD/` (retensi 14 hari). Script dump JSON via PostgREST dengan service key di `.env.production` (dibaca saat runtime, tidak disalin), 53 tabel publik; **schema `auth` tidak termasuk** (akun 7 orang re-create via dashboard/pengguna). Run pertama sukses: 53/53 tabel, 2.374 baris, 0 error.
- Salinan lengkap (termasuk **auth.users + auth.identities**, berisi hash kata sandi — rahasia) ada di komputer workstation: `~/Documents/backup-prod-2026-11-14/` (57 berkas, 1.3 MB, sha256 cocok; lihat `README-BACKUP.md` untuk prosedur restore). File ini **di luar repo**; jangan di-commit/dibagikan.

**Belum dikerjakan / menunggu pemilik:** A1 (`disable_signup=true`), A5 (revoke grant anon di 2 tabel moderasi), A7 (rotasi PAT + service-role key), A8 (8 moderate npm audit), A9 (AUTH-005: sesi kedaluwarsa → "Profil belum tersedia", bukan redirect login), domain+TLS (HTTP polos + IP terbuka), backup `auth.*` harian (saat ini tidak; cukup re-create akun), monitoring/alert 5xx.

## Hotfix: Disk IO budget Supabase habis karena prefetch RSC (14 Nov 2026, malam, DEPLOYED)

Gejala berulang sepanjang hari (termasuk screenshot Salma 20:11 — banner instruksi tetap tampil, kueri gagal). Email Supabase 17:30: **"Your Supabase project production imm is running out of Disk IO Budget"**.

**Akar penyebab:** 60.041 dari 65.851 request hari ini (91%) adalah `?_rsc=` — prefetch otomatis Next.js untuk **setiap tautan sidebar di setiap halaman** (~6.000 per rute per hari: kegiatan 6.264, peserta 6.237, kerangka 6.217, seleksi-komisariat 6.130, profil-instruktur 5.982, profil 5.825, observasi 14.111). Tiap prefetch = render server penuh = 3–10 kueri ke Nano instance → IO budget habis → instance intermiten unresponsive → banner/error di semua halaman.

**Fix terdeploy (21:15):** `prefetch={false}` ditambahkan pada **semua 51 `<Link>`** (23 berkas) — Next.js tidak lagi memuat halaman di belakang layar; data hanya dimuat saat diklik. Verifikasi: `npm run check` exit 0 (12/12 tes, lint 0 error/5 warning pra-ada), build lokal hijau, backup `imm-app.bak-2026-11-14-2115-full`, deploy tanpa `--delete`, smoke 8080 200 semua, pm2 restart #10 (pid 2056839). 6× 502 pada 21:18 adalah blip restart (`connect() failed`), bukan regresi; error "too big header" tidak terulang sejak A3 (buffer 32k). **Pengguna harus refresh halaman** agar mendapat bundle JS baru (halaman lama masih mem-prefetch sendiri).

**Belum dikerjakan:** upgrade Compute add-on Supabase (Nano→Micro/Small, berbayar — keputusan pemilik) sebagai pengaman hari demo; revoke anon grant 2 tabel moderasi (A5); `disable_signup=true` (A1); rotasi PAT + service-role key (A7); `AUTH-005` ("Profil belum tersedia"); domain+TLS; monitoring 5xx.

## Hotfix P1+P2: hilangkan re-render halaman per simpan (14 Nov 2026, 21:30, DEPLOYED)

Setelah investigasi mendalam (3 subagent + audit DB/logs):

**Akar masalah "kenapa masalah terjadi":** instance free Nano (250 IOPS baseline) dibombardir 60.041 dari 68.223 request (91%) berupa prefetch RSC Next.js (diperbaiki sebelumnya) PLUS setiap autosave (debounce 700 ms per sel × observer yang mengetik) memicu `router.refresh()` → render penuh `/dashboard/observasi` (12 query + ±3 rondetp Auth + JSONB `score_descriptors` semua versi aktif + revisions embed) oleh pengirim DAN oleh semua observer lain yang membuka rubrik yang sama (realtime broadcast → `router.refresh()` di semua klien). ~500–760 ribu query/hari → Disk IO budget habis → instance unresponsive → banner/error acak (termasuk screenshot Salma 20:11).

**P1 — hapus `router.refresh()` per autosave:** `assessment-rating-cell.tsx` (score & evidence) dan `observer-notes.tsx` (catatan) — state lokal sudah di-update dari return value action (`setSaved`/`setRevision`); setiap sel juga sudah mendengarkan `assessment-realtime-change` untuk perubahan lokal & remote. Tidak ada ketergantungan UI lain pada re-render per simpan (status Submit/Reopen tetap direfresh via `SubmissionControls`).

**P2 — realtime:** listener `observations` tanpa filter (tidak dipakai siapa pun) **dihapus**; `assessment_ratings` remote kini hanya `emit()` ke sel (tidak memicu re-render klien mana pun); `assessment_submissions` tetap memicu `router.refresh()` debounce **1000 ms** (jarang terjadi, diperlukan agar semua klien melihat status submit/reopen). `assessment-realtime.tsx` mengekspos status tetap sama.

**Endpoint UI yang ditinggalkan:** "Pratinjau penilaian Anda" (agregat di atas sel) sekarang mengikuti realtime (dibuang dari re-render per action; sel membaca ulang lokal) — tetap akurat karena setiap simpan mem-broadcast ke semua klien.

**Verifikasi:** `npm run check` exit 0 (12/12 tes; lint 0 error/5 warning pra-ada), build lokal hijau; backup `imm-app.bak-2026-11-14-2130-full`; `.env.production` sha256 cocok setelah rsync; deploy restart #11 (pid 2071112); smoke 8080 200 semua. Commit a658af2 → push. **Pengguna WAJIB refresh (F5/Ctrl+F5)** agar bundle baru berlaku; sesi lama masih menjalankan JS lama (reload menyelesaikan).

**Sisa pekerjaan (prioritas berikutnya, belum dikerjakan):** P3 (React `cache()` getClaims+profiles; embed score_descriptors hanya versi terpilih; revisions `limit 8`; staff home pakai RPC agregat, bukan `snapshot_data` semua peserta), P4 (standardisasi `revalidatePath`; hilangkan `revalidatePath("/dashboard")` di aksi kecil), index FK terpilih (hygiene, bukan akar masalah), monitoring 5xx harian, upgrade instance Supabase (Pro ~Rp 410 rb/bln) bila hari demo tetap berat, `AUTH-005`, domain+TLS, A1/A5/A7/A8.

## MIGRASI KE SELF-HOSTED SUPABASE (Jalur B) — SELESAI & TERVERIFIKASI (14 Nov 2026, malam)

**Arsitektur baru (PROD, 43.173.33.195):**
- Stack di `/home/ubuntu/supabase/` (docker-compose resmi Supabase, image fixed): `db` (supabase/postgres 17.6.1.136), `auth` (gotrue v2.197.0), `rest` (postgrest v14.18), `realtime` (v2.148.3), `storage` (v1.89.12), `imgproxy`, `meta`, `studio`, `api-gw` (Envoy v1.39.6), `pooler` (supavisor), edge-functions **dicabut** (tidak dipakai).
- Semua port terikat ke `127.0.0.1` (api-gw 8180, studio 8181 internal, pooler 5433/5434) KECUALI **8081** publik (nginx → 127.0.0.1:8180) supaya browser bisa Realtime & login; ufw mengizinkan 8081/tcp.
- `.env` self-hosted (`/home/ubuntu/supabase/.env`, mode 600): secret saya generate (JWT_SECRET HS256, Postgres password, dst). API key lama cloud TIDAK dipakai lagi.
- Aplikasi `/home/ubuntu/imm-app/.env.production` kini menunjuk ke `http://43.173.33.195:8081` (url app tetap 8080; hanya url Supabase + anon/service key yang berubah). SEBELUM swap: backup `.env.production.pre-selfhost-2026-11-14` (rollback = restore + rebuild + pm2 restart).
- `next.config` TIDAK berubah; kode aplikasi TIDAK diubah sama sekali (Jalur B = nol rewrite).

**Migrasi data:** 39/39 migrasi dari repo terpasang (53 tabel); 2.374 baris dari backup 17:29/14 Nov terimport (`import.sql` dari dump Management API; pola: skip `users/identities` (auth schema), skip kolom generated (`observer_notes.scope_id`, `auth.users.confirmed_at`, `identities.email`), identity `ALWAYS`→`BY DEFAULT` + setval). `auth.users`+`auth.identities` (7 akun, hash password utuh) terimport interseksi kolom cloud∩lokal.

**Verifikasi:** daftar tabel 53; ratings 1020; peserta 51; akun 7/7; login QA (qa-prod-observer-a) OK via jalur internal; PostgREST RLS membalas profil dengan benar; smoke 8080 semua 200; **browser login QA Kader menampilkan data PROD (3 kegiatan / 51 peserta / 9 rubrik / 6 penilai / 51 provisional)** — data benar-benar dibaca dari database lokal.

**Operasional:**
- App PROD sekarang 100% mandiri — tidak tergantung cloud Supabase (cloud tetap ada, tidak disentuh; bisa dihapus/di-*pause* nanti jika diinginkan).
- Backup harian 03:15 (`/etc/cron.d/imm-db-backup`) kini otomatis menembak instance lokal (baca URL dari `.env.production`). Retensi 14 hari di `/home/ubuntu/imm-db-backups/`.
- Restart/rebuild prosedur biasa (docs/DEPLOYMENT.md). Tidak ada migrasi cloud yang perlu dijalankan ulang.
- Peringatan: 8081 publik adalah permukaan API (PostgREST/Auth) — sama sifatnya dengan Supabase cloud yang dulu publik; diterima untuk trial.
- **Pemakai/panitia harus refresh (F5/Ctrl+F5)** — bundle JS baru memuat URL+key baru; sesi lama bisa gagal sampai refresh.
- Jika ingin menghapus cloud project: tunggu beberapa hari dan HANYA setelah diverifikasi tidak ada tim lain yang memakainya; atau cukup biarkan (tidak ditagih).

## Fix: redirect logout (dan auth callback) ke http://localhost:3000 (14 Nov 2026, 22:35, DEPLOYED)

Gejala: klik "Keluar" mengarah ke `http://localhost:3000/`. Akar masalah: Next.js `next start` selalu menghasilkan `request.url`/`request.nextUrl` sebagai `http://localhost:3000/...` dan **mengabaikan header Host/X-Forwarded-Host**; semua redirect absolut dari route handler yang memakai `request.url` rusak (`/auth/signout` dan `/auth/callback` — callback konfirmasi email juga terkena).

Fix: `lib/request-base-url.ts` — susun base URL dari header `x-forwarded-host` → `host` → `x-forwarded-proto` (nginx sudah mengirim `$http_host` + `$scheme`); dipakai di `app/auth/signout/route.ts` dan `app/auth/callback/route.ts`. Verifikasi: `POST /auth/signout` via nginx → `location: http://43.173.33.195:8080/`; browser login QA Kader → klik Keluar → URL = `http://43.173.33.195:8080/` + halaman publik tampil. Deploy: backup `imm-app.bak-2026-11-14-2235-full` → rsync (tanpa --delete) → npm ci → build → pm2 restart #13. Catatan: akses langsung 127.0.0.1:3000 memberi location `http://127.0.0.1:3000/` — benar, port itu tidak dibuka publik.

## Insiden: data hilang 83→50 (input Salma) — AWAS: cutover dengan dump basi (14 Nov 2026, 23:00, DIPULIHKAN)

Gejala: pengguna (Salma) melapor jumlah input nilai berkurang (“83 → 50”). Penyebab: migrasi ke self-hosted di-restore dari dump 17:29, sementara app baru dipakai sampai cutover ~22:16 — **semua input antara 17:29 → 22:16 hanya ada di cloud, tidak terimpor ke lokal** (~1.288 rating, 111 submission, +2 peserta, dst).

Pemulihan (merge aman "cloud lebih baru menang" ke DB lokal):
1. Dump fresh cloud via Management API → `/home/ubuntu/cloud-dump-2300/` (53 tabel, 4.048 baris).
2. `/home/ubuntu/merge-cloud.py` — per tabel: baris yang tidak ada lokal INSERT; baris ada di keduanya hanya bila `updated_at|changed_at|created_at` versi cloud lebih baru (baris lokal yang lebih baru, mis. input setelah cutover, TIDAK disentuh). Master/seed statis (framework/rubrik/kompetensi) **sengaja di-skip** (id berbeda antara cloud & lokal; isinya sama). ON CONFLICT tanpa target utk toleransi unique constraint lain.
3. Apply via psql ON_ERROR_STOP=1 dalam satu transaksi; `setval` identity columns diulang.

Hasil verifikasi (psql): ratings 1020 → **2308**, submissions 83 → **201**, rating_revisions 417 → **654**, submission_revisions 84 → **218**, participants 51 → **53**, dev_recommendations 12, report_publications 1, collective_evaluations (finalized) restored. Browser: halaman Observasi memuat "DAD PK IMM FEB 2026" tanpa banner error.

**Pelajaran untuk cutover/backup antar lingkungan:** JANGAN restore dari dump yang diambil jauh sebelum cutover. Dump tepat sebelum/menempel pada cutover; atau merge dump segar pasca-cutover seperti tadi. Saat ini cloud asli tetap ada (tidak disentuh) sebagai cadangan.

## Audit pasca-migrasi: rekonsiliasi penuh lokal vs dump cloud (14 Nov 2026, 23:40)

Tabel-per-tabel (53 tabel) dibandingkan antara dump lokal terbaru vs dump cloud 23:00. Temuan & tindakan:

1. **Duplikat master/seed lokal** (kerangka kompetensi & rubrik: lokal 2 rantai seed+impor, 54 vs 27 indikator dll.) — id berbeda, isi sama. Bukan kehilangan data; kosmetik. Dibiarkan supaya demo tetap jalan; pembersihan bisa sesi terpisah.
2. **Framework cloud `b29a2df2…` tidak ada di lokal** → 1 baris `competency_framework_versions` yatim → **diperbaiki**: di-repoint ke framework lokal `fa1c3e32…` (isi identik), `version=2`; `versions_orphan=0`.
3. **Komisariat `a3200000-…0003` tertimpa seed lokal** (`Komisariat Simulasi 03` vs cloud `PK IMM UPI`; 2 peserta terdampak) → **diperbaiki**: `PK IMM UPI` (sesuai cloud).
4. **Instructor assignment & commissariats** perbedaan timestamp saja (seed time vs cloud) — konten identik.
5. **`competency_indicator_rubrics`** 27 lokal vs 27 cloud, id berbeda, isi sama — kosmetik.
6. **Semua tabel data pengguna**: `cld-only = 0` (tidak ada satu pun baris cloud yang hilang di lokal setelah merge+fix). `loc-only` = input panitia pasca-cutover — baik, dan sekarang terus bertambah (ratings 2259+).
7. **Verdict**: tidak ada lagi data pengguna yang hilang; integritas FK terverifikasi (0 yatim).

**Catatan untuk drift berikutnya:** aplikasi sekarang hanya membaca/menulis database lokal. Risiko tersisa: (a) cloud masih terbuka untuk siapa pun dengan key lama (sudah tercetak di chat) — disarankan di-pause/rotate; (b) tab lama browser panitia yang belum Ctrl+F5 masih menunjuk cloud; (c) backup harian 03:15 menembak database lokal — sudah benar.

## Pause project cloud PROD (14 Nov 2026, 23:55)

`POST /v1/projects/crrqlwlfndhugcqcnkex/pause` — disetujui pemilik. Status akhir `INACTIVE`. Sekarang:
- API cloud tidak lagi melayani (semua request akan ditolak / tidak terjangkau).
- Tidak ada yang bisa menulis/membaca cloud → drift lokal↔cloud mustahil lagi; backup lokal harian 03:15 tetap berjalan (menembak database self-hosted).
- Cloud tetap ada sebagai cadangan beku; bisa di-restore kapan pun via `restore-a-project` (biaya: tidak ada; paket free).
- Aplikasi PROD tidak terpengaruh (semua sudah menunjuk ke instance self-hosted).

## Diagnosis: rekap indikator kosong di `/dashboard/evaluasi` (23 Nov 2026, read-only)

Gejala: untuk event `48880b89…` (DAD PK IMM FEB 2026), peserta `45238a81…` (Aliyya Maulida Fajrin) menampilkan tabel "Rekap indikator per cakupan" kosong, baik saat login sebagai Instruktur MoT maupun Bidang Kader. Peserta `0e7b748b…` (Albian) pada event yang sama menampilkan 15 baris normal.

Akar penyebab: **bukan role/RLS, melainkan batas baris PostgREST self-hosted.** RPC `get_event_assessment_summary(event)` mengembalikan **3069 baris** (33 peserta × 93 baris). Container `supabase-rest` berjalan dengan `PGRST_DB_MAX_ROWS=1000` (default compose; tidak di-set di `/home/ubuntu/supabase/.env`), sehingga `supabase.rpc(...)` di halaman hanya menerima 1000 baris pertama. Data diverifikasi dengan token sesi browser asli: `total=1000`, `mine=0` untuk Aliyya. Posisi baris Aliyya = 1117–1209; Albian = 187–279. Peserta dari `Elvando Hadi` (baris 1024) ke bawah (22 dari 33 peserta) tidak mendapat rekap sama sekali; `Zibran Achmad Fauzan` (931–1023) hanya dapat 70 dari 93 baris (data sebagian).

Role observer **tidak dapat** membuka `/dashboard/evaluasi` (halaman redirect ke `/dashboard`); nilai yang mereka lihat berasal dari halaman Observasi yang membaca `assessment_ratings` langsung per submission miliknya, jadi tidak terkena batas ini. Data nilai Aliyya sendiri ada dan lengkap di DB (7 submission, 6 submitted + 1 draft, 15 skor submitted per versi).

Dampak lain: aksi di `app/dashboard/evaluasi/actions.ts` (draf rekomendasi otomatis, finalisasi) memakai RPC yang sama, sehingga peserta setelah baris ke-1000 berisiko salah agregasi saat difinalisasi.

**Belum diperbaiki** (butuh persetujuan pemilik; perubahan menyentuh PROD):
- Cepat: set `PGRST_DB_MAX_ROWS` (mis. 100000 atau -1) di `/home/ubuntu/supabase/.env`, recreate container `rest`, verifikasi ulang halaman.
- Robust: ubah RPC menjadi menerima `target_participant_id` opsional dan filter di SQL, lalu perbarui 3 pemanggil di `app/dashboard/evaluasi/` — menghilangkan transfer 3069 baris per halaman sekaligus.

## Dokumentasi visual untuk stakeholder (23 Nov 2026)

- Folder baru: `docs/diagrams/`. Isi: 7 berkas `.drawio` (sumber editable), 7 berkas `.png` (hasil render), `index.html` (galeri satu halaman), `PANDUAN-DIAGRAM.md` (penjelasan singkat + glosarium), dan `render.sh` (cara membuat ulang PNG).
- Topik diagram: arsitektur sistem; peran & batas akses; alur pengajuan/seleksi; alur penilaian sampai rapor; aturan perhitungan skor; model data; peta menu per peran.
- Sumber isi: `BLUEPRINT.md`, `HANDOVER.md`, `IMPLEMENTATION_PLAN.md`, kode `app/`/`lib/`/`components/`, dan 39 migrasi di `supabase/migrations/`. Tidak ada kode aplikasi yang diubah.
- Cara render: `bash docs/diagrams/render.sh` (butuh `google-chrome`, `python3`, internet ke viewer.diagrams.net). Viewer menolak teks bertanda `%`, sehingga di `.drawio` ditulis `&#37;`.
- Pemeriksaan: seluruh XML valid; 7 PNG dirender dan diperiksa visual; galeri `index.html` dirender di headless Chrome tanpa gambar rusak.

## Fix blocker rekap evaluasi: PGRST_DB_MAX_ROWS (23 Nov 2026, PROD, DEPLOYED)

- Sesuai diagnosis read-only di atas: `PGRST_DB_MAX_ROWS=1000` memotong RPC `get_event_assessment_summary` yang menghasilkan 3069 baris, sehingga 22 dari 33 peserta tidak mendapat rekap.
- Perubahan: `/home/ubuntu/supabase/.env` baris `PGRST_DB_MAX_ROWS` diubah 1000 → **100000**. Backup dibuat lebih dulu: `.env.bak-20261123-202146`. Container `supabase-rest` dibuat ulang dengan `docker compose up -d --force-recreate --no-deps rest` (container lain tidak disentuh), health `healthy`, env container terbaca `PGRST_DB_MAX_ROWS=100000`.
- Verifikasi memakai akun QA Kader produksi (kredensial tidak dicetak): RPC mengembalikan **3069 baris** dan **33 peserta unik**; peserta yang sebelumnya hilang (Aliyya, duluan di baris 1117) kini mendapat **93 baris, 77 dengan skor**.
- Smoke 8080: `/`, `/login`, `/daftar`, `/dashboard` → 200. Tidak ada perubahan kode aplikasi, migrasi, atau data.
- Catatan lanjutan: perbaikan ini hanya membuka rekap. Data masih mandek di tahap berikutnya: 45 dari 48 peserta belum punya evaluasi kolektif, 2 evaluasi yang dibuat 23 Nov masih kosong narasinya, dan hanya 1 rapor yang diterbitkan.

## Keputusan koreksi alur (23 Nov 2026)

- Pemilik memutuskan delapan poin dari catatan koreksi teman. Rincian, alasan, dan dampak pada BLUEPRINT ada di `docs/KEPUTUSAN-KOREKSI-ALUR.md`.
- Ringkas: tampilan penilai tersinkron tetapi nilai tetap independen; yang menyetujui dan finalisasi adalah Admin plus MoT, Vice MoT, Master Observer, Vice Observer; satu rekomendasi per peserta per jenis penilaian; tombol satu klik setuju → finalisasi → terbit → unduh PDF per peserta; satu tombol finalisasi semua materi dengan snapshot tetap per jenis; rapor web dirapikan tetapi PDF tidak diubah; cara input nilai tidak diubah.
- **Riwayat (23 Nov, sebelum implementasi):** belum ada kode aplikasi yang diubah untuk koreksi ini. Entri "Tahap 1–7" di bawah mencatat kode yang kemudian diubah; batas DEV/PROD-nya ada di ringkasan status di atas.
- Tahap 0 selesai (lihat dokumen keputusan). Tahap 1 selesai: daftar empat subrole koordinator konsisten di `lib/phase7-home.ts`, `lib/instructor-roles.ts`, fungsi `is_assessment_moderator` di migrasi `20261112170000`, serta halaman Evaluasi dan Laporan. Tidak perlu perubahan kode. `npm run check` exit 0 (0 error, 5 warning lama, tes 12/12). Satu catatan UX: menu Evaluasi dan Laporan tampil untuk semua Instruktur, tetapi halaman mengarahkan IoT/Vice IoT ke dashboard. Ini bukan masalah keamanan.
- **Tahap 2 selesai (23 Nov 2026).** Berubah: `app/dashboard/observasi/assessment-rating-cell.tsx`, `app/dashboard/observasi/page.tsx`, `app/globals.css`. Panel "Penilaian observer lain" kini tampil bila ada rating rekan, memperbarui nilai dan status Draft/Submitted dari event Realtime tanpa `router.refresh()` per autosave. Nilai tetap independen; RLS, constraint, autosave 700 ms, dan konflik tidak diubah. Verifikasi: `npm run check` exit 0, format bersih, tes 12/12; `npm run build` lolos setelah diulang sekali (perintah pertama berhenti karena pemeriksaan keamanan Next.js). **Belum diuji di browser dua akun** karena server dev tidak berjalan dan proyek Supabase DEV tidak terjangkau dari sesi ini.
- **Upgrade Next.js selesai (23 Nov 2026).** 16.4.3 → 16.4.6, `eslint-config-next` diselaraskan, `experimental.agentUpgrade: "security"` ditambahkan. Commit `64fa100` (hanya package.json, package-lock.json, next.config.ts). Tidak ada branch/PR duplikat. `npm run check` dan `npm run build` lolos. Sisa 7 kerentanan moderat dari `npm audit` belum ditindak.
- **Tahap 3 selesai (23 Nov 2026).** Berubah: `lib/phase6-recommendations.ts`, `tests/phase6-recommendations.test.ts`, `app/dashboard/evaluasi/actions.ts`, `app/dashboard/evaluasi/page.tsx`. Rekomendasi otomatis kini satu teks per evaluasi, menyebut semua indikator di bawah 3/5 tanpa angka, dengan saran umum per aspek. Input manual dihapus; koordinator menyunting draf lalu menyetujui. Migrasi baru `20261123130000_dad_single_recommendation_per_evaluation_v1.sql` menambah `is_active` dan indeks unik parsial tanpa menghapus baris lama; penguji `supabase/tests/dad_single_recommendation.sql`. Verifikasi: `npm run check` exit 0, tes 12/12. **Riwayat (23 Nov):** migrasi `20261123130000` belum dijalankan. Migrasi itu kemudian dipasang di PROD pada deploy 24 Nov pagi (commit `0448100`); migrasi branch yang lebih baru tetap hanya di DEV. Lihat ringkasan status di atas.
- **Tahap 4 selesai (24 Nov 2026).** Berubah: `app/dashboard/evaluasi/actions.ts`, `app/dashboard/evaluasi/page.tsx`, `app/dashboard/laporan/page.tsx`, `components/phase7-report-workspace.tsx`. Logika finalisasi diekstrak ke `runFinalize` agar dua tombol memakai gate yang sama. Tombol baru "Setujui, finalisasi, terbitkan, dan unduh rapor" menyetujui rekomendasi aktif, memfinalisasi, memanggil `publish_assessment_report`, lalu mengarahkan ke halaman laporan dengan penanda `published=1`; komponen laporan mengunduh satu PDF sekali lewat `exportIndividual` sehingga audit `individual_pdf` tetap tercatat. Tombol finalisasi lama tetap ada. Verifikasi: `npm run check` exit 0, tes 12/12, `npm run build` exit 0. **Riwayat (24 Nov, sebelum uji browser):** belum diuji browser dan masih bergantung pada migrasi Tahap 3. Uji browser DEV kemudian LULUS (entri "Hasil uji browser dengan agent-browser" di bawah).
- **Tahap 5 selesai (24 Nov 2026).** Berubah: `app/dashboard/evaluasi/actions.ts`, `app/dashboard/evaluasi/page.tsx`. `saveCollectiveEvaluation` kini menyimpan `graduation_decision` dan `decision_rationale` per evaluasi. Aksi `finalizeAllEvaluations` memeriksa versi rubrik aktif yang belum punya evaluasi, lalu memfinalisasi evaluasi draf yang sudah memiliki keputusan dan alasan; yang belum siap dilewati. Snapshot tetap satu per jenis. Halaman menampilkan rekap jumlah berhasil, dilewati, dan versi tanpa evaluasi. Verifikasi: `npm run check` exit 0, tes 12/12, `npm run build` exit 0. **Riwayat (24 Nov):** belum diuji browser dan masih bergantung pada migrasi Tahap 3. Uji browser DEV kemudian LULUS (lihat entri di bawah).
- **Tahap 6 selesai (24 Nov 2026).** Berubah: `app/globals.css` dan `app/dashboard/observasi/assessment-rating-cell.tsx` (hanya kelas status). Perapian tampilan: kartu peserta diberi border dan latar, jarak antar indikator dan sel diperbesar, uraian anchor dibuat seperti catatan ringkas, panel anchor dan catatan memakai latar lembut, dan status simpan diberi kelas khusus. Mechanisme autosave 700 ms, draf lokal, revisi, konflik, Kirim/Buka kembali, dan Realtime **tidak diubah**. Verifikasi: `npm run check` exit 0, tes 12/12, `npm run build` exit 0. **Riwayat (24 Nov):** perubahan visual belum diverifikasi di browser. Pemeriksaan visual DEV kemudian LULUS (lihat entri di bawah).
- **Tahap 7 selesai (24 Nov 2026).** Berubah: `components/phase7-report-workspace.tsx`, `app/globals.css`. Rapor web: empat blok naratif (Kekuatan, Area pengembangan, Rekomendasi, Alasan keputusan) dilipat; identitas, nilai akhir, rekap aspek, dan keputusan tetap tampil. Metrik diringkas jadi empat kartu dengan rincian keputusan di dalamnya; jumlah provisional tetap tampil sebagai keterangan. Tombol ekspor dikelompokkan dalam panel tersendiri. Generator PDF, snapshot, dan RPC tidak diubah, sehingga isi PDF resmi tetap sama. Verifikasi: `npm run check` exit 0, tes 12/12, `npm run build` exit 0.
- **Tahap 8 — riwayat (24 Nov 2026, sebelum deploy).** Selesai: `npm run check` dan `npm run build` hijau; commit upgrade Next.js sudah dibuat terpisah. **Pada titik itu belum selesai:** migrasi `20261123130000` belum dipasang, penguji SQL belum dijalankan, uji browser dua akun/konflik/Realtime/alur penuh belum dilakukan, dan belum ada deploy PROD. Kode Tahap 3–5 bergantung pada kolom `is_active`, jadi tidak boleh di-deploy sebelum migrasi terpasang. Lihat entri "Deploy PROD selesai (24 Nov 2026)" di bawah untuk keadaan setelahnya.
- **Riwayat (sebelum deploy 24 Nov):** urutan lengkap pasang migrasi dan uji browser ada di `docs/LANGKAH-PASANG-MIGRASI-DAN-UJI.md`; pemilik saat itu memilih menunda deploy dan tidak ada perubahan ke PROD selain perbaikan PGRST_DB_MAX_ROWS. Keputusan itu berubah pada deploy 24 Nov pagi.
- **DEV lokal aktif (24 Nov 2026).** Supabase CLI 3.3.0 di `/tmp/opencode/supabase-cli`, stack di `/tmp/opencode/imm-supabase` (API 54321, Studio 54323, DB 54322), Next.js dev di port 3100. `.env.local` diarahkan ke stack lokal; backup lama `.env.local.cloud-backup`. Akun uji: `admin@dev.local`, `observera@dev.local`, `observerb@dev.local`, `instruktur@dev.local`, `kader@dev.local`, kata sandi `Devpass123!`. Rubrik dan dua evaluasi di-seed via SQL untuk keperluan uji.
- **Hasil uji browser dengan agent-browser (24 Nov 2026).** Catatan: agent-browser sebelumnya timeout CDP; hiccup hilang setelah dev server di-restart dan memakai `localhost` bukan `127.0.0.1` (Next.js memblokir resource dev dari host 127.0.0.1).
  - Tahap 2 LULUS: Observer A mengubah skor menjadi 4, autosave "Tersimpan" muncul; Observer B melihat panel "Penilaian observer lain (1) · Observer A · Draft · Skor 4" tanpa refresh; setelah Kirim, B melihat "Sudah kirim" dan "1 dari 2 observer mengirim"; nilai B tetap independen.
  - Tahap 3 LULUS: dengan rata-rata 1.50/5, tombol "Buat atau perbarui draf rekomendasi" menghasilkan tepat satu draf berisi nama indikator dan saran umum tanpa angka; klik ulang tetap satu baris; tidak ada form manual.
  - Tahap 4 LULUS: tombol "Setujui, finalisasi, terbitkan, dan unduh rapor" menghasilkan 1 snapshot, 1 publikasi, 1 baris audit `individual_pdf`, rekomendasi berubah jadi `approved`, dan halaman dialihkan ke Laporan dengan `published=1`.
  - Tahap 5 LULUS: tombol "Finalisasi semua materi yang siap" menghasilkan 1 evaluasi berhasil, 0 dilewati, 0 versi tanpa evaluasi; total snapshot jadi 2.
  - Tahap 6/7 LULUS visual: preview rapor hanya menampilkan heading Kekuatan, Area pengembangan, Rekomendasi, dan Alasan keputusan dalam keadaan terlipat; nilai akhir, rekap aspek, dan keputusan tetap tampil; metrik diringkas jadi empat kartu.
- **Deploy PROD selesai (24 Nov 2026).** Backup DB `pre-migration-20261124-045542.sql` (2,1 MB) dibuat lebih dulu. Migrasi `20261123130000` dipasang di DB self-hosted PROD (ALTER TABLE, UPDATE 11, CREATE INDEX, COMMENT) dan penguji `dad_single_recommendation.sql` lolos; 12 baris rekomendasi lama tetap ada dengan 1 baris aktif. Backup aplikasi `/home/ubuntu/imm-app.bak-20261124-045659`, lalu rsync tanpa `--delete`, `npm ci --include=dev`, `npm run build`, `pm2 restart imm` (restart ke-14, online). Smoke test 8080: `/`, `/login`, `/daftar`, `/dashboard`, `/dashboard/observasi`, `/dashboard/evaluasi`, `/dashboard/laporan` semuanya 200. Marker kode baru ada di bundle server. Log error PM2 terakhir ditulis 04:28, sebelum deploy, jadi tidak ada error baru setelah restart. Kode yang aktif: commit `0448100`. Deploy ini tidak memasukkan pekerjaan branch `research/peta-alur-penilaian` sampai `a6d61be`; pekerjaan itu masih di DEV dan belum di-deploy.

## Tindak lanjut kondisi codebase (25 November 2026)

- Delapan belas commit yang tertahan di `main` sudah di-push ke `origin/main`. `npm run check` dan `npm run build` lolos.
- Lima peringatan lint terakhir dihapus: empat import `Link` tak terpakai dan satu `eventError` tak terpakai. Hasil `npm run check`: 0 error, 0 peringatan, 22 tes lolos. Commit `76c653b` sudah di-push.
- `NEXT_PUBLIC_PUBLIC_AGGREGATE_EVENT_ID` diisi di `.env.production` dengan event `48880b89-de78-4e72-a82b-e2bb89f74fbd`. Backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-25-1532` dan backup env `/home/ubuntu/.env.production.bak-2026-11-25-1532` dibuat lebih dulu. rsync tanpa `--delete`, `npm ci --include=dev`, `npm run build`, dan `pm2 restart imm --update-env` berhasil (restart ke-19, online). Smoke 8080: tujuh halaman 200. Variabel terbaca di bundle server.
- Agregat publik belum tampil: `get_public_event_aggregate` mengembalikan `groups = NULL` untuk ketiga kegiatan karena jumlah peserta dengan rapor Published masih 2, di bawah ambang 10 per komisariat. Ini sesuai peraturan di `BLUEPRINT.md`, bukan galat.
- `docs/STATUS-PRODUKSI-SATU-VERSI.md`, `docs/DEPLOYMENT.md`, dan `docs/QA_PHASE8_TEST_PLAN.md` diselaraskan dengan kondisi ini. Otoritas status tetap `docs/STATUS-PRODUKSI-SATU-VERSI.md`.
- **Optimasi `snapshot_data` bagian dashboard staf selesai (25 Nov 2026).** `lib/phase7-home.ts` tidak lagi memanggil `get_event_report_rows`; ia memanggil RPC baru `get_staff_event_summary` dari migrasi `20261125100000_staff_event_summary_rpc_v1.sql`. RPC hanya mengembalikan delapan angka, tanpa `snapshot_data` atau identitas rinci. Jalur ekspor PDF/ZIP/Excel, struktur `snapshot_data`, dan RPC rapor Peserta tidak disentuh. Penguji `supabase/tests/staff_event_summary.sql` lolos di DEV: angka baru identik dengan perhitungan lama untuk semua kegiatan, akses tanpa peran ditolak 42501, dan Kader tetap menerima nol/null untuk angka bergantung snapshot. Browser lokal: dashboard Admin menampilkan `5 peserta · 3 final · 2 published · 2 provisional · rata-rata 63.3`, sesuai SQL; halaman Laporan & Rapor merender tanpa error. `npm run check` 0 error/0 warning, 22 tes lolos, `npm run build` lolos. **Deploy produksi selesai 25 November 2026:** backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-25-1552`, backup env `/home/ubuntu/.env.production.bak-2026-11-25-1552`, dan dump DB `manual-pre-staff-summary-2026-11-25-1552.dump`; migrasi `20261125100000` dipasang, fungsi terbaca di produksi (36 baris laporan, 5 final, 2 published, rata-rata 59.2 untuk event trial), rsync tanpa `--delete`, build, `pm2 restart imm --update-env` (restart ke-20, online). Smoke 8080 tujuh halaman 200; bundle memuat `get_staff_event_summary`; tidak ada error baru pada log setelah restart. Kode aktif produksi saat deploy itu: `6efa0d8`, kemudian digantikan `694dfa3`.
- **Pemisahan penuh `snapshot_data` panel Laporan selesai (25 Nov 2026, DEV).** Baseline diambil lebih dulu: PDF snapshot `39d48a66-…` revision 1 diunduh dari DEV, hash PDF: 35281c2d66e4e17447b53cae00926c071c8bc9dbd36ccd3fdbeed2d7e2765604, hash `snapshot_data` 9dd3881e1ea60201d97eb0da107db9a344b26b7ea963ff922dfd17f044d58c14, audit id 11; catatan di `docs/baseline-pdf-sha256.csv`. Berubah: `lib/report-snapshot-dto.ts` (baru), `app/dashboard/laporan/page.tsx` (DTO ringkas), `app/dashboard/laporan/actions.ts` (`loadReportSnapshots`), `components/phase7-report-workspace.tsx` (muat snapshot penuh saat ekspor), `lib/phase7-files.ts` (hanya menambah field opsional `snapshotId`, generator PDF tidak diubah). RLS, `canViewPrivate`, RPC rapor Peserta, dan struktur `snapshot_data` tidak disentuh. Verifikasi: PDF individual setelah perubahan identik byte-for-byte dengan baseline; PDF dalam ZIP juga identik; ZIP berisi 2 rapor, Excel evaluasi dan PDF laporan kegiatan berhasil diunduh. Payload `snapshot_data` pada data produksi turun 44,3% (45.260 → 25.232 karakter, dihitung read-only). `npm run check` 0 error/0 warning, 22 tes lolos, build lolos. **Deploy produksi selesai 25 November 2026:** backup `/home/ubuntu/imm-app.bak-2026-11-25-1618` dan `/home/ubuntu/.env.production.bak-2026-11-25-1618`, rsync tanpa `--delete`, build, `pm2 restart imm --update-env` (restart ke-21, online), smoke 8080 tujuh halaman 200, bundle memuat `loadReportSnapshots`, tidak ada error baru pada log. Kode aktif produksi: `694dfa3`.
- **Fitur arsip kegiatan dibuat (25 Nov 2026, DEV).** Sesuai keputusan pemilik, kegiatan tidak dihapus permanen. Migrasi `20261125110000_event_archive_v1.sql` menambah `events.archived_at`, indeks kegiatan aktif, dan trigger `prevent_observer_event_archive`. Server Action baru `archiveEvent`/`restoreEvent` hanya untuk `admin_system`; `updateEvent` kini menolak mengubah kegiatan yang sudah diarsipkan. Halaman `/dashboard/kegiatan` menampilkan tombol Arsipkan/Pulihkan, badge "Arsip", tautan "Lihat kegiatan yang diarsipkan", dan menyaring daftar aktif. Verifikasi DEV: arsip menyembunyikan kegiatan dan mengisi `archived_at`; pulihkan mengosongkannya dan kegiatan muncul kembali; Observer ditolak trigger dengan pesan "Observer tidak dapat mengarsipkan atau memulihkan kegiatan." `npm run check` 0 error/0 warning, 22 tes lolos, build lolos. Komit `50322aa` juga menyaring kegiatan berarsip dari semua pemilih kegiatan; uji DEV menunjukkan kegiatan hilang dari Laporan, Dashboard, dan Peserta lalu muncul kembali setelah dipulihkan. **Deploy produksi selesai 25 November 2026:** backup `/home/ubuntu/imm-app.bak-2026-11-25-1706`, `/home/ubuntu/.env.production.bak-2026-11-25-1706`, dan dump DB `manual-pre-archive-2026-11-25-1706.dump`; migrasi `20261125110000` terpasang; rsync tanpa `--delete`, build, `pm2 restart imm --update-env` (restart ke-22, online); smoke delapan halaman 200; trigger penolakan arsip oleh Observer terverifikasi di produksi dengan transaksi rollback. Kode aktif produksi: `50322aa`.
- **Perbaikan rekap Kader dan angka peserta selesai (25 Nov 2026, DEV).** Keputusan pemilik: peserta dihitung unik; final dan published dihitung sekali per peserta memakai snapshot terbaru. Migrasi `20261125120000_staff_summary_unique_participants_v1.sql` menimpa `get_staff_event_summary`: satu baris per peserta, agregat keputusan dan rata-rata juga diberikan ke Bidang Kader. `app/dashboard/analitik/page.tsx` tidak lagi membaca `assessment_snapshots` lewat REST; memakai RPC yang sama. Penguji `supabase/tests/staff_event_summary.sql` diperbarui dan lolos: angka cocok dengan peserta unik, rekap Kader sama dengan Admin, akses tanpa peran ditolak 42501. Browser DEV: Analitik Kader menampilkan `5 / 3 / 2 / 2 / 0 / 1`, dashboard Admin `5 peserta · 3 final · 2 published · rata-rata 63.3`. `npm run check` 0 error/0 warning, 22 tes lolos, build lolos. **Deploy produksi selesai 25 November 2026:** backup `/home/ubuntu/imm-app.bak-2026-11-25-1800`, `/home/ubuntu/.env.production.bak-2026-11-25-1800`, dan dump DB `manual-pre-unique-count-2026-11-25-1800.dump`; migrasi `20261125120000` terpasang; rsync tanpa `--delete`, build, `pm2 restart imm --update-env` (restart ke-23, online); smoke delapan halaman 200. Verifikasi DB produksi dengan transaksi rollback: Admin dan Kader sama-sama mendapat `33 peserta · 2 final · 2 published · 1 lulus · 1 perlu pembahasan · rata-rata 47.0`; tidak ada error baru pada log. Kode aktif produksi: `a43bd27`.
- **Penutupan inkonsistensi tersisa (25 Nov 2026, DEV).** Server Action `addParticipant`, `editParticipant`, dan `removeParticipant` kini menolak kegiatan berarsip lewat `assertEventActive` (`app/dashboard/kegiatan/actions.ts`). `requireModerator` di `app/dashboard/evaluasi/actions.ts` juga menolak kegiatan berarsip untuk seluruh aksi penilaian. Di `app/dashboard/laporan/actions.ts`, terbit rapor, pengaitan akun, audit ekspor, dan `loadReportSnapshots` tidak memproses kegiatan berarsip. Dokumen yang masih menyebut kode `0448100`/deploy belum terjadi (`KEPUTUSAN-KOREKSI-ALUR.md`, `RENCANA-IMPLEMENTASI-KOREKSI-ALUR.md`, `ALUR-PENILAIAN-KANONIK.md`, `MATRIKS-KEPUTUSAN-PRODUK.md`, `LANGKAH-PASANG-MIGRASI-DAN-UJI.md`, `HASIL-FASE6-DOKUMEN.md`, `VERIFIKASI-PRODUKSI-YANG-BELUM-DILAKUKAN.md`, `INVENTARIS-JALUR-LAMA.md`, `FRONTEND_REFACTOR.md`) ditandai sebagai riwayat lalu diarahkan ke `docs/STATUS-PRODUKSI-SATU-VERSI.md`. Aturan gate di `BLUEPRINT.md` dan STATUS diperjelas: draf lunak, finalisasi keras. `npm run check` 0 error/0 warning, 22 tes lolos, build lolos. **Deploy produksi selesai 25 November 2026:** backup `/home/ubuntu/imm-app.bak-2026-11-25-1816` dan `/home/ubuntu/.env.production.bak-2026-11-25-1816`, rsync tanpa `--delete`, build, `pm2 restart imm --update-env` (restart ke-24, online), smoke delapan halaman 200, tidak ada error baru pada log. Kode aktif produksi: `a9ae78b`.
- Masih terbuka dan belum dikerjakan: cron retensi otomatis dan alerting 5xx. **Prioritas cron retensi diturunkan pemilik pada 25 November 2026**; retensi V1 sudah dijalankan sekali dan tidak ada kandidat, sehingga tidak mendesak. Alerting 5xx tetap perlu keputusan tersendiri.

## Perbaikan error tombol finalisasi Evaluasi (26 November 2026, DEV)

- Pemicu di PROD: pada 26 November 17:23–17:27 WIB ada 4 `POST /dashboard/evaluasi` yang balas 500 untuk peserta `4ea50aed…` (Fadilla Marta Kusuma). Log server: `Error: Pilih keputusan kelulusan dan isi alasan minimal 10 karakter.` dari `runFinalize`. Dua evaluasi draft peserta itu memang memiliki `graduation_decision` kosong dan `decision_rationale` 0 karakter. Karena aksi melempar `Error`, error boundary `app/dashboard/error.tsx` mengganti seluruh halaman dengan "Halaman gagal dimuat". Halaman (GET) tetap 200.
- `app/dashboard/evaluasi/actions.ts`: validasi yang diharapkan kini dikembalikan sebagai `{ ok: false, message }` (`parseFinalizeFormData`, `runFinalize`, `finalizeFromForm`). `finalizeCollectiveEvaluation` dan `approveFinalizePublishReport` mengalihkan ke `/dashboard/evaluasi?...&error=...`; `finalizeAllEvaluations` tetap menghitung evaluasi yang dilewati. Redirect internal Next.js sengaja dilempar ulang agar tidak tertelan penanganan error.
- `app/dashboard/evaluasi/page.tsx`: kolom Keputusan kelulusan dan Alasan keputusan memakai `required` sehingga tombol finalisasi ditahan browser bila kosong. "Simpan draf evaluasi" memakai `formNoValidate` agar draf tanpa keputusan tetap bisa disimpan. Pesan `?error=` dirender sebagai `<p role="alert">`.
- Verifikasi: `npm run typecheck`, lint, format:check, tes 22/22, dan `npm run build` lolos. Browser DEV: pesan `?error=` tampil sebagai alert dan atribut `required`/`minLength` terbaca. Tidak ada evaluasi berstatus draft di data DEV, jadi jalur klik finalisasi dengan kolom kosong belum diuji langsung di browser.
- **Deploy produksi selesai 26 November 2026** setelah persetujuan pemilik: backup `/home/ubuntu/imm-app.bak-2026-11-26-1839-full` dan `/home/ubuntu/.env.production.bak-2026-11-26-1839`; hash env identik sebelum/sesudah; rsync tanpa `--delete`; `npm ci --include=dev`; build OK; `pm2 restart imm --update-env` (restart ke-25, online). Smoke 8080 delapan halaman 200; bundle memuat kode validasi baru; tidak ada error baru di log setelah restart. Kode aktif: `f6223c5`. Tidak ada migrasi atau perubahan data. Pengguna wajib Ctrl+F5 agar bundle dan action ID baru dipakai.

## Rancangan arsip materi Pelatihan (26 November 2026)

- Analisis read-only: aplikasi tidak memiliki tombol hapus materi. Di database, Admin Sistem punya hak `DELETE` pada `rubric_materials`, tetapi `assessment_submissions` dan `assessment_moderations` memakai `RESTRICT`, sehingga semua materi yang sudah dipakai gagal dihapus. Penghapusan yang dipaksa akan menghapus versi rubrik aktif/arsip secara cascade dan merusak catatan, evaluasi, serta snapshot.
- Rancangan fitur arsip tanpa penghapusan ditulis di `docs/RANCANGAN-ARSIP-MATERI.md`: kolom `archived_at`, trigger penolakan bila masih ada rubrik aktif, dua Server Action Admin Sistem, pembaruan pemilih materi di Penilaian dan Observasi, serta pengujian dan rollback.
- Pemilik menyetujui rancangan dan meminta implementasi plus deploy. Aturan yang dipakai: arsip hanya bila tidak ada rubrik aktif; master Kerangka DAD tidak ikut diarsipkan; materi terarsipkan tetap bisa dibaca lewat URL langsung; nama materi tetap unik.
- Diterapkan: migrasi `20261126190000` (kolom `archived_at`, indeks, trigger penolakan rubrik aktif, trigger pengarsipan versi draf), Server Action `archiveMaterial`/`restoreMaterial` dengan pesan inline, guard di `createRubricVersion` dan `setTrainingMaterialFramework`, daftar arsip di Penilaian, dan banner baca-saja di Observasi. Penguji `supabase/tests/material_archive.sql` lolos di DEV.
- Verifikasi DEV: browser Admin mengarsipkan materi uji tanpa versi, materi hilang dari daftar aktif, muncul dengan badge "Arsip" di daftar arsip, banner tampil di URL langsung, lalu berhasil dipulihkan. Mencoba mengarsipkan "Materi umum" yang masih punya versi aktif menampilkan pesan inline, bukan halaman error. Materi uji dihapus setelah pengujian.
- `npm run check` 0 error/0 warning, 22 tes lolos, `npm run build` lolos.
- **Deploy produksi selesai 26 November 2026 19:09 WIB:** backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-26-190850-full`, env `/home/ubuntu/.env.production.bak-2026-11-26-190850`, dan dump DB `manual-pre-material-archive-2026-11-26-190850/postgres.dump`. Migrasi dipasang; hash env identik; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-26, online). Smoke sembilan halaman 200; bundle memuat kode arsip; tidak ada error baru di log. Hitungan data sebelum/sesudah identik (10/16/229/2740/12/7). Kode aktif: `5dbfde5`. Tidak ada materi produksi yang diarsipkan saat deploy. Pengguna wajib Ctrl+F5.
- **Tambahan 26 November 2026:** pemilik mencoba mengarsipkan "Al-Islam Kemuhammadiyahan" dan mendapat pesan "Materi masih memiliki rubrik aktif". Ternyata aplikasi belum punya jalur UI untuk menutup versi aktif tanpa mengaktifkan versi baru. Ditambah Server Action `archiveRubricVersion` dan tombol "Arsipkan versi" pada versi aktif di halaman Penilaian. Pengujian DEV: versi aktif materi uji ditutup, lalu "Arsipkan materi" berhasil dan materi tampil di daftar arsip; data uji dihapus setelahnya. `npm run check` dan build lolos. **Deploy produksi selesai 26 November 2026 19:25 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-26-192501-full` dan `/home/ubuntu/.env.production.bak-2026-11-26-192501`; hash env identik; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-27, online). Smoke delapan halaman 200; bundle memuat "Arsipkan versi"; log bersih; hitungan data tidak berubah. Kode aktif: `cb44235`. Pengguna wajib Ctrl+F5.

## Nilai gabungan peserta di Peta kompetensi (26 November 2026, DEV)

- Pemilik memutuskan nilai akhir di tabel ringkas diganti dari per jenis menjadi satu angka gabungan per peserta. Cara gabung: rata-rata sederhana dari semua snapshot final peserta. Keputusan ringkas diambil dari snapshot dengan `finalized_at` terbaru. Snapshot per jenis dan PDF tidak diubah.
- Bug tampilan: kolom aspek diambil dari snapshot pertama dan sel dicocokkan memakai `aspectId`, padahal tiap versi rubrik memakai UUID aspek berbeda. Akibatnya Angga dan Fadilla menampilkan "—". sekarang kolom dan sel disatukan berdasarkan `aspectName`.
- Berubah: `components/phase7-report-workspace.tsx`, `lib/participant-summary.ts` (baru), `tests/participant-summary.test.ts` (baru), `package.json`, `BLUEPRINT.md`.
- Verifikasi: `npm run check` lolos dengan 27 tes (tambah 3 tes gabungan), build lolos, browser DEV merender halaman Laporan tanpa error. Hitungan memakai data produksi yang dibaca read-only menghasilkan Angga 66,25 (Lulus), Fadilla 59,50 (Tidak Lulus), Albian 31,00 (Perlu Pembahasan Lanjutan), dengan sel aspek terisi.
- **Deploy produksi selesai 26 November 2026 19:56 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-26-195606-full` dan `/home/ubuntu/.env.production.bak-2026-11-26-195606`; hash env identik; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-28, online). Smoke delapan halaman 200; bundle memuat ringkasan baru; log bersih; hitungan data tidak berubah. Kode aktif: `7ae5941`. Tidak ada migrasi. Pengguna wajib Ctrl+F5.

## Peta kompetensi otomatis di Evaluasi Kolektif (26 November 2026, DEV)

- Pemilik meminta laporan kompetensi otomatis untuk semua peserta, termasuk yang belum difinalisasi, dengan nilai sementara. Ditambah bagian "Peta kompetensi otomatis" di halaman Evaluasi Kolektif saat memilih peserta.
- Peserta dengan snapshot final memakai nilai gabungan dan aspek dari rapor. Peserta tanpa snapshot memakai agregasi `get_event_assessment_summary` melalui `calculateAspectAggregates`/`calculateOverallScore`, dinormalisasi dari aspek yang tersedia, dan diberi status Sementara. Aspek disatukan berdasarkan nama.
- Berubah: `lib/auto-competency.ts` (baru), `app/dashboard/evaluasi/page.tsx`, `package.json`, `tests/auto-competency.test.ts` (baru), `BLUEPRINT.md`.
- Verifikasi: `npm run check` lolos dengan 29 tes, build lolos, browser DEV menampilkan tabel dengan baris Final dan Sementara. Hitungan memakai data produksi yang dibaca read-only: 33 peserta, 3 Final dan 30 Sementara; contoh Aliyya 65,1, Azra 70,8, Elvando 67,2. Tidak ada migrasi atau penulisan data produksi.
- **Deploy produksi selesai 26 November 2026 20:11 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-26-201159-full` dan `/home/ubuntu/.env.production.bak-2026-11-26-201159`; hash env identik; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-29, online). Smoke delapan halaman 200; bundle memuat "Peta kompetensi otomatis"; log bersih; hitungan data tidak berubah. Kode aktif: `18e5139`. Tidak ada migrasi. Pengguna wajib Ctrl+F5.

## Pembatasan akses peserta dan foto (27 November 2026)

- Pemilik menyetujui perbaikan satu modul setelah audit kode. Rencana ditulis di `docs/RENCANA-PERBAIKAN-OTORISASI-PESERTA.md` dan melewati empat iterasi review subagent; iterasi terakhir menyatakan rencana bersih. Tidak ada kode yang diubah sebelum review selesai.
- Temuan: `authorizedActor()` di `app/dashboard/kegiatan/actions.ts` hanya memeriksa peran. `addParticipant`, `editParticipant`, dan `removeParticipant` tidak memeriksa penugasan kegiatan. Policy `participants` INSERT/UPDATE/DELETE dan policy bucket `participant-photos` memakai `can_manage_events()` yang juga hanya memeriksa peran. Jalur tombol biasa sudah terlindung RLS baca, tetapi PostgREST dan Storage API langsung tidak.
- Perubahan kode: helper `assertEventAssignment` memakai UUID kanonik dan mengecek `observer_assignments`; Admin Sistem lolos. Helper dipakai di empat fungsi. `assertEventActive` tetap dipanggil sekali per aksi. Perilaku `updateEvent` pada kegiatan terarsip tidak diubah.
- Perubahan DB: migrasi `20261127000000_participant_event_scope_v1.sql` mengganti enam policy agar memakai `is_admin_system()` atau `is_assigned_observer_for_event(...)`. Policy baca untuk Instruktur dan policy SELECT lain tidak disentuh. `can_manage_events()` sengaja dibiarkan. Rollback: `supabase/rollback/20261127000000_participant_event_scope_v1_rollback.sql`.
- Penguji baru `supabase/tests/participant_event_scope.sql` memakai dua Observer QA, kegiatan A/B buatan dalam transaksi, dan Observer tanpa penugasan. Asersi memeriksa definisi `pg_policies`, INSERT/UPDATE/DELETE peserta, serta baca foto. Lolos di DEV; transaksi di-rollback sehingga data DEV tidak berubah.
- Verifikasi: `npm run check` lolos dengan 27 tes, `npm run build` lolos, policy produksi terverifikasi memuat `is_assigned_observer_for_event` dan tidak lagi `can_manage_events`.
- **Deploy produksi selesai 27 November 2026 05:47 WIB:** backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-054707-full`, env `/home/ubuntu/.env.production.bak-2026-11-27-054707`, dan dump DB `manual-pre-participant-scope-2026-11-27-054707/postgres.dump`; hash env sama; migrasi terpasang; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-30, online). Smoke sepuluh halaman 200; hitungan data 4 kegiatan, 49 peserta, 6 penugasan, 0 foto tidak berubah. Kode aktif: `6ce7fc7`. Pengguna wajib Ctrl+F5.
- Masih terbuka dari audit: RPC agregat publik untuk kegiatan lain, 254 `throw` validasi yang meruntuhkan halaman, duplikasi perhitungan indikator, dan cast `as unknown as`. Semua sengaja di luar lingkup perbaikan ini.

## Uji browser pasca-perbaikan akses dan Evaluasi Kolektif (27 November 2026)

- Uji browser DEV memakai server lokal `localhost:3100` dan akun `observera@dev.local`, `observerb@dev.local`, `instruktur@dev.local` (`Devpass123!`, data simulasi). Sebelum uji, dibuat kegiatan uji B dan penugasan A→kegiatan A, B→kegiatan B; sesudah uji data dikembalikan: satu kegiatan, lima peserta, dua penugasan Observer.
- Observer A melihat hanya kegiatan A. Menambah "Uji Browser A", mengubahnya, lalu menghapusnya berhasil. Observer B melihat hanya kegiatan B. Percobaan mengirim `eventId` kegiatan A lewat form Observer B ditolak, menampilkan "Halaman gagal dimuat" (masalah UX yang sudah tercatat), dan tidak ada baris peserta baru di database. Instruktur tetap membuka Profil Peserta tanpa error.
- Evaluasi Kolektif: `finalizeAllEvaluations` kini menghitung `batchFailed` dan mengirim `batchError` lewat redirect. Error tak terduga tidak lagi masuk hitungan `skipped`. Halaman menampilkan "X berhasil, Y dilewati, Z gagal" dan pesan kesalahan bila ada.
- Duplikasi ±40 baris pembuatan `PlannedIndicator`/`IndicatorAggregate` antara Server Action dan halaman disatukan di `lib/evaluation-planning.ts`. Perilaku kedua jalur tetap sama: awalan `aggregate:` untuk finalisasi, `summary:` untuk tampilan, dan ambang coverage dari policy atau 80.
- Penguji baru `tests/evaluation-planning.test.ts` mengecek awalan kunci, pengelompokan agregat, dan konversi nilai. `npm run check` lolos dengan 30 tes, `npm run build` lolos. Browser DEV menampilkan pesan batch dengan `batchFailed=1` benar.
- **Deploy produksi selesai 27 November 2026 06:42 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-064231-full` dan `/home/ubuntu/.env.production.bak-2026-11-27-064231`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-31, online). Smoke sepuluh halaman 200; bundle memuat teks baru; tidak ada 5xx pada halaman; tidak ada migrasi atau perubahan data. Kode aktif: `9a5d018`. Pengguna wajib Ctrl+F5.

## Pesan error formulir Penilaian (27 November 2026)

- Halaman Penilaian sudah memiliki banner `?error=`, tetapi sebagian besar Server Action melempar `Error`, sehingga error boundary menggantikan seluruh halaman dengan "Halaman gagal dimuat".
- Berkas baru `app/dashboard/penilaian/form-error.ts` menyediakan `penilaianErrorUrl` dan `runPenilaianAction`. Wrapper menangkap error, membedakan redirect Next.js (`NEXT_REDIRECT` tetap dilempar), lalu mengalihkan ke Penilaian dengan `?error=` sambil membawa `eventId`, `stage`, `materialId`, `typeId`, `assignment`, dan `showArchived`.
- Diterapkan ke 17 aksi di `rubric-actions.ts` dan 4 aksi penugasan di `assignment-actions.ts`. Fungsi lama menjadi `...Impl`; fungsi yang diekspor tetap bernama sama supaya tidak ada perubahan pada formulir maupun `framework-rubric-picker.tsx`. `updateInstructorDutyItem` sengaja tidak dibungkus karena dipakai di luar halaman Penilaian.
- Verifikasi browser DEV: mengirim `eventId` tidak valid pada formulir penugasan Instruktur menampilkan "Kegiatan, akun, atau subrole Instruktur tidak valid." di dalam halaman, tanpa error boundary. `npm run check` lolos dengan 30 tes, `npm run build` lolos.
- **Deploy produksi selesai 27 November 2026 06:50 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-065007-full` dan `/home/ubuntu/.env.production.bak-2026-11-27-065007`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-32, online). Smoke sepuluh halaman 200; bundle memuat pesan fallback; tidak ada 5xx pada halaman; tidak ada migrasi atau perubahan data. Kode aktif: `3a676a5`. Pengguna wajib Ctrl+F5.
- Sisa temuan audit yang belum disentuh: 15 cast `as unknown as` dan trik `setTimeout(..., 0)` untuk aturan lint. Keduanya berada di luar empat modul yang sudah diperbaiki hari ini.

## Tombol rekap penilaian pelatihan di Evaluasi Kolektif (27 November 2026, DEV)

- Pemilik meminta tombol di halaman rekap Evaluasi Kolektif untuk berpindah ke tampilan "penilaian pelatihan" yang memakai pill seperti `Pelatihan · Observasi · AIIK`. Pill itu adalah tab **Jenis penilaian** yang sebenarnya sudah ada, tetapi hanya muncul setelah satu peserta dipilih; dari halaman rekap memang belum terlihat.
- Pemilik memilih fungsi **tabel rekap penilaian** dan menegaskan: **lokal saja, frontend produksi tidak dimatikan/di-deploy**.
- Setelah uji pertama, pemilik mengoreksi bentuk tabel: yang menjadi **kolom adalah nama materi** (AIIK, IMM, Teknik Persidangan, Kepemimpinan dan Manajemen Organisasi), **baris adalah peserta**, isi sel adalah **nilai akhir 0–100**. Pill materi dihapus; tombol switch dipertahankan. Bila satu materi memiliki beberapa versi aktif, versi terbesar yang dipakai.
- Berubah: `app/dashboard/evaluasi/page.tsx` (tombol switch `Peta kompetensi` / `Rekap penilaian pelatihan` dan tabel matriks), `lib/training-recap.ts` (baru, `buildTrainingRecap` dan `buildTrainingMatrix`), `tests/training-recap.test.ts` (baru, 5 tes), `package.json` (daftar tes fase 7).
- Cara pakai: buka `/dashboard/evaluasi?eventId=…`, klik "Rekap penilaian pelatihan". Tabel menampilkan satu baris per peserta dan satu kolom per materi. Klik "Peta kompetensi" untuk kembali. Tidak ada penulisan data atau migrasi.
- Verifikasi: `npm run check` lolos dengan 49 tes (0 error; 1 warning lama `WHITE` di `lib/phase7-files.ts`), `npm run build` lolos. Browser DEV `localhost:3100` dengan akun Kader: switcher dan tabel 5 peserta tampil dengan kolom "Materi umum", tidak ada pill materi, `scrollWidth == clientWidth == 1280` tanpa overflow horizontal. Data DEV tidak diubah.
- **Belum di-deploy ke produksi** sesuai permintaan pemilik; kode produksi tetap `0f9259d`.

## Tarik data produksi ke lokal untuk melihat rekap nyata (27 November 2026)

- Persetujuan pemilik: data produksi adalah data simulasi trial, data DEV lokal boleh ditimpa setelah backup, dan akun produksi ikut disalin.
- Cadangan lokal dibuat lebih dulu: `node_modules/.cache/imm-db/local-before-prod-20261127.dump` (1,1 MB, berisi seluruh skema dan data DEV sebelumnya: 1 kegiatan, 5 peserta). Berkas ini diabaikan Git (`node_modules/`).
- Data produksi diambil **read-only** lewat SSH ke server, `docker exec supabase-db pg_dump -Fc`, disimpan sebagai `node_modules/.cache/imm-db/prod-20261127.dump` (1,2 MB). Tidak ada penulisan ke produksi.
- Skema `public` dan `auth` lokal identik dengan produksi (dibandingkan kolom lewat `information_schema`). Data lokal di-truncate, lalu dump dipulihkan sebagai `supabase_admin` dengan `pg_restore --data-only --disable-triggers --single-transaction -n public -n auth`.
- Hasil di lokal: 4 kegiatan, 59 peserta, 20 versi rubrik, 2.983 rating, 7 snapshot, 9 akun `auth.users`. Jumlah rating produksi bertambah menjadi 2.988 saat dicek setelahnya; lokal memuat keadaan pada saat dump dibuat.
- Verifikasi browser `http://localhost:3100` dengan akun QA Kader produksi (kredensial tetap di `.env.qa-test`, tidak dicetak): halaman `/dashboard/evaluasi?eventId=63d451a4-9a5b-4055-894e-76316cdc469e&view=training` menampilkan 9 peserta dan kolom materi AIK, IMM, Teknik Persidangan, Kepemimpinan dan Manajemen Organisasi. `scrollWidth == clientWidth == 1280`, tanpa overflow horizontal.
- Data DEV lama sudah tertimpa; prosedur pemulihan: restore berkas `local-before-prod-20261127.dump` ke basis data lokal. Server dev dan frontend produksi tidak dimatikan.
- **Akun DEV lama (`admin@dev.local`, `observera@dev.local`, dan seterusnya dengan `Devpass123!`) tidak lagi bisa login** karena ikut tertimpa. Untuk membuka data lokal sekarang, pakai akun QA produksi dari `.env.qa-test`, misalnya `qa-prod-kader@imm-observer.invalid` (kata sandi ada di berkas itu, tidak dicetak). Verifikasi login akun tersebut berhasil setelah laptop direstart.

## Daftar putih agregat publik (27 November 2026)

- Sebelumnya `get_public_event_aggregate(uuid)` diberi `EXECUTE` ke `anon` dan menerima `event_id` apa pun. Daftar putih hanya ada di `NEXT_PUBLIC_PUBLIC_AGGREGATE_EVENT_ID` pada Server Component, jadi RPC bisa dipanggil langsung untuk kegiatan lain.
- Migrasi `20261127010000_public_aggregate_allowlist_v1.sql` membuat tabel `public.public_aggregate_settings` (RLS aktif, tanpa grant ke `anon`/`authenticated`) dan mengubah fungsi agar mengembalikan nol baris bila `target_event_id` tidak tercantum. Baris awal diisi dari event yang sedang dikonfigurasi produksi, hanya bila event itu ada. Rollback ada di `supabase/rollback/20261127010000_public_aggregate_allowlist_v1_rollback.sql`.
- `app/page.tsx` hanya diberi catatan bahwa env dan daftar putih database harus sama. Signature RPC dan perilaku halaman tidak berubah.
- Penguji `supabase/tests/public_aggregate_allowlist.sql` lolos di DEV: event terdaftar mengembalikan satu baris, event acak nol baris, dan `anon` tidak bisa membaca tabel daftar putih. Transaksi di-rollback.
- **Deploy produksi selesai 27 November 2026 07:11 WIB:** backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-071129-full`, env `/home/ubuntu/.env.production.bak-2026-11-27-071129`, dan dump DB `manual-pre-public-allowlist-2026-11-27-071129/postgres.dump`; hash env sama; migrasi terpasang dengan satu baris `48880b89-…`; verifikasi role `anon` memberi 1 baris untuk event terdaftar dan 0 baris untuk event lain; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-33, online); smoke sepuluh halaman 200; tidak ada 5xx baru. Kode aktif: `dc5cfe7`. Pengguna wajib Ctrl+F5.
- Catatan operasional: bila `NEXT_PUBLIC_PUBLIC_AGGREGATE_EVENT_ID` diganti kelak, baris di `public.public_aggregate_settings` juga harus diperbarui.

## Batas validasi data dan operasional lanjutan (27 November 2026)

- `lib/relations.ts` kini menyediakan `asRows` dan `asRow`: keduanya menolak nilai bukan array/objek dan membuang baris yang gagal pemeriksaan field. Satu pemaksaan tipe tersisa di dalam `asRow` setelah pemeriksaan, sebagai batas tunggal. Ke-16 `as unknown as` yang tersebar diganti di evaluasi, laporan, observasi, penilaian, dashboard, dan `lib/phase7-home.ts`.
- Penguji `tests/relations.test.ts` mengecek array kosong, baris cacat dibuang, dan objek tanpa field wajib ditolak. Total tes menjadi 33.
- Unduhan rapor otomatis di `components/phase7-report-workspace.tsx` dipisah menjadi `performIndividualExport` (tanpa perubahan state) dan `exportIndividual` (mengatur status). Effect memanggil fungsi murni langsung, tanpa `setTimeout(0)`. Browser DEV menghasilkan satu baris audit `individual_pdf`, lalu baris uji dihapus.
- Komentar trik lint di `observer-notes.tsx` dan `assessment-rating-cell.tsx` diganti penjelasan alasan domain. Pola sinkronisasi dan inisialisasi tetap dipertahankan karena keduanya memang pola React yang disetujui.
- Autosave catatan Observer diuji di browser DEV: menulis catatan menghasilkan baris baru di `observer_notes`; baris uji dihapus setelahnya.
- `npm audit fix` menuntaskan 7 kerentanan menengah pada alat lint. `npm audit` dan `npm audit --omit=dev` keduanya 0.
- **Deploy produksi selesai 27 November 2026 07:35 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-073531-full` dan env `.env.production.bak-2026-11-27-073531`; hash env sama; rsync tanpa `--delete`; `npm ci --include=dev` dengan lock baru; build OK; `pm2 restart imm --update-env` (restart ke-34, online); smoke sepuluh halaman 200; tidak ada 5xx baru. Kode aktif: `4560016`. Pengguna wajib Ctrl+F5.
- Monitoring 5xx dipasang: `/home/ubuntu/imm-monitor/check-5xx.sh`, cron tiap 5 menit, menulis `5xx.log` berisi jumlah 5xx lima menit terakhir dan status `/`, `/login`, `/dashboard`. Uji manual: 0 5xx, tiga halaman 200. Ini monitoring lokal, belum alerting keluar server.
- Backup skema `auth` dipasang: `/home/ubuntu/imm-auth-backup.sh`, cron 03:20 harian ke `/home/ubuntu/imm-db-backups/auth/`, rotasi tidak otomatis. Uji manual menghasilkan dump 120 KB.
- Tidak diubah sesuai keputusan pemilik yang sudah tercatat: rotasi PAT/service-role key, domain dan TLS, serta penundaan prioritas cron retensi otomatis. Tidak ada perubahan kunci, sertifikat, atau jadwal retensi.

## Perbaikan UI/UX terfokus (27 November 2026)

- Ruang lingkup yang disetujui: aksesibilitas, teks kecil, dan overflow mobile. Tidak ada perombakan desain atau perubahan alur penilaian.
- Struktur landmark: `components/app-shell.tsx` kini memakai satu `<div className="app-shell">` dengan `<main id="main-content" className="content">`. Seluruh `<main>` di 20 berkas bawah `/dashboard` dan `components/phase7-report-workspace.tsx` diganti `<div>`, sehingga setiap halaman punya tepat satu landmark utama. Ditambah tautan "Lewati ke konten" yang muncul saat difokus.
- `app/globals.css`: overflow Laporan di 390 px hilang setelah `.rubric-add-form label` memakai `min-width: 0`, tombolnya boleh menyusut, dan `select` dalam `.event-manage-card` dibatasi `max-width: 100%`. Ukuran `.date-chip`, `.agenda-status`, dan `.page-footer` mobile dinaikkan menjadi 10–11 px. `.competency-matrix-empty` memakai `var(--muted)` sebagai ganti `#cfc4c9`. Target sentuh menu, tombol tutup, tautan kembali, dan tautan login minimal 44 px.
- Aksesibilitas lain: select impor diberi `aria-label` nomor baris; tombol hapus/cabut menyebut nama orang; pesan gagal memakai `role="alert"`; tautan simulasi `#profil-instruktur` diganti rute nyata; tombol "Terapkan" dipindah setelah pilihan checkbox; nama Instruktur memakai `h2` agar tidak ada lompatan h1→h3.
- Verifikasi browser DEV: satu `<main>` di seluruh halaman yang diuji, Laporan 390/390 tanpa overflow, skip link aktif pada Tab pertama, tidak ada target sentuh di bawah 40 px, kontras penanda matriks `rgb(111,90,100)`, dan pesan error memakai alert. `npm run check` lolos dengan 33 tes, `npm run build` lolos.
- **Deploy produksi selesai 27 November 2026 09:32 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-093230-full` dan env `.env.production.bak-2026-11-27-093230`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-35, online). Smoke sepuluh halaman 200; bundle memuat "Lewati ke konten"; tidak ada 5xx baru. Kode aktif: `fdb9a34`. Pengguna wajib Ctrl+F5.
- Masih menyusul dari audit UI: jargon teknis di pesan, petunjuk ke menu yang tidak dimiliki Instruktur, nama breadcrumb yang beda dari menu, dan UUID yang ditampilkan di Evaluasi. Semua sengaja di luar batch ini.

## Panel ekspor Laporan dirapikan (27 November 2026)

- Pemilik menunjukkan screenshot yang memperlihatkan tombol ekspor masih tampil sebagai deretan tombol bawaan browser, label filter menyatu dengan tombol, dan status tabel memakai istilah Inggris. Ini yang dimaksud "enhance", bukan sekadar aksesibilitas.
- `components/phase7-report-workspace.tsx`: panel "Ekspor dan laporan" dibagi tiga kelompok, "Rekap peserta", "Data internal Observer", dan "Hasil akhir". Tiap kelompok punya judul, tombol dengan awalan "Unduh", serta label filter tersendiri. Tombol PDF laporan kegiatan dibedakan sebagai aksi utama.
- Status tabel kini memakai bahasa Indonesia: Provisional → Sementara, Finalized → Final, Published → Diterbitkan. Nilai filter internal tetap memakai nilai lama agar tidak mengubah RPC. Header progres penilai "Submitted"/"Finalized" juga diterjemahkan.
- `<small>` di sel tabel kini blok dengan jarak, sehingga teks "Belum final" dan "Coverage belum tersedia" tidak menyatu.
- `app/globals.css`: gaya baru `.report-export-groups`, `.report-export-group`, `.report-export-title`, `.report-export-controls`, `.export-filter`, `.export-button`, dan `.export-button-primary` memberi kartu, jarak, status hover, keadaan nonaktif, serta tata letak penuh di layar sempit.
- Verifikasi browser DEV: tiga kelompok tampil dengan tombol dan filter terpisah, tombol PDF berwarna maroon, halaman 390/390 tanpa overflow,/status tabel terbaca "Diterbitkan" dan "Final". `npm run check` lolos dengan 33 tes, `npm run build` lolos.
- **Deploy produksi selesai 27 November 2026 09:47 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-094731-full` dan env `.env.production.bak-2026-11-27-094731`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-36, online). Smoke sepuluh halaman 200; bundle memuat tombol baru; tidak ada 5xx baru; tidak ada migrasi atau perubahan data. Kode aktif: `cf35bce`. Pengguna wajib Ctrl+F5.

## Layout PDF rapor versi 2 (27 November 2026)

- Perencanaan melalui tiga subagent: audit generator, usulan layout, dan rencana uji/deploy. Rencana lengkap di `docs/RENCANA-LAYOUT-PDF.md`. Pemilik menyetujui perubahan baseline sebelum implementasi.
- `lib/phase7-files.ts` tidak memakai dependency baru. Generator sekarang memakai A4, margin 40 pt, pita header maroon `#8b1e3f`, label `RAPOR PESERTA`/`LAPORAN KEGIATAN`, font `Helvetica-Bold` (`F2`), judul 18 pt, subjudul 12 pt + garis, isi 9 pt, tabel 8,5 pt, footer `Rapor resmi IMM Observer | halaman X dari Y`, serta `keep-with-next` agar subjudul tidak terpisah dari isinya.
- Isi PDF: identitas peserta, ringkasan nilai, tabel aspek dengan batang maroon, tabel indikator, kekuatan, area pengembangan, rekomendasi, metodologi, alasan keputusan, dan pengesahan berisi dua jabatan generik tanpa nama. Placeholder disatukan; skor kosong tidak ditulis `0`.
- Status tidak lagi `FINALIZED`; memakai `Diterbitkan` bila `publishedAt` ada. N/O dan catatan privat tidak masuk PDF.
- Tes `tests/phase7-files.test.ts` ditambah untuk urutan bagian, placeholder, pengesahan tanpa nama, dan absence of `FINALIZED`/`v1`. Total tes 35. `npm run check` dan `npm run build` lolos.
- Verifikasi berkas: `pdfinfo` A4 dan 1 halaman untuk fixture, `pdftotext -layout` menunjukkan tabel dan footer, `gs -q -o /dev/null -sDEVICE=nullpage` lolos, `pdftoppm` menghasilkan PNG. Pdf tidak bisa dibuka langsung di chat, jadi pemeriksaan dilakukan dengan tool teks/struktur.
- Baseline lama diarsipkan ke `docs/archive/baseline-pdf-sha256-2026-11-25.csv` (`sha256sum` `bf35a1f1…`). Baris baru ditambahkan di `docs/baseline-pdf-sha256.csv` dengan `pdf_sha256` `24074c18…`, `snapshot_data_sha256` tetap `9dd3881e…`, `audit_id` 18, dan sumber generator layout v2 commit `03db8dd`. Baris lama tidak dihapus. `docs/PROSEDUR-RETENSI-DATA-V1.md` disesuaikan.
- **Deploy produksi selesai 27 November 2026 10:28 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-102807-full` dan env `.env.production.bak-2026-11-27-102807`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-37, online). Smoke sepuluh halaman 200; tidak ada 5xx baru. Smoke fungsional: unduh PDF peserta `Albian Nagata Putra Dhafiro` menghasilkan 3 halaman A4, bagian layout baru tampil, tiga footer, tanpa UUID/field privat, dan audit `individual_pdf` bertambah. Kode aktif: `97f540b`. Pengguna wajib Ctrl+F5.
- Yang belum masuk iterasi ini: foto peserta, nomor dokumen/QR, definisi operasional indikator, dan template terpisah untuk laporan kegiatan.

## Ringkasan rekomendasi PDF (27 November 2026)

- Pemilik menilai bagian "Rekomendasi dan tindak lanjut" terlalu wordy: tiap entri memuat "Draf otomatis untuk indikator ...", nama indikator, `(rata-rata 2/5, aspek ...)`, lalu saran yang sama berulang 12 kali.
- `lib/phase7-files.ts` menambah `shortenRecommendation`. Teks draf otomatis dipangkas menjadi isi tindak lanjutnya saja; rekomendasi identik digabung menjadi satu baris bernomor. Snapshot final tidak diubah, jadi aturan immutable tetap berlaku.
- Tes baru membuktikan wrapper, skor, dan nama aspek hilang serta duplikat tidak tampil. Total tes 36. `npm run check` dan `npm run build` lolos.
- Dasar baseline tidak berubah: snapshot `39d48a66-…` tidak punya rekomendasi, sehingga hash PDF-nya tetap `24074c18…` dan baris lama tidak diganti.
- Verifikasi memakai `snapshot_data` produksi milik Albian Nagata Putra Dhafiro: 12 rekomendasi otomatis menyusut menjadi satu kalimat "Diskusikan latihan sederhana yang relevan dengan indikator ini, sepakati target yang dapat diamati, lalu tinjau kembali dengan bukti pada sesi berikutnya." PDF 2 halaman A4.
- **Deploy produksi selesai 27 November 2026 11:00 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-110008-full` dan env `.env.production.bak-2026-11-27-110008`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-38, online); smoke sepuluh halaman 200; tidak ada 5xx baru; tidak ada migrasi atau perubahan data. Kode aktif: `9903805`. Pengguna wajib Ctrl+F5.
- Catatan: unduhan via browser sesi ini tidak menghasilkan berkas baru karena Chrome memblokir unduhan berulang, jadi verifikasi isi memakai generator langsung dengan data produksi. Baris audit tidak bertambah pada percobaan ini; unduhan sebelumnya pada 09:31 WIB tetap tercatat.

## Grafik dan ringkasan cakupan PDF (27 November 2026)

- Pemilik menunjukkan rapot manual lama yang punya tabel aspek/feedback, dua grafik, kotak harapan, dan ringkasan jam. Permintaan: PDF saat ini sudah oke, tetapi perlu grafik dan aspek lain agar lebih menarik.
- Data yang tersedia di snapshot diperiksa dulu. Tersedia: nilai aspek, bobot, cakupan indikator, rata-rata indikator, narasi kolektif, dan keputusan. Tidak tersedia: jam hadir/absen, feedback per aspek yang ditulis manusia, dan teks harapan. Karena itu tiga bagian yang tidak ada datanya sengaja tidak dibuat, agar tidak mengarang.
- `lib/phase7-files.ts` menambah tiga jenis baris baru: `CAKUPAN PENILAIAN` berisi empat angka (indikator direncanakan, dinilai, tidak teramati, menunggu penilai), `GRAFIK KOMPETENSI ASPEK` berisi batang 0-100 dengan garis bantu, dan `GRAFIK RATA-RATA INDIKATOR` berisi area + garis dengan sumbu 1-5 dan legenda. Semua memakai primitif PDF yang sudah ada, tanpa dependency baru.
- Tes baru mengecek ketiga bagian. Total tes 37. `npm run check` dan `npm run build` lolos. PDF dari `snapshot_data` produksi Albian menghasilkan 3 halaman A4, lolos `pdfinfo`, `gs`, dan `pdftotext -layout`; path area sempat diperbaiki karena `l` tanpa koordinat.
- Baseline ketiga ditambahkan: `25e4cb95…`, `audit_id` 20, commit `ecf842a`. Dua baris sebelumnya tidak dihapus. `docs/PROSEDUR-RETENSI-DATA-V1.md` disesuaikan.
- **Deploy produksi selesai 27 November 2026 12:02 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-120230-full` dan env `.env.production.bak-2026-11-27-120230`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-39, online); smoke sepuluh halaman 200; tidak ada 5xx baru; tidak ada migrasi atau perubahan data. Kode aktif: `02138c4`. Pengguna wajib Ctrl+F5.

## Grafik perkembangan aspek per materi (27 November 2026)

- Pemilik meminta grafik baru yang menunjukkan perkembangan kekonsistensi tiap aspek pada tiap materi. Pemeriksaan data menunjukkan tiap snapshot menyimpan satu materi, tetapi satu peserta bisa punya beberapa snapshot Published dengan materi berbeda. Jadi grafik disusun dari gabungan snapshot tersebut, bukan dari data baru.
- `components/phase7-report-workspace.tsx` mengirim `materialHistory` ke generator saat ekspor: semua baris Published peserta yang sama dimuat penuh, label materi diambil dari `versionInfoBySnapshot` (label terakhir), dan nilai aspek memakai `scoreOutOf100` dari masing-masing snapshot. Label materi yang sama hanya dihitung sekali.
- `lib/phase7-files.ts` menambah `GRAFIK PERKEMBANGAN ASPEK PER MATERI`: satu garis per aspek dengan enam warna, sumbu 0-100, penanda `M1`..`Mn`, legenda aspek, dan daftar nama materi. Minimal dua materi; bila hanya satu, PDF menampilkan penjelasan singkat. Tidak ada data yang diarang.
- Sekalian diperbaiki urutan operand path PDF. Operator `m`/`l` sebelumnya ditulis sebelum koordinat, sehingga `gs` mengeluarkan "Too few args to 'l'". Sekarang koordinat mendahului operator di grafik garis dan area.
- Tes ditambah untuk tiga bagian grafik baru. Total tes 37. `npm run check` dan `npm run build` lolos.
- Baseline keempat ditambahkan `2d161204…`, audit id 21, commit `083d75d`; tiga baris lama tidak diubah. Prosedur retensi diperbarui.
- Verifikasi dengan empat snapshot produksi Angga Wahyudin (Islamic Technopreneur, IMM, Character Building, Menumbuhkan Rasa Memiliki) menghasilkan PDF 3 halaman A4, `gs` bersih, dan keempat label materi tampil.
- **Deploy produksi selesai 27 November 2026 13:45 WIB:** backup `/home/ubuntu/imm-app.bak-2026-11-27-134535-full` dan env `.env.production.bak-2026-11-27-134535`; hash env sama; rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-40, online); smoke sepuluh halaman 200; tidak ada 5xx baru; tidak ada migrasi atau perubahan data. Kode aktif: `c8e2176`. Pengguna wajib Ctrl+F5.

## Format rapot sesuai permintaan owner (27 November 2026)

- Owner memberi daftar bagian baru: judul `RAPOT DAD KADER`, lini `Pimpinan Cabang Ikatan Mahasiswa Muhammadiyah Kota Bandung`, tanggal kegiatan, profil peserta (nama lengkap, asal jurusan, asal komisariat, NIM), aspek penilaian + skor 0-100, grafik rata-rata per materi, tabel indikator berisi nama + skor, empat bagian feedback, dan pengesahan berisi nama penilai, nama pengesah, serta tanggal disahkan.
- Data belum tersedia di RPC: `major` dan nama-nama pengesah. Migrasi `20261127140000_report_rows_approval_names_v1.sql` menambah `major`, `evaluator_names` (dari `source_rating_ids` → `assessment_ratings.observer_name`), `approver_name` (dari `profiles` pada `published_by`), dan `approved_at` (`published_at`). Rollback disediakan. Hak akses RPC tidak diubah.
- Logo resmi tidak ada di repo. Header memakai wordmark teks `IMM`; bila owner memberikan berkas logo, tinggal ditambahkan pada generator.
- `lib/phase7-files.ts` menyusun ulang urutan sesuai daftar owner. Grafik indikator dan grafik perkembangan per aspek dihapus dari PDF karena owner meminta grafik rata-rata per materi dan tabel indikator sederhana. Grafik lama yang masih dipakai adalah `aspectChart` untuk rata-rata 0-100 per materi.
- Pengesahan memakai data RPC, bukan garis tanda tangan rekaan. Tanggal kegiatan diformat sebagai rentang Indonesia, misalnya `13 - 15 November 2026`.
- Tes diperbarui untuk judul, lini organisasi, profil, aspek, grafik per materi, feedback, dan pengesahan. Total tes 37. `npm run check` dan `npm run build` lolos.
- Baseline kelima `e92ca72a…` ditambahkan; empat baris lama tidak diubah. `docs/PROSEDUR-RETENSI-DATA-V1.md` diperbarui.
- **Deploy produksi selesai 27 November 2026 14:14 WIB:** backup aplikasi, env, dan dump DB dibuat; hash env sama; migrasi terpasang dan terverifikasi dengan JWT Admin (`Manajemen | Haidar | QA Prod Instruktur MoT`); rsync tanpa `--delete`; build OK; `pm2 restart imm --update-env` (restart ke-41, online); smoke sepuluh halaman 200; tidak ada 5xx baru. Verifikasi dengan data produksi menghasilkan PDF 2 halaman A4, `gs` bersih. Kode aktif: `bdb8329`. Pengguna wajib Ctrl+F5.

## Tabel aspek dan grafik rapot lanjutan (27 November 2026, DEV)

- Pemilik meminta kolom `BOBOT` dan `GAMBAR` dihapus dari tabel `ASPEK PENILAIAN`, dan grafik rata-rata per materi diubah ke batang vertikal. Arah sumbu dikonfirmasi: x = `Materi 1 … Materi n`, y = skor rata-rata 0–100. Sketsa foto semula tampak menunjukkan sebaliknya, jadi pilihan ini memakai konfirmasi pemilik.
- Berubah: `lib/phase7-files.ts` (tabel dua kolom, tipe `Bar` dan penggambaran batang tabel dihapus, `aspectChart` digambar sebagai batang vertikal dengan garis kisi 0/20/40/60/80/100, label `Materi N`, dan nilai `/100` di atas batang; tinggi baris grafik 150 pt) serta `tests/phase7-files.test.ts` (tetap cek urutan bagian, plus ketiadaan `BOBOT`/`GAMBAR`, label materi, dan perintah batang vertikal). Tidak ada perubahan RPC, migrasi, snapshot, atau komponen ekspor.
- Verifikasi: `npm run check` lolos dengan 37 tes, 0 error. Tiga peringatan lint (`WHITE` dan `LIGHT` di `lib/phase7-files.ts`, `relatedRows` di `app/dashboard/penilaian/rubric-actions.ts`) sudah ada sebelum perubahan ini dan sengaja tidak disentuh. `npm run build` lolos.
- PDF contoh dari data simulasi dihasilkan di `/tmp/rapot-vertikal-20261127.pdf`: 2 halaman A4, `gs` bersih, `pdftotext -layout` menunjukkan tabel aspek tanpa `BOBOT`/`GAMBAR` dan grafik dengan sumbu 0–100 serta `Materi 1`/`Materi 2`. Ini bukan unduhan dari DEV, jadi belum bisa dipakai sebagai baseline hash.
- Commit `3c2d413` dibuat dan di-push ke `origin/main` sebelum deploy.
- **Deploy produksi selesai 27 November 2026 14:33 WIB:** backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-143129-full` dan env `/home/ubuntu/.env.production.bak-2026-11-27-143129` dibuat lebih dulu; hash env `0e854f9c…` identik sebelum dan sesudah; rsync tanpa `--delete`; `npm ci --include=dev`; `npm run build` lolos; `pm2 restart imm --update-env` (restart ke-42, online). Smoke 8080 sepuluh halaman balas 200; bundle memuat `Materi ` dan `HASIL SKOR (0-100)` dengan `GAMBAR` 0; log error terakhir 14:22 sebelum restart. Tidak ada migrasi atau perubahan data selain satu baris audit ekspor.
- Uji fungsional dengan akun QA Kader PROD: rapor Angga Wahyudin terunduh, 3 halaman A4, `gs` bersih, tabel aspek tanpa `BOBOT`/`GAMBAR`, grafik batang vertikal dengan `Materi 1` = 64/100 dan `Materi 2` = 62/100. Audit `individual_pdf` bertambah menjadi id 19. Berkas unduhan masuk folder unduhan bawaan Chrome (`~/Downloads/Rapor_DAD_Angga_Wahyudin_2026-6.pdf`).
- Baseline hash belum ditambahkan ke `docs/baseline-pdf-sha256.csv` karena PDF uji berasal dari produksi, bukan unduhan DEV untuk snapshot `39d48a66-…` yang dipakai lima baris baseline. `docs/STATUS-PRODUKSI-SATU-VERSI.md` dan `docs/DEPLOYMENT.md` sudah diselaraskan. Pengguna wajib Ctrl+F5.

## Enhancement rapot: tren, radar, dan fokus pengembangan (27 November 2026, DEV)

- Setelah deploy batang vertikal, pemilik meminta saran perbaikan. Referensi dicari lewat 9Router: panduan pemilihan grafik (batang untuk perbandingan kategori, garis untuk tren), panduan radar dengan batas 5–8 sumbu dan peringatan area kuadratik, serta panduan e-Rapor SMK yang memasangkan grafik dengan tabel rata-rata. Keputusan yang disetujui: paket tren + radar + tabel ringkas.
- Berubah di `lib/phase7-files.ts`: `aspectChart` diganti `materialTrend` (garis dengan titik, kisi 0–100, garis putus-putus rata-rata, legenda `M1 = nama materi`), ditambah `aspectRadar` (maksimal lima aspek, empat cincin 25/50/75/100, isian `LIGHT`, catatan bahwa angka pasti ada di tabel), tabel `RINGKASAN PER MATERI` (nilai dan perubahan dari materi sebelumnya), serta `FOKUS PENGEMBANGAN` (tiga indikator ber-rata-rata terendah, diambil dari `indicators` dan `indicatorNames`). Tidak ada data baru yang diarang; tidak ada perubahan RPC, migrasi, snapshot, atau komponen ekspor.
- `tests/phase7-files.test.ts` diperbarui: grafik tren memuat legenda, rata-rata, dan perubahan `+12`; tes baru memeriksa radar lima aspek dan urutan tiga indikator terendah. `npm run check` lolos dengan 38 tes, 0 error, 2 peringatan lint lama (`WHITE` dan `relatedRows`), dan `npm run build` lolos.
- PDF contoh 3 halaman A4 lolos `gs`. Urutan operator path `m`/`l` diperbaiki ke `koordinat dulu, operator kemudian` setelah `gs` sempat mengeluarkan "Too few args to 'm'". `pdftotext -layout` menunjukkan radar, tren tiga materi dengan rata-rata 67, tabel perubahan `-2` dan `+13`, serta fokus indikator `1.5/5`, `2.0/5`, `3.2/5`.
- Commit `5b5a3d3` dan `3a90a8b` dibuat serta di-push ke `origin/main` sebelum deploy.
- **Deploy produksi 27 November 2026 14:48 WIB (`5b5a3d3`):** backup aplikasi dan env dengan tag `2026-11-27-144754`, hash env sama, rsync tanpa `--delete`, build lolos, restart ke-43 online. Smoke sepuluh halaman 200; bundle memuat `PETA KOMPETENSI ASPEK`, `RINGKASAN PER MATERI`, dan `FOKUS PENGEMBANGAN`; log error terakhir 14:22 sebelum restart. Tidak ada migrasi. PDF QA Kader 3 halaman A4 lolos `gs` dengan radar dan fokus pengembangan; audit `individual_pdf` id 20–22. Tren per materi tidak tampil karena peserta uji hanya punya satu materi Published, tetapi sudah diverifikasi di PDF contoh lokal dan di bundle.
- **Perbaikan label radar setelah screenshot pemilik:** label aspek sebelumnya terpotong menjadi `Pemahaman & refl`, `Disiplin & tangg`, dan sejenisnya. Komit `3a90a8b` mengganti pemotongan 16 karakter dengan `wrap` dua baris dan menaikkan tinggi baris radar menjadi 200 pt. PDF contoh menunjukkan nama lengkap terbagi dua baris.
- **Deploy produksi 27 November 2026 14:52 WIB (`3a90a8b`):** backup dengan tag `2026-11-27-145143`, hash env `0e854f9c…` sama, build lolos, restart ke-44 online, smoke sepuluh halaman 200, log error masih 14:22. Tidak ada migrasi. `docs/STATUS-PRODUKSI-SATU-VERSI.md` dan `docs/DEPLOYMENT.md` sudah diselaraskan.
- Baseline hash masih belum ditambahkan karena unduhan uji berasal dari produksi, bukan snapshot DEV `39d48a66-…` yang dipakai lima baris baseline. Pengguna wajib Ctrl+F5.

## Perbaikan kode Penilaian dan Kerangka (27 November 2026, belum di-deploy)

- Dilakukan hanya pada berkas kode, tanpa migrasi database, deploy, atau keputusan produk baru. Perubahan masih di working tree (belum di-commit).
- `app/dashboard/kerangka/page.tsx`: semua query master kini menangkap `error`; bila gagal, halaman menampilkan `<DataUnavailable />` dan tidak menampilkan angka ringkasan. Kartu materi memakai `mapping.aspect_id`, bukan relasi aspek global. Badan banner mengikuti `framework.is_trial`; kolom `is_official`/`source_note` yang tidak dipakai dihapus; versi rubrik diteruskan ke komponen pratinjau.
- `app/dashboard/penilaian/rubric-actions.ts`: hitung ulang bobot aspek manual setelah konversi aspek master agar total tidak melebihi 100%; `error` pada query/sunting/hapus yang sebelumnya diabaikan kini diperiksa; bobot pemetaan indikator manual tidak ditimpa saat menerapkan pilihan Kerangka; aktivasi rubrik ikut me-revalidate Observasi, Evaluasi, dan Laporan.
- `app/dashboard/penilaian/assessment-actions.ts`: perubahan status pengiriman ditolak pada rubrik yang tidak aktif. `form-error.ts` kini membawa `versionId` saat aksi gagal.
- Helper `evenWeight`/`roundWeight` dipindah ke `lib/rubric-weights.ts` dan mendapat tiga tes di `tests/rubric-weights.test.ts`. Teks indikator belum terpetakan di `components/competency-material-mapping.tsx` dan badge di `components/rubric-preview.tsx` kini dihitung dari data.
- Verifikasi: `npm run check` exit 0 (41 tes lolos; 0 error lint, 1 warning lama `WHITE` di `lib/phase7-files.ts`), `npm run build` exit 0.

### Uji browser DEV (27 November 2026)

- Server Next dev di `localhost:3100` dan Supabase lokal aktif. Akun yang dipakai: `admin@dev.local`, `kader@dev.local` (kata sandi uji sesuai `HANDOVER.md:482`). Browser: `agent-browser`, dua sesi terpisah. `127.0.0.1:3100` tidak bisa dipakai karena Next memblokir resource HMR untuk host itu; hidrasi gagal dan tombol login melakukan GET biasa. Memakai `localhost` mengatasi masalah.
- `/dashboard/kerangka` sebagai Admin dan Kader: 6 kartu aspek, 27 kartu rubrik, badge `Rubrik v1 tersedia` (badge lama "Rubrik trial v1" tidak muncul), footnote HUM-01/HUM-02 dihitung dari data, tidak ada banner "Data belum dapat dibaca". Kartu materi "Keislaman" menampilkan aspek sesuai `mapping.aspect_id` (INT-01→Intelektualitas; REL-01/02/04→Religiusitas).
- `/dashboard/penilaian` sebagai Admin: halaman dan pemilih kegiatan merender normal. Dibuat draf versi 2 pada materi "Materi umum" (data simulasi DEV), lalu menerapkan pilihan Kerangka DAD. Guard baru berjalan: pesan "Bobot aspek manual sudah mencapai 100%" muncul saat aspek manual masih 100%, dan "Bobot pemetaan manual sudah mencapai 100%" muncul saat pemetaan manual penuh. Setelah bobot aspek diturunkan ke 50%, bobot aspek tersisa 27,78% + 72,22% = 100%; tidak ada totalsampai >100%.
- Celah yang ditemukan saat uji: form `FrameworkRubricPicker` awalnya hanya mengirim `versionId`, sehingga `?error=` tidak membawa `eventId`/`stage`/`materialId`/`typeId` dan halaman kembali ke daftar kegiatan. Diperbaiki dengan menambahkan input tersembunyi konteks; diuji ulang dan URL error kini mempertahankan konteks draf.
- Sebagai Kader, halaman Penilaian tetap menampilkan form penugasan Observer dan tetap tidak menampilkan tombol aktivasi/pembuatan rubrik. Ini sesuai temuan review yang belum diubah karena menunggu keputusan tertulis yang sudah ada di `BLUEPRINT.md:145,198` dan belum diterapkan ke RLS.
- Uji browser tidak mencakup jalur error query database secara sengaja, transaksi aktivasi rubrik, uji dua akun bersamaan, atau produksi. Data simulasi DEV berubah: satu draf versi 2 dengan bobot aspek yang sudah diubah; tidak ada pemulihan data yang dilakukan.
- Perubahan di-commit sebagai `bae4ca6` dan di-push ke `origin/main`.
- **Deploy produksi 27 November 2026 15:30 WIB (`bae4ca6`):** backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-bae4ca6-full` dan env `/home/ubuntu/.env.production.bak-2026-11-27-bae4ca6` dibuat lebih dulu; hash env `0e854f9c…` sama sebelum dan sesudah. rsync tanpa `--delete`, `npm ci --include=dev`, `npm run build` OK, `pm2 restart imm --update-env` (restart ke-45, pid 156525, online). Smoke tujuh halaman via 8080 balas 200; chunk server memuat guard bobot baru; tidak ada 5xx baru; log error terakhir 16:17 WIB sebelum restart; `wms_prod_*` healthy. Tidak ada migrasi dan tidak ada perubahan data produksi. `docs/STATUS-PRODUKSI-SATU-VERSI.md` dan `docs/DEPLOYMENT.md` diselaraskan. Pengguna wajib Ctrl+F5.

## Salin rubrik ke banyak materi (27 November 2026, DEV, belum di-deploy)

- Permintaan pengguna: satu draf rubrik sebenarnya sama untuk semua materi, tetapi masih diinput satu per satu. Pemilik memilih cakupan **salin ke banyak materi sekaligus**.
- `app/dashboard/penilaian/page.tsx`: panel "Salin rubrik ke materi lain" muncul hanya untuk Admin Sistem pada tahap Pelatihan, bila materi ini punya versi resmi/arsip dan masih ada materi aktif lain. Panel berisi pilihan versi sumber dan daftar centang materi tujuan; konteks `eventId`, `stage`, `materialId`, `typeId` ikut dikirim supaya pesan error kembali ke halaman yang sama.
- `app/dashboard/penilaian/rubric-actions.ts`: aksi baru `copyRubricToMaterials`. Logika salin aspek/indikator/pemetaan yang tadinya tertanam di `createRubricVersionImpl` diekstrak ke `insertCopiedAspects` dan dipakai kedua aksi. Aksi baru menolak sumber berupa draf, materi tujuan terarsip, materi sumber sebagai tujuan, dan tujuan yang masih punya draf; salinan dibuat sebagai draf versi berikutnya per materi dengan penanda `is_trial` sumber. Tanpa migrasi database.
- `lib/rubric-copy.ts` + `tests/rubric-copy.test.ts`: pembantu murni penentu nomor versi berikutnya dan tiga tes (materi baru, baris tidak urut, baris tanpa materi diabaikan). `package.json` memasukkan berkas tes itu ke `test:rubric`.
- Verifikasi: `npm run check` exit 0, **44 tes lolos** (6 rubrik, 26 phase 6, 12 phase 7), 0 error lint, 1 warning lama `WHITE` di `lib/phase7-files.ts`; `npm run build` exit 0.
- Commit `0281434` di-push ke `origin/main` dan di-deploy ke PROD 27 November 2026 pukul 16:49 WIB. Backup `/home/ubuntu/imm-app.bak-2026-11-27-0281434-full` dan env dengan tag sama; hash env `0e854f9c…` cocok sebelum dan sesudah; rsync tanpa `--delete`; build OK; restart ke-46 online. Smoke sepuluh halaman 200, chunk memuat teks panel baru, 0 5xx pada 60 permintaan terakhir, log error terakhir 16:17 sebelum restart, `wms_prod_*` healthy. Tidak ada migrasi atau penulisan data produksi. Tombol salin sengaja tidak diklik di PROD (akan membuat draf); uji klik masih perlu dilakukan di DEV dengan data simulasi. Pengguna wajib Ctrl+F5.
- Cara pakai setelah deploy: buka `Pengaturan Penilaian` → kegiatan → Pelatihan → materi yang rubriknya sudah resmi → jenis penilaian → buka panel "Salin rubrik ke materi lain" → pilih versi sumber → centang materi tujuan → klik "Salin ke materi terpilih". Tiap tujuan mendapat draf baru; buka materi itu dan aktifkan drafnya sendiri. Kesalahan umum: "masih memiliki draf" berarti selesaikan/hapus draf lama dulu; "materi diarsipkan" berarti pulihkan materi dulu; bila pesan error muncul, periksa bagian atas halaman setelah konteks URL terjaga.

### Perapian tampilan panel salin (27 November 2026, DEV, sudah di-deploy)

- Screenshot pemilik menunjukkan panel memakai gaya `.rubric-add-form` dan `.framework-rubric-choice`: kotak materi menjadi kartu tinggi, centang di atas, teks di bawah, dan pilihan versi terlempar ke kiri bawah.
- `app/dashboard/penilaian/page.tsx`: form memakai kelas `rubric-copy-form`; kontrol versi dan tombol berada dalam `rubric-copy-controls`; daftar materi memakai `rubric-copy-list` dengan label berisi checkbox dan teks dalam satu baris.
- `app/globals.css`: gaya baru untuk kedua kelas tersebut, memakai token warna yang sudah ada. Centang terpilih diberi tepi dan latar maroon muda lewat `:has(input:checked)`.
- Verifikasi: `npm run check` exit 0 (44 tes), `npm run build` exit 0. Uji browser DEV (`localhost:3100`, akun `admin@dev.local`, Supabase lokal) membuka kegiatan "Darul Arqam Dasar Simulasi" → Pelatihan → Materi umum → Penilaian umum. Panel terbuka, pilihan versi dan tombol sejajar, daftar materi tampil sebagai kotak pendek. Screenshot: `/home/ibaysander/.agent-browser/tmp/screenshots/screenshot-1795774536083.png`.
- Materi simulasi "Uji layout salin" dibuat di DEV hanya untuk melihat panel dengan lebih dari satu tujuan, lalu diarsipkan lagi lewat tombol Arsipkan materi. Tidak ada rubrik atau nilai yang dibuat pada materi itu.
- Temuan terpisah (tidak diubah): pada data DEV, judul "Versi 2 · RESMI" tampil bersama lencana status "Draf" karena judul memakai `is_trial`, bukan `status`. Perlu keputusan tersendiri bila ingin diseragamkan.
- Commit `c35dc1b` di-push ke `origin/main` dan di-deploy ke PROD 27 November 2026 pukul 18:19 WIB. Backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-c35dc1b-full` (763 MB) dan env dengan tag sama; hash env `0e854f9c…` cocok sebelum dan sesudah; rsync tanpa `--delete`; build OK; restart ke-47 online. Smoke sepuluh halaman 200; bundel CSS memuat `rubric-copy-list` dan chunk server memuat teks panel; 0 5xx pada 60 permintaan terakhir; log error terakhir 17:52 sebelum restart; `wms_prod_*` healthy. Tidak ada migrasi atau penulisan data produksi. Pengguna wajib Ctrl+F5.

## Refactor arsitektur CSS (27 November 2026, DEV, sudah di-deploy)

- Permintaan pemilik: styling dinilai berantakan karena penambahan bertahap oleh beberapa agen; diminta refactor besar. Pemilik memilih pendekatan kelas bersama yang dipakai ulang di TSX, dengan pemeriksaan build dan browser.
- `app/globals.css` kini hanya titik masuk `@import` (6 berkas). Isi lama dipindah ke `app/styles/tokens.css`, `base.css`, `primitives.css`, `shell.css`, `views.css`, dan `responsive.css`. Urutan import menentukan kaskade: token → dasar → kelas bersama → kerangka → halaman → responsif.
- Token: 178 pemakaian warna hex mentah (126 warna unik) disatukan menjadi sekitar 30 variabel semantik di `:root`. Warna netral yang hampir sama digabung; makna status tetap dipertahankan (hijau untuk sukses/selesai). Radius, bayangan, dan warna peta kompetensi juga jadi token.
- Kelas bersama di `primitives.css`: `.btn` (+ `--primary`, `--outline`, `--quiet`, `--sm`, `--lg`, `--block`), `.panel`/`.panel-heading`, `.section-heading`, `.badge` (+ modifier status), `.notice` (+ `--danger`, `--empty`), `.state-page`, `.empty-state`, `.table-wrap`/`.table`, `.bar-track`, `.heat-*`, `.tag`. Modifier lama (`done`/`live`/`next`/`published`/`finalized`/`provisional`) masih didukung sebagai alias karena dipakai pada nilai dinamis.
- 33 berkas TSX diperbarui: `users-table-wrap`/`users-table` → `table-wrap`/`table`, `users-notice`/`users-error`/`users-empty` → `notice`/`notice notice--danger`/`notice notice--empty`, `setup-message` → `state-page`, `agenda-status` → `badge`, `sample-tag` → `tag`, `rubric-activate` → `btn btn--primary btn--lg`, `text-button` → `btn btn--quiet`. Tidak ada perubahan logika atau teks halaman.
- Semua 21 blok `@media` dikumpulkan di `responsive.css`; komentar tempelan setelah `}` dan pengulangan deklarasi bentuk tombol/input/label dihapus. Satuan px/rem tidak diseragamkan (bagian Kerangka Kompetensi tetap rem).
- Verifikasi: `npm run check` exit 0 (typecheck, lint, format, 44 tes lolos); `npm run build` exit 0. Uji browser DEV (`localhost:3100`, `admin@dev.local`, Supabase lokal, `agent-browser`): beranda, login, dashboard, Kegiatan, Pengguna, Peserta, Kerangka, Laporan, Observasi, Penilaian, Evaluasi, Analitik, Profil. Token termuat (`--color-primary` = `#8b1e3f`), tidak ada `scrollWidth > clientWidth` pada viewport 1280px dan 390px, lencana status dan tabel merender dengan warna/bentuk benar.
- Commit `2f28236` di-push ke `origin/main` dan di-deploy ke PROD 27 November 2026 pukul 17:46 WIB. Backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-2f28236-full` (759 MB) dan env dengan tag sama; hash env `0e854f9c…` serta mode 600 tidak berubah sebelum dan sesudah rsync. rsync tanpa `--delete`, `npm ci --include=dev`, `npm run build` OK, `pm2 restart imm --update-env` (restart ke-48, pid 609584, online). Smoke sepuluh halaman via 8080 balas 200; bundel CSS memuat `--color-primary-line`; 0 5xx pada 80 permintaan terakhir; `imm.error.log` kosong; `wms_prod_*` tetap healthy. Uji browser PROD read-only (beranda dan login) menunjukkan token maroon dan tombol Masuk termuat, tanpa overflow horizontal. Tidak ada migrasi atau penulisan data produksi. Pengguna wajib Ctrl+F5.
- Yang belum: uji visual untuk semua role (Observer/Instruktur/Kader/Komisariat) dan semua variasi halaman, serta penghapusan alias modifier lama. Belum ada perubahan database. `next-env.d.ts` dikembalikan ke isi tersimpan setelah Next dev mengubahnya otomatis.

## Layout formulir Evaluasi Kolektif (27 November 2026, sudah di-deploy)

- Pemilik menunjukkan screenshot bagian "2 · Catatan, rekomendasi, dan keputusan": enam textarea berdesakan dalam satu baris, kolom keputusan dan alasan tidak sejajar, tombol tersebar, dan teks penjelasan menyempit.
- `app/dashboard/evaluasi/page.tsx`: form catatan memakai `.evaluation-notes-form`, enam kolom masuk `.evaluation-notes-grid`, pasangan keputusan/alasan masuk `.evaluation-decision-grid`, dan aksi masuk `.evaluation-actions` + `.evaluation-actions-row`. Tombol memakai kelas `.btn`. Form rekomendasi otomatis, editor draf rekomendasi, dan form bagian 3 memakai `.evaluation-action-form` / `.evaluation-recommendation`.
- `app/styles/views.css` dan `app/styles/responsive.css`: aturan grid tiga kolom, baris keputusan, tombol sejajar, serta penyesuaian dua kolom pada 980px dan satu kolom pada 760px.
- Verifikasi: `npm run check` exit 0 (44 tes), `npm run build` exit 0. Uji browser DEV dengan `admin@dev.local` dan Supabase lokal: grid tiga kolom, baris keputusan sejajar, tiga tombol sejajar, tanpa overflow pada 1280px dan 390px. Data DEV tidak diubah; tampilan tombol dinonaktifkan diuji dengan menyuntik elemen di browser karena semua evaluasi lokal berstatus finalized.
- Commit `0f9259d` di-push ke `origin/main` dan di-deploy ke PROD 27 November 2026 pukul 17:58 WIB. Backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-0f9259d-full` (763 MB) dan env dengan tag sama; hash env `0e854f9c…` dan mode 600 tidak berubah. rsync tanpa `--delete`, `npm ci --include=dev`, `npm run build` OK, `pm2 restart imm --update-env` (restart ke-49, pid 651076, online). Smoke sepuluh halaman 200; bundel CSS memuat `evaluation-notes-grid`; 0 5xx; `wms_prod_*` healthy. Uji browser PROD read-only dengan akun QA Instruktur MoT memuat URL yang diberikan pemilik: grid dan tombol sesuai, tanpa overflow. Tidak ada penulisan data produksi. Pengguna wajib Ctrl+F5.

## Deploy rekap penilaian pelatihan (27 November 2026, sudah di-deploy)

- Pemilik menyetujui hasil tampilan lokal lalu meminta commit dan deploy ke produksi.
- Commit `eb6e792` di-push ke `origin/main` sebelum deploy. `npm run check` lolos dengan 49 tes (0 error, 1 warning lama di `lib/phase7-files.ts`), `npm run build` lolos.
- Backup aplikasi `/home/ubuntu/imm-app.bak-2026-11-27-eb6e792-full` dan env `/home/ubuntu/.env.production.bak-2026-11-27-eb6e792` dibuat lebih dulu; hash env `0e854f9c…` dan mode 600 tidak berubah sebelum/sesudah rsync dan build. rsync tanpa `--delete`, `npm ci --include=dev` (377 paket, 0 kerentanan), `npm run build` OK, `pm2 restart imm --update-env` (restart ke-50, pid 1672288, online).
- Smoke sebelas halaman via 8080 balas 200; chunk server memuat "Rekap penilaian pelatihan"; 0 5xx pada 100 permintaan terakhir; `wms_prod_*` tetap healthy. Tidak ada migrasi atau penulisan data produksi.
- Uji browser PROD read-only dengan akun QA Kader: `http://43.173.33.195:8080/dashboard/evaluasi?eventId=63d451a4-9a5b-4055-894e-76316cdc469e&view=training` menampilkan 9 peserta dan empat kolom materi (AIK, IMM, Teknik Persidangan, Kepemimpinan dan Manajemen Organisasi), tanpa overflow horizontal pada 1280px. Rollback: restore direktori backup `imm-app.bak-2026-11-27-eb6e792-full`, lalu `npm ci --include=dev && npm run build && pm2 restart imm --update-env`. Pengguna wajib Ctrl+F5. Otoritas status: `docs/STATUS-PRODUKSI-SATU-VERSI.md`.

## Asesmen pemasangan OpenCode Telegram Bot di PROD (28 November 2026)

- Pemilik meminta pemasangan bot secara eksplisit di server produksi untuk membantu debugging. Ini menggantikan rekomendasi sebelumnya agar tidak memasang di server yang menyimpan data produksi. Bagian ini adalah hasil pemeriksaan awal; belum ada instalasi atau perubahan di server.
- Pemeriksaan baca saja lewat SSH `ubuntu@43.173.33.195`: Ubuntu 24.04.4, Node v22.23.5 dan npm 10.9.9 (syarat bot Node minimal 22.14 terpenuhi), RAM 5,4 GiB tersedia, disk 21 GiB bebas, `sudo -n` tanpa kata sandi, systemd aktif, HTTPS ke `api.telegram.org` berhasil (302, 0,52 detik), registry npm terjangkau (`@grinev/opencode-telegram-bot` 0.29.0, `@opencode/cli` 2.4.2, `opencode-ai` 1.19.6).
- Port yang akan dipakai bot kosong: 3100 (health), 4096 (V1), 49374 (V2). Port yang aktif milik workload lain: 3000 `imm`, 8080/8081 nginx, 8180 Supabase internal, 8000 WMS, 5432/5433/5434 database. Tidak perlu membuka port baru di UFW karena health endpoint hanya mendengar di `127.0.0.1`.
- Belum ada unit systemd, direktori config, atau proses OpenCode/Telegram bot. Service Telegram lain yang sudah jalan adalah `wms-docker-monitor.service` (user `deployer`, Python, `/opt/wms/scripts/docker_telegram_monitor.py`) dan tidak boleh diganggu.
- OpenCode belum terpasang di server; bot hanya client. Versi belum diputuskan: V2 (`@opencode/cli`, memerlukan password dari `opencode service get password`) atau V1 (`opencode-ai`, lebih sederhana).
- Konflik utama: `/home/ubuntu/imm-app/.env.production` berisi `SUPABASE_SERVICE_ROLE_KEY` (mode 600), dan ada banyak salinan `.env.production` di direktori `/home/ubuntu/imm-app.bak-*`. Jika project OpenCode diarahkan ke `/home/ubuntu/imm-app`, agent dapat membaca kunci itu dan mengirimnya ke penyedia model AI. Ini bertentangan dengan aturan `AGENTS.md` yang melarang mengirim kredensial atau data pribadi ke AI. Diperlukan user OS terpisah dan workspace debug yang tidak bisa membaca berkas mode 600 milik `ubuntu`.
- Direktori `/home/ubuntu/imm-app` tidak memiliki `.git`, sehingga `/worktree` tidak akan berfungsi. Bukan pemblokir.
- `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_ALLOWED_USER_ID` belum ada; keduanya harus diisi langsung di server, bukan di chat atau repo.
- Pemilik memutuskan pada 28 November 2026: OpenCode V2 wajib, dipasang global, dipakai untuk kedua project di server, dan bot berjalan sebagai `ubuntu` dengan akses penuh karena berfungsi sebagai asisten debugging. Pemilik juga menyatakan `.env` "bisa diakali dengan AGENTS.md atau gitignore". Catatan penting: `AGENTS.md` hanya instruksi untuk agent dan `.gitignore` hanya mengatur git; keduanya tidak mencegah agent dengan akses filesystem membaca `.env.production`. Pemilik menerima risiko ini. Tidak ada perubahan izin pada file milik `deployer`; akses ke `/opt/wms/.env.production` tetap lewat sudo tanpa kata sandi yang sudah tersedia untuk user `ubuntu`.
- Instalasi selesai: `@opencode/cli@2.4.2` dan `@grinev/opencode-telegram-bot@0.29.0` terpasang global melalui npm dengan sudo; biner di `/usr/bin/opencode` dan `/usr/bin/opencode-telegram`. `opencode --version` juga lolos saat dijalankan sebagai user `deployer`, jadi pemakaian global terpenuhi.
- Background service OpenCode berjalan di `127.0.0.1:49374`; autentikasi memakai username `opencode`, password dari `opencode service get password`. Unit systemd `opencode-service.service` bertipe oneshot memastikan service hidup saat boot; `opencode-telegram-bot.service` menjalankan `opencode-telegram start` sebagai `ubuntu` dengan `Restart=on-failure`. Keduanya aktif dan enabled.
- Konfigurasi bot ada di `/home/ubuntu/.config/opencode-telegram-bot/.env` mode `600`: daftar putih satu user ID Telegram, versi V2, mode `service`, URL `127.0.0.1:49374`, model default `opencode/big-pickle`, locale `id`, health port `3100`, auto-restart OpenCode aktif, dan `OPEN_BROWSER_ROOTS=/home/ubuntu,/opt`. Token dan password sengaja tidak ditulis di repo maupun dokumen.
- Project yang terdaftar di OpenCode: `/home/ubuntu/imm-app`, `/opt/wms`, dan `/home/ubuntu`. Katalog model terisi setelah bot direstart (peringatan `providers=0` hanya muncul pada start pertama saat service belum siap). Health `127.0.0.1:3100/health` balas 200 dengan `opencode` sehat.
- Verifikasi akhir: `systemctl is-active` aktif untuk kedua unit baru, nginx, dan docker; pm2 `imm` online; tiga container `wms_prod_*` healthy; port lama 3000/8000/8080/8081/8180/5432 tidak berubah; hash `.env.production` IMM masih `0e854f9c…`. Log bot tidak ada ERROR/FATAL. Rincian juga ditulis di `docs/STATUS-PRODUKSI-SATU-VERSI.md`.
- Pemilik berikutnya meminta agar orang lain juga bisa memakai bot dan memilih chat pribadi multi-user dengan akses penuh. Karena v0.29.0 hanya menerima satu ID, dibuat salinan patch di `/opt/opencode-telegram-bot` dan unit bot diarahkan ke sana. Patch menambahkan `allowedUserIds` di `config.js`, memakainya di `bot/middleware/auth.js` dan `bot/routers/command-router.js`, serta menyetel chat tujuan dinamis dari `ctx.chat.id` supaya balasan masuk ke chat user yang bersangkutan. `TELEGRAM_ALLOWED_USER_IDS` ditambahkan ke `.env`; saat ini masih berisi ID pemilik saja. Sesi OpenCode tetap satu bersama, jadi perintah dan riwayat salah user terlihat oleh user lain. Paket asli global tidak diubah dan update npm tidak otomatis masuk ke salinan patch.
- Pemilik kemudian memilih menghapus whitelist sepenuhnya setelah risikonya dikonfirmasi. Patch lanjutan pada salinan `/opt/opencode-telegram-bot` membuat semua user Telegram selain bot sendiri diizinkan; log startup menampilkan `Access control: DISABLED (all Telegram users are allowed)`. Backup salinan sebelum perubahan: `/opt/opencode-telegram-bot.bak-whitelist-20261128-230400`. Server tidak bisa keluar lewat IPv6, jadi `TELEGRAM_FORCE_IPV4=true` ditambahkan ke `.env`; error `setMyCommands` dan `editMessageText` tidak muncul lagi setelah restart. Verifikasi: service aktif dan health 200. Artinya siapa pun yang menemukan `@holyretributionbot` bisa memberi perintah shell ke agent di server produksi.

## Review kode, rencana implementasi, dan keputusan pemilik (28 November 2026)

- Tiga review read-only (arsitektur/kualitas, keamanan/privasi, bug/performa) menghasilkan 33 temuan: 7 High, 14 Medium, 12 Low. Laporan ada di `docs/review-2026-11-28/` bersama `INDEX.md` dan `RENCANA-IMPLEMENTASI.md`.
- Rencana melewati loop planning > review > revisi tiga putaran. Putaran 1: 1 Blocker (A08), 12 Major, 14 Minor. Putaran 2: 24 koreksi terverifikasi, 1 Major dan 4 Minor tersisa. Putaran 3: lima perbaikan akhir terverifikasi, tanpa temuan baru.
- Rencana memuat 15 paket kerja. Paket 1 memperbaiki privasi dan izin akses, diikuti stabilitas autosave/Realtime, penanganan error, integritas finalisasi, DTO, rumus skor, performa, pengujian, AUTH-005, pecah enam file UI, perapian, dan permintaan akun Instruktur. Tidak ada kode, migrasi, atau produksi yang diubah saat menyusun rencana.
- Verifikasi read-only: `npm test` 49/49 lolos, lint 0 error dan 1 warning lama (`WHITE` di `lib/phase7-files.ts`). Tidak ada build atau uji browser dalam review ini.
- Keputusan pemilik 28 November 2026: (1) `/daftar` diubah menjadi permintaan akun untuk Admin, `DISABLE_SIGNUP=true` tetap; (2) status dipakai sebagai judul versi rubrik, penanda resmi/percobaan menjadi badge atau teks tambahan; (3) peta kompetensi otomatis dihitung per versi rubrik lalu digabung dengan aturan eksplisit, tetap berlabel Sementara. K05 (tidak rotasi kunci) dan K07 (HTTP untuk sementara) tetap sesuai keputusan sebelumnya. `BLUEPRINT.md` sudah diselaraskan.
- Rencana siap diajukan untuk persetujuan eksekusi paket per paket. Belum ada paket yang dikerjakan atau di-deploy.

## Eksekusi rencana (28 November 2026)

- Pemilik menyetujui seluruh rencana untuk dikerjakan dengan testing, QA, dan commit tiap fase. Bukti lengkap per paket ada di `docs/review-2026-11-28/PROGRESS.md`.
- Empat belas commit dibuat di `main`, dari `36d8047` (privasi revisi evaluasi) sampai `bb1a661` (helper UI impor dan status pengajuan). Setiap paket memiliki catatan verifikasi tersendiri.
- Migrasi baru: `20261128010000` (RLS revisi + grant anon), `20261128020000` (EXECUTE anon pada fungsi internal), `20261128030000` (penugasan Observer khusus Admin), `20261128040000` (permintaan akun Instruktur). Semua dipasang di Supabase lokal; rollback disediakan.
- Verifikasi akhir: `npm run check` exit 0 (81 tes di `npm test`, lint 0 error dan 0 warning), `npm run build` exit 0, `npm run test:sql` 8/8 penguji stabil lolos. QA browser DEV mencakup error inline, form penugasan per peran, autosave Observer, halaman Evaluasi/Laporan/Impor Tes, dan alur permintaan akun.
- Paket 12 selesai lewat enam commit lanjutan (`308e2b9`, `46df1b6`, `7798df2`, `0976e50`, `ef073a9`, `892053e`). Keenam blok JSX terberat dipindah ke komponen presentasional: kartu versi rubrik, tabel status rapor, formulir keputusan evaluasi, kartu peserta observasi, tabel tinjauan impor, dan kartu pengajuan. QA browser DEV dilakukan per halaman.
- Deploy produksi selesai 28 November 2026 pukul 08:29 WIB dengan kode aktif `7c8fb93`. Backup segar aplikasi, `.env.production`, dan dump database ada di `/home/ubuntu/imm-deploy-backups/20261128-092719/`; hash env `0e854f9c…` tidak berubah. Empat migrasi baru dipasang dan diverifikasi; `npm ci`, build, dan `pm2 restart imm --update-env` berhasil (restart ke-51, pid `3572630`). Smoke 13 halaman balas 200 dan QA browser produksi read-only pada `/daftar` serta `/login?reason=session` berhasil. Rincian ada di `docs/STATUS-PRODUKSI-SATU-VERSI.md`.

## Rencana perbaikan UI/UX hasil review empat agen (28 November 2026, selesai dikerjakan)

- Empat reviewer read-only (tiga memakai agent-browser, satu statis) menghasilkan 36 temuan UI/UX. Tidak ada kode aplikasi, CSS, migrasi, data, atau deploy yang diubah saat review dan saat menyusun rencana.
- Loop planning > review > revisi dijalankan tiga putaran dengan reviewer independen. Hasil akhir ada di `docs/review-2026-11-28/RENCANA-UI-UX.md` (draf 3) dan bukti per ID di `docs/review-2026-11-28/EVIDEN-UI-UX.md`.
- Rencana memecah pekerjaan menjadi 24 subpaket dengan maksimal tiga ID per subpaket, matriks verifikasi, dan batas kepemilikan berkas bersama. Seluruh subpaket sudah dikerjakan dan di-commit; rincian di bawah.
- Tujuh keputusan (K1–K7) sudah diputus pemilik 28 November 2026: K1 redirect ke dashboard dengan pesan untuk IoT non-moderator, K2 tambah menu Observasi Admin, K3 pakai label yang sudah ada dalam dua kamus, K4 petunjuk geser tabel, K5 `next-env.d.ts` di-gitignore dan dihapus dari indeks, K6 pakai cookie `imm_known_session`, dan K7 perbaikan `DEPLOYMENT.md` disetujui serta sudah dikerjakan. Tidak ada subpaket yang masih menunggu keputusan.
- Kredensial uji lama di `.env.qa-test` dan `HANDOVER.md:482` tidak lagi cocok dengan hash Supabase lokal. Rencana memakai state/browser lokal dan resep reset lewat `.env.local` serta Auth Admin API. State IoT/Vice IoT belum ada, jadi temuan subrole masih `[C]`.
- `next-env.d.ts` saat ini termodifikasi oleh `next dev` (varian `.next/dev/types/...`). Perlakuan final mengikuti K5; jangan commit varian tersebut sebelum keputusan.

### Eksekusi rencana UI/UX 28 November 2026

- Delapan commit dibuat di `main`: `0d91e01` (rencana dan K5), `4556ceb` (sesi login), `d8fc27f` (label status), `b5bc69e` (aksesibilitas Observasi), `d3feb15` (navigasi per peran), `b8922a2` (pesan error dan formulir), `4767205` (konfirmasi aksi), dan `79b5965` (responsif). Setiap fase memiliki verifikasi `npm run check`, `npm run build`, dan QA browser DEV.
- Verifikasi akhir: `npm run check` exit 0 dengan 86 tes (14 rubrik, 17 keamanan, 35 phase 6, 20 phase 7), lint 0 error, format bersih. `npm run test:sql` 9/9 penguji lolos, termasuk penguji baru `is_assessment_moderator.sql`. `npm run build` exit 0.
- QA browser DEV memakai state auth lokal untuk Admin, Kader, Observer, Instruktur, dan Komisariat. Tidak ada halaman yang menampilkan "Halaman gagal dimuat". Di 1280/768/390/320 px, `scrollWidth - clientWidth = 0` pada Dashboard, Kegiatan, Kerangka, dan Laporan. Petunjuk "Geser tabel →" muncul di 390 px, target sentuh `.btn--quiet` 44 px, sidebar tertutup `visibility: hidden` dan tidak bisa menerima fokus.
- Kasus sesi: pengunjung baru langsung ke `/dashboard` mendarat di `/login` tanpa notice; setelah cookie `imm_known_session` ada, redirect menjadi `/login?reason=session` dan notice muncul. Logout menghapus cookie.
- Otorisasi IoT diuji lewat URL langsung dengan state Instruktur: `/dashboard/evaluasi?eventId=…` menghasilkan 307 ke `/dashboard?reason=akses` dengan notice. Penguji SQL membuktikan Admin dan `mot` lolos `is_assessment_moderator`, `iot` dan event kosong ditolak. State IoT/Vice IoT tidak tersedia di browser, jadi tampilan subrole itu tetap belum teruji di UI.
- Pesan error database mentah kini diganti kalimat umum di URL; QA browser membuktikan `violates unique constraint` tidak muncul dan tautan `field` mengarah ke `#displayName`. Dialog konfirmasi muncul, Escape menutupnya, dan URL tidak berubah saat Batal.
- Deploy produksi selesai 28 November 2026 pukul 14:29 WIB dengan kode aktif `08187a1`. Backup aplikasi, env, dan dump database ada di `/home/ubuntu/imm-deploy-backups/20261128-142754/`; hash env `0e854f9c…` dan mode `600` tidak berubah. `npm ci`, build, dan `pm2 restart imm --update-env` berhasil (restart ke-52, pid `571089`). Smoke 13 halaman balas 200, bundel CSS memuat `Geser tabel`, log PM2 setelah restart tanpa error baru, dan `wms_prod_*` tetap healthy. QA browser PROD read-only pada `/login`, `/login?reason=session`, dan beranda publik lolos tanpa overflow 390 px. Tidak ada migrasi atau penulisan data produksi. Rincian ada di `docs/STATUS-PRODUKSI-SATU-VERSI.md`. Pengguna wajib Ctrl+F5.

## Uji login lokal dan pemulihan kata sandi QA (28 November 2026, siang)

- Stack lokal hidup: Supabase `127.0.0.1:54321` (Auth/REST balas 200) dan Next.js `http://localhost:3100` (200). Tidak ada penulisan ke produksi.
- Akun di Auth lokal berjumlah 10. `qa-prod-observer-b@imm-observer.invalid` masih memakai kata sandi di `.env.qa-test`; login browser berhasil dan dashboard Observer tampil.
- Kata sandi `qa-prod-kader`, `qa-prod-observer-a`, dan `qa-prod-instruktur` di-reset lewat Auth Admin API lokal ke nilai yang ada di `.env.qa-test`; ketiganya lolos uji token HTTP 200. Akun `qa-kom-dev@imm-observer.invalid` disetel memakai `QA_KOMISARIAT_PASSWORD`.
- Login browser Kader juga berhasil dan dashboard Bidang Kader tampil. State sesi disimpan di `~/.agent-browser/auth/qa-prod-kader-lokal.json` dan `qa-prod-observer-b-lokal.json`.
- Catatan teknis: parameter `?email=` pada endpoint daftar pengguna Auth Admin tidak menyaring hasil. Cocokkan email dari daftar lengkap sebelum memanggil PUT Reset Password.
- Entri "Kredensial uji lama di `.env.qa-test` … tidak lagi cocok" di bagian rencana UI/UX kini tidak berlaku untuk empat akun QA lokal di atas. Akun `@dev.local` dan `annisa@swamedia.co.id` tidak diubah.
