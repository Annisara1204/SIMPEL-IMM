# Verifikasi independen Batch F-O — laporan pemeriksa luar

Tanggal uji: 11 Desember 2026, sekitar 04.01 WIB (tanggal mesin sesi: `2026-12-11`). Target: `http://43.173.33.195:8080/` (produksi), baca-saja. Brief menyebut commit terdeploy `feb21bf` ("Tampilkan kegiatan ditugaskan dan jadwal hari ini di dashboard personal"). Hash di server tidak dibaca langsung. Yang diverifikasi adalah perilaku halaman produksi itu sendiri, dengan pengukuran baru sesi ini.

Pemeriksa ini tidak mengerjakan Batch F-O dan tidak mengedit kode. Semua PNG di folder `verifier/` ini tangkapan sesi ini sendiri.

## Cara uji

- Browser: `agent-browser` (Chrome via CDP), sesi `fo-verif-b04644f9bb38`.
- Observer A: vault `rev05-observer` (`qa-prod-observer-a@imm-observer.invalid`, topbar "QA Prod Observer A — Observer").
- Observer B: vault baru sesi ini `fo-verif-observer-b` dibuat dari `QA_QA_PROD_OBSERVER_B_*` di `.env.qa-test` (gitignored), kata sandi lewat stdin, tidak ditulis di berkas ini. Topbar "QA Prod Observer B — Observer".
- Halaman diuji: `/dashboard` pada 1280x800 dan 390x844 untuk kedua akun.
- Klik: hanya klik navigasi "Buka Observasi" sekali sebagai Observer A untuk membuktikan tujuan tautan (lihat Butir 1). Tidak ada klik tulis lain; tidak ada skor, form, simpan, kirim, atau terbit.
- Tanggal uji penting untuk Butir 1: **11 Desember 2026**, sedangkan tanggal kegiatan FEB pada halaman yang sama adalah **13 Nov 2026 — 15 Nov 2026**. Jadi "hari ini" (11 Des) memang di luar rentang kegiatan.

Teks mentah `document.body.innerText` dashboard Observer A (1280, inti halaman):

```
DASHBOARD KEGIATAN
Kegiatan dan jadwal observasi

Ruang kerja Observer.

Kegiatan yang ditugaskan

Kegiatan dari penugasan akun ini, bukan contoh simulasi.

DAD PK IMM FEB 2026
Selesai
13 Nov 2026 — 15 Nov 2026
SMA Muhammadiyah 4 Bandung
Buka Observasi →
Jadwal hari ini

Tidak ada kegiatan yang berlangsung hari ini.

Progres penilaian saya
...
```

## Butir 1 — Observer A (tertugaskan FEB 2026)

**Vonis: TERBUKTI** untuk semua sub-butir.

| Sub-butir | Hasil mentah sesi ini |
|---|---|
| Seksi "Kegiatan yang ditugaskan" ada | h2 "Kegiatan yang ditugaskan" + subteks "Kegiatan dari penugasan akun ini, bukan contoh simulasi." |
| Berisi "DAD PK IMM FEB 2026" | Nama tampil persis `DAD PK IMM FEB 2026`, badge status `Selesai` |
| Tanggal | `13 Nov 2026 — 15 Nov 2026` |
| Lokasi | `SMA Muhammadiyah 4 Bandung` |
| "Buka Observasi" menuju `/dashboard/observasi` | href snapshot: `http://43.173.33.195:8080/dashboard/observasi`; klik nyata `find text "Buka Observasi" click` mendarat di `http://43.173.33.195:8080/dashboard/observasi` (URL akhir terverifikasi via `get url`) |
| Seksi "Jadwal hari ini" hadir | h3 "Jadwal hari ini" di bawah baris kegiatan FEB |
| Isi Jadwal hari ini | `Tidak ada kegiatan yang berlangsung hari ini.` — kosong jujur yang benar: tanggal uji 11 Des 2026 di luar 13–15 Nov 2026 pada halaman yang sama (bukan bug jadwal) |
| Overflow horizontal 390 | `scrollWidth - clientWidth = 0` (`{"w":390,"h":844,"overflow":0,"scrollW":390,"clientW":390}`) |
| Overflow horizontal 1280 (pelengkap) | `0` (`scrollW=1280, clientW=1280`) |

Catatan metode: screenshot 390 pertama sesi ini tertangkap saat drawer sidebar mobile masih terbuka menutupi konten (animasi belum selesai); dibuang dan diambil ulang sesudah reload pada viewport yang sama. Screenshot 390 final bersih, drawer tertutup, dan angka overflow di atas dibaca pada keadaan final itu.

Bukti gambar (dibaca ulang visual):

- `verif-fo-observer-a-dashboard-1280.png` (1280x800): seksi "Kegiatan yang ditugaskan" berisi "DAD PK IMM FEB 2026", badge "Selesai", "13 Nov 2026 — 15 Nov 2026", "SMA Muhammadiyah 4 Bandung", tombol "Buka Observasi →"; di bawahnya "Jadwal hari ini" dengan "Tidak ada kegiatan yang berlangsung hari ini."; topbar "QA Prod Observer A".
- `verif-fo-observer-a-dashboard-390.png` (390x844): isi yang sama, pil tanggal dan lokasi membungkus rapi, overflow 0.

## Butir 2 — Observer B QA produksi

**Vonis: TERBUKTI** (dashboard terbuka tanpa error; seksi kegiatan kosong jujur; FEB tidak tampil).

Akun B ternyata **tidak** tertugaskan (sesuai klaim sesi implementasi), bukan tertugaskan seperti catatan lama di `HANDOVER.md`/`docs/DEPLOYMENT.md` yang menyebut kedua akun QA prod tertaut ke "PK IMM FEB UM Bandung" — catatan lama itu tidak cocok dengan keadaan produksi 11 Desember 2026.

Teks mentah dashboard Observer B:

```
DASHBOARD KEGIATAN
Kegiatan dan jadwal observasi

Ruang kerja Observer.

Kegiatan yang ditugaskan

Kegiatan dari penugasan akun ini, bukan contoh simulasi.

Belum ada kegiatan yang ditugaskan. Minta Admin Sistem menetapkan penugasan.

Progres penilaian saya
...
```

| Sub-butir | Hasil mentah sesi ini |
|---|---|
| Dashboard terbuka tanpa error | URL akhir `http://43.173.33.195:8080/dashboard`, h1 "Kegiatan dan jadwal observasi" tampil sesudah state "Memuat…" selesai; tidak ada teks error pada halaman. `agent-browser errors` tidak mengembalikan error halaman pada blok ukur terakhir sesi ini. |
| Kegiatan FEB tidak tampil salah | Uji DOM: `feb: false` (`document.body.innerText.includes("DAD PK IMM FEB 2026")` = false) pada 1280. Nama kegiatan FEB tidak ada di halaman sama sekali. |
| Pesan belum ditugaskan | `Belum ada kegiatan yang ditugaskan. Minta Admin Sistem menetapkan penugasan.` |
| Overflow 1280 / 390 | `0` pada keduanya |

Catatan jujur: pada akun B, heading "Jadwal hari ini" **tidak** tampil (`jadwalHariIni: false` dari uji DOM, dan tidak terlihat pada screenshot). Itu konsisten dengan kode produksi (`components/phase7-dashboard-home.tsx`: heading Jadwal hari ini hanya dirender di dalam cabang akun yang punya penugasan). Brief Butir 2 tidak menuntut heading Jadwal untuk B, jadi ini dicatat sebagai perilaku teramati, bukan kegagalan butir. Bila pemilik ingin heading itu selalu ada termasuk saat kosong, itu perubahan kode terpisah.

Bukti gambar (dibaca ulang visual):

- `verif-fo-observer-b-dashboard-1280.png` (1280x800): topbar "QA Prod Observer B — Observer"; seksi "Kegiatan yang ditugaskan" hanya berisi pesan belum ditugaskan; tidak ada nama kegiatan apa pun.
- `verif-fo-observer-b-dashboard-390.png` (390x844): pesan yang sama, overflow 0.

## Ringkasan vonis

| Butir | Vonis | Angka / teks kunci |
|---|---|---|
| 1. Observer A: seksi kegiatan FEB + Buka Observasi + Jadwal hari ini + screenshot/overflow | **TERBUKTI** | "DAD PK IMM FEB 2026", "13 Nov 2026 — 15 Nov 2026", "SMA Muhammadiyah 4 Bandung", href dan klik nyata ke `/dashboard/observasi`; "Jadwal hari ini" berisi "Tidak ada kegiatan yang berlangsung hari ini." (11 Des di luar 13–15 Nov); overflow 390 = **0**, 1280 = 0 |
| 2. Observer B: dashboard terbuka, FEB tidak tampil salah | **TERBUKTI** | "Belum ada kegiatan yang ditugaskan. Minta Admin Sistem menetapkan penugasan."; `feb: false`; overflow 0 di kedua viewport. Akun B memang tidak tertugaskan. Heading "Jadwal hari ini" absen untuk B (teramati, konsisten kode) |

## Inventaris PNG sesi ini

| Berkas | Ukuran piksel | Isi |
|---|---|---|
| `verif-fo-observer-a-dashboard-1280.png` | 1280x800 | Dashboard Observer A, 1280 (butir 1) |
| `verif-fo-observer-a-dashboard-390.png` | 390x844 | Dashboard Observer A, 390 (butir 1) |
| `verif-fo-observer-b-dashboard-1280.png` | 1280x800 | Dashboard Observer B, 1280 (butir 2) |
| `verif-fo-observer-b-dashboard-390.png` | 390x844 | Dashboard Observer B, 390 (butir 2) |

Ukuran piksel diverifikasi dengan PIL pada berkas di folder ini.

## Hal yang belum selesai / batas bukti

- Commit di server tidak dibaca langsung dari server; identitas deploy `feb21bf` berasal dari brief. Kedua butir diverifikasi dari perilaku halaman produksi 11 Desember 2026.
- Uji "klik Buka Observasi" berhenti di URL `/dashboard/observasi`; isi halaman Observasi sesi F-O tidak diuji ulang di sini (itu permukaan batch lain).
- Tidak ada edit kode pada sesi ini. Satu-satunya tulisan sesi ini adalah folder `verifier/` ini dan vault browser lokal `fo-verif-observer-b`.
