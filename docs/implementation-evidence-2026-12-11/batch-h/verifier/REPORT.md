# Verifikasi independen Batch H + F-Pub revamp — 2026-12-11

Pemeriksa: subagen verifier independen (bukan penulis commit).
Commit yang diperiksa: `07000ad` + pelengkap G `2ebe690` (sudah terdeploy, sesuai tugas).
Tanggal uji: 2026-12-11.

Cara uji:

- Produksi dibaca saja. Tidak ada klik tulis di produksi.
- Lokal hanya untuk baca halaman dan kueri baca basis data.
- Kredensial tidak dicetak di laporan ini.

## Ringkasan vonis

| Butir | Isi | Vonis |
| --- | --- | --- |
| 1 | Halaman publik produksi `/` tanpa login | **TERBUKTI** |
| 2 | Halaman penilaian produksi `/dashboard/penilaian` sebagai Admin | **TERBUKTI** |
| 3 | Isi basis data lokal (versi rubrik, hasil tes, peserta) | **TERBUKTI** |
| 4 | Halaman Impor Tes lokal sebagai Admin | **TERBUKTI** |

## Butir 1 — Halaman publik produksi

Alamat: `http://43.173.33.195:8080/`, dibuka tanpa login (sesi browser baru).

Bukti dari teks halaman (`document.body.innerText`):

- `hasProfil: true` — seksi **Profil Instruktur** ada.
- `hasPlaceholder: true`, jumlah kemunculan `Nama Instruktur (simulasi)`: **2**.
- `hasJadwalDAD: false`, dan pencarian kata `jadwal` (huruf besar/kecil): **tidak ditemukan**.
- `hasDataBelum: true` — agregat tertulis **"data belum tersedia"** di panel Ringkasan peserta.
- `hasError: false` — tidak ada teks error/gagal memuat.
- Semua baris teks halaman adalah label umum (judul, batasan tampilan publik, placeholder).
  Tidak ada nama peserta dan tidak ada nilai individu.

Absennya "Jadwal DAD" bukan halaman error: alamat membalas HTTP 200, seksi lain
(Rekap penilaian publik, Ringkasan peserta, Batasan tampilan publik, Profil Instruktur)
termua​t normal, dan teks error tidak ada. Ini cocok dengan jadwal publik yang
memang diblokir untuk anon (RLS anon).

Bukti gambar: `prod-publik-1280.png` — terlihat "data belum tersedia" dan dua kartu
"Nama Instruktur (simulasi) / Placeholder tampilan".

**Vonis butir 1: TERBUKTI.**

## Butir 2 — Penilaian produksi sebagai Admin

Login: profil vault `imm-prod` (Admin Sistem). Alamat:
`http://43.173.33.195:8080/dashboard/penilaian`.

Yang terlihat:

1. Halaman termuat sebagai Admin. Langkah pertama wizard tampil:
   heading **"Pilih kegiatan DAD"** dengan dua kartu kegiatan.
2. Setelah memilih kegiatan (navigasi baca saja), tampil **"Pilih tahapan penilaian"**:
   1. Screening, 2. Pelatihan, 3. Rencana Tindak Lanjut.
3. Di tahap Pelatihan > materi Ke-IMM-an > jenis Observasi, kartu versi aktif tampil:
   **"Versi 1 · Aktif"** dengan tombol **"Arsipkan versi"** (jumlah tombol = 1).

Pemeriksaan dialog/fokus pada kartu versi aktif:

- `dialogCount: 0`, tidak ada dialog terbuka.
- Fokus aktif masih di `BODY` (bukan di dalam dialog).

Artinya tombol "Arsipkan versi" ada, dan membuka kartu **tidak** memicu dialog
konfirmasi/fokus. Tombol itu **tidak ditekan**.

Yang tidak dilakukan: tidak ada klik **Arsipkan**, **Pulihkan**, atau **Aktifkan**
apa pun. Navigasi yang dilakukan hanya memilih kegiatan, tahap, materi, dan jenis
penilaian (tautan GET).

Bukti gambar:

- `prod-penilaian-pilih-kegiatan.png` — wizard langkah pilih kegiatan.
- `prod-penilaian-versi-aktif.png` — kartu "Versi 1 · Aktif" dan tombol "Arsipkan versi".

**Vonis butir 2: TERBUKTI.**

## Butir 3 — Basis data lokal

Container: `supabase_db_imm-local`, kueri baca saja (`psql -At`).

Angka mentah hasil kueri:

```text
rubric_versions per version|status:
1|archived|1
2|active|1

test_results:1
participants:6
```

Rincian pendukung (agregat, tanpa nama):

- `rubric_versions`: total **2** baris, 1 kegiatan (`rubric_events:1`).
  - Versi 1 berstatus `archived`.
  - Versi 2 berstatus `active` (keadaan ini masuk rentang "draft/active hasil pulih").
  - Waktu buat versi 2: `2026-12-10 21:23:50.85206+00`.
- `test_results`: **1** baris, 1 `import_id`, dibuat `2026-12-10 21:27:31.701614+00`.
  Syarat tugas `count>=1` terpenuhi.
- `participants`: **6** baris. Nama tampilan berbeda: 5, kelompok nama duplikat: 1.
  Hitungan duplikat ini dihitung per kelompok tanpa mencetak nama apa pun.
  Syarat tugas `count>=6` terpenuhi (pas 6).

**Vonis butir 3: TERBUKTI.**

## Butir 4 — Impor Tes lokal sebagai Admin

Alamat: `http://localhost:3100/dashboard/impor-tes`.

Catatan cara login: profil vault lama `imm-admin-dev` ditolak di lokal
("Email atau kata sandi tidak cocok"). Login berhasil memakai akun Admin dari
`.env.qa-test` (nilai kredensial tidak dicetak). Setelah login, halaman impor termuat.

Yang terlihat di halaman:

- Heading **"Impor Hasil Tes"**, label "TAHAP 5 · DATA TES".
- Wizard/isian tampil: **Kegiatan** (pilihan), **Jenis nilai** (Pretest/Posttest),
  **Berkas Excel (.xlsx)**, tombol **"Baca berkas"**.
- **Riwayat impor** memuat 1 baris: waktu `11/12/2026, 04.27.31`, jenis `Pretest`,
  berkas `impor-uji-h.xlsx`, baris 1, dipakai 1. Baris ini cocok dengan
  `test_results = 1` pada butir 3.

Tidak dilakukan unggah ulang. Halaman hanya dibuka dan dibaca.

Bukti gambar: `local-impor-tes.png`.

**Vonis butir 4: TERBUKTI.**

## Berkas bukti di folder ini

| Berkas | Isi |
| --- | --- |
| `prod-publik-1280.png` | Halaman publik produksi |
| `prod-penilaian-pilih-kegiatan.png` | Wizard pilih kegiatan, produksi |
| `prod-penilaian-versi-aktif.png` | Kartu Versi 1 Aktif + tombol Arsipkan versi, produksi |
| `local-impor-tes.png` | Halaman Impor Hasil Tes lokal + riwayat impor |

## Batas pemeriksaan

- Produksi tidak diuji tulis sama sekali, sesuai larangan tugas.
- Keberadaan tombol "Arsipkan versi" diperiksa tanpa menekannya, jadi perilaku
  dialog setelah tombol ditekan **tidak** diuji di produksi pada pemeriksaan ini.
  Yang terbukti di produksi adalah: tombol ada, dan fokus dialog tidak terpicu
  hanya karena membuka kartu.
- Tidak ada kode yang diubah. Perubahan hanya berkas bukti dan laporan ini.
