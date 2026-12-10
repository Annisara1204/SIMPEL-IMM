# Revamp Visual Mengikuti eRapor SMK — Token dan Pemetaan Halaman

Tanggal: 10 Desember 2026. Sumber visual: screenshot di Panduan Lengkap eRapor SMK (267 halaman, SHA-256 `9ef4abed…49`, disimpan sebagai teks+hash di `docs/revamp-kajian-erapor-sms/`). Halaman cetak = halaman PDF − 14.

## Keputusan token (mockup gerbang visual, dibaca berdampingan dengan screenshot asli)

Identitas maroon IMM (`#8b1e3f`) dan arah editorial lama digantikan sistem biru eRapor untuk shell, dashboard, tabel, formulir, dan PDF, atas instruksi pemilik 10 Desember 2026. Yang tidak berubah: semua label Batch 1, skor, rumus, kategori, coverage, moderasi, snapshot, dan aturan akses.

| Token | eRapor (sampel screenshot) | Diadopsi di IMM |
|---|---|---|
| Sidebar | Navy `#043874`, teks putih | `app/styles/shell.css`: gradien `#043874 → #032c5c`, teks `#dbeafe`, item aktif `#0b5cad` putih |
| Header atas | Gradien biru → teal `#0b5cad → #028ea3`, teks putih, bar tipis | `.topbar` gradien sama, tinggi 56px |
| Primary/tombol | Biru `#0b5cad`, radius kecil | `--color-primary: #0b5cad`, `--color-primary-dark: #043874` di `app/styles/tokens.css` |
| Kanvas/panel | Abu terang `#e9edf2`, panel putih border tipis | `--canvas: #e9edf2`, border `#d3dae3` |
| Kartu metrik | Tile solid ungu/hijau/merah/navy/oranye, angka putih | Varian solid di `.users-metrics-grid` (`app/styles/views.css`): ungu `#6d28d9`, biru `#2563eb`, hijau `#16a34a`, amber `#b45309`, merah `#b91c1c`, default navy `#1e40af` |
| Tabel | Header navy teks putih, baris padat | `.table` dan `.competency-matrix thead th` header `#043874` putih, sel 8×10px |
| Huruf | Sans seragam Arial/Helvetica | `app/styles/base.css`: Arial, Helvetica, sans-serif untuk isi dan judul |
| PDF cetak | Formal navy/hitam, tabel padat | Palet `lib/phase7-files.ts`: navy `#043874`, header tabel navy teks putih; isi, angka, dan status tidak berubah |

Lebar sidebar 250px dipertahankan (proporsi eRapor ±18% pada 1280px).

## Pemetaan halaman

| Halaman eRapor | Halaman IMM | Diadopsi | Sengaja tidak diadopsi |
|---|---|---|---|
| Dashboard Administrator (PDF 33/19) | Dashboard Admin Sistem | Sidebar navy, header gradien, tile metrik solid, panel putih | Menu Dapodik, Backup, domain sekolah — tidak ada di IMM |
| Dashboard Guru (PDF 155/141) | Dashboard Observer/Instruktur | Tile metrik solid, panel padat | Kartu Rombel/Mapel/Ekskul, Menu Wali Kelas — false friend (glosarium) |
| Input Nilai (PDF 160–161, 165) | Observasi | Panel putih, tabel/formulir padat header navy, tombol biru | Ketik nilai akhir 0–100 dan checklist TP — tetap skor indikator 1–5, N/O, autosave, moderasi |
| Status/Statistik (PDF 108–109, 196) | Penilaian + progres Laporan | Tabel padat header navy | Tombol hiasan Copy/Excel/Pdf/Print/Show rows — hanya ekspor IMM nyata yang terpasang; Semester/Mapel tidak diadopsi |
| Cetak Rapor (PDF 240–241, 249) | Laporan & Rapor + PDF | Palet navy/hitam formal pada PDF | Pengaturan kertas/margin dan TTD Kepala Sekolah/Wali — domain sekolah, tidak ada di DAD |

## Batas yang tidak berubah oleh revamp visual

Label Batch 1 (Admin Sistem, Observer, Materi, Tahap, Peserta, Indikator, “Batalkan terbit”, dua bentuk `follow_up`), skor 1–5, N/O bukan nol, coverage ≥80%, rumus `(skor aspek / 5) × bobot`, tampilan 1 desimal, snapshot 2 desimal, kategori 60/75/90, moderasi manual selisih ≥2, keputusan manual, snapshot immutable, Bidang Kader hanya rekap, IoT tidak melihat rekap lengkap (pengecualian Peringkat), publik ambang 10, akun Peserta menunggu domain/TLS. Tidak ada Batch 3 skema/RLS/RPC dan tidak ada dependency baru.
