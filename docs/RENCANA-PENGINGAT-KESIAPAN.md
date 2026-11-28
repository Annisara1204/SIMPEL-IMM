# Rencana — Pengingat kesiapan data (non-blocking)

**Tanggal:** 29 November 2026
**Status:** Diimplementasi, diuji lokal, dan di-deploy 29 November 2026 pukul 04:38 CST sebagai commit `f760466`.

## Masalah dan keputusan

Pengguna sering mengira data hilang, padahal ada prasyarat yang belum dipenuhi sendiri: draf belum disetujui, coverage belum 80%, snapshot belum final/publish, atau jumlah materi kurang dari dua. Pesan "Belum ada data" dan tombol mati tidak menjelaskan sebab maupun tindakan berikutnya.

| Keputusan pemilik | Pilihan |
|---|---|
| Lokasi | Kartu ringkas di dashboard **dan** pengingat inline di Evaluasi, Laporan, Peringkat |
| Tombol belum bisa dipakai | Tetap terlihat dan bisa diklik; klik menjelaskan alasan serta tautan perbaikan |
| Tutup pengingat | Boleh, hanya untuk sesi browser saat ini |
| Sumber aturan | Tabel konfigurasi baru yang bisa diatur Admin Sistem |
| Rilis | Push dan deploy setelah QA |

Batasan dari riset: jangan menambah modal untuk pengingat biasa. Banner persisten lebih tepat daripada toast karena pengguna perlu bertindak. Tombol mati harus tetap bisa difokus (`aria-disabled`) dan memberi penjelasan. Empty state harus menjawab: ini apa, kenapa kosong, apa langkah berikutnya, apa yang terjadi setelah tindakan. Modal dipertahankan hanya untuk aksi berat seperti terbit dan batal terbit.

Sumber riset: NN/g 10 Usability Heuristics (status sistem, pencegahan error, bantu pulihkan error); LogRocket Modal UX (Nov 2026); Useberry Empty State (Aug 2026); Smart Interface Design Patterns — Disabled Buttons; Accessibility Guide — Accessible Notifications (Aug 2026).

## Desain

### 1. Tabel konfigurasi `readiness_notice_rules` (migrasi baru)

- `id uuid`, `code text unique`, `title text`, `message text`, `action_label text`, `action_href_template text`, `roles text[]`, `surfaces text[]`, `priority integer`, `enabled boolean`, timestamps, `created_by`/`updated_by`.
- `action_href_template` boleh berisi `{eventId}`, `{participantId}`, `{versionId}`, `{materialId}`; diganti di server, hanya dengan nilai UUID tervalidasi.
- RLS: SELECT untuk `authenticated` (teks aturan umum, bukan data privat); INSERT/UPDATE/DELETE hanya `admin_system`. `anon` dicabut.
- Rollback file disediakan.
- Seed enam aturan melalui migrasi: `evaluation_not_saved`, `coverage_below_minimum`, `recommendation_unapproved`, `evidence_summary_unapproved`, `report_not_published`, `ranking_min_materials`, plus `no_event_assignment` untuk dashboard.

### 2. Mesin aturan di kode

`lib/readiness-notices.ts` (murni, dapat diuji):
- `type ReadinessFlag = string`
- `buildReadinessNotices({rules, flags, role, surface, params})`: menyaring aturan yang aktif, sesuai peran dan surface, serta flag bernilai true; mengganti placeholder tautan; mengurutkan berdasarkan `priority`; mengembalikan DTO `{id, title, message, actionLabel, href}`.
- Tidak ada data privat dalam teks aturan; data privat tetap dicek di RLS/RPC seperti sekarang.

Flag dihitung di tiap halaman dari data yang sudah ada:
- Dashboard: `no_event_assignment`, `evaluation_waiting_finalize`, `report_waiting_publish` (hanya untuk Admin/koordinator).
- Evaluasi: `evaluation_not_saved`, `coverage_below_minimum`, `recommendation_unapproved`, `evidence_summary_unapproved`.
- Laporan: `report_not_published`.
- Peringkat: `ranking_min_materials`, `no_final_snapshot`.

### 3. Tampilan

`components/readiness-notices.tsx` (client):
- Banner persisten `role="status"` (bukan toast, bukan modal), satu per pengingat, maksimal tiga yang tampil.
- Tombol tutup menyimpan kunci `ruleId + surface + eventId` di `sessionStorage`, sehingga hilang sampai halaman dibuka lagi di sesi lain.
- Setiap banner memuat alasan singkat, langkah berikutnya, dan tautan aksi.
- Tidak memindahkan fokus, tidak auto-dismiss.

`components/blocked-action-button.tsx` (client):
- Membungkus tombol aksi yang dapat diblokir.
- Saat `blocked=true`: `aria-disabled="true"` (bukan `disabled`), klik tidak menjalankan form action, melainkan menampilkan penjelasan inline dan tautan.
- Dipakai pada tombol finalisasi di `evaluation-decision-form.tsx` dan tombol terbit di `phase7-report-table.tsx`.

Halaman Admin baru `/dashboard/pengaturan-pengingat`:
- Tabel aturan, formulir edit untuk judul/pesan/label/tautan/prioritas/peran/surface/aktif, tombol simpan, dan tombol tambah aturan.
- Guard server: hanya `admin_system`.

### 4. Pengujian

- `tests/readiness-notices.test.ts`: filter peran/surface/flag, penggantian placeholder UUID, penolakan placeholder bukan UUID, urutan prioritas, batas tiga notice.
- `supabase/tests/readiness_notice_rules_rls.sql`: Admin bisa tulis, Observer/Kader hanya baca, `anon` tidak bisa.
- `npm run check`, `npm run build`, `npm run test:sql`.
- QA browser: banner muncul sesuai kondisi, tombol tutup hilang sampai sesi baru, tomblok mati memberi penjelasan, Admin bisa mengubah teks aturan dan hasilnya tampil.

### 5. Deploy

Selesai: backup `/home/ubuntu/imm-deploy-backups/20261129-043731/`, migrasi dipasang dan diverifikasi baca saja, push commit `f760466`, rsync tanpa `--delete`, build, pm2 restart ke-61, 16 halaman smoke 200 termasuk halaman pengaturan, QA browser produksi dengan Instruktur MoT.

## Risiko

- Teks aturan bisa salah arah bila flag dihitung dari data yang tidak lengkap; tiap aturan harus punya sumber flag yang jelas di kode.
- Terlalu banyak pengingat menjadi noise; dibatasi maksimal tiga per halaman dan satu kartu dashboard.
- `sessionStorage` hanya per tab; sesuai keputusan "ditutup sementara".
- Tidak ada data privat di tabel aturan; pengguna tetap dibatasi RLS saat mengikuti tautan.
