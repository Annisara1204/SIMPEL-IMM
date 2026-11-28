# Rencana — Isi otomatis form Evaluasi Kolektif

**Tanggal:** 28 November 2026 (pembaruan 29 November 2026)
**Status:** Diimplementasi, diuji lokal, dan di-deploy 29 November 2026 pukul 01:39 CST. Rincian deploy ada di `docs/STATUS-PRODUKSI-SATU-VERSI.md` §1.

## Keputusan pemilik

- Tombol "Isi otomatis (draf)", bukan pengisian saat halaman dibuka.
- Hanya mengisi kolom yang masih kosong; teks koordinator tidak ditimpa.
- Enam kolom narratif ikut: Kekuatan, Area pengembangan, Bukti pendukung, Catatan pembahasan instruktur, Kesimpulan kolektif, Rekomendasi ringkas.
- Keputusan kelulusan dan alasan keputusan tetap manual.
- Sumber Bukti pendukung memakai cara paling sederhana: draf bukti tersetujui bila ada, kalau tidak kolom dibiarkan kosong.

## Sumber per kolom

| Kolom | Sumber | Batas |
|---|---|---|
| Kekuatan | Dua aspek dengan rata-rata tertinggi dari `aspectAggregates` | Hanya nama aspek, tanpa klaim karakter |
| Area pengembangan | Indikator dengan rata-rata < 3/5 dari `indicatorAggregates` | Tanpa angka, tanpa kesimpulan karakter |
| Bukti pendukung | `evidence_summary` tersetujui di `evidence_analysis_participant_drafts` untuk run aktif | Satu baris; kosong bila tidak ada |
| Catatan pembahasan instruktur | `reason`, `outcome`, `additional_notes` dari `assessment_moderations` | Hanya catatan yang memang ditulis manusia |
| Kesimpulan kolektif | Jumlah indikator berskor, status cakupan, dan dua aspek terendah | Templat berpenanda draf, bukan keputusan |
| Rekomendasi ringkas | `development_recommendations.recommendation` yang sudah `approved` | Kosong bila belum ada rekomendasi tersetujui |

Aturan ini mengikuti `BLUEPRINT.md:65,67-68,100`: koordinator yang memutuskan, rekomendasi perlu persetujuan, tidak ada AI, tidak ada angka dalam rekomendasi, tidak ada penyimpulan karakter.

## Mekanisme

1. `lib/evaluation-autofill.ts` berisi fungsi murni `buildAutofillSuggestions` dan `stripAutofillMarker`.
2. `app/dashboard/evaluasi/page.tsx` menghitung saran dari data yang sudah dimuat, menambah satu query untuk draf bukti tersetujui, lalu mengirim saran sebagai prop ke `EvaluationDecisionForm`.
3. `components/evaluation-decision-form.tsx` merender form kedua berisi tombol "Isi otomatis (draf)" dan hidden input untuk enam saran. Form utama tidak diubah strukturnya.
4. `app/dashboard/evaluasi/actions.ts` → `autofillEvaluationNotes` membaca draf, mengisi hanya kolom kosong, mencatat `updated_by`, lalu `revalidatePath`. RLS tetap membatasi penulisan ke draf berstatus `draft`.
5. `stripAutofillMarker` dipakai saat menyimpan draf dan saat finalisasi, sehingga penanda tidak masuk snapshot atau rapor. `stripAutofillMarkers` melakukan hal yang sama untuk setiap baris bukti pendukung.
6. **Pembaruan 29 November 2026:** bila baris draf belum ada, aksi membuat baris draf kosong lebih dulu memakai `upsert` pada kunci `(event_id, participant_id, rubric_version_id)` dengan `status='draft'` dan `updated_by` akun yang berwenang, lalu mengisi kolom kosong. Ini menangani kasus peserta yang belum menekan "Simpan draf evaluasi". Evaluasi yang sudah `finalized` tetap ditolak, dan peserta dari kegiatan lain ditolak sebelum baris dibuat. `planAutofillUpdates` di `lib/evaluation-autofill.ts` memusatkan aturan "hanya kolom kosong" supaya dapat diuji tanpa basis data.

## Pengujian

- `tests/evaluation-autofill.test.ts`: sebelas penguji, terdaftar di `npm run test:phase6`, termasuk draf baru kosong, teks koordinator tidak ditimpa, dan pembuangan penanda pada bukti pendukung.
- `npm run check` exit 0 dengan 111 tes lolos. `npm run build` exit 0.
- QA browser lokal pada draf evaluasi: Kekuatan yang sudah berisi "o" tetap "o"; Area pengembangan, Kesimpulan kolektif terisi berpenanda draf; Bukti pendukung dan Rekomendasi ringkas tetap kosong karena belum ada sumber tersetujui; Catatan pembahasan kosong karena tidak ada catatan moderasi. Setelah "Simpan draf evaluasi", penanda hilang dari basis data. Klik kedua tidak mengubah isi.

## Deploy

Deploy telah disetujui pemilik dan dijalankan 29 November 2026 pukul 01:39 CST dari direktori produksi. Backup `/home/ubuntu/imm-deploy-backups/20261129-013909/`. Tidak ada migrasi basis data baru; hanya kode aplikasi. QA browser dengan akun belum dilakukan setelah deploy, hanya smoke halaman dan bundel.
