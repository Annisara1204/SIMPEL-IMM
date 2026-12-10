# Verifikasi independen Batch G1 — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026, sekitar 04:15 sampai 04:18 WIB. Target: `http://43.173.33.195:8080/` (produksi, commit `f6f3d47` terdeploy menurut brief penugasan; hash commit di server tidak dibaca langsung oleh pemeriksa ini).

Pemeriksa ini tidak mengedit kode. Uji baca-saja: klik yang dilakukan hanya login QA, navigasi, membuka satu rincian `<details>` di Kerangka agar badge terlihat, menggulir halaman, dan mengunduh PDF Albian lewat tombol baca. Tombol Excel, PDF laporan kegiatan, ZIP massal, checkbox baris, Terbitkan, dan Batalkan terbit tidak diklik.

## Cara uji

- Browser: `agent-browser` (Chrome via CDP), sesi `batchg-verif-ins-20261211` dan `batchg-verif-obs-20261211`, viewport 1280×800.
- Akun: vault `rev05-instruktur` (`qa-prod-instruktur@imm-observer.invalid`, topbar "QA Prod Instruktur MoT — Instruktur") dan vault `rev05-observer` (`qa-prod-observer-a@imm-observer.invalid`, topbar "QA Prod Observer A — Observer"). Kata sandi tidak ditulis di berkas ini.
- Kelas dan warna dibaca lewat `eval`: `classList`/`className` DOM dan `getComputedStyle(el).backgroundColor`. Token dibaca dari `getComputedStyle(document.documentElement).getPropertyValue('--color-primary')`.

## Butir 1 — Kerangka: badge rubrik, token brand, dan cek /dashboard/penilaian

**Vonis: TERBUKTI untuk Kerangka + token. Subcek /dashboard/penilaian: TIDAK BISA dengan akun QA Instruktur/Observer.**

### 1a. /dashboard/kerangka sebagai Instruktur QA

Hasil `eval` pada DOM yang sudah termuat penuh (`h1` = `Kerangka DAD`):

- Badge berteks rubrik di DOM: **83**.
  - Persis `Rubrik tersedia`: **56** — dari kartu `competency-context-mapping` (peta konteks materi/aktivitas).
  - `Rubrik v1 tersedia`: **27** — dari kartu pratinjau indikator `competency-rubric-card`; ini nama versi pada badge.
  - `Rubrik belum tersedia`: **0**.
- Kelas berbeda pada ke-83 badge itu hanya satu: `badge badge--published` (**83/83** memakai kelas `badge--*`).
- Background berbeda hanya satu: **`rgb(237, 247, 240)`** (**83/83**). Warna teks: `rgb(37, 115, 74)`. Badge transparan (`rgba(0, 0, 0, 0)`): **0/83**.

Contoh terukur (Instruktur QA):

| Teks badge | Kartu | Judul dalam kartu | className | computed backgroundColor |
|---|---|---|---|---|
| `Rubrik tersedia` | `competency-context-mapping` | Pemahaman terhadap materi | `badge badge--published` | `rgb(237, 247, 240)` |
| `Rubrik tersedia` | `competency-context-mapping` | Pemahaman nilai-nilai Islam | `badge badge--published` | `rgb(237, 247, 240)` |
| `Rubrik v1 tersedia` | `competency-rubric-card` | Pemahaman terhadap materi | `badge badge--published` | `rgb(237, 247, 240)` |

Catatan render: ke-56 badge `Rubrik tersedia` berada di dalam rincian konteks yang tertutup secara default, jadi hitungan di atas adalah hitungan DOM ter-render (`eval` tetap memberi kelas dan computed style). Untuk bukti visual, pemeriksa membuka rincian pertama (Materi Keislaman); badge kemudian terlihat nyata di kartu seperti pada `verif-01-kerangka-instruktur-badge-1280.png`.

### 1b. /dashboard/kerangka sebagai Observer QA

Angka sama persis: total badge rubrik **83** (56 `Rubrik tersedia` + 27 `Rubrik v1 tersedia` + 0 belum), **83/83** kelas `badge badge--published`, distinct background hanya `rgb(237, 247, 240)`, transparan **0**. Contoh Observer pertama: `Rubrik tersedia`, kartu `competency-context-mapping`, judul "Pemahaman terhadap materi", `badge badge--published`, `rgb(237, 247, 240)`; contoh versi Observer: `Rubrik v1 tersedia`, kartu `competency-rubric-card`, kelas dan background sama.

### 1c. Token brand

Pada kedua peran, computed `--color-primary` pada `:root` adalah **`#8b1e3f`** dari nilai yang diminta. Nilai pendamping terukur pada Instruktur: `--color-primary-dark` = `#64142d`.

### 1d. /dashboard/penilaian sebagai Instruktur/Observer QA — TIDAK BISA

URL langsung `http://43.173.33.195:8080/dashboard/penilaian` dibuka pada kedua sesi QA. Hasil akhirnya pada kedua peran: `location.href` = `http://43.173.33.195:8080/dashboard`, h1 yang sudah stabil `Rekap hasil penilaian`, dan kartu versi rubrik **0** di DOM. Jadi kartu rubrik halaman Penilaian tidak ter-render untuk akun QA Instruktur/Observer. Pemeriksa tidak memakai akun Admin asli (`imm-prod`) karena brief membatasi uji pada Instruktur/Observer QA produksi. Bukti nama versi yang tersedia pada sesi ini adalah badge `Rubrik v1 tersedia` di Kerangka pada 1b/1a di atas.

## Butir 2 — /dashboard/laporan sebagai Instruktur: kelas tombol ekspor dan PDF per baris

**Vonis: TIDAK sepenuhnya.** Kontrol ekspor pada seksi "Ekspor dan laporan" dan tombol PDF baris *Diterbitkan* terbukti memakai `btn`, dan `export-button` bersih 0 di seluruh DOM. Tetapi pembacaan literal "semua tombol PDF per baris" gagal: 2 dari 3 tombol berteks `PDF` per baris tidak punya kelas `btn` sama sekali (keduanya tombol blokir baris Final-belum-terbit). Rincian angka di bawah, supaya lingkup vonisnya jelas.

### 2a. Seksi "Ekspor dan laporan" (Instruktur QA)

Kelima tombol ekspor yang tampil:

| Teks tombol | className |
|---|---|
| `Unduh Excel rekap peserta` | `btn btn--outline` |
| `Unduh Excel rekap per materi` | `btn btn--outline` |
| `Unduh Excel internal Observer` | `btn btn--outline` |
| `Unduh Excel evaluasi akhir` | `btn btn--outline` |
| `Unduh PDF laporan kegiatan` | `btn btn--primary btn--blocked` |

Hitungan: **5/5** memakai kelas `btn`; **0/5** memakai nama kelas yang mengandung `export-button`. Keempat tombol Excel dan tombol PDF kegiatan berstatus tidak disabled pada tampilan ini (`Unduh PDF laporan kegiatan` bukan `aria-disabled`, karena sudah ada rapor Final/Diterbitkan). Screenshot: `verif-02-laporan-ekspor-instruktur-1280.png`.

### 2b. Tombol PDF per baris pada tabel "Peserta dan status rapor"

Tombol berteks persis `PDF` di tabel itu ada **3** pada tampilan uji:

| Baris | Status badge | className | aria-label / aria-disabled |
|---|---|---|---|
| Albian Nagata Putra Dhafiro | `Diterbitkan` (`badge badge--published`) | `btn btn--outline btn--sm` | `aria-label="Unduh PDF rapor Albian Nagata Putra Dhafiro · AIK"`, tidak disabled |
| Angga Wahyudin | `Final` (`badge badge--finalized`) | *(kosong, classList `[]`)* | `aria-disabled="true"` |
| Fadilla Marta Kusuma | `Final` (`badge badge--finalized`) | *(kosong, classList `[]`)* | `aria-disabled="true"` |

Jadi: tombol PDF per baris yang benar-benar mengunduh (baris Diterbitkan, 1 tombol) **TERBUKTI** memakai `btn`. Tetapi untuk semua tombol berteks `PDF` per baris hanya **1/3** yang memakai `btn`; 2 tombol blokir untuk baris Final-belum-terbit tidak punya kelas apa pun. Screenshot tabel: `verif-02b-laporan-barispdf-instruktur-1280.png` (tombol Albian di tepi kanan baris pertama; baris Angga dan Fadilla di bawahnya).

### 2c. Pemindaian seluruh DOM

- `document.querySelectorAll('.export-button').length` = **0**.
- Pemindaian semua elemen: elemen yang `classList`-nya mengandung nama kelas `export-button` = **0**.

### 2d. Catatan di luar daftar brief

Tombol `Unduh semua rapor (1) (ZIP)` di kepala tabel yang sama juga tampil dengan className kosong pada tampilan uji. Tombol ini tidak termasuk daftar butir tugas ("Unduh Excel...", "Unduh PDF laporan kegiatan", "PDF per baris"), jadi tidak dihitung dalam vonis 2a sampai 2c; dicatat agar tidak terlewat bila lingkupnya diperluas.

## Butir 3 — Unduh PDF Albian lewat tombol baca

**Vonis: TERBUKTI — SHA-256 sama persis dengan yang diminta.**

- Cara: snapshot menemukan tombol `Unduh PDF rapor Albian Nagata Putra Dhafiro · AIK` (ref `@e455` pada sesi ini), lalu `agent-browser download` ke `verif-03-rapor-albian-batch-g.pdf` di folder ini.
- Ukuran: **18.330 byte**; `pdfinfo`: 2 halaman, A4 (595×842 pt), PDF 1.4, tidak terenkripsi.
- SHA-256 terhitung sesi ini (`sha256sum`):
  `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`
- SHA-256 yang diminta brief:
  `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`
- Hasil bedah: identik, beda 0 karakter. Isi awal PDF (judul `RAPOR PERKEMBANGAN PESERTA DAD IMM`, nama Albian Nagata Putra Dhafiro, nilai 31.0/100, keputusan Perlu Pembahasan Lanjutan, status Diterbitkan) cocok dengan baris Laporan pada butir 2b.

Batas: unduhan lewat tombol baca adalah aksi yang diminta brief; pada sistem produksi unduhan semacam ini lazimnya menambah baris audit ekspor, tetapi sesi ini tidak mengklik Terbitkan/Batalkan terbit dan tidak menjalankan aksi tulis lain.

## Ringkasan vonis

| Butir | Vonis | Angka kunci |
|---|---|---|
| 1. Badge rubrik Kerangka + token brand | **TERBUKTI** (Instruktur/Observer QA); subcek Penilaian **TIDAK BISA** | 83 badge (56 `Rubrik tersedia` + 27 `Rubrik v1 tersedia`), 83/83 `badge badge--published`, background `rgb(237, 247, 240)`, transparan 0/83; `--color-primary` pada `:root` = `#8b1e3f` pada kedua peran. `/dashboard/penilaian` untuk kedua QA berhenti di `/dashboard` (0 kartu versi) |
| 2. Kelas tombol ekspor Laporan | **TIDAK sepenuhnya** | Seksi ekspor 5/5 `btn` dan 0 `export-button`; PDF per baris Diterbitkan (Albian) `btn btn--outline btn--sm`; tetapi PDF per baris keseluruhan hanya 1/3 ber-`btn` (2 tombol blokir Final-belum-terbit classList kosong). Seluruh DOM: `export-button` 0 elemen |
| 3. Hash PDF Albian | **TERBUKTI** | 18.330 byte, 2 halaman; SHA-256 `2173c721…47aa1`, identik dengan hash diminta |

## Berkas bukti di folder ini

- `verif-01-kerangka-instruktur-badge-1280.png` — Kerangka Instruktur, rincian Materi Keislaman dibuka; badge `Rubrik tersedia` terlihat di tiap kartu indikator.
- `verif-02-laporan-ekspor-instruktur-1280.png` — seksi "Ekspor dan laporan" Instruktur: empat tombol Excel dan `Unduh PDF laporan kegiatan` marun (`btn--primary`).
- `verif-02b-laporan-barispdf-instruktur-1280.png` — tabel "Peserta dan status rapor": baris Albian Diterbitkan dengan tombol `PDF`, baris Angga dan Fadilla Final-belum-terbit di bawahnya.
- `verif-03-rapor-albian-batch-g.pdf` — PDF Albian hasil unduhan sesi ini (butir 3).

Tidak ada kode yang diubah pada uji ini. Perubahan sesi ini hanya berkas REPORT.md, PNG, dan PDF bukti di folder `batch-g/verifier/`.
