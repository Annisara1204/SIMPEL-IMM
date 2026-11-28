# Rencana — Rekap nilai per materi di rapor

**Tanggal:** 29 November 2026
**Status:** Diimplementasi, diuji lokal, dan di-deploy 29 November 2026 pukul 02:38 CST. Rincian deploy ada di `docs/STATUS-PRODUKSI-SATU-VERSI.md` §1.

## Masalah dari user aplikasi

- Rapor hanya menampilkan tabel aspek dan tabel indikator; tidak ada rekap nilai per materi.
- Grafik per materi hanya muncul bila ada minimal dua snapshot Published, sehingga peserta dengan satu snapshot merasa "tidak ada rekap".
- Materi Peribadahan memakai aspek berbeda (`Nilai Hafalan`, `Nilai Keibadahan`) dan tidak ikut terhitung di ringkasan final.

## Keputusan pemilik

Tampilkan **semua materi aktif** dengan penanda status:
- **Final** — angka diambil dari snapshot Published terbaru untuk versi rubrik itu.
- **Sementara** — angka dihitung dari agregat penilaian terkini, dinyatakan bukan hasil resmi, dan tidak mengubah snapshot.

Aspek Peribadahan tetap berdiri sendiri; tidak disatukan dengan enam aspek umum.

## Cara kerja

1. `lib/material-recap.ts` → `buildMaterialRecap` menghitung satu baris per versi rubrik Pelatihan aktif. Untuk versi final memakai `snapshot_data` (skor overall dan nama aspek); untuk versi lain memakai `get_event_assessment_summary` + `buildEvaluationPlan` + `calculateAspectAggregates` + `calculateOverallScore`, dengan ambang cakupan dari `assessment_scoring_policies`.
2. `app/dashboard/laporan/actions.ts` → `loadMaterialRecaps(eventId, participantIds)`: memeriksa akses `is_assessment_moderator`, mengambil versi aktif, rekap penilaian, policy, dan snapshot Published terbaru per peserta, lalu mengembalikan peta `participantId → rekap`.
3. `components/phase7-report-workspace.tsx` memasang rekap saat mengekspor PDF satuan dan ZIP massal.
4. `lib/phase7-files.ts` merender `REKAP NILAI PER MATERI` dengan kolom Materi, Nilai (0–100), Status, dan Aspek, plus catatan bahwa nilai sementara bukan hasil resmi.

Tidak ada migrasi basis data baru; RPC dan tabel yang dipakai sudah ada. Tidak ada bukti, catatan privat, atau skor Observer mentah yang dikirim ke PDF melalui jalur ini.

## Pengujian

- `tests/material-recap.test.ts`: tiga penguji (final vs sementara, cakupan belum lengkap tetap tampil, snapshot Peribadahan tidak digabung).
- `tests/phase7-files.test.ts`: satu penguji bahwa PDF memuat bagian, label status, nama aspek Peribadahan, dan angka.
- `npm run check` exit 0 dengan 115 tes lolos. `npm run build` exit 0.

## Deploy

Deploy disetujui pemilik dan dijalankan 29 November 2026 pukul 02:38 CST dari salinan kerja `/tmp/opencode/imm-material-recap` (tanpa `node_modules` dan `.env*`; build ID `eXUqtY6rFL_wHww-W6P5S`). Backup sebelum deploy: `/home/ubuntu/imm-deploy-backups/20261129-023753/`. `pm2 restart imm --update-env` → restart ke-59, online. Smoke 14 halaman 200 di port 3000 dan 8080; bundel server memuat `REKAP NILAI PER MATERI`; env tetap `0e854f9c` mode 600; log error tidak bertambah; 5xx `0`. Belum ada QA browser dengan akun setelah deploy. Tidak ada migrasi basis data.
