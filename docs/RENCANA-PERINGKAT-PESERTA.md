# Rencana — Halaman Peringkat Peserta

**Tanggal:** 28 November 2026
**Status:** Diimplementasi, diuji lokal, dan di-deploy 29 November 2026 pukul 00:32 CST sebagai commit `0d77fc3`.

## Keputusan pemilik

| Topik | Keputusan |
|---|---|
| Akses | Observer, Instruktur, dan Admin Sistem, sesuai penugasan kegiatan |
| IoT/Vice IoT | Boleh melihat halaman peringkat. Ini pengecualian dari aturan IoT yang tidak melihat rekap di Evaluasi Kolektif |
| Sumber nilai | Snapshot final saja, bukan agregasi sementara |
| Syarat | Minimal dua nilai materi per peserta |
| Tampilan | Peringkat, nama, komisariat, rata-rata. Tanpa kolom nilai per materi |
| Ekspor | Ya, Excel dengan kolom yang sama |

## Sumber yang dipakai

Halaman ini tidak membuat rumus baru. Aturan "rata-rata nilai materi" sudah ada di `lib/training-recap.ts:80-126` (`buildTrainingMatrix`) dan `lib/auto-competency.ts:52-210`. Perbedaannya: tabel rekap Evaluasi Kolektif mencampur nilai final dan sementara dengan label, sedangkan peringkat ini memakai snapshot final saja sesuai keputusan di atas.

Aturan yang dipertahankan:

- satu materi dengan beberapa versi aktif memakai versi terbesar;
- nilai satu materi adalah rata-rata sederhana dari seluruh snapshot final peserta untuk versi itu (`BLUEPRINT.md:74`);
- nilai akhir adalah rata-rata sederhana dari nilai materi yang tersedia, tanpa normalisasi bobot lintas versi;
- urutan menurun, nilai sama mendapat nomor peringkat sama;
- tie-break memakai nama peserta lalu ID peserta agar hasil deterministik.

## Berkas

**Baru**
- `lib/participant-ranking.ts` — fungsi murni `buildParticipantRanking`.
- `tests/participant-ranking.test.ts` — enam penguji.
- `app/dashboard/peringkat-peserta/page.tsx` — halaman dengan guard server dan pemilih kegiatan.
- `components/participant-ranking-export.tsx` — unduh Excel.
- `supabase/migrations/20261129010000_participant_ranking_rpc_v1.sql` dan rollback.
- `supabase/tests/participant_ranking_rpc.sql` — kontrak akses RPC.
- `supabase/migrations/20261129020000_revoke_evidence_guard_anon_v1.sql` — perbaikan grant fungsi internal dari fitur sebelumnya.

**Diubah**
- `lib/navigation.ts` dan `components/app-shell.tsx` — menu untuk tiga peran.
- `package.json` dan `scripts/run-sql-tests.sh` — pendaftaran tes.
- `BLUEPRINT.md`, `HANDOVER.md`, `docs/STATUS-PRODUKSI-SATU-VERSI.md` — keputusan dan status.

## Keamanan

`assessment_snapshots` hanya bisa dibaca Admin dan koordinator. Karena Observer dan IoT harus melihat peringkat, data diambil lewat RPC `get_ranking_sources` yang `security definer` dan hanya mengembalikan `participant_id`, `display_name`, `komisariat`, `rubric_version_ids`, `overall.score`, dan `finalized_at`. RPC menolak Kader, Peserta, `anon`, serta akun yang tidak ditugaskan ke kegiatan itu. Tidak ada bukti, catatan, atau skor individual Observer yang dikirim ke halaman.

## Verifikasi lokal

- `npm run check` exit 0: 100 tes lolos (14 + 17 + 42 + 27).
- `npm run build` exit 0; rute `/dashboard/peringkat-peserta` terdaftar.
- `npm run test:sql` 11/11 OK, termasuk kontrak RPC dan baseline keamanan.
- QA browser: Admin, Observer, dan Instruktur IoT melihat tabel; Kader dialihkan dari URL langsung.
- Data lokal DAD PK IMM FEB 2026: Angga Wahyudin 66,3 (peringkat 1), Fadilla Marta Kusuma 59,5 (peringkat 2), dua peserta tidak memenuhi syarat. Sesuai dengan snapshot final di basis data.
- Excel terunduh sebagai `Peringkat_DAD_PK_IMM_FEB_2026.xlsx` dengan lima kolom dan dua baris.

## Deploy

Selesai: backup aplikasi, env, dan database ke `/home/ubuntu/imm-deploy-backups/20261129-002815/`; dua migrasi terpasang dan diverifikasi baca saja; commit di-push; `rsync` tanpa `--delete`; `npm ci`; `npm run build`; `pm2 restart imm --update-env`; smoke 15 halaman semuanya 200; QA browser produksi dengan akun Observer QA.
