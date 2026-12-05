# Alur Proses Rapor DAD PK IMM HKI UM Bandung — 5 Desember 2026

Dokumen ini merangkum pekerjaan produksi dari data mentah sampai rapor Published. Tujuannya supaya sesi/agent berikutnya tidak mengulang penyelidikan dan tidak mengubah data tanpa tahu urutannya.

**Kegiatan:** `DAD PK IMM HKI UM Bandung`
**Event ID:** `63d451a4-9a5b-4055-894e-76316cdc469e`
**Akun yang dipakai:** `annisa@swamedia.co.id`, role `admin_system`
**User ID:** `df9bc9c7-417f-41be-902a-c2c3cbadaf58`
**Aplikasi:** `http://43.173.33.195:8080/`
**Akses server:** `ssh -i ~/.ssh/imm_prod_43-173-33-195 ubuntu@43.173.33.195`
**Database:** container `supabase-db`, `psql -U postgres -d postgres`

Jangan menyimpan kata sandi di dokumen, repo, atau riwayat perintah. Untuk QA browser, pakai `agent-browser auth save` dengan `--password-stdin`.

---

## Ringkasan hasil akhir

- 9 peserta, 8 rapor Published, 1 ditunda (Kafa Billahi Waliya).
- 8 evaluasi gabungan final, 1 draf gabungan.
- 11 snapshot, 8 di antaranya `aggregationMode='material_average'`.
- 10 baris publikasi untuk 8 peserta; Akhthaf dan Anra memiliki publikasi lama dan baru.
- Ringkasan produksi: `9 peserta · 8 final · 8 published · 1 provisional · 8 lulus · rata-rata 71,48625`.
- Kode aplikasi produksi: `afed525`. Dokumentasi: `3cbabf6`.
- Migrasi publish gate: `20261205090000_publish_combined_report_gate_v1.sql`.

Skor gabungan delapan peserta: Nurul 75,75; Thariq 74,88; Akhthaf 73,63; Maulana 71,50; Salman 71,25; Danar 70,00; Anra 67,88; Azka 67,00.

---

## Aturan kerja yang dipakai

1. Semua penulisan lewat SQL dilakukan sebagai user `authenticated` dengan klaim Annisa. Tanpa ini, RLS menolak:
   ```sql
   begin;
   set local role authenticated;
   set local request.jwt.claims = '{"sub":"df9bc9c7-417f-41be-902a-c2c3cbadaf58","role":"authenticated","email":"annisa@swamedia.co.id"}';
   -- perintah
   commit;
   ```
2. Uji dulu dengan `rollback`, lalu jalankan versi `commit` setelah log bersih.
3. Logika TS dipakai apa adanya dengan Node 24:
   ```bash
   node --experimental-strip-types script.mjs
   ```
   Impor modul dari `lib/` memakai jalur absolut dan ekstensi `.ts`.
4. Snapshot bersifat immutable. Perubahan isi snapshot harus lewat revisi baru, bukan `UPDATE`.
5. Draf di run yang sudah nonaktif tidak bisa disetujui lewat alur aplikasi. Jangan dipaksa lewat superuser tanpa keputusan pemilik.
6. Kafa ditunda karena meninggalkan acara lebih awal karena sakit dan menunggu nilai tugas pengganti FGD.

---

## Tahap 1 — Pastikan penilaian penilai cukup

Aturan progres yang berlaku sejak commit `7fc43d6`/`01801de`: satu slot selesai bila salah satu penilai yang ditugaskan sudah submit. Slot = peserta × versi rubrik aktif.

```sql
select * from public.get_event_assessment_progress(
  '63d451a4-9a5b-4055-894e-76316cdc469e'
);
```

Hasil akhir: 2 penilai, 72 slot, 71 submitted, 0 draft, 1 belum. Slot yang belum: **Kafa Billahi Waliya, Focus Group Discussion**. Slot itu sengaja dihold.

Data mentah masih menunjukkan submission kurang untuk penilai kedua di beberapa materi, tetapi aturan baru tidak menjadikannya penghalang. Jangan mengisi ulang semuanya hanya untuk mengejar 144 submission.

Moderasi: delapan indikator yang awalnya `needs_review` hilang setelah 47 perubahan nilai oleh akun Annisa. Tabel `assessment_moderations` tetap 0 baris. Tidak ada keputusan moderasi yang ditulis.

---

## Tahap 2 — Buat ulang analisis bukti observasi

Ruang lingkup yang disetujui: delapan versi rubrik aktif pada kegiatan HKI. Versi Peribadahan yang diarsipkan tidak termasuk.

Urutan yang dilakukan aplikasi saat tombol analisis ditekan (`app/dashboard/analisis-bukti/actions.ts`):

1. Ambil aspek/indikator versi rubrik.
2. Ambil submission `submitted`/`finalized`, peserta, dan rating.
3. `buildRubricCodes`, `analyzeEvidence`, `codebookHash`.
4. Nonaktifkan run aktif lama untuk versi itu.
5. Kosongkan `evidence_summary` dan field persetujuan pada evaluasi lama untuk versi itu.
6. Insert run baru, kode, kutipan, dan draf per peserta.
7. Status draf baru selalu `draft`, belum disetujui.

Cara mereproduksi tanpa UI:

- Tarik JSON input dari produksi: `rubric_versions` aktif, `rubric_aspects`, `rubric_indicators`, submission, participants, ratings.
- Jalankan Node dengan impor `evidence-analysis-codebook.ts` dan `evidence-analysis.ts`.
- Hasilkan SQL transaksi, uji dengan `rollback`, lalu `commit`.

Hasil regenerate:

| Materi | Item | Match | Kode | Kutipan | Draf |
|---|---:|---:|---:|---:|---:|
| AIK | 55 | 22 | 11 | 50 | 9 |
| IMM | 78 | 18 | 11 | 39 | 9 |
| Teknik Persidangan | 152 | 58 | 12 | 157 | 9 |
| KMO | 60 | 52 | 16 | 112 | 9 |
| Critical Thinking | 92 | 72 | 15 | 224 | 9 |
| Ansos & Manajamen Aksi | 75 | 51 | 16 | 102 | 9 |
| Focus Group Discussion | 76 | 68 | 19 | 204 | 8 |
| Peribadahan | 0 | 0 | 0 | 0 | 9 |

Total 71 draf baru. Angka 71 bukan 72 karena slot Kafa FGD kosong.

Sisa run lama: 2 run nonaktif dengan 18 draf tidak dapat disetujui. Satu run aktif dari versi Peribadahan yang diarsipkan juga dibiarkan di luar ruang lingkup.

---

## Tahap 3 — Setujui 71 draf bukti

Replikasi `approveEvidenceDraft`:

```sql
update public.evidence_analysis_participant_drafts
set edited_text = coalesce(nullif(btrim(edited_text), ''), btrim(draft_text)),
    status = 'approved',
    approved_by = 'df9bc9c7-417f-41be-902a-c2c3cbadaf58',
    approved_at = ts
where id = draft_id and status = 'draft';
```

Lalu upsert ke `collective_evaluations` pada konflik `(event_id, participant_id, rubric_version_id) where evaluation_scope='material'` dengan `evidence_summary`, `evidence_summary_run_id`, `evidence_summary_approved_by`, dan `evidence_summary_approved_at`.

Pengecualian yang disetujui pemilik: tiga draf berkaitan dengan evaluasi material yang sudah `finalized`. RLS melarang penulisan ke evaluasi final, jadi draf tetap disetujui tetapi provenance tidak ditulis. Hasil: 71 approved, 68 provenance tertulis, 3 dilewati.

Verifikasi:
```sql
select d.status, count(*)
from public.evidence_analysis_participant_drafts d
join public.evidence_analysis_runs r on r.id=d.run_id
join public.rubric_versions v on v.id=r.rubric_version_id
where r.event_id='63d451a4-9a5b-4055-894e-76316cdc469e'
  and r.is_active and v.status='active'
group by 1;
-- approved 71
```

---

## Tahap 4 — Keputusan dan alasan evaluasi gabungan

Pemilik memutuskan semua peserta dinyatakan **Lulus**, kecuali Kafa tetap ditunda. Alasan dibuat dari data yang sudah ada, bukan digarang: 107 indikator berskor, 8 cakupan, tanpa moderasi, bukti sudah disetujui, dan aspek unggulan yang memang tercatat.

Lima draf gabungan sudah ada; tiga dibuat baru: Kafa, Nurul, Thariq. Kesembilan berstatus `draft` dengan `graduation_decision='pass'` dan alasan 245–261 karakter.

Kafa tetap mendapat keputusan Lulus di draf, tetapi tidak difinalisasi karena menunggu nilai pengganti FGD.

---

## Tahap 5 — Finalisasi delapan peserta

Finalisasi memakai `runFinalize` (`app/dashboard/evaluasi/actions.ts`) dan RPC `finalize_collective_evaluation(8 argumen)`. Cara mereproduksi:

- Tarik data produksi: policy, versi aktif training, ringkasan per peserta, evaluasi gabungan, snapshot Published lama, draf bukti approved, submission, rating, moderasi, rekomendasi.
- Di Node, impor:
  - `phase6-scoring.ts` → `calculateAspectAggregates`, `calculateOverallScore`
  - `evaluation-planning.ts` → `buildEvaluationPlan`
  - `material-recap.ts` → `buildMaterialRecap`
  - `combined-evaluation.ts` → `buildCombinedEvaluation`
  - `evaluation-autofill.ts` → `stripAutofillMarker`, `stripAutofillMarkers`
- Replikasi `scopedSummaryRows` dan `activeTrainingVersionIds`.
- Gate yang harus lolos: keputusan valid, alasan minimal 10 karakter, `overall.status='ready_for_collective_evaluation'`, tanpa moderasi terbuka, dan satu draf bukti approved untuk setiap run aktif.
- Bangun `snapshot` dan `privateSources`, lalu panggil RPC dengan argumen: evaluation ID, decision, rationale, framework version IDs, rubric version IDs, rating IDs, snapshot JSONB, private sources JSONB.
- Bersihkan penanda `[DRAF OTOMATIS]` dari narasi sebelum snapshot dibuat.

Kafa dilewati sesuai instruksi. Hasil: delapan snapshot gabungan baru, total snapshot 11.

---

## Tahap 6 — Perbaikan gate publikasi

Gejala: publish gagal dengan `Snapshot belum memenuhi syarat terbit`.

Penyebab: `publish_assessment_report` memeriksa `valid=true` dan `coverage>=80` pada tiap elemen `snapshot_data.aspects`. Snapshot material lama memiliki field itu, tetapi `buildCombinedEvaluation` hanya menyimpan `aspectName`, `score`, dan `scoreOutOf100`.

Perbaikan: `supabase/migrations/20261205090000_publish_combined_report_gate_v1.sql`. Untuk `aggregationMode='material_average'`, gate memakai `overall.status` dan `materialScores` yang semuanya `ready`. Gate material lama tidak diubah. Rollback tersedia.

Setelah migrasi terpasang, delapan snapshot diterbitkan lewat `publish_assessment_report(snapshot_id)` sebagai Annisa. Audit: 6 `published`, 2 `republished` (Akhthaf dan Anra).

---

## Tahap 7 — Penanda Final pada lampiran PDF

Masalah kedua: PDF terbaru tetap menampilkan `Sementara` pada `REKAP NILAI PER MATERI`.

Penyebab: `combinedMaterialData` (`components/phase7-report-workspace.tsx:113`) memakai `materialScores` dari snapshot gabungan. `materialScores` dibekukan saat finalisasi dengan `status='provisional'` karena saat itu belum ada snapshot per materi yang Published. Menerbitkan snapshot gabungan tidak mengubah isi snapshot.

Perbaikan: `lib/phase7-files.ts` dan `tests/phase7-files.test.ts`. Bila `snapshotData.aggregationMode='material_average'` dan `publishedAt` terisi, semua baris rekap ditampilkan `Final` dan catatan penjelas disesuaikan.

Verifikasi: `npm run check` 41 tes lolos, `npm run build` lolos, deploy `afed525`, unduh PDF Maulana Ismail lewat browser produksi menunjukkan delapan baris `Final` dan nol teks `Sementara`.

---

## Deploy dan verifikasi produksi

Backup sebelum deploy: `/home/ubuntu/imm-deploy-backups/20261205-085456/` berisi aplikasi, `.env.production` hash `0e854f9c` mode 600, `postgres.dump` 1646 entri, dan `auth.dump` 299 entri. Keduanya diverifikasi dengan `docker exec -i supabase-db pg_restore -l`.

Perintah deploy memakai rsync tanpa `--delete`, lalu di server:
```bash
cd /home/ubuntu/imm-app
git fetch origin
git reset --mixed origin/main
npm ci --include=dev
npm run build
pm2 restart imm --update-env
```

Verifikasi: lima halaman balas 200 lewat port 8080, PM2 restart ke-72 online, hash env tidak berubah.

---

## Yang masih harus dilakukan

1. **Kafa Billahi Waliya:** setelah nilai pengganti FGD masuk, isi submission FGD, lengkapi/finalisasi evaluasi gabungan Kafa, lalu terbitkan rapornya.
2. PDF yang sudah diunduh sebelum deploy `afed525` masih berisi label lama; unduh ulang bila dibutuhkan.
3. Jika ingin mengubah makna label `Final` pada rekap materi, kembalikan keputusan pemilik dulu. Saat ini label Final untuk snapshot gabungan Published adalah keputusan 5 Desember 2026.
4. Jangan menyetujui 18 draf pada run nonaktif. Itu bukan data aktif dan bukan jalur aplikasi.
