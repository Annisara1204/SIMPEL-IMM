# Verifikasi independen pecahan F-Kom — 11 Desember 2026

Pemeriksa: subagen verifier (baca-saja). Kode tidak diubah. Tidak ada klik
tulis: hanya login, baca DOM, dan screenshot. Checkbox tugas di produksi
tidak disentuh, dan sesi browser ditutup tanpa klik "Keluar". Nilai
kredensial tidak dicetak di laporan ini.

- Lokal: `http://localhost:3100/dashboard`, akun Komisariat QA lokal
  (kunci `QA_KOMISARIAT_*` di `.env.qa-test`).
- Produksi: `http://43.173.33.195:8080/dashboard`, akun Instruktur QA
  produksi (kunci `QA_QA_PROD_INSTRUKTUR_*` di `.env.qa-test`).
- Pecahan yang diuji: commit `4583023` "Ganti panel statis Komisariat
  dengan rekap RPC nyata" (HEAD lokal saat uji juga `4583023`).
- Ukuran layar uji: 1280x800 untuk kedua screenshot (diverifikasi dari
  berkas PNG dan dari `innerWidth`/`innerHeight` di browser).
- Catatan working tree: saat uji ada modifikasi belum-commit
  `app/page.tsx` dari sesi lain, bukan buatan pemeriksa dan tidak
  disentuh. Berkas dashboard tidak termasuk modifikasi itu.

## Vonis per butir

| # | Butir | Vonis |
|---|-------|-------|
| 1 | Lokal Komisariat: teks lama "Komisariat FEB · 8 materi" tidak tampil sebagai isi utama | TERBUKTI |
| 2 | Lokal Komisariat: teks lama "Belum tersedia" (huruf kapital) tidak tampil sebagai isi utama | TERBUKTI |
| 3 | Lokal Komisariat: nama komisariat akun "Komisariat Simulasi 01" tampil | TERBUKTI |
| 4 | Lokal Komisariat: kegiatan "Darul Arqam Dasar Simulasi" tampil dengan agregat jujur "Peserta terbit: 0 · Rata-rata: belum tersedia" | TERBUKTI |
| 5 | Produksi Instruktur: dashboard terbuka normal | TERBUKTI |
| 6 | Produksi Instruktur: tidak ada seksi Komisariat yang salah tampil | TERBUKTI |
| 7 | Produksi Komisariat: dashboard Komisariat di produksi | TIDAK BISA diuji |

Tidak ada butir berstatus TIDAK.

## Butir 1–4: lokal sebagai Komisariat QA

Login berhasil dan diarahkan ke `http://localhost:3100/dashboard`.
Header akun menampilkan "QA Lokal Komisariat 01" dengan label peran
"Komisariat".

Isi dashboard dari DOM (teks terbaca penuh, 733 byte): h1 "Kegiatan
komisariat Anda", subjudul "Ruang kerja Komisariat.", lalu satu kartu
"Rekap agregat untuk Komisariat Simulasi 01." Di dalam kartu itu:

- kegiatan "Darul Arqam Dasar Simulasi",
- "2026-10-24 — 2026-10-26" dan label "Lokasi Simulasi, Bandung",
- "Peserta terbit: 0 · Rata-rata: belum tersedia",
- catatan: "Nilai individu dan catatan observasi pribadi tidak
  ditampilkan di sini. Rekap hanya memuat agregat peserta yang
  rapornya sudah diterbitkan."

Hitungan kemunculan pada teks DOM lokal:

| Teks | Jumlah |
|------|--------|
| `Komisariat FEB · 8 materi` | 0 |
| `Komisariat FEB` | 0 |
| `8 materi` | 0 |
| `Belum tersedia` (kapital B) | 0 |
| `belum tersedia` (tidak peduli kapital) | 1 |
| `Komisariat Simulasi 01` | 1 |
| `Darul Arqam Dasar Simulasi` | 1 |
| `Peserta terbit` | 1 |
| `Rata-rata` | 1 |

Satu kemunculan "belum tersedia" huruf kecil itu adalah nilai Rata-rata
pada baris agregat, bukan isi utama lama. Itu sesuai batas tugas:
lokal tidak punya snapshot terbit, jadi 0 peserta terbit dan rata-rata
belum tersedia adalah tampilan yang jujur.

Menu sidebar lokal: `Dashboard`, `Pengajuan Peserta`,
`Profil Instruktur`, `Profil saya`.

Bukti visual dibaca langsung: `local-komisariat-dashboard-1280x800.png`
(1280x800). Pada gambar itu terlihat nama "Komisariat Simulasi 01",
kegiatan "Darul Arqam Dasar Simulasi", dan baris "Peserta terbit: 0 ·
Rata-rata: belum tersedia". Tidak ada teks "Komisariat FEB · 8 materi".
Lebar halaman bersih: `scrollWidth == clientWidth == 1280`, tinggi
halaman 800 px pada viewport uji.

## Butir 5–6: produksi sebagai Instruktur QA

Login berhasil dan diarahkan ke `http://43.173.33.195:8080/dashboard`.
Header akun menampilkan "QA Prod Instruktur MoT" dengan label peran
"Instruktur".

Urutan heading dari DOM (nama peserta dan nilai peserta tidak dicatat
di laporan ini):

1. `Rekap hasil penilaian` (h1, "Ruang kerja Instruktur.")
2. `Yang perlu ditindaklanjuti`
3. `Tugas sesuai subrole`
4. `Peserta kegiatan`
5. `Hasil penilaian`
6. `Ringkasan kegiatan dan hasil final`
7. `Monitoring per kegiatan`

Dashboard terbuka normal dengan seksi-seksi Instruktur tersebut.
Pencarian di seluruh teks DOM produksi (11.437 byte):

| Teks | Jumlah baris |
|------|--------------|
| `komisariat` (tidak peduli kapital) | 0 |
| `Komisariat FEB · 8 materi` | 0 |
| `Komisariat Simulasi 01` | 0 |
| `Darul Arqam Dasar Simulasi` | 0 |
| `Kegiatan komisariat Anda` | 0 |
| `Rekap agregat untuk` | 0 |
| `Peserta terbit` | 0 |

Jadi tidak ada seksi Komisariat yang salah tampil untuk Instruktur,
baik di isi utama maupun di menu yang terbaca dari DOM.

Bukti visual: `prod-instruktur-dashboard-1280x800.png` (1280x800).
Pada gambar itu terlihat h1 "Rekap hasil penilaian" dan kartu "Yang perlu
ditindaklanjuti" serta "Tugas sesuai subrole". Checkbox tugas terlihat
di gambar tetapi tidak disentuh pemeriksa.

## Butir 7: dashboard Komisariat produksi — TIDAK BISA diuji

Di produksi tidak ada akun Komisariat yang dapat dipakai pemeriksa,
dan tugas melarang membuat akun di produksi. Bukti dari nama kunci
saja (nilai tidak dibuka untuk laporan): di `.env.qa-test` kunci
berkata KOMISARIAT hanya `QA_KOMISARIAT_EMAIL` dan
`QA_KOMISARIAT_PASSWORD`, yaitu akun lokal pada butir 1–4. Kunci
produksi yang ada hanya `QA_QA_PROD_OBSERVER_A_*`,
`QA_QA_PROD_OBSERVER_B_*`, `QA_QA_PROD_INSTRUKTUR_*`, dan
`QA_QA_PROD_KADER_*`. Tidak ada kunci produksi Komisariat.

Karena itu perilaku dashboard Komisariat di produksi tidak dibuktikan
pada pemeriksaan ini. Vonis: TIDAK BISA (bukan TIDAK, bukan gagal).
Yang terbukti untuk produksi hanya sisi Instruktur pada butir 5–6:
dashboard normal dan seksi Komisariat tidak bocor ke peran Instruktur.

## Kesimpulan

6 butir TERBUKTI, 1 butir TIDAK BISA diuji (dashboard Komisariat
produksi, karena tidak ada akun Komisariat produksi), 0 butir TIDAK.
Bukti berkas pada folder yang sama: dua PNG 1280x800 di atas.
