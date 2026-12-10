# Rencana — Analisis Bukti Observasi (deterministik)

**Tanggal:** 28 November 2026
**Status:** Revisi 1 setelah tinjauan independen. Belum ada kode aplikasi yang diubah.

## 1. Keputusan pemilik

| Topik | Keputusan |
|---|---|
| Cakupan | Keduanya: rekap tema per kegiatan **dan** draf ringkasan per peserta |
| Mesin | Deterministik dulu. Tanpa AI, tanpa LLM, tanpa biaya API |
| Akses | Admin Sistem dan koordinator kegiatan saja. Tidak untuk Bidang Kader, Peserta, atau publik |
| Rapor | Ringkasan per peserta masuk rapor **hanya setelah** koordinator menyetujuinya |
| Pengujian | Data produksi ditarik ke lokal sebagai bahan uji. Tidak ada penulisan ke produksi saat uji |
| Rilis | Push ke `origin/main` dan deploy ke produksi setelah QA lolos |

Keputusan ini mengikuti batas yang sudah ada di `BLUEPRINT.md:33,66,68,88,100,251`: bukti privat, AI hanya draf bila dipakai, skor dan kelulusan tetap manusia.

## 2. Hasil riset 9router

Riset memakai 9router (`/v1/search` model `tavily`, `/v1/web/fetch` model `jina-reader`) pada 28 November 2026.

| Sumber | Temuan yang relevan |
|---|---|
| Hill et al., *PLOS Digital Health* 2026, `10.1371/journal.pdig.0001189` | Coding deduktif dengan codebook tetap: LLM 93,5% vs manusia 92,7% agreement, κ 0,34 keduanya. Coding induktif lebih rendah, hanya satu model non-inferior. Halusinasi ketat 1,2%. Kesimpulan: LLM dapat membantu, tetap butuh verifikasi manusia. |
| Mehta et al., *Sci Rep* 2025, `PMC12504727`, `10.1038/s41598-025-18969-w` | LLM cukup untuk thematizing, tapi ada prompt-dependency, halusinasi, pengulangan, dan kebutuhan manusia merapikan kode/tema. Tema AI lebih deskriptif, kurang interpretif. |
| Sharma et al., *DeTAILS*, University of Waterloo, 18 peneliti | Human-in-the-loop, codebook dapat diedit, verifikasi kutipan, log prompt/versi model/output. Dua analis tetap bisa menghasilkan codebook berbeda. |
| Listen Labs, *AI Qualitative Research Best Practices*, 2026 | Prompt 5 bagian, anti-fabrikasi, cari bukti yang menentang, telusuri kutipan ke sumber, review manusia minimal 20% sampel + discrepancy log, interpretasi akhir manusia. |
| Privacy International, *Large language models and data protection* | Data minimisation: jangan mengirim data lebih banyak daripada kebutuhan. |

Kesimpulan untuk proyek ini: pendekatan **deduktif** dengan kode yang berasal dari aspek dan indikator rubrik terpilih lebih sesuai daripada menghasilkan tema dari nol. Karena pemilik memilih deterministik, risiko halusinasi LLM hilang, tetapi keterbatasan pencocokan kata harus dinyatakan terus terang di antarmuka dan di rapor.

## 3. Desain

### 3.1 Alur umum

1. Koordinator memilih kegiatan dan versi rubrik aktif di halaman Analisis Bukti.
2. Server mengambil bukti dari `assessment_ratings` hanya untuk submission berstatus `submitted`/`finalized`, mengikuti filter yang sama dengan halaman Evaluasi (`app/dashboard/evaluasi/page.tsx:278-305`). Server juga mengambil nama aspek dan indikator dari `rubric_aspects` dan `rubric_indicators` versi tersebut.
3. Analyzer deterministik melakukan:
   - normalisasi teks: huruf kecil, buang tanda baca, ubah whitespace, tokenisasi;
   - buang stopword eksplisit bahasa Indonesia;
   - bangun kode dari **nama aspek dan indikator versi rubrik terpilih**, dengan tambahan sinonim terbatas yang diberi versi;
   - cocokkan token: kecocokan token nama aspek/indikator disebut **kanonik**; kecocokan hanya lewat sinonim disebut **lemah** dan ditandai `uncertain`;
   - simpan potongan teks asli yang benar-benar ada di sumber (`excerpt_raw`), maksimal 240 karakter dan dipotong di batas kata atau kalimat. Tidak pernah menulis ulang atau menggabungkan kalimat;
   - buat `excerpt_redacted` untuk rekap dengan mengganti nama peserta dan NIM memakai pencocokan token utuh, tidak peduli huruf besar/kecil;
   - kumpulkan bukti tanpa kecocokan ke bucket `lainnya` beserta jumlahnya.
4. Hasil disimpan sebagai satu **run** yang tidak dapat diubah. Satu run melekat pada satu pasangan `(event_id, rubric_version_id)`. Run baru menonaktifkan run sebelumnya untuk pasangan itu; run lama tetap tersimpan dan dapat dibaca sebagai riwayat.
5. Dua keluaran dari run yang sama:
   - **Rekap tema kegiatan**: jumlah kemunculan per kode, jumlah peserta dan Observer unik, kutipan yang sudah diredaksi.
   - **Draf ringkasan per peserta**: satu baris per `(run, participant, rubric_version)` berisi teks templat yang menyebut aspek/indikator yang cocok dan kutipan milik peserta itu, tanpa skor, tanpa angka kelulusan, tanpa kesimpulan karakter.
6. Status draf: `draft → approved | rejected`. RLS hanya mengizinkan SUNTING pada `draft`. Setelah `approved` atau `rejected`, baris terkunci. Run ulang membuat draf baru; draf lama tetap menjadi riwayat dan tidak bisa dipakai ulang tanpa persetujuan baru.
7. Finalisasi evaluasi menolak bila **ada** run aktif untuk versi rubrik itu tetapi peserta belum memiliki draf `approved` untuk versi rubrik itu. Bila tidak ada run sama sekali, finalisasi berjalan seperti sekarang agar rapor lama tidak terblokir.
8. Teks yang disetujui disalin ke objek `snapshot.collective.evidenceSummary` beserta `evidenceSummaryApprovedAt`. `snapshot_data` menjadi satu-satunya pembawa resmi ke rapor. Kolom di `collective_evaluations` hanya catatan asal-usul.

### 3.2 Batasan yang harus ditulis di UI

"Analisis ini hanya mencocokkan kata dengan kode yang berasal dari rubrik kegiatan. Ia tidak memahami makna, tidak menilai perilaku, tidak menghitung skor, dan tidak menentukan kelulusan. Koordinator wajib memeriksa hasil sebelum menyetujui. Redaksi nama pada rekap bersifat terbaik; koordinator tetap bertanggung jawab memeriksa kutipan."

### 3.3 Codebook

`lib/evidence-analysis-codebook.ts`:

- `CODEBOOK_VERSION = "1"` untuk aturan normalisasi dan daftar sinonim;
- kode dibangun dari data rubrik yang dikirim server: `rubric_aspects` dan `rubric_indicators` versi terpilih;
- sinonim terbatas per aspek disimpan sebagai peta yang diberi versi, bukan daftar tetap enam aspek;
- stopword eksplisit;
- fungsi murni: `normalize`, `tokenize`, `buildCodes`, `matchCodes`, `buildRecap`, `buildParticipantDraft`, `redactNames`, `configHash`.
- `configHash` dihitung dari `rubric_version_id +CODEBOOK_VERSION + daftar sinonim + nama aspek/indikator`, sehingga dua versi rubrik dengan nama berbeda menghasilkan hash berbeda.

Aturan penentuan `uncertain`: kecocokan token dari nama aspek/indikator = tidak uncertain; kecocokan hanya dari sinonim = `uncertain`. Tanpa kecocokan masuk `lainnya`.

### 3.4 Skema basis data (migrasi baru `20261129000000_evidence_analysis_deterministic_v1.sql`)

- `evidence_analysis_runs`: `id`, `event_id`, `rubric_version_id`, `codebook_version`, `config_hash`, `item_count`, `matched_count`, `unmatched_count`, `is_active`, `created_by`, `created_at`. Tidak ada UPDATE/DELETE untuk run; `revoke update,delete` dan `revoke all from anon` dinyatakan eksplisit. Partial unique index `(event_id, rubric_version_id) where is_active`.
- `evidence_analysis_codes`: `run_id`, `code`, `label`, `kind` (`aspect`/`indicator`/`other`), `occurrences`, `participants`, `observers`, `position`.
- `evidence_analysis_quotes`: `run_id`, `code`, `rating_id`, `participant_id`, `observer_name`, `excerpt_raw`, `excerpt_redacted`, `uncertain`, `redacted`.
- `evidence_analysis_participant_drafts`: `run_id`, `participant_id`, `rubric_version_id`, `draft_text`, `edited_text`, `status` (`draft`/`approved`/`rejected`), `approved_by`, `approved_at`, unik `(run_id, participant_id, rubric_version_id)`.
- `collective_evaluations`: tambah `evidence_summary` text, `evidence_summary_run_id` uuid, `evidence_summary_approved_by` uuid, `evidence_summary_approved_at` timestamptz.
- RLS: tabel anak tidak punya `event_id`, jadi policy memakai `EXISTS` terhadap `evidence_analysis_runs` mengikuti pola `20261112170000_dad_scoring_collective_evaluation_v1.sql:244,280,306,320`. SELECT/INSERT untuk Admin dan `is_assessment_moderator(event_id)`; UPDATE hanya pada baris `draft`; tanpa DELETE untuk run, kode, dan kutipan. Anon dicabut dari semua tabel baru.
- Indeks pada `(event_id, created_at desc)`, `(run_id, participant_id)`, dan `(run_id, code)`.
- `created_by = auth.uid()` pada INSERT run.
- Komentar tabel dan kolom sesuai konvensi.
- Rollback file di `supabase/rollback/20261129000000_evidence_analysis_deterministic_v1_rollback.sql` karena migrasi mengubah tabel yang sudah ada.

### 3.5 Antarmuka dan rantai data

- Halaman baru `/dashboard/analisis-bukti`.
- Menu "Analisis Bukti" di `lib/navigation.ts` dan `components/app-shell.tsx` **hanya untuk `admin_system`**. Instruktur koordinator mendapat tautan di halaman Evaluasi Kolektif yang sudah memakai variabel `isModerator`; IoT/Vice IoT tidak melihat menu maupun tautan.
- Guard server: Admin Sistem lolos; Instruktur lolos hanya bila `is_assessment_moderator` untuk kegiatan yang dipilih lewat `lib/moderation-access.ts`.
- Halaman menampilkan pemilih kegiatan dan versi rubrik, tombol "Jalankan analisis", tabel rekap kode dengan kutipan teredaksi, daftar draf per peserta dengan textarea, tombol Setuju dan Tolak, serta penjelasan batasan.
- `components/evaluation-decision-form.tsx` tidak diubah. Persetujuan terjadi di halaman analisis.
- Rantai data yang harus disentuh agar teks tersetujui sampai ke rapor:
  - `app/dashboard/evaluasi/actions.ts`: kolom baru di field upsert draf (`:309-330`) dan field finalisasi (`:685-697`); gate finalisasi setelah gate rekomendasi; objek `snapshot.collective` (`:790-797`) menerima `evidenceSummary` dan `evidenceSummaryApprovedAt`. Batch finalisasi punya select dan `FinalizeInput` tersendiri (`:891`, `:925-941`) dan harus diperbarui.
  - `lib/supabase-rows.ts`: `CollectiveBlock` (`:85-92`) menerima dua field baru.
  - `lib/report-snapshot-dto.ts`: `compactReportSnapshot` (`:48-57`) meneruskannya ke web Laporan.
  - `components/phase7-report-workspace.tsx`: `toReport()` (`:1226-1259`) memetakan field; `ReportPreview` (`:1261-1336`) menampilkan bagian baru.
  - `lib/phase7-files.ts`: `reportRows()` menyisipkan **RINGKASAN BUKTI OBSERVASI (DISETUJUI)** setelah `AREA PENGEMBANGAN` (`:434-437`) dan sebelum `REKOMENDASI TINGKAT LANJUT` (`:474`).
- Bagian itu hanya muncul bila `evidenceSummary` tidak kosong dan `evidenceSummaryApprovedAt` ada. Snapshot lama immutable, jadi rapor lama tidak berubah.
- `evidence_references` tetap di `privateSources`, tidak dipindah ke snapshot publik.

### 3.6 Pengujian

- Unit test baru `tests/evidence-analysis.test.ts`, didaftarkan di `npm run test:phase6` pada `package.json:20`:
  - normalisasi, stopword, dan batas kata saat memotong kutipan;
  - kutipan `excerpt_raw` benar-benar ada di teks sumber;
  - kode kanonik versus sinonim (`uncertain`) dan bucket `lainnya`;
  - redaksi token utuh, termasuk nama bertumpang tindih (`Ali` vs `Alif`) dan NIM;
  - draf tidak memuat skor, angka kelulusan, atau klaim karakter;
  - dua versi rubrik dengan nama berbeda menghasilkan `config_hash` berbeda;
  - deterministik: input identik menghasilkan output identik.
- Penguji SQL baru `supabase/tests/evidence_analysis_rls.sql`, ditambahkan ke array di `scripts/run-sql-tests.sh:11-21`, dengan `begin; … rollback;` mengikuti `supabase/tests/is_assessment_moderator.sql:4,62`. Admin dan moderator lolos; `bidang_kader`, Observer non-koordinator, dan `anon` ditolak. Dijalankan hanya di DEV yang memakai Supabase lokal `127.0.0.1:54322`; `npm run check` tidak menjalankannya.
- Data produksi ditarik **read-only** memakai SSH key yang sudah ada, dibatasi pada `public.assessment_ratings`, `public.participants`, dan tabel `rubric_*`. Tidak ada `auth.*`, Storage, atau kredensial yang diunduh. Berkas mentah disimpan di direktori session-owned `/tmp/opencode/imm-prod-evidence-<tanggal>/`, tidak masuk git, dan dihapus setelah QA dengan catatan di `HANDOVER.md`. Fixture di repo hanya memakai data buatan, tanpa nama, NIM, komisariat, atau kutipan yang dapat dikenali.
- QA browser lokal: halaman analisis, jalankan analisis pada data simulasi DEV, sunting dan setujui draf, tolak draf lain, coba finalisasi tanpa persetujuan dan pastikan ditolak, finalisasi setelahnya, unduh PDF, pastikan teks yang disetujui muncul dan yang ditolak tidak muncul.
- QA tambahan: run ulang mengunci draf lama; akses URL langsung untuk Kader, Observer, dan IoT ditolak; hash konfigurasi berubah saat versi rubrik berbeda.
- `npm run check`, `npm run build`, dan `npm run test:sql` hijau.
- Baseline PDF: prosedur `docs/RENCANA-LAYOUT-PDF.md:108-119` diikuti. Baseline lama disalin ke `docs/archive/`, baris baru ditambahkan ke `docs/baseline-pdf-sha256.csv` dengan `audit_id` dan `source` baru, baris lama tidak ditimpa. Karena snapshot lama immutable, perbandingan memakai snapshot uji yang sama sebelum dan sesudah generator.

### 3.7 Deploy

1. Backup aplikasi, `.env.production`, dan dump database ke direktori ber-timestamp di `/home/ubuntu/imm-deploy-backups/`.
2. Pasang migrasi baru di produksi lewat SQL Editor. Pemeriksaan produksi bersifat baca saja: keberadaan tabel, kolom, policy, grant, dan jumlah baris. Tidak ada berkas penguji SQL yang dijalankan di produksi, sesuai `docs/DEPLOYMENT.md:36`.
3. `git push origin main`.
4. `rsync` tanpa `--delete` dan tanpa `.env*` sesuai `docs/DEPLOYMENT.md:48-57`.
5. `npm ci --include=dev`, `npm run build`, `pm2 restart imm --update-env`. Cek hash dan mode `.env.production` tidak berubah.
6. Smoke 13 halaman plus `/dashboard/analisis-bukti`; cek 5xx di log nginx dan `imm.error.log`.
7. Tidak ada penulisan data produksi saat smoke. Tombol "Jalankan analisis" di produksi belum ditekan sampai pemilik memintanya.

### 3.8 Dokumen yang diperbarui

Urutan mengikuti `docs/STATUS-PRODUKSI-SATU-VERSI.md` sebagai otoritas:

1. `docs/STATUS-PRODUKSI-SATU-VERSI.md`: kode aktif, migrasi baru, verifikasi, hasil smoke.
2. `BLUEPRINT.md`: keputusan fitur analisis bukti dan batasannya.
3. `HANDOVER.md`: ringkasan sesi, status, dan penghapusan berkas data prod lokal.
4. `docs/DEPLOYMENT.md`: status kode aktif bila berbeda.
5. `README.md` dan `docs/baseline-pdf-sha256.csv` bila perlu.

## 4. Risiko yang diketahui

- Pencocokan kata tidak memahami konteks, sindiran, atau makna kultural. Hasil adalah bantuan, bukan temuan resmi.
- Kutipan verbatim bisa memuat nama atau informasi pengenal lain. Redaksi memakai daftar nama dan NIM peserta kegiatan serta pencocokan token utuh; sifatnya terbaik dan tetap perlu diperiksa koordinator.
- Nama Observer sengaja dipertahankan karena bukti memang beratribusi penulis dan aksesnya terbatas.
- Mengubah struktur PDF berarti mengubah sidik PDF. Baseline diperbarui dengan sengaja, bukan dengan mengabaikan kegagalan uji.
- Produksi memakai HTTP polos. Fitur ini tidak menambah pengiriman data ke pihak ketiga.

## 5. Status

Revisi 1 selesai. Masuk ke implementasi.

## 6. Addendum 10 Desember 2026 — anggaran final

Template awal menghasilkan dinding teks di rapor: draf per materi menempelkan kutipan sampai 240 karakter, lalu delapan materi digabung polos dengan penanda draf ikut terbawa. Keputusan 10 Desember 2026 di `BLUEPRINT.md` menetapkan satu anggaran final per peserta lintas semua materi (`EVIDENCE_SUMMARY_MAX_CHARS = 900`, maksimal 6 poin, kutipan final maksimal 90 karakter di batas kata). Layar verifikasi koordinator tetap memakai kutipan penuh dan status lemah; hanya teks disetujui yang dipendekkan sebagai poin per tema. Persetujuan menolak teks yang melebihi anggaran. Finalisasi menggabungkan duplikat lintas materi dan menyimpan provenance per materi di snapshot. `CODEBOOK_VERSION` tetap `"1"` karena aturan pencocokan dan sinonim tidak berubah.
