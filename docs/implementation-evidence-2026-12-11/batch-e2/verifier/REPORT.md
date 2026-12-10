# Verifikasi independen Batch E2 — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026, sekitar 03:56 sampai 03:58 WIB. Target: `http://43.173.33.195:8080/` (produksi, commit `64aab8e` terdeploy menurut brief penugasan; hash commit di server tidak dibaca langsung dari server oleh pemeriksa ini).

Pemeriksa ini tidak mengerjakan Batch E2 dan tidak mengedit kode (`app/`, `components/`, `lib/` tidak diubah). Baca-saja: tidak ada nilai yang diketik atau disimpan. Klik yang dilakukan hanya navigasi halaman, membuka grup "Pilih peserta", memilih peserta, membuka satu kartu observasi, dan tombol Tab/Enter pada /login.

## Cara uji

- Browser: `agent-browser` (Chrome via CDP), sesi `e2verif-b04644f9bb38`.
- Akun: vault `rev05-instruktur` (`qa-prod-instruktur@imm-observer.invalid`) untuk /dashboard/laporan dan /dashboard/evaluasi; vault `rev05-observer` (`qa-prod-observer-a@imm-observer.invalid`) untuk /dashboard/peserta dan /dashboard/observasi. Kata sandi tidak ditulis di berkas ini.
- Definisi "terlihat" untuk wadah tabel: `getBoundingClientRect()` lebar dan tinggi lebih dari 0, `display` bukan `none`, `visibility` bukan `hidden`. Jumlah yang kebetulan berada di dalam viewport saat tangkapan awal dilaporkan terpisah, karena wadah di bawah lipatan halaman tetap ter-render.
- Definisi "lengkap" untuk wadah: `role="region"`, `aria-label` terisi, dan `tabIndex` = 0.

## Butir 1 — /login pada 320px: Tab pertama, Enter, tombol "Tampilkan"

**Vonis: TERBUKTI.**

Viewport terukur 320×720. Sebelum Tab, `document.activeElement` adalah `BODY`. Satu kali tekan Tab dengan kunci keyboard nyata (`agent-browser press Tab`, bukan pemanggilan fokus lewat JavaScript) memindahkan fokus ke:

- tag `A`, kelas `skip-link`, teks `Lewati ke konten`, `href="#main-content"`;
- rect terukur 136×44 pada posisi (12, 12), yaitu terlihat di layar saat berfokus.

Screenshot `verif-01-login-320-skiplink-tab1.png` menunjukkan tautan "Lewati ke konten" tampil di kiri atas kartu login.

Tekan Enter lalu memindahkan fokus ke `MAIN` dengan `id="main-content"`, `tabIndex=-1`, kelas `login-page`; URL menjadi `http://43.173.33.195:8080/login#main-content`. Bukti: `verif-01b-login-320-setelah-enter.png`.

Tombol "Tampilkan" kata sandi, hasil `getBoundingClientRect()` pada 320px:

- teks tampil `Tampilkan`, `aria-label="Tampilkan kata sandi"`, `type="button"`;
- rect: x=179,06, y=442,39, lebar=79,94, **tinggi=44**;
- `min-height` terhitung `44px`.

Lebar halaman pada 320px: `scrollWidth=320`, `clientWidth=320` (selisih 0).

## Butir 2 — Wadah tabel pada Laporan, Evaluasi, dan Peserta

**Vonis: TERBUKTI.** Tidak ditemukan wadah `.competency-matrix-scroll` atau `.table-wrap` yang ter-render tanpa atribut lengkap pada ketiga halaman di bawah.

### 2a. /dashboard/laporan, Instruktur QA, 1280×800

Total wadah di DOM: **3**. Terlihat (definisi di atas): **3**. Lengkap: **3**. Tidak lengkap: **0**.

| # | Kelas | role | aria-label | tabIndex |
|---|---|---|---|---|
| 1 | competency-matrix-scroll | region | Tabel peta kompetensi peserta | 0 |
| 2 | competency-matrix-scroll | region | Tabel progres penilaian peserta | 0 |
| 3 | competency-matrix-scroll | region | Tabel status rapor peserta | 0 |

Ketiganya berada di bawah lipatan saat tangkapan awal (y terukur 1375, 1835, 2048; yang berada di viewport saat itu 0), jadi angka "terlihat" di sini berarti ter-render, bukan sedang tampak di layar. Setelah digulir ke wadah pertama, tabel tampil seperti pada `verif-02a-laporan-instruktur-1280.png`.

### 2b. /dashboard/evaluasi, Instruktur QA, satu kegiatan FEB, 1280×800

Keadaan utama sesuai bunyi tugas (kegiatan terpilih, peserta belum dipilih, tab "Peta kompetensi"): total wadah **1**, terlihat **1**, lengkap **1**, tidak lengkap **0**. Labelnya `Tabel peta kompetensi otomatis`, dengan `role="region"` dan `tabIndex=0`, dan wadah ini berada di viewport pada tangkapan awal `verif-02b-evaluasi-feb-kegiatan-1280.png`.

Pemeriksaan pelengkap (peserta Albian dipilih, tampilan gabungan): total wadah **3**, lengkap **3**, tidak lengkap **0**, dengan label `Tabel rekap penilaian gabungan`, `Tabel materi pelatihan peserta`, dan `Tabel rincian indikator per cakupan`. Bukti: `verif-02c-evaluasi-feb-albian-1280.png`. Ketiganya berada di bawah lipatan pada tangkapan awal (yang di viewport 0), jadi hitungan ini memakai definisi ter-render yang sama seperti 2a.

### 2c. /dashboard/peserta, Observer QA, 1280×800

Total wadah tabel peserta: **1**, terlihat **1**, lengkap **1**, tidak lengkap **0**.

- Kelas: `table-wrap table-wrap--hint`
- `role="region"`, `aria-label="Tabel daftar peserta"`, `tabIndex=0`

Teks petunjuk geser ada lewat `::before`: `getComputedStyle(el, "::before").content` persis `"Geser tabel ke samping untuk kolom Tahun, Jabatan, dan Aksi →"`. Teks yang sama terlihat tertulis di atas tabel pada `verif-02d-peserta-observer-1280.png` ("Geser tabel ke samping untuk kolom Tahun, Jabatan, dan Aksi →"). Teks `::before` memang tidak masuk `innerText`, jadi bukti tulisannya adalah nilai `content` terukur plus tangkapan layar.

## Butir 3 — Observasi Observer QA FEB → Pelatihan → Ke-IMM-an → Observasi: jumlah live region

**Vonis hitungan DOM: TERBUKTI (angka turun jauh dari sebelum batch). Pembaca layar fisik: BELUM TERUJI.**

Jalur yang dijalani: /dashboard/observasi → kegiatan "DAD PK IMM FEB 2026" (35 peserta) → tahap "2. Pelatihan" → materi "Ke-IMM-an" → jenis "Observasi Rubrik aktif". Grid tampil dengan 271 elemen `details` dan 105 `select` di DOM. URL akhir: `/dashboard/observasi?eventId=48880b89-de78-4e72-a82b-e2bb89f74fbd&stage=training&materialId=6dd26bfa-36f0-4748-896b-19a86307c54a&typeId=289b4a01-64e6-484d-b8be-16fd6deb6ff0`. Bukti keadaan awal: `verif-03-observasi-keimman-grid-1280.png` (kartu peserta tertutup).

Hitungan mentah pemeriksa ini (`querySelectorAll` pada DOM yang sama):

| Penghitung | Sebelum batch (brief) | Sesudah batch (terukur) |
|---|---|---|
| `[role="status"]` | 281 | **36** |
| `[aria-live]` | 280 | **1** |

Gabungan kedua penyeleksi: 36 elemen. Irisan (elemen yang punya keduanya): 1. Elemen `[aria-live]` tanpa `role="status"`: 0. Turun: role=status berkurang 245, atribut aria-live berkurang 279.

Kategori 36 elemen `[role="status"]` yang tersisa:

1. **1 elemen pengumuman global** — `SPAN.sr-only`, `role="status"`, `aria-live="polite"`, teks "Pembaruan nilai: Realtime tersambung", induk `.observation-header-badges`. Ini satu-satunya elemen yang membawa atribut `aria-live` eksplisit di halaman.
2. **35 elemen `<small>` kosong per peserta** — tanpa kelas, `role="status"` tanpa atribut `aria-live` (status secara bawaan adalah polite implisit), teks kosong, induk `.observer-completion`, satu untuk tiap peserta. Pada kartu peserta yang dibuka, wadah `.observer-completion` berisi teks "Status Anda untuk peserta ini: Draf · dapat diedit. 1 dari 3 observer mengirim penilaian (informasi; tidak menghalangi finalisasi)." diikuti tombol "Kirim penilaian peserta ini" dan `<small role="status"></small>` kosong itu. Jadi sisa ini adalah penampung status kirim per peserta, bukan status simpan per sel.

Tidak ada elemen status per sel penilaian pada daftar tersisa. Hasil hitungan pemeriksa hanya berisi dua kategori di atas. Membuka satu kartu peserta (Fadilla Marta Kusuma) tidak mengubah hitungan: tetap **36 / 1** (`verif-03b-observasi-keimman-kartu-terbuka-1280.png`).

Batasan jujur butir ini:

- Hitungan di atas adalah keadaan diam (istirahat) dan satu kartu terbuka. Karena uji ini baca-saja dan tidak ada nilai yang diketik atau disimpan, pengumuman yang hanya muncul saat penyimpanan terjadi tidak teramati terpicu pada sesi ini.
- Pembaca layar fisik **BELUM TERUJI**. Mesin ini punya biner `orca` di PATH, tetapi tidak ada sesi dengar yang dijalankan, jadi keberadaan biner itu tidak dihitung sebagai uji. Vonis butir 3 berlaku hanya untuk hitungan DOM.

## Ringkasan vonis

| Butir | Vonis | Angka kunci |
|---|---|---|
| 1. /login 320px: skiplink, Enter ke main, tombol Tampilkan | TERBUKTI | Tab ke-1 = `A.skip-link` "Lewati ke konten" (`#main-content`); Enter ke `MAIN#main-content` tabIndex -1; tombol Tampilkan tinggi **44px** |
| 2a. Wadah tabel /dashboard/laporan (Instruktur QA) | TERBUKTI | 3 wadah ter-render, **3 lengkap, 0 tidak lengkap** |
| 2b. Wadah tabel /dashboard/evaluasi (Instruktur QA, FEB) | TERBUKTI | Kegiatan: **1/1 lengkap**; pelengkap peserta Albian: 3/3 lengkap, 0 tidak lengkap |
| 2c. Wadah tabel + petunjuk geser /dashboard/peserta (Observer QA) | TERBUKTI | **1/1 lengkap** ("Tabel daftar peserta"); `::before` = "Geser tabel ke samping untuk kolom Tahun, Jabatan, dan Aksi →" |
| 3. Live region Observasi (Observer QA, FEB → Pelatihan → Ke-IMM-an → Observasi) | TERBUKTI untuk hitungan DOM; pembaca layar fisik BELUM TERUJI | `[role=status]` **36** (dari 281), `[aria-live]` **1** (dari 280); sisa = 1 pengumuman global polite + 35 `<small>` status kirim per peserta |

## Berkas bukti di folder ini

- `verif-01-login-320-skiplink-tab1.png` — /login 320px, skiplink berfokus terlihat.
- `verif-01b-login-320-setelah-enter.png` — /login 320px setelah Enter.
- `verif-02a-laporan-instruktur-1280.png` — /dashboard/laporan digulir ke tabel pertama.
- `verif-02b-evaluasi-feb-kegiatan-1280.png` — /dashboard/evaluasi, kegiatan FEB, tab Peta kompetensi.
- `verif-02c-evaluasi-feb-albian-1280.png` — /dashboard/evaluasi, peserta Albian.
- `verif-02d-peserta-observer-1280.png` — /dashboard/peserta, petunjuk geser terlihat di atas tabel.
- `verif-03-observasi-keimman-grid-1280.png` — grid Observasi Ke-IMM-an, kartu tertutup.
- `verif-03b-observasi-keimman-kartu-terbuka-1280.png` — satu kartu observasi terbuka, tanpa mengetik nilai.

Tidak ada kode yang diubah pada uji ini. Perubahan sesi ini hanya berkas REPORT.md dan PNG di folder `batch-e2/verifier/`.
