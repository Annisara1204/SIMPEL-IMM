# Verifikasi independen pecahan F-I — 11 Desember 2026

Pemeriksa: subagen verifier (baca-saja). Kode tidak diubah. Tidak ada klik tulis:
hanya login, baca DOM, dan screenshot. Checkbox tugas tidak disentuh, sesi
browser ditutup tanpa klik "Keluar".

- Produksi: `http://43.173.33.195:8080/dashboard`, akun QA Instruktur MoT
  produksi (kunci `QA_QA_PROD_INSTRUKTUR_*` di `.env.qa-test`, nilai tidak dicetak).
- Lokal: `http://localhost:3100/dashboard`, akun IoT lokal (kunci
  `QA_LOCAL_IOT_*` di `.env.qa-test`, nilai tidak dicetak).
- Ukuran layar uji: 1280x800 untuk kedua screenshot (diverifikasi dari berkas PNG).
- HEAD lokal saat mulai uji: `6a9cfab` (selama pemeriksaan, sesi induk membuat
  commit lanjut `6980b3e` dari perubahan working tree di bawah). Perilaku produksi yang terlihat cocok dengan
  urutan di `app/dashboard/page.tsx` pada commit itu (seksi tugas instruktur,
  lalu hasil penilaian untuk moderator, lalu ringkasan staf). Nomor commit
  deploy tidak dapat dibuktikan dari tampilan halaman; yang dibuktikan adalah
  perilakunya.
- Catatan working tree: saat pemeriksaan ada perubahan belum-commit pada
  `app/dashboard/page.tsx`, `components/phase7-dashboard-home.tsx`, dan
  `lib/phase7-home.ts` yang bukan buatan pemeriksa (kemudian menjadi
  `6980b3e`). Berkas penyaring menu
  `components/app-shell.tsx` tidak termasuk perubahan itu, jadi hasil menu
  lokal pada butir 5 tetap mencerminkan kode `6a9cfab`. Hasil lokal adalah
  bukti perilaku server lokal yang sedang berjalan, bukan bukti kode produksi.

## Vonis per butir

| # | Butir | Vonis |
|---|-------|-------|
| 1 | Produksi MoT: "Tugas sesuai subrole" + "Peserta kegiatan" sebelum "Ringkasan kegiatan dan hasil final" | TERBUKTI |
| 2 | Produksi MoT: seksi "Hasil penilaian" per peserta berada di antara keduanya | TERBUKTI |
| 3 | Produksi MoT: sidebar memuat "Evaluasi Kolektif" dan "Laporan & Rapor" | TERBUKTI |
| 4 | Produksi IoT/Vice IoT: menu subrole di produksi | TIDAK BISA diuji |
| 5 | Lokal IoT: menu tanpa "Evaluasi Kolektif"/"Laporan & Rapor", tetapi memuat "Observasi" dan "Peringkat Peserta" | TERBUKTI |

Tidak ada butir berstatus TIDAK.

## Butir 1–3: produksi sebagai Instruktur MoT QA

Login berhasil dan diarahkan ke `/dashboard`. Header akun menampilkan
"QA Prod Instruktur MoT" dengan label peran "Instruktur". Screenshot
menunjukkan dua kartu tugas "Master of Training (MoT)", sesuai subrole MoT.

Urutan heading h2 dari DOM (index 0–5):

1. `Yang perlu ditindaklanjuti`
2. `Tugas sesuai subrole`
3. `Peserta kegiatan`
4. `Hasil penilaian`
5. `Ringkasan kegiatan dan hasil final`
6. `Monitoring per kegiatan`

Jadi "Tugas sesuai subrole" (index 1) dan "Peserta kegiatan" (index 2)
berada sebelum "Ringkasan kegiatan dan hasil final" (index 4), dengan
"Hasil penilaian" (index 3) di antaranya.
Bukti: `prod-instruktur-mot-dashboard-1280x800.png`.

Isi seksi "Hasil penilaian" (butir 2), dihitung dari DOM tanpa mencatat nama
atau nilai peserta: 210 baris peserta, 6 kartu hasil penilaian, dan 3 panel
tahap (Screening, Pelatihan, Rencana Tindak Lanjut). Jumlah baris peserta
menunjukkan mode per peserta, bukan mode rekap ringkas.

Menu sidebar dari DOM (butir 3), urut tampil:

`Dashboard`, `Profil Peserta`, `Kerangka DAD`, `Observasi`,
`Evaluasi Kolektif`, `Peringkat Peserta`, `Laporan & Rapor`,
`Profil Instruktur`, `Profil saya`.

"Evaluasi Kolektif" ada di grup PENILAIAN dan "Laporan & Rapor" ada di grup
LAPORAN. Keduanya juga terlihat pada screenshot produksi.

## Butir 4: menu subrole IoT/Vice IoT di produksi — TIDAK BISA diuji

Di produksi tidak ada akun IoT maupun Vice IoT yang dapat dipakai pemeriksa.
Bukti dari nama kunci saja (nilai tidak dibaca untuk laporan): `.env.qa-test`
hanya memiliki kunci produksi `QA_QA_PROD_OBSERVER_A_*`,
`QA_QA_PROD_OBSERVER_B_*`, `QA_QA_PROD_INSTRUKTUR_*`, dan
`QA_QA_PROD_KADER_*`. Tidak ada kunci `QA_QA_PROD_IOT_*` atau
`QA_QA_PROD_VICE_IOT_*`. Karena itu menu IoT/Vice IoT tidak dapat dibuka di
produksi pada pemeriksaan ini. Vonis: TIDAK BISA (bukan TIDAK TERBUKTI,
bukan gagal).

## Butir 5: lokal sebagai IoT — TERBUKTI

Pengganti butir 4 sesuai tugas: login lokal dengan `QA_LOCAL_IOT_*` berhasil
dan diarahkan ke `http://localhost:3100/dashboard`. Header akun menampilkan
"QA Lokal IoT" / "Instruktur". Kartu pada seksi "Tugas sesuai subrole"
menampilkan label "Imam of Training (IoT)" untuk kegiatan simulasi lokal,
yang membuktikan akun ini benar subrole IoT (bukan hanya cocok nama akun).

Menu sidebar lokal dari DOM, urut tampil:

`Dashboard`, `Profil Peserta`, `Kerangka DAD`, `Observasi`,
`Peringkat Peserta`, `Profil Instruktur`, `Profil saya`.

- "Evaluasi Kolektif": tidak ada.
- "Laporan & Rapor": tidak ada.
- "Observasi": ada (grup PENILAIAN).
- "Peringkat Peserta": ada (grup LAPORAN).

Seksi hasil penilaian juga tidak muncul untuk akun lokal ini (tidak ada
heading "Hasil penilaian" pada h2 lokal), sesuai status non-moderator.
Urutan h2 lokal untuk konteks: `Tugas sesuai subrole`, `Peserta kegiatan`,
`Kegiatan yang ditugaskan`, `Progres penilaian saya`,
`Form yang pernah Anda buka`.
Bukti: `local-iot-dashboard-1280x800.png`.

## Kesimpulan

4 butir TERBUKTI, 1 butir TIDAK BISA diuji (menu IoT/Vice IoT di produksi,
karena tidak ada akun/kredensial produksi untuk subrole itu), 0 butir TIDAK.
Bukti berkas pada folder yang sama: dua PNG 1280x800 di atas.
