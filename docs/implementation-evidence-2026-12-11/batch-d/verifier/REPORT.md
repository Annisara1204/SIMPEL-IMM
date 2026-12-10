# Verifikasi independen Batch D1 — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026. Tangkapan berkas sesi ini tertulis 03.49 sampai 03.52 WIB. Target: `http://43.173.33.195:8080/` (produksi). Brief menyebut commit terdeploy `0a5b292`. Hash commit di server tidak dibaca langsung dari server; yang diverifikasi adalah perilaku halaman produksi pada URL di atas.

Pemeriksa ini tidak mengerjakan Batch D1 dan tidak mengedit kode (`app/`, `components/`, `lib/` tidak diubah). Semua PNG di folder `verifier/` ini adalah tangkapan sesi ini sendiri. PNG bukti Batch D1 di folder induk tidak dipakai sebagai bukti di sini.

## Cara uji

- Browser: `agent-browser` (Chrome via CDP), vault prod yang sudah ada.
- Baca-saja: klik hanya untuk navigasi (pilih kegiatan, pilih peserta, tab materi), satu klik tombol PDF Kader pada butir 2 sesuai izin brief, dan satu klik summary untuk membuka lipatan rincian Instruktur pada butir 3. Klik summary itu hanya membuka tampilan lokal; tidak ada simpan atau kirim.
- Tombol Terbitkan, Batalkan terbit, Finalisasi, dan aksi tulis lain tidak diklik.
- Atribut dan teks dibaca lewat `eval` pada DOM halaman produksi (seluruh `innerText` dan `textContent` badan halaman), ditambah snapshot aksesibilitas. Screenshot dipakai sebagai bukti visual pendamping.

## Akun dan viewport yang dipakai, persis

| Permukaan | Akun | Viewport | Sesi agent-browser |
|---|---|---|---|
| Butir 1 dan 2 | vault `rev05-kader` (`qa-prod-kader@imm-observer.invalid`, topbar menampilkan "QA Prod Kader — Bidang Kader") | 1280×800 | `batchd-verifier-kader-0a5b292` |
| Butir 3 | vault `rev05-instruktur` (`qa-prod-instruktur@imm-observer.invalid`, topbar menampilkan "QA Prod Instruktur MoT — Instruktur") | 1280×800 | `batchd-verifier-ins-0a5b292` |

Kata sandi tidak ditulis di berkas ini.

## Butir 1 — Kader, Evaluasi Kolektif HKI, peserta Akhthaf Atssauri: rincian indikator dan grup Moderasi tidak ada

**Vonis: TERBUKTI.**

Konteks halaman (Kader, 1280×800): klik sidebar Evaluasi Kolektif, kegiatan "DAD PK IMM HKI UM Bandung", buka "Pilih peserta (9)", klik Akhthaf Atssauri.

- URL akhir: `http://43.173.33.195:8080/dashboard/evaluasi?eventId=63d451a4-9a5b-4055-894e-76316cdc469e&participantId=296f07af-26e5-4164-96c0-1a7848cb8fc7` (tanpa `versionId`; tab aktif "Gabungan pelatihan").
- `topbar`: `Dashboard / Evaluasi Kolektif QA QA Prod Kader Bidang Kader Keluar`
- `h1/h2/h3`: `["Evaluasi Kolektif", "Akhthaf Atssauri", "1 · Rekap penilaian"]`; `hasAkhthaf: true`.
- Hitungan teks pada seluruh badan halaman:

  | Teks | `innerText` | `textContent` |
  |---|---|---|
  | `Rincian indikator per cakupan` | 0 | 0 |
  | `Min–Maks` | 0 | 0 |
  | `Min-Maks` | 0 | tidak dihitung (bentuk lain dari baris di atas) |
  | `Moderasi` (huruf besar) | 0 | 0 |
  | `moderasi` (huruf kecil) | 1 | 1 |

- `summaries`: `[]` — tidak ada elemen `<summary>` sama sekali, jadi tidak ada grup Moderasi dan tidak ada grup rincian.
- `details`: `[]` — tidak ada elemen `<details>` sama sekali.
- Satu kemunculan `moderasi` huruf kecil bukan grup. Konteks mentahnya: "Anda dapat melihat ringkasan agregat. Bukti pribadi, moderasi, dan catatan pembahasan hanya tersedia bagi Admin Sistem dan koordinator instruktur yang ditugaskan."

Cek tambahan (tab materi, Kader, peserta dan kegiatan yang sama): klik tab "Pelatihan · Observasi · AIK" (`versionId=9ab3a1e3-f737-45f7-960b-2d900cf2c253`). Hasil `eval` sama: `Rincian indikator per cakupan` 0, `Min–Maks` 0, `Moderasi` huruf besar 0, `summaries: []`.

Bukti gambar (dibaca ulang visual oleh pemeriksa): `verif-01-kader-evaluasi-hki-akhthaf-gabungan-1280.png` menunjukkan tab "Gabungan pelatihan" aktif, peserta Akhthaf Atssauri, "Skor agregat 73.6 / 100", dan awal tabel "1 · Rekap penilaian". Ketidakadaan di bawah lipatan viewport dibuktikan oleh hitungan DOM di atas, bukan oleh gambar saja.

## Butir 2 — Kader, /dashboard/laporan: tombol PDF baris Diterbitkan terblokir beralasan, tanpa file dan tanpa pesan mentah

**Vonis: TERBUKTI.**

Konteks halaman (Kader, 1280×800, `/dashboard/laporan`): filter kegiatan terpilih bertuliskan `DAD PK IMM HKI UM Bandung · 2026-11-27` (value `63d451a4-9a5b-4055-894e-76316cdc469e`); `topbar`: `Dashboard / Laporan & Rapor QA QA Prod Kader Bidang Kader Keluar`. Tabel memuat 10 baris `<tr>` termasuk header: 8 baris berstatus `Diterbitkan` dan 1 baris `Sementara`. Baris Diterbitkan pertama menurut urutan DOM adalah Akhthaf Atssauri.

Atribut mentah tombol PDF (hasil `eval` atas kedelapan baris Diterbitkan, semuanya sama):

- Jumlah tombol berteks `PDF` pada baris Diterbitkan: **8**.
- `aria-disabled`: `"true"` pada 8 dari 8 tombol.
- Properti DOM `disabled`: `false` pada 8 dari 8 tombol (jadi bukan tombol aktif biasa dan bukan `disabled` HTML; nilai dari `getAttribute("aria-disabled")`).
- `aria-label`: `null` pada 8 dari 8 tombol; teks tombol: `PDF`; `type`: `button`.
- Catatan snapshot: pohon aksesibilitas menampilkan tombol ini sebagai `[disabled]`. Itu pemetaan `aria-disabled=true` di snapshot, bukan properti `disabled` HTML. Nilai mentah DOM di atas yang dipakai untuk vonis.

Klik yang dilakukan: satu klik nyata pada tombol PDF baris pertama (ref snapshot sesi ini `@e317`, baris Akhthaf Atssauri) lewat perintah click agent-browser. Sebelum klik dipasang pendengar error (`window.__batchdErrors`). JS click tidak perlu dipakai karena klik nyata berhasil. Tombol Terbitkan/Batalkan tidak diklik; pada baris Kader tombol seperti itu memang tidak ada (sel terakhir baris kosong).

Hasil sesudah klik (hasil `eval` mentah):

- `notices`: `["Unduhan PDF rapor hanya untuk Admin Sistem dan koordinator. Bidang Kader hanya menerima rekap.Tutup"]`. Teks alasan sebelum kata `Tutup` (teks tombol tutup yang menempel di `textContent`): `Unduhan PDF rapor hanya untuk Admin Sistem dan koordinator. Bidang Kader hanya menerima rekap.`
- Hitungan awalan alasan `Unduhan PDF rapor hanya untuk Admin Sistem dan koordinator` pada `innerText`: **1**.
- `errorsCaptured`: `[]` (pendengar error terpasang sebelum klik).
- `Cannot read properties of null`: `innerText` **0**, `textContent` **0**, bentuk huruf kecil `cannot read properties` **0**.
- File terunduh: jumlah berkas rekursif di `~/Downloads` sebelum klik **25526**, sesudah klik **25526**. Pencarian berkas baru maksimal kedalaman 1 dengan umur kurang dari 30 menit (dan pemeriksaan ulang kurang dari 60 menit sesudahnya) kosong. Tidak ada berkas baru di folder unduhan itu selama uji.

Bukti gambar: `verif-02-kader-laporan-pdf-blocked-1280.png` (viewport yang sama, elemen alasan digulir ke tampilan) menunjukkan baris Diterbitkan Akhthaf Atssauri dengan tombol `PDF` dan kotak alasan di sel yang sama, termasuk potongan teks "…F rapor hanya untuk Admin Sistem dan koordinator. Bidang Kader hanya menerima rekap." Catatan jujur: di gambar, awal kalimat alasan tertutup kolom peserta yang menempel (sticky) karena kotak alasan melebar dari selnya, jadi potongan awal tidak terbaca penuh pada gambar. Teks alasan penuh di atas adalah kutipan mentah `eval`; gambar adalah bukti visual pendamping, bukan pengganti kutipan itu.

## Butir 3 — Instruktur QA (MoT), Evaluasi Kolektif FEB, peserta Albian: grup rincian indikator masih ada

**Vonis: TERBUKTI.**

Konteks halaman (Instruktur, 1280×800): daftar "Pilih kegiatan" hanya menampilkan satu kegiatan tugas, "DAD PK IMM FEB 2026". Klik kegiatan itu, buka "Pilih peserta (35)", klik Albian Nagata Putra Dhafiro.

- URL akhir: `http://43.173.33.195:8080/dashboard/evaluasi?eventId=48880b89-de78-4e72-a82b-e2bb89f74fbd&participantId=0e7b748b-5027-42ad-9b7f-1db24eaf2790` (tanpa `versionId`).
- `topbar`: `Dashboard / Evaluasi Kolektif QA QA Prod Instruktur MoT Instruktur Keluar`
- `hasAlbian: true` untuk teks `Albian Nagata Putra Dhafiro`.
- Daftar `summary` mentah pada tampilan awal (semua `details` tertutup, `open: false`):

  1. `Rincian indikator per cakupan (78 baris): rata-rata, rentang, N/O, dan status moderasi` (kelas `rubric-edit`)
  2. `Moderasi` (kelas `evaluation-moderation-group`)
  3. `Catatan lanjutan (4 kolom): bukti, pembahasan, kesimpulan, dan rekomendasi`
  4. `Riwayat snapshot final`

- Hitungan teks saat tertutup: `Rincian indikator per cakupan` pada `innerText` **1** dan pada `textContent` **1**; `Min–Maks` pada `innerText` **0** (isi lipatan tertutup tidak masuk `innerText`) dan pada `textContent` **1**; `Moderasi` huruf besar pada `innerText` **1**.

Sesudah summary rincian diklik untuk membuka lipatan (tampilan lokal saja):

- `details` rincian: `open: true`, kelas `rubric-edit`, 78 baris `<tbody tr>`.
- Header tabel 9 kolom pertama menurut urutan DOM: `Indikator`, `Cakupan`, `Rata-rata`, `Penilai valid`, `Min–Maks`, `Rentang`, `N/O`, `Pending`, `Moderasi`.
- `Min–Maks` pada `innerText` sesudah dibuka: **1**.

Bukti gambar (dibaca ulang visual oleh pemeriksa):

- `verif-03-instruktur-evaluasi-feb-albian-rincian-1280.png`: summary `Rincian indikator per cakupan (78 baris): rata-rata, rentang, N/O, dan status moderasi` terlihat sebagai satu baris lipatan, diikuti summary `Moderasi` di bawahnya.
- `verif-03b-instruktur-rincian-terbuka-minmaks-1280.png`: lipatan yang sama terbuka, tabel indikator tampil dengan header awal `Indikator`, `Cakupan`, `Rata-rata`, `Penilai valid`; kolom `Min–Maks` berada di tepi kanan gambar dan hanya potongan kepalanya yang terlihat. Urutan header penuh dibuktikan oleh kutipan `eval` di atas.

## Ringkasan vonis

| Butir | Vonis | Angka kunci |
|---|---|---|
| 1. Kader HKI Akhthaf: rincian indikator dan grup Moderasi tidak ada | TERBUKTI | `Rincian indikator per cakupan` 0, `Min–Maks` 0, `Moderasi` huruf besar 0 pada `innerText` dan `textContent` gabungan; tab materi AIK hasil sama; `summaries: []`, `details: []` |
| 2. Kader Laporan: PDF Diterbitkan ber-atribut `aria-disabled=true`, klik menampilkan alasan, tanpa file dan tanpa pesan mentah | TERBUKTI | `aria-disabled="true"` 8/8 tombol PDF Diterbitkan, `disabled=false` 8/8; alasan mentah tampil 1 kali; `Cannot read properties of null` 0; berkas `~/Downloads` 25526 sebelum dan sesudah |
| 3. Instruktur MoT FEB Albian: grup rincian indikator masih ada | TERBUKTI | Summary `Rincian indikator per cakupan (78 baris): …` ada; sesudah dibuka `open: true`, 78 baris, header ke-5 `Min–Maks` |

## Inventaris PNG sesi ini

| Berkas | Ukuran | Isi |
|---|---|---|
| `verif-01-kader-evaluasi-hki-akhthaf-gabungan-1280.png` | 1280×800 | Kader, gabungan HKI Akhthaf (butir 1) |
| `verif-02-kader-laporan-pdf-blocked-1280.png` | 1280×800 | Kader, Laporan, alasan PDF terblokir sesudah satu klik (butir 2) |
| `verif-03-instruktur-evaluasi-feb-albian-rincian-1280.png` | 1280×800 | Instruktur, summary rincian tertutup (butir 3) |
| `verif-03b-instruktur-rincian-terbuka-minmaks-1280.png` | 1280×800 | Instruktur, lipatan rincian terbuka (butir 3) |

## Hal yang belum selesai / batas bukti

- Commit di server produksi tidak dibaca langsung dari server; identitas deploy `0a5b292` berasal dari brief. Ketiga butir diverifikasi dari perilaku halaman produksi itu sendiri pada 11 Desember 2026.
- Butir 1 pada tampilan awal gabungan, ditambah satu tab materi (AIK) sebagai cek tambahan. Tab materi lain untuk peserta yang sama tidak dibuka satu per satu; ketidakadaan pada gabungan sudah dibuktikan atas seluruh DOM halaman itu.
- Butir 2: pemeriksaan file terunduh dibatasi pada folder `~/Downloads` (hitungan rekursif dan umur berkas). Pemeriksa tidak memeriksa folder unduhan lain di luar mesin ini.
- Butir 2: pada gambar, awal kalimat alasan tertutup kolom peserta yang menempel. Teks penuh alasan berasal dari `eval` mentah, dinyatakan apa adanya.
- Butir 3 hanya pada tampilan awal peserta Albian (tanpa `versionId`) dan satu kali buka lipatan. Tab materi FEB lain untuk peserta yang sama tidak dibuka.
- Tidak ada edit kode pada sesi ini. Perubahan selain folder `verifier/` ini bukan pekerjaan sesi ini dan tidak disentuh.
