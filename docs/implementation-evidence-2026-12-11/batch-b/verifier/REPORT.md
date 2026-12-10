# Verifikasi independen Batch B — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026, sekitar 03:46 WIB. Target: `http://43.173.33.195:8080/` (produksi, commit terdeploy `a920785` menurut brief penugasan). Hash commit di server tidak dibaca langsung dari server; yang diverifikasi adalah perilaku halaman produksi pada URL di atas.

Pemeriksa ini tidak mengerjakan Batch B dan tidak mengedit kode (`app/`, `components/`, `lib/` tidak diubah). Semua angka dan PNG di folder `verifier/` ini adalah tangkapan sesi ini sendiri; PNG bukti Batch B lain di folder induk tidak dipakai sebagai bukti di sini.

## Cara uji

- Browser: `agent-browser 0.45.0` (Chrome via CDP).
- Baca-saja: tidak ada klik tulis. Satu-satunya klik pada tombol isi adalah tombol baca PDF Albian lewat `agent-browser download`, sesuai izin brief. Tombol "Batalkan terbit", "Terbitkan rapor", dan checkbox pada baris yang sama tidak diklik.
- Nilai h1, breadcrumb, menu aktif, dan `aria-label` dibaca lewat `eval` JavaScript pada DOM halaman produksi, ditambah snapshot aksesibilitas. Screenshot dipakai sebagai bukti visual pendamping, bukan pengganti pembacaan atribut.

## Akun dan viewport yang dipakai, persis

| Permukaan | Akun | Viewport | Sesi agent-browser |
|---|---|---|---|
| Butir 1, 2, 3, 4 (utama) | vault `rev05-instruktur` (`qa-prod-instruktur@imm-observer.invalid`, topbar menampilkan "QA Prod Instruktur MoT — Instruktur") | 1280×800 | `batchb-verifier-b04644f9bb38` |
| Butir 1 (peran kedua) | vault `rev05-observer` (`qa-prod-observer-a@imm-observer.invalid`, topbar menampilkan "QA Prod Observer A — Observer") | 1280×800 | `batchb-verifier-obs-b04644f9bb38` |

Kedua akun di atas adalah akun QA produksi persis seperti yang diminta brief (profil vault berlabel QA produksi), bukan akun Admin asli. Kata sandi tidak ditulis di berkas ini.

## Butir 1 — `/dashboard/kerangka`: h1, breadcrumb, menu aktif

**Vonis: TERBUKTI untuk 2 peran (Instruktur QA dan Observer QA).**

Instruktur QA (`rev05-instruktur`, 1280×800, `/dashboard/kerangka`), hasil `eval` mentah:

- `h1s`: `["Kerangka DAD"]` — tepat 1 h1, teks persis `Kerangka DAD`.
- `breadcrumbText`: `Dashboard / Kerangka DAD`
- `breadcrumbHTML`: `<div class="breadcrumb">Dashboard<!-- --> <span aria-hidden="true">/</span> <b>Kerangka DAD</b></div>`
- Menu aktif: 1 elemen, teks `Kerangka DAD`, `href="/dashboard/kerangka"`, kelas `nav-link active`. Jumlah total `.nav-link.active` di halaman: **1**.
- Viewport terukur: `[1280, 800]`; `scrollWidth=1280`, `clientWidth=1280` (selisih 0, bukan bagian vonis).

Observer QA (`rev05-observer`, 1280×800, `/dashboard/kerangka`), hasil `eval` mentah sama:

- `h1s`: `["Kerangka DAD"]`; `breadcrumbText`: `Dashboard / Kerangka DAD`; HTML breadcrumb identik dengan Instruktur di atas.
- Menu aktif: 1 elemen, teks `Kerangka DAD`, `href="/dashboard/kerangka"`, kelas `nav-link active`.

Bukti gambar (dibaca ulang visual oleh pemeriksa): `verif-01-kerangka-instruktur-1280.png` (breadcrumb "Dashboard / Kerangka DAD", h1 "Kerangka DAD", menu "Kerangka DAD" terpilih di grup PENILAIAN), `verif-01b-kerangka-observer-1280.png` (isi sama).

## Butir 2 — Breadcrumb `/dashboard` hanya "Dashboard"

**Vonis: TERBUKTI untuk 1 peran internal (Instruktur QA), dengan cek tambahan Observer QA.**

Instruktur QA, `/dashboard`, 1280×800, hasil `eval` mentah:

- `breadcrumbText`: `Dashboard` (persis, tanpa tambahan)
- `breadcrumbHTML`: `<div class="breadcrumb"><b>Dashboard</b></div>` — tidak ada ` / `, tidak ada elemen kedua, tidak ada "Dashboard / Dashboard".
- `textContent` mentah: `Dashboard`

Cek tambahan (bukan syarat butir): Observer QA pada `/dashboard` juga memberi `topbar: "Dashboard"`.

Bukti gambar: `verif-02-dashboard-breadcrumb-instruktur-1280.png` (topbar kiri hanya "Dashboard"; h1 halaman "Rekap hasil penilaian").

## Butir 3 — Aria-label tombol PDF baris Published pertama di Laporan (Instruktur QA)

**Vonis: TERBUKTI.**

Instruktur QA, `/dashboard/laporan`, 1280×800. Baris Published pertama menurut urutan DOM di antara baris berstatus `Diterbitkan` adalah Albian Nagata Putra Dhafiro (kegiatan FEB, skor 31.0/100, keputusan Perlu Pembahasan Lanjutan). Pada filter yang tampil, jumlah baris `Diterbitkan` di DOM = **1** dan jumlah tombol `Unduh PDF` = **1**, jadi baris pertama = satu-satunya baris Published pada tampilan ini.

Atribut mentah tombol PDF baris itu (`eval` dan snapshot aksesibilitas memberi string yang sama):

- `aria-label` persis: `Unduh PDF rapor Albian Nagata Putra Dhafiro · AIK`
- Berakhiran: `· AIK` (nama materi bersih)
- Mengandung `Pelatihan v1`: **tidak** (`includes("Pelatihan v1") = false`, 0 kemunculan)
- Teks terlihat tombol: `PDF`; `disabled: false`
- Teks baris mentah: `Albian Nagata Putra Dhafiro | NIM tidak tersedia | — · PK IMM FEB UM Bandung | 31.0/100 · Coverage 100.0% | Perlu Pembahasan Lanjutan | Diterbitkan | PDF | Batalkan terbit`
- Checkbox baris yang sama juga bersih: `Pilih rapor Albian Nagata Putra Dhafiro · AIK` (snapshot @e356 pada sesi ini).

Bukti gambar: `verif-03-laporan-pdf-albian-aria-1280.png` menunjukkan baris pertama Albian dengan badge `Diterbitkan` dan tombol `PDF` di kolom Aksi (tepat di tepi kanan viewport). Catatan jujur: aria-label tidak terlihat sebagai teks pada gambar; bukti aria-label adalah kutipan `eval` dan snapshot di atas, gambar hanya bukti visual barisnya.

## Butir 4 — SHA-256 PDF rapor Albian (unduhan baru sesi ini)

**Vonis: TERBUKTI — sama persis dengan hash yang diminta.**

- Cara: `agent-browser download @e355` (ref snapshot sesi ini untuk tombol `Unduh PDF rapor Albian Nagata Putra Dhafiro · AIK` pada butir 3) ke `verif-04-rapor-albian-batch-b.pdf` di folder ini.
- Ukuran: **18.330 byte**; `pdfinfo`: 2 halaman, A4 (595×842 pt), PDF 1.4, tidak terenkripsi.
- SHA-256 terhitung sesi ini (`sha256sum`):
  `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`
- SHA-256 yang diminta brief (butir 4):
  `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1`
- Hasil bedah: identik, beda 0 karakter. Isi awal PDF (judul `RAPOR PERKEMBANGAN PESERTA DAD IMM`, nama Albian Nagata Putra Dhafiro, nilai 31.0/100) cocok dengan baris Laporan pada butir 3.

Batas: unduhan PDF lewat tombol baca adalah aksi yang diizinkan brief; pada sistem produksi unduhan semacam ini lazimnya menambah baris audit ekspor, tetapi sesi ini tidak klik Terbit/Batalkan terbit atau aksi tulis lain dan tidak memeriksa tabel audit.

## Ringkasan vonis

| Butir | Vonis | Angka kunci |
|---|---|---|
| 1. Kerangka DAD (h1/breadcrumb/menu aktif) | TERBUKTI (2 peran QA: Instruktur + Observer) | h1 `Kerangka DAD` (1 h1); breadcrumb `Dashboard / Kerangka DAD`; `.nav-link.active` = 1, href `/dashboard/kerangka`, pada kedua peran |
| 2. Breadcrumb `/dashboard` | TERBUKTI (Instruktur QA; cek tambahan Observer QA sama) | teks topbar persis `Dashboard`; HTML `<b>Dashboard</b>` saja, tanpa `/` |
| 3. Aria-label PDF Published pertama | TERBUKTI (Instruktur QA) | `Unduh PDF rapor Albian Nagata Putra Dhafiro · AIK`; `Pelatihan v1` 0 kemunculan; berakhir `· AIK` |
| 4. Hash PDF Albian | TERBUKTI | 18.330 byte, 2 halaman; SHA-256 `2173c721…47aa1` = hash diminta, beda 0 karakter |

## Hal yang belum selesai / batas bukti

- Commit di server produksi tidak dibaca langsung dari server; identitas deploy `a920785` berasal dari brief. Keempat butir diverifikasi dari perilaku halaman produksi itu sendiri pada 11 Desember 2026.
- Butir 1 diuji pada 2 peran QA yang terakses (Instruktur, Observer). Peran lain (Admin, Bidang Kader, Komisariat, subrole Instruktur lain) tidak diuji pada butir ini; tidak ada klaim untuk peran tersebut.
- Butir 2 diuji pada 1 peran internal sesuai syarat (Instruktur QA), ditambah cek Observer QA yang memberi teks sama.
- Butir 3 hanya pada tampilan Laporan Instruktur saat uji (filter FEB): 1 baris Published. Bila filter/kegiatan lain memuat baris Published lain, aria-label baris lain tidak diuji di sesi ini.
- Tidak ada edit kode pada sesi ini; perubahan di working tree selain folder ini adalah pekerjaan sesi lain dan tidak disentuh.
