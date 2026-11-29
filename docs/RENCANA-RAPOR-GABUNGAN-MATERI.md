# Rencana — Rapor gabungan seluruh materi Pelatihan

**Tanggal:** 29 November 2026
**Status:** Diimplementasi di salinan kerja dan diverifikasi lokal pada 29 November 2026. Belum di-deploy; migrasi belum dipasang permanen. Rincian di `HANDOVER.md`.

## Keputusan pemilik

1. Cakupan gabungan: **hanya 8 materi Pelatihan aktif** (AIK, IMM, Teknik Persidangan, Kepemimpinan dan Manajemen Organisasi, Critical Thinking, Ansos & Manajemen Aksi, Focus Group Discussion, Peribadahan). Screening dan Rencana Tindak Lanjut tidak ikut.
2. Peribadahan: **ikut dihitung** ke nilai akhir gabungan sebagai rata-rata nilai materi, dan tetap tampil di tabel tersendiri karena aspeknya berbeda (`Nilai Hafalan`, `Nilai Keibadahan`).

## Masalah yang diperbaiki

Saat ini `collective_evaluations`, snapshot final, dan PDF rapor terikat ke satu `rubric_version_id`. Halaman Evaluasi Kolektif memilih satu tab materi, lalu bagian "Catatan, rekomendasi, dan keputusan" serta tombol finalisasi hanya memakai materi itu. Tombol PDF di halaman Laporan mengambil satu snapshot itu. Tabel "Peta kompetensi peserta" sudah menggabungkan snapshot, tetapi PDF belum.

## Rancangan perubahan

### 1. Basis data (migrasi baru, rollback disiapkan)

- Tambah kolom `evaluation_scope` pada `collective_evaluations` dengan nilai `material` atau `combined`. Evaluasi lama tetap `material`.
- Tambah unique constraint untuk satu evaluasi `combined` per `(event_id, participant_id)`.
- Ubah `finalize_collective_evaluation` supaya menerima mode `combined` lewat `target_snapshot->>'aggregationMode' = 'material_average'`. Untuk mode ini, validasi `Σ(score/5 × bobot) = overall.score` diganti dengan validasi `overall.score = rata-rata materialScores`, dan daftar `rubric_version_ids` boleh berisi delapan versi materi.
- Ubah `get_event_report_rows` supaya mengembalikan **satu baris per peserta** dengan mengutamakan snapshot `material_average` terbaru. Snapshot per materi lama tetap dipakai sebagai cadangan untuk data historis.

### 2. Halaman Evaluasi Kolektif

- `app/dashboard/evaluasi/page.tsx`: tambah tab **"Gabungan pelatihan"** sebagai pilihan utama. Tab per materi tetap ada sebagai rekap baca-saja.
- Saat gabungan dipilih, kumpulkan seluruh versi rubrik Pelatihan aktif. Agregat indikator, aspek, bukti, moderasi, dan catatan moderasi dibaca dari semua versi itu. Screening dan Rencana Tindak Lanjut tidak termasuk.
- Teks penjelas diubah dari "Penilaian lain difinalisasi terpisah" menjadi keterangan bahwa penilaian ditulis sekali untuk seluruh materi Pelatihan.

### 3. Aksi finalisasi

- `app/dashboard/evaluasi/actions.ts`: izinkan `rubricVersionId` kosong untuk mode gabungan. `scopedSummaryRows` dan `runFinalize` memakai daftar delapan versi materi.
- Snapshot gabungan memuat:
  - `aggregationMode: "material_average"`
  - `materialScores`: satu baris per materi berisi skor dan aspeknya
  - `aspects`: aspek yang disatukan berdasarkan nama, termasuk aspek Peribadahan
  - `indicators`: indikator gabungan dari seluruh materi
  - `overall.score`: rata-rata sederhana delapan nilai materi
  - `collective`: catatan, bukti, rekomendasi, dan keputusan dari evaluasi gabungan
- Beberapa versi rubrik aktif yang belum punya nilai tetap dihitung sebagai 0? **Tidak.** Versi tanpa nilai tidak masuk rata-rata, mengikuti aturan N/O dan coverage yang sudah berlaku.

### 4. Laporan dan PDF

- `components/phase7-report-workspace.tsx`: `materialHistory` dan `materialRecap` untuk snapshot gabungan diambil dari `materialScores` di dalam snapshot, bukan dari baris snapshot terpisah.
- `lib/phase7-files.ts`: bagian utama PDF otomatis memakai snapshot gabungan. Judul versi ditampilkan sebagai "Gabungan 8 materi Pelatihan". Tabel aspek menampilkan aspek umum dan aspek Peribadahan. Tabel `REKAP NILAI PER MATERI` tetap dipertahankan.
- `lib/report-snapshot-dto.ts`: meneruskan `aggregationMode` dan `materialScores` ke pratinjau web bila diperlukan.

### 5. Pengujian dan dokumentasi

- Tambah penguji unit untuk builder gabungan, rata-rata nilai materi, dan render PDF yang memuat seluruh nama materi serta aspek Peribadahan.
- Tambah penguji SQL untuk unique constraint dan aturan validasi baru.
- Jalankan `npm run check`, `npm run build`, dan `npm run test:sql` bila lingkungan SQL tersedia.
- Perbarui `BLUEPRINT.md` dan `HANDOVER.md`.

## Yang tidak berubah

- Snapshot per materi yang sudah ada bersifat immutable dan tidak ditimpa.
- Rapor yang sudah Published tidak diubah diam-diam. Rapor gabungan dibuat sebagai snapshot baru dan diterbitkan lewat alur persetujuan yang sama.
- Hak akses tetap seperti sekarang: koordinator yang menulis, Bidang Kader hanya menerima rekap.

## Batasan

- Belum ada deploy sebelum QA lokal dan persetujuan pemilik.
- Perubahan migrasi dijalankan hanya setelah backup basis data tersedia.
