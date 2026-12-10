# Verifikasi independen Batch C — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026. Target: `http://43.173.33.195:8080/` (produksi, commit terdeploy `b697c15` menurut brief penugasan; HEAD lokal repo ini juga `b697c15` "Ganti sisa label Inggris dan perbaiki kalimat gabungan Evaluasi"). Hash commit di server tidak dibaca langsung dari server. Yang diverifikasi adalah perilaku halaman produksi pada URL di atas.

Pemeriksa ini tidak mengerjakan Batch C dan tidak mengedit kode. Berkas PNG implementer di folder induk `batch-c-*.png` tidak dipakai sebagai bukti. Semua teks mentah dan semua PNG di folder `verifier/` adalah hasil tangkapan sesi ini sendiri.

## Cara uji

- Browser: `agent-browser 0.45.0` (Chrome via CDP), viewport `1280×800` untuk semua permukaan.
- Teks halaman dibaca dari `document.body.innerText`, lalu dicari per baris tanpa membedakan huruf besar/kecil. Kecuali disebut lain, hitungan kata memakai batas kata `\b…\b`.
- Baca-saja: tidak ada klik Simpan/Kirim/Finalisasi/Terbit/Unduh, tidak ada ceklis tugas atau rapor yang diubah, dan tidak ada pengisian formulir selain login vault. Klik navigasi yang dipakai hanya: kegiatan FEB, disclosure "Pilih peserta (35)", dan tautan peserta Albian.
- Sesi browser: `verif-batch-c-b04644f9bb38` (Instruktur), `verif-batch-c-kader-b04644f9bb38` (Bidang Kader), `verif-batch-c-observer-b04644f9bb38` (Observer, pelengkap).

## Akun dan viewport yang dipakai, persis

| Permukaan | Akun (vault, email) | Identitas di topbar | Viewport |
|---|---|---|---|
| `/dashboard`, `/dashboard/evaluasi`, `/dashboard/kerangka` | `rev05-instruktur` (`qa-prod-instruktur@imm-observer.invalid`) | "QA Prod Instruktur MoT" / "Instruktur" | 1280×800 |
| `/dashboard/laporan`, `/dashboard/profil` | `rev05-kader` (`qa-prod-kader@imm-observer.invalid`) | "QA Prod Kader" / "Bidang Kader" | 1280×800 |
| `/dashboard`, `/dashboard/profil` (pelengkap butir 1 dan 4) | `rev05-observer` (`qa-prod-observer-a@imm-observer.invalid`) | "QA Prod Observer A" / "Observer" | 1280×800 |

## Butir 1 — Dashboard Instruktur QA: label Inggris mentah hilang, label Indonesia terpasang

**Vonis: TERBUKTI dengan batasan cabang dashboard (lihat bawah).**

URL: `http://43.173.33.195:8080/dashboard`, akun Instruktur QA di atas.

Tile yang terbaca mentah (`innerText` elemen `article`):

- "Kegiatan dapat diakses | 1"
- "Peserta | 35"
- "Sesi/rubrik aktif | 6"
- "Penilai ditugaskan | 4"
- "Kiriman asesmen | 229"
- "Rapor selesai | 3"
- "Rapor diterbitkan | 3"
- "Sementara | 32"
- "Lulus | 1"
- "Tidak lulus | 1"
- "Perlu pembahasan | 1"

Grep `innerText` halaman penuh, per baris, tanpa beda huruf besar/kecil:

- `Draft`: 0 baris. `Submitted`: 0 baris. `Finalized`: 0 baris. `Provisional`: 0 baris.
- `Sementara`: 2 baris, teks mentah "Sementara" dan "32 sementara".
- `Draf`: 0 baris di halaman ini. `Terkirim`: 0 baris di halaman ini.
- `Final` huruf besar sebagai tile: 0 di halaman ini. Kata "final" huruf kecil muncul di kalimat "Ringkasan kegiatan dan hasil final" dan "Snapshot final sudah tersedia tetapi belum diterbitkan.", bukan sebagai tile.

Batasan cabang, dinyatakan terus terang. Akun Instruktur QA produksi ini adalah Instruktur MoT. Dashboard yang dirender untuknya adalah cabang staf (`staff` di `components/phase7-dashboard-home.tsx`, dipilih di `app/dashboard/page.tsx` untuk moderator). Di cabang staf, perubahan Batch C yang tampil adalah `Provisional` menjadi `Sementara`. Tile `Draf`/`Terkirim`/`Final` ada di cabang personal (`personal`), yaitu tampilan Observer dan Instruktur non-moderator. Jadi keempat label Indonesia itu **tidak muncul bersamaan** di satu halaman dashboard Instruktur MoT ini. Klaim "label Inggris mentah tidak ada di tile" terbukti di halaman ini; klaim "keempat label muncul di halaman Instruktur ini" tidak terbukti untuk `Draf` dan `Terkirim` sebagai tile.

Bukti pelengkap cabang personal, dashboard Observer QA pada URL dan viewport yang sama:

- Tile mentah: "Total form | 0", "Peserta yang dinilai | 0", "Draf | 0", "Terkirim | 0", "Final | 0".
- Grep per baris: `Draft` 0, `Submitted` 0, `Finalized` 0, `Provisional` 0, `Draf` 1 baris ("Draf"), `Terkirim` 1 baris ("Terkirim"), `Final` 1 baris ("Final"), `Sementara` 0 baris di cabang personal ini.

Kesimpulan butir 1: penggantian label Inggris menjadi label Indonesia terbukti terpasang di tile pada kedua cabang dashboard yang dirender. Di dashboard Instruktur QA (MoT) sendiri, yang terbukti adalah hilangnya keempat label Inggris mentah dan adanya tile "Sementara". Tile "Draf", "Terkirim", dan "Final" terbukti di dashboard personal Observer QA, bukan di layar Instruktur MoT.

Bukti gambar: `verif-01-dashboard-instruktur-qa-1280.png` (tile "Sementara 32" terlihat), `verif-01b-dashboard-observer-qa-personal-1280.png` (tile "Draf 0", "Terkirim 0", "Final 0" terlihat).

## Butir 2 — Evaluasi Kolektif FEB, peserta Albian Nagata Putra Dhafiro (gabungan)

**Vonis: TERBUKTI. N = 4, cocok dengan tabel. Klausa Peribadahan tidak ada.**

URL: `http://43.173.33.195:8080/dashboard/evaluasi?eventId=48880b89-de78-4e72-a82b-e2bb89f74fbd&participantId=0e7b748b-5027-42ad-9b7f-1db24eaf2790`

Jalur baca-saja: Instruktur QA, buka Evaluasi Kolektif, pilih kegiatan "DAD PK IMM FEB 2026", buka "Pilih peserta (35)", pilih "Albian Nagata Putra Dhafiro". Tab aktif adalah "Gabungan pelatihan".

Kalimat mentah yang diminta, persis dari `innerText`:

> "Nilai akhir gabungan adalah rata-rata 4 materi Pelatihan yang memiliki penilaian."

Kalimat berikutnya di kotak yang sama: "Rata-rata berasal dari penilaian yang sudah dikirim atau selesai. N/O bukan nol. Selisih penilaian mulai 2 poin; cakupan penilaian minimal 80%."

- N pada kalimat itu: **4**.
- Klausa Peribadahan: tidak ada. Pencarian "termasuk Peribadahan" = false. Kata "Peribadahan" di seluruh `innerText` halaman = tidak ditemukan (0 kemunculan).

Tabel "Materi Pelatihan" pada halaman yang sama, isi baris mentah (Materi | Status | Skor (0–100) | Cakupan):

| Materi | Status | Skor | Cakupan |
|---|---|---|---|
| Islamic Technopreneur | Sementara | 57.0 | Lengkap |
| IMM | Sementara | 58.0 | Lengkap |
| Character Building | Sementara | 75.0 | Lengkap |
| AIK | Final | 31.0 | Lengkap |
| Menumbuhkan Rasa Memiliki dan Menciptakan Komitmen Dalam Organisasi | Sementara | — | Belum lengkap |
| Ke-IMM-an | Sementara | — | Belum lengkap |

Hitungan dari tabel itu: materi berskor angka = **4** (57.0, 58.0, 75.0, 31.0). Materi tanpa skor = 2, keduanya bertanda "—" dan "Belum lengkap". Angka 4 pada kalimat sama dengan jumlah materi berskor di tabel. Cocok.

Catatan pelengkap: di bagian 2 halaman yang sama ada kalimat lain tentang "gabungan 6 materi Pelatihan aktif". Itu hitungan materi aktif, bukan hitungan materi berskor. Kalimat yang diminta butir ini memakai hitungan berskor, yaitu 4.

Bukti gambar: `verif-02-evaluasi-albian-feb-gabungan-full-1280.png` (satu gambar penuh: kalimat "rata-rata 4 materi" dan tabel Materi Pelatihan terlihat bersama).

## Butir 3 — Laporan sebagai Bidang Kader QA: skor/keputusan baris final "Tidak ditampilkan"

**Vonis: TERBUKTI.**

URL: `http://43.173.33.195:8080/dashboard/laporan`, akun Bidang Kader QA di atas. Kegiatan bawaan yang terpilih: "DAD PK IMM HKI UM Bandung · 2026-11-27". Filter tidak diubah: "Semua kelompok", "Semua status".

Caption peran Bidang Kader, ada dua, teks mentah:

> "Masih sementara: 1 peserta. Nilai akhir, keputusan, dan grafik aspek tidak ditampilkan untuk peran Bidang Kader."

> "Grafik aspek tidak ditampilkan untuk peran Bidang Kader."

Tabel "Peserta dan status rapor" berisi 9 baris. Delapan baris berstatus final terbit, sel Skor / Coverage dan sel Keputusan sama persis di kedelapan baris itu:

- Skor / Coverage: "Tidak ditampilkan · untuk peran ini"
- Keputusan: "Tidak ditampilkan"
- Status: "Diterbitkan"

Nama peserta kedelapan baris itu: Akhthaf Atssauri, Anra Anbillah Siregar, Azka Rahmani Alhawari, Danar Nandana Dinandiya, Maulana Ismail, Nurul Farisha Erlina, Salman Alfarizy, Thariq Husna T.

Hitungan `innerText` halaman penuh: kemunculan "Tidak ditampilkan" (huruf besar) = 16, yaitu 8 baris × 2 sel. Kemunculan "/100" = 0. Baris yang memuat "/100" = tidak ada. Jadi tidak ada bentuk "—/100" dan tidak ada skor angka di tabel itu.

Satu baris bukan final, teks mentah apa adanya:

- Peserta: "Kafa Billahi Waliya"
- Skor / Coverage: "Belum final · Coverage belum tersedia"
- Keputusan: "Belum ditetapkan"
- Status: "Sementara"

Teks "Belum ditetapkan" hanya ada pada baris belum final itu. Kriteria butir ini adalah sel baris final, dan pada baris final teksnya "Tidak ditampilkan" di kedua sel skor dan keputusan. Karena itu baris Kafa bukan pelanggaran kriteria butir ini; ia adalah baris yang memang belum final, sehingga boleh menampilkan status belum finalnya.

Bukti gambar: `verif-03-laporan-bidang-kader-qa-1280.png` (gambar penuh: caption Bidang Kader di bawah kartu ringkasan, kalimat grafik aspek, dan tabel dengan sel "Tidak ditampilkan" terlihat bersama).

## Butir 4 — Kerangka (badge versi) dan Profil (Jenis akun)

**Vonis: TERBUKTI untuk badge versi dan untuk baris Jenis akun.**

### 4a. Kerangka: badge versi "uji coba", bukan "trial"

URL: `http://43.173.33.195:8080/dashboard/kerangka`, akun Instruktur QA.

Badge versi pertama, teks mentah: "v1 · uji coba · PERCOBAAN"

Baris yang memuat "uji coba" di `innerText` halaman: hanya "v1 · uji coba · PERCOBAAN". Kata "trial" tidak ada di badge itu.

Catatan di luar lingkup badge, dinyatakan terus terang: paragraf di bawah judul halaman masih memuat kata "trial". Teks mentah paragraf itu: "Kerangka Kompetensi Darul Arqam Dasar IMM — Kerangka trial proyek untuk pemetaan perkembangan peserta DAD; bukan standar resmi IMM." Jadi klaim "badge versi tidak lagi bertuliskan trial mentah" terbukti. Klaim yang lebih luas "seluruh halaman Kerangka bebas kata trial" TIDAK terbukti, karena paragraf itu masih ada. Vonis butir 4a mengikuti lingkup tugas, yaitu badge versi.

Bukti gambar: `verif-04a-kerangka-instruktur-qa-1280.png` (badge "v1 · uji coba · PERCOBAAN" terlihat di bawah judul; paragraf "trial" di baris yang sama juga terlihat).

### 4b. Profil sebagai Kader: Jenis akun bukan "Instruktur tetap"

URL: `http://43.173.33.195:8080/dashboard/profil`, akun Bidang Kader QA.

Baris Jenis akun, teks mentah: "Jenis akun: Permanen"

Pencarian "Instruktur tetap" di `innerText` halaman profil Kader: tidak ditemukan (false).

Pemeriksaan pelengkap sebagai Observer QA pada URL yang sama: barisnya juga "Jenis akun: Permanen", dan "Instruktur tetap" juga tidak ditemukan. Tugas meminta Kader **atau** Observer; bukti Kader sudah cukup, bukti Observer dicatat sebagai penguat.

Bukti gambar: `verif-04b-profil-kader-qa-1280.png` (baris bawah formulir: "Jenis akun: Permanen").

## Ringkasan vonis

| Butir | Vonis | Teks kunci mentah |
|---|---|---|
| 1. Dashboard Instruktur QA | TERBUKTI dengan batasan cabang* | Tile "Sementara \| 32"; grep `Draft/Submitted/Finalized/Provisional` = 0 baris. Tile "Draf/Terkirim/Final" terbukti di dashboard personal Observer QA, tidak di layar staff Instruktur MoT. |
| 2. Evaluasi FEB, Albian, gabungan | TERBUKTI | "Nilai akhir gabungan adalah rata-rata 4 materi Pelatihan yang memiliki penilaian." N = 4. Kata "Peribadahan" = 0. Materi berskor di tabel = 4 (57.0, 58.0, 75.0, 31.0), tanpa skor = 2 ("—"). |
| 3. Laporan Bidang Kader QA | TERBUKTI | Baris final (8 baris "Diterbitkan"): "Tidak ditampilkan · untuk peran ini" dan "Tidak ditampilkan". "/100" = 0. Caption: "Nilai akhir, keputusan, dan grafik aspek tidak ditampilkan untuk peran Bidang Kader." |
| 4a. Kerangka, badge versi | TERBUKTI (lingkup badge) | Badge: "v1 · uji coba · PERCOBAAN". Catatan: paragraf judul masih memuat "Kerangka trial proyek". |
| 4b. Profil Kader/Observer | TERBUKTI | "Jenis akun: Permanen" (Kader dan Observer). "Instruktur tetap" = tidak ditemukan. |

\* Butir 1: vonis TERBUKTI berlaku untuk penggantian label dan hilangnya label Inggris mentah pada tile yang dirender tiap cabang dashboard. Keempat label Indonesia tidak muncul bersamaan di satu halaman dashboard Instruktur MoT; perinciannya ada di seksi Butir 1.

## Berkas bukti gambar di folder ini

- `verif-01-dashboard-instruktur-qa-1280.png`
- `verif-01b-dashboard-observer-qa-personal-1280.png`
- `verif-02-evaluasi-albian-feb-gabungan-full-1280.png`
- `verif-03-laporan-bidang-kader-qa-1280.png`
- `verif-04a-kerangka-instruktur-qa-1280.png`
- `verif-04b-profil-kader-qa-1280.png`

## Hal yang belum selesai / batas bukti

- Commit di server produksi tidak dibaca langsung dari server. Identitas deploy `b697c15` berasal dari brief penugasan dan cocok dengan HEAD lokal repo ini.
- Satu kali `502 Bad Gateway` muncul sesaat saat klik pertama tautan peserta Albian dari daftar. URL peserta yang sama dimuat ulang langsung dan berhasil; semua teks dan gambar butir 2 berasal dari muat ulang yang berhasil itu. Tidak ada percobaan tulis apa pun pada kejadian itu.
- Butir 1 terbatas pada struktur cabang dashboard yang ada: staf menampilkan "Sementara", personal menampilkan "Draf/Terkirim/Final". Laporan ini tidak mengklaim keempatnya ada di satu layar Instruktur MoT.
- Butir 4a terbatas pada badge versi sesuai tugas. Kata "trial" masih ada di paragraf Kerangka (dikutip mentah di 4a) dan itu di luar lingkup badge.
- Hanya viewport 1280×800 yang diuji pada Batch C ini, sesuai akun/viewport yang dicatat di atas.
- Tidak ada unduhan PDF, tidak ada perubahan data, dan tidak ada klik tulis selama pengujian.
