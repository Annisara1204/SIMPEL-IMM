# Verifikasi independen Batch E1 — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026, sekitar 03.54 sampai 03.56 WIB. Target: `http://43.173.33.195:8080/` (produksi). Brief menyebut commit terdeploy `5dabdbc`. Hash commit di server tidak dibaca langsung dari server. Yang diverifikasi adalah perilaku halaman produksi pada URL di atas, dengan pengukuran baru sesi ini.

Kriteria ukuran dari rencana (`docs/RENCANA-REVAMP-UIUX-2026-12-11.md`, Batch E1): target sentuh utama minimal 44 px, target mandiri minimal 24 px, pada 1280 dan 390.

Pemeriksa ini tidak mengerjakan Batch E1 dan tidak mengedit kode. Semua PNG di folder `verifier/` ini adalah tangkapan sesi ini sendiri. PNG bukti Batch E1 di folder induk tidak dipakai sebagai bukti di sini.

## Cara uji

- Browser: `agent-browser` (Chrome via CDP), vault produksi yang sudah ada.
- Semua angka adalah hasil `eval` sesi ini: `getBoundingClientRect()`, `getComputedStyle()`, `document.documentElement.scrollHeight`, dan hitungan DOM. Screenshot hanya bukti visual pendamping.
- Baca-saja. Klik hanya untuk navigasi (sidebar, kegiatan, tahap, materi, jenis) dan membuka kartu peserta pertama di Observasi, satu kali per viewport. Membuka kartu itu hanya membuka tampilan lokal.
- Tidak ada skor yang diketik atau dipilih. Bukti: ketiga `select` skor pada kartu pertama bernilai `""` (*Belum dinilai*) saat diukur, pada 1280 dan 390.
- Tidak ada checkbox yang ditandai. Checkbox header Laporan hanya difokuskan (`focus()`) untuk tangkapan gambar butir 4. Sesudahnya `checked` dibaca ulang: `false`.
- Tombol tulis (Kirim, Terbitkan, Batalkan terbit, Unduh PDF/ZIP, Simpan) tidak diklik. Tidak ada unduhan pada sesi ini.
- Catatan metode: pengukuran pertama tepat sesudah ganti viewport dari 1280 ke 390 sempat membaca tinggi 0 dan `scrollHeight` 945 pada Observasi dan Kerangka. Itu bacaan layout belum stabil, dibuang. Setiap angka di bawah adalah bacaan ulang sesudah snapshot halaman stabil. Untuk Laporan di 1280 bacaan ulangnya identik (lihat butir 4).

## Akun dan viewport yang dipakai, persis

| Permukaan | Akun | Viewport | Sesi agent-browser |
|---|---|---|---|
| Butir 1 dan 2 (Observer) | vault `rev05-observer` (`qa-prod-observer-a@imm-observer.invalid`, topbar menampilkan "QA Prod Observer A — Observer") | 1280×800, lalu 390×844 | `e1verif-obs-b04644f9bb38` |
| Butir 2, 3, 4 (Instruktur) | vault `rev05-instruktur` (`qa-prod-instruktur@imm-observer.invalid`, topbar menampilkan "QA Prod Instruktur MoT — Instruktur") | 1280×800 dan 390×844 (Kerangka, Laporan) | `e1verif-ins-b04644f9bb38` |

Kata sandi tidak ditulis di berkas ini.

## Butir 1 — Observasi Observer: summary kartu, select skor, summary anchor dalam kartu

**Vonis: TERBUKTI.**

Konteks halaman: sidebar Observasi, lalu klik nyata berurutan "DAD PK IMM FEB 2026 35 peserta →", "2. Pelatihan →", "Ke-IMM-an →", "Observasi Rubrik aktif →".

- URL akhir: `http://43.173.33.195:8080/dashboard/observasi?eventId=48880b89-de78-4e72-a82b-e2bb89f74fbd&stage=training&materialId=6dd26bfa-36f0-4748-896b-19a86307c54a&typeId=289b4a01-64e6-484d-b8be-16fd6deb6ff0`
- Judul konteks: "2. Pelatihan · Ke-IMM-an · Observasi", "DAD PK IMM FEB 2026", "13 November 2026 · 35 peserta".
- Jumlah `details.observation-participant`: **35**. Terbuka awal: **0**.
- Peserta pertama menurut urutan DOM: Fadilla Marta Kusuma, status "Draf · dapat diedit".

Pengukuran mentah (sesi ini):

| Ukuran | 1280×800 | 390×844 |
|---|---|---|
| Summary kartu peserta pertama, tertutup (`:scope > summary` kartu pertama) | tinggi **44 px**, lebar 874 px, `min-height` terhitung 44px | tinggi **44 px**, lebar 304 px, `min-height` terhitung 44px |
| Semua 35 summary kartu, rentang tinggi | **44 sampai 44 px** (satu nilai unik: 44) | **44 sampai 46 px** (nilai unik: 44, 46) |
| Tinggi halaman tertutup (`scrollHeight`) | **3.134 px** | **3.348 px** |
| Halaman sesudah kartu pertama dibuka (klik nyata pada summary pertama) | `open: true`, terbuka 1 dari 35 | `open: true`, terbuka 1 dari 35 |
| Select skor sesudah kartu dibuka | 3 select, semuanya tinggi **44 px**, lebar 190 px, `min-height` 44px, nilai `""` | 3 select, semuanya tinggi **44 px**, lebar 304 px, `min-height` 44px, nilai `""` |
| Summary dalam kartu "Lihat anchor perilaku 1–5" (indikator pertama) | tinggi **44 px**, lebar 507,75 px, `min-height` 44px, `display: flex` | tinggi **44 px**, lebar 278 px, `min-height` 44px, `display: flex` |
| Semua summary panduan dalam kartu pertama | 6 summary (3 anchor perilaku + 3 penilaian observer lain), semuanya **44 px**, semuanya tertutup | 6 summary, semuanya **44 px**, semuanya tertutup |
| Tinggi halaman terbuka (`scrollHeight`) | **4.688 px** | **5.652 px** |
| Overflow horizontal halaman (`scrollWidth - clientWidth`) | **0** tertutup dan terbuka (1280 = 1280) | **0** tertutup dan terbuka (390 = 390) |

Tiga select pertama (label bawaan browser dari `innerText` label, dipotong 80 karakter oleh skrip ukur): "Penilaian Anda — INT-01 · Pemahaman terhadap materi …", "… INT-02 · Kemampuan berpikir kritis …", "… KOM-02 · Kesadaran terhadap proses perkaderan …". Ketiganya `disabled: false` dan tidak diubah nilainya.

Catatan: tinggi halaman sekarang lebih besar dari baseline sebelum E1 yang tercatat di `HANDOVER.md` (Observasi produksi sesudah visual: 2.779/4.141 px di 1280 dan 3.000/5.138 px di 390). Itu akibat langsung ukuran 44 px yang memang diminta E1. Kriteria E1 adalah ukuran target, bukan tinggi halaman lebih kecil, jadi butir ini tetap TERBUKTI.

Bukti gambar (dibaca ulang visual oleh pemeriksa):

- `verif-01-observasi-1280-kartu-terbuka.png`: kartu peserta pertama terbuka, ringkasan "Belum ada penilaian yang dapat ditampilkan", select "Belum dinilai" pada INT-01 terlihat.
- `verif-01b-observasi-1280-select-anchor.png`: select dan summary "Lihat anchor perilaku 1–5" dalam kartu pertama terlihat.
- `verif-02-observasi-390-awal.png`: daftar 35 kartu tertutup di 390.
- `verif-02b-observasi-390-kartu-terbuka.png` dan `verif-02c-observasi-390-select.png`: kartu pertama terbuka di 390, select "Belum dinilai" terlihat.
- `verif-02d-observasi-390-anchor.png`: summary "Lihat anchor perilaku 1–5" terlihat di tengah kartu.

## Butir 2 — Tombol Keluar topbar

**Vonis: TERBUKTI.**

Pengukuran mentah (`button.signout-button` berteks "Keluar", satu per halaman):

| Halaman dan akun | Viewport | Lebar | Tinggi | Terhitung |
|---|---|---|---|---|
| Dashboard Observer | 1280×800 | 63,15625 px | **44 px** | `min-height: 44px`, `height: 44px`, padding `0px 14px`, font 11px |
| Observasi Observer (tertutup dan terbuka) | 1280×800 | tidak dicatat terpisah | **44 px** | sama (dari skrip ukur Observasi) |
| Observasi Observer (tertutup dan terbuka) | 390×844 | tidak dicatat terpisah | **44 px** | sama (dari skrip ukur Observasi) |
| Dashboard Instruktur | 1280×800 | 63,15625 px | **44 px** | `min-height: 44px`, `height: 44px` |
| Kerangka Instruktur | 390×844 | 63,15625 px | **44 px** | `min-height: 44px`, `height: 44px` |
| Laporan Instruktur | 390×844 | 63,15625 px | **44 px** | `min-height: 44px`, `height: 44px` |

Jumlah tombol "Keluar" per halaman: **1**. Teks topbar contoh: "Dashboard QA QA Prod Observer A Observer Keluar" (1280) dan "Dashboard / Kerangka DAD QA Keluar" (390).

## Butir 3 — /dashboard/kerangka: tinggi halaman, "Detail indikator", overflow

**Vonis: TERBUKTI.** Lipatan Bank rubrik menutup isi indikator secara default.

Konteks: akun Instruktur QA, klik sidebar "Kerangka DAD", URL `http://43.173.33.195:8080/dashboard/kerangka`, h1 "Kerangka DAD".

Pengukuran mentah (sesi ini):

| Ukuran | 1280×800 | 390×844 |
|---|---|---|
| `scrollHeight` halaman | **8.021 px** | **9.950 px** |
| Overflow horizontal halaman (`scrollWidth - clientWidth`) | **0** (1280 = 1280) | **0** (390 = 390) |
| `details` "Detail indikator" (kelas `competency-rubric-card-details`) | **27** | **27** |
| Yang terbuka default | **0** | **0** |
| Tinggi summary "Detail indikator" | semuanya **44 px** (min 44, maks 44) | semuanya **44 px** (min 44, maks 44) |
| `details` bersarang "Lihat anchor skor dan panduan bukti" | **27**, terbuka **0** | **27**, terbuka **0** |
| Total `details` di halaman | 68 (14 kartu konteks materi + 27 detail indikator + 27 anchor), terbuka **0** | struktur sama (68, terbuka 0 dari hitungan detail dan anchor) |
| Kartu rubrik (`.competency-rubric-card`) | 27 | 27 |

Wilayah gulir internal (bukan overflow halaman): matriks pemetaan berada dalam `.competency-matrix-scroll` dengan `overflow-x: auto`. Lebar gulirnya 1.971 px terhadap lebar klien 902 px di 1280, dan 1.971 px terhadap 332 px di 390. Halaman luarnya tetap 0 meluber, seperti tabel di atas.

Kartu pertama menurut DOM: "INT-01 Pemahaman terhadap materi, Rubrik v1 tersedia, Detail indikator, Menjelaskan gagasan utama materi dengan kata sendiri…" (isi lipatan tertutup dibaca sebagai `textContent`, bukan `innerText`).

Bukti gambar (dibaca ulang visual oleh pemeriksa):

- `verif-03-kerangka-1280-atas.png`: atas halaman Kerangka DAD.
- `verif-03b-kerangka-1280-bank-rubrik.png`: "Bank rubrik indikator", "27 indikator · 135 anchor skor tersimpan", kartu INT-01, INT-02, INT-03 masing-masing hanya menampilkan summary "Detail indikator" tanpa isi terbuka di bawahnya.
- `verif-04-kerangka-390-atas.png` dan `verif-04b-kerangka-390-bank-rubrik.png`: tampilan 390 yang sama.

## Butir 4 — Laporan Instruktur: checkbox pilih rapor dan tautan nama peserta

**Vonis: TERBUKTI** terhadap kriteria target mandiri minimal 24 px. Checkbox tetap 24×24 px pada kedua viewport, bukan 44 px. Tautan nama peserta minimal 24 px di desktop dan 44 px di 390.

Konteks: akun Instruktur QA, `/dashboard/laporan`, kegiatan terpilih default "DAD PK IMM FEB 2026 · 2026-11-13", tabel "Tabel status rapor peserta" (35 baris peserta). Klik tulis tidak dilakukan; checkbox hanya diukur dan difokuskan untuk gambar.

Pengukuran mentah (sesi ini):

| Ukuran | 1280×800 | 390×844 |
|---|---|---|
| Checkbox dalam tabel status rapor | **36** (1 header "Pilih semua rapor Diterbitkan" + 35 baris) | **36** |
| Yang aktif (`disabled: false`) | 2 (header dan baris Albian Nagata Putra Dhafiro, rapor Diterbitkan) | 2 (sama) |
| Yang nonaktif | 34 | 34 |
| Ukuran semua checkbox | lebar **24 px**, tinggi **24 px** (satu nilai unik, terhitung 24px × 24px) | lebar **24 px**, tinggi **24 px** (satu nilai unik) |
| Tautan nama peserta (`th[scope=row] a`) | **35** tautan | **35** tautan |
| Tinggi tautan nama | **24 sampai 39,19 px** (`min-height` 24px). Nilai maks 39,19 px adalah baris pertama (Albian Nagata Putra Dhafiro) yang namanya membungkus dua baris. | **44 sampai 55,19 px** (`min-height` 44px). Nilai maks 55,19 px adalah nama yang sama membungkus dua baris. |
| Tinggi baris tabel (`tbody tr`) | **60,33 sampai 75,52 px** (nilai unik: 60,33; 68,19; 75,52) | **80,33 sampai 91,52 px** (nilai unik: 80,33; 91,52) |
| Tiga tautan pertama | Albian Nagata Putra Dhafiro 39,19 px, lebar 179 px, baris 75,52 px; Aliyya Maulida Fajrin 24 px, lebar 140,27 px, baris 60,33 px; Angga Wahyudin 24 px, lebar 115,52 px, baris 68,19 px | Albian 55,19 px, lebar 179 px, baris 91,52 px; Aliyya 44 px, lebar 160,27 px, baris 80,33 px; Angga 44 px, lebar 135,52 px, baris 80,33 px |
| `scrollHeight` halaman Laporan (konteks tambahan) | 4.910 px | 6.108 px |

Bacaan ulang angka 1280 sesudah reload dan snapshot stabil: identik (checkbox 24 × 24, tautan 24 sampai 39,19 px, baris 60,33 sampai 75,52 px, `scrollHeight` 4.910).

Bukti gambar (dibaca ulang visual oleh pemeriksa):

- `verif-05-laporan-1280-checkbox-link.png`: kolom Peserta dengan tautan nama biru di 1280. Kolom checkbox paling kanan berada di luar tepi gambar ini.
- `verif-05e-laporan-1280-checkbox-fokus.png`: wilayah tabel digulir ke kanan, kolom checkbox baris terlihat di tepi kanan. Checkbox header sendiri tertutup topbar lengket pada gambar fokus ini.
- `verif-05b-laporan-390-checkbox-link.png`: tautan nama peserta di 390.
- `verif-05c-laporan-390-checkbox-kanan.png`: kolom checkbox kanan terlihat di 390.

## Ringkasan vonis

| Butir | Vonis | Angka kunci |
|---|---|---|
| 1. Observasi Observer FEB: summary kartu pertama, select skor, summary anchor dalam kartu | TERBUKTI | Summary pertama 44 px di 1280 dan 390; semua summary kartu 44 px di 1280, 44–46 px di 390; 3 select skor 44 px di keduanya; summary "Lihat anchor perilaku 1–5" 44 px di keduanya. Halaman tertutup/terbuka: 3.134/4.688 px di 1280, 3.348/5.652 px di 390. Overflow 0. |
| 2. Tombol Keluar topbar | TERBUKTI | Tinggi 44 px di 1280 dan 390, pada halaman Observer dan Instruktur. Lebar 63,15625 px. |
| 3. Kerangka: `scrollHeight`, detail indikator, overflow | TERBUKTI | `scrollHeight` 8.021 px di 1280 dan 9.950 px di 390. "Detail indikator" 27, terbuka default 0, summary 44 px semua. Overflow halaman 0 di keduanya; matriks gulir internal 1.971 px terhadap 902 px (1280) dan 332 px (390). |
| 4. Laporan Instruktur: checkbox dan tautan nama | TERBUKTI | Checkbox pilih rapor 24 × 24 px di 1280 dan 390 (36 checkbox, 2 aktif). Tautan nama 24–39,19 px di 1280 dengan baris 60,33–75,52 px; 44–55,19 px di 390 dengan baris 80,33–91,52 px. |

## Inventaris PNG sesi ini

| Berkas | Ukuran | Isi |
|---|---|---|
| `verif-01-observasi-1280-kartu-terbuka.png` | 1280×800 | Observasi 1280, kartu pertama terbuka (butir 1) |
| `verif-01b-observasi-1280-select-anchor.png` | 1280×800 | Select skor dan summary anchor dalam kartu pertama, 1280 (butir 1) |
| `verif-02-observasi-390-awal.png` | 390×844 | Observasi 390, 35 kartu tertutup (butir 1) |
| `verif-02b-observasi-390-kartu-terbuka.png` | 390×844 | Observasi 390, kartu pertama terbuka (butir 1) |
| `verif-02c-observasi-390-select.png` | 390×844 | Select skor dalam kartu pertama, 390 (butir 1) |
| `verif-02d-observasi-390-anchor.png` | 390×844 | Summary anchor perilaku dalam kartu pertama, 390 (butir 1) |
| `verif-03-kerangka-1280-atas.png` | 1280×800 | Kerangka 1280, atas halaman (butir 3) |
| `verif-03b-kerangka-1280-bank-rubrik.png` | 1280×800 | Bank rubrik 1280, tiga kartu tanpa isi terbuka (butir 3) |
| `verif-04-kerangka-390-atas.png` | 390×844 | Kerangka 390, atas halaman (butir 3) |
| `verif-04b-kerangka-390-bank-rubrik.png` | 390×844 | Bank rubrik 390, "Detail indikator" tertutup (butir 3) |
| `verif-05-laporan-1280-checkbox-link.png` | 1280×800 | Laporan 1280, kolom tautan nama peserta (butir 4) |
| `verif-05e-laporan-1280-checkbox-fokus.png` | 1280×800 | Laporan 1280, wilayah tabel digulir ke kolom checkbox (butir 4) |
| `verif-05b-laporan-390-checkbox-link.png` | 390×844 | Laporan 390, kolom tautan nama peserta (butir 4) |
| `verif-05c-laporan-390-checkbox-kanan.png` | 390×844 | Laporan 390, kolom checkbox kanan terlihat (butir 4) |

## Hal yang belum selesai / batas bukti

- Commit di server produksi tidak dibaca langsung dari server. Identitas deploy `5dabdbc` berasal dari brief. Keempat butir diverifikasi dari perilaku halaman produksi itu sendiri pada 11 Desember 2026.
- Butir 1 mengukur kartu pertama saja untuk select dan anchor. Semua summary kartu peserta (35) diukur tingginya, tetapi select dan anchor pada kartu peserta ke-2 dan seterusnya tidak diukur satu per satu.
- Butir 3 diukur dengan akun Instruktur QA, bukan Admin. Halaman menampilkan Bank rubrik yang sama untuk peran ini, tetapi perilaku akun Admin tidak diuji sesi ini karena akun Admin QA produksi tidak tersedia pada pemeriksa.
- Butir 4 pada kegiatan FEB dengan satu rapor Diterbitkan. Ukuran checkbox yang nonaktif ikut diukur (semua 24 × 24 px). Kegiatan lain dengan lebih banyak rapor Diterbitkan tidak dibuka.
- Pada gambar `verif-05e`, checkbox header "Pilih semua" tertutup topbar lengket. Ukuran checkbox header di 1280 adalah 24 × 24 px dari `eval`, dinyatakan apa adanya.
- Tidak ada edit kode pada sesi ini. Perubahan selain folder `verifier/` ini bukan pekerjaan sesi ini dan tidak disentuh.
