# Rencana — Pengaman penerbitan rapor

**Tanggal:** 29 November 2026
**Status:** Diimplementasi, diuji lokal, dan di-deploy 29 November 2026 pukul 03:34 CST. Rincian ada di `docs/STATUS-PRODUKSI-SATU-VERSI.md` §1.

## Masalah

Satu klik "Terbitkan rapor" mengubah status menjadi Diterbitkan. Aplikasi belum punya konfirmasi maupun tombol pembatalan; rollback hanya bisa lewat database server.

## Keputusan pemilik

- Tambah konfirmasi sebelum publikasi, baik dari halaman Laporan maupun tombol gabungan "Setujui, finalisasi, terbitkan, dan unduh rapor" di Evaluasi.
- Tambah tombol **Batalkan terbit** untuk Admin Sistem/koordinator kegiatan.

## Cara kerja

1. `components/confirm-submit-button.tsx` — tombol submit klien yang memanggil `window.confirm` sebelum aksi Server Action berjalan.
2. `supabase/migrations/20261129030000_unpublish_assessment_report_v1.sql` — fungsi `unpublish_assessment_report(uuid)`: memeriksa kewenangan, menghapus baris `assessment_report_publications`, menulis audit `unpublished`. Constraint audit diperluas dengan aksi baru. Tidak menyentuh `assessment_snapshots` maupun `collective_evaluations`.
3. `app/dashboard/laporan/actions.ts` — `unpublishReport` memanggil RPC dan mengecek kegiatan aktif.
4. `components/phase7-report-table.tsx` — tombol "Batalkan terbit" hanya muncul pada baris Published untuk akun berwenang; konfirmasi menjelaskan bahwa PDF yang sudah terunduh tidak dapat ditarik kembali.

Status setelah pembatalan: **Final** (snapshot tetap ada), bukan Sementara. Audit `published`/`republished` lama tetap tersimpan sebagai jejak.

## Pengujian

- `npm run check` exit 0 (115 tes lolos), `npm run build` exit 0.
- `supabase/tests/unpublish_report_rls.sql` menguji kontrak statis, Admin bisa membatalkan, Bidang Kader ditolak, snapshot tidak terhapus, audit tercatat. Didaftarkan di `scripts/run-sql-tests.sh`. **Belum dijalankan** di mesin ini karena tidak ada DEV lokal.

## Deploy

Deploy disetujui pemilik dan dijalankan 29 November 2026 pukul 03:34 CST. Backup `/home/ubuntu/imm-deploy-backups/20261129-033406/`. Migrasi `20261129030000` terpasang; grant `EXECUTE` untuk `anon` dicabut setelah ditemukan dari default privileges Supabase. `pm2 restart imm --update-env` restart ke-60, online. Smoke 14 halaman 200, bundel memuat tombol `Batalkan terbit`, env tetap `0e854f9c` mode 600, log error tidak bertambah, 5xx `0`. QA browser dengan akun belum dilakukan. Penguji SQL belum dijalankan di mesin ini (tidak ada DEV lokal).
