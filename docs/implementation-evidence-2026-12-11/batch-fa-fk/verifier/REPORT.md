# Verifikasi independen F-A dan F-K — produksi

Tanggal periksa: 11 Desember 2026. Target: `http://43.173.33.195:8080/dashboard` (produksi, baca-saja).
Commit terdeploy yang diperiksa: `6980b3e` (F-A) dan `f86ceb1` (F-K), terkonfirmasi pada `git log` lokal.

Metode:

- Sesi browser baru per peran: `favk-admin-prod-20261211` (Admin, vault `imm-prod`, topbar “Admin Sistem”) dan `favk-kader-prod-20261211` (Bidang Kader QA produksi, vault `rev05-kader`, topbar “QA Prod Kader — Bidang Kader”). Kredensial tidak dicetak di berkas ini.
- Viewport 1280×800. Screenshot halaman penuh (`--full`): `admin-dashboard-1280.png` (1280×1834) dan `kader-dashboard-1280.png` (1280×1072), folder ini.
- Tidak ada klik tulis (Simpan/Kirim/Finalisasi dsb.). Hanya login dan buka `/dashboard`.
- Catatan proses: tunggu teks pertama pada sesi Admin sempat timeout 25 detik, tetapi snapshot/read berikutnya menangkap halaman yang sudah ter-render penuh.

## Vonis per butir

| Butir | Vonis | Bukti mentah |
|---|---|---|
| 1. F-A: Dashboard Admin memuat seksi “Pengguna menurut peran” dengan hitungan per peran yang masuk akal, dan seksi “Status konfigurasi sistem” berisi Versi rubrik aktif, Aturan pengingat aktif, Komisariat terdaftar dengan angka | **TERBUKTI** | “Pengguna menurut peran”: Pengunjung Publik 0, Admin Sistem 1, Bidang Kader 1, Observer 5, Instruktur 2, Komisariat 0, Peserta 0. “Status konfigurasi sistem” / “Hitungan konfigurasi aktif saat ini.”: Versi rubrik aktif 16, Aturan pengingat aktif 10, Komisariat terdaftar 7. |
| 2. F-A: Tile “Kiriman asesmen” Admin menampilkan angka (bukan “—”) | **TERBUKTI** | Teks mentah: `Kiriman asesmen330`. Snapshot: article “Kiriman asesmen”, strong “330”. |
| 3. F-K: Dashboard Kader: tile “Kiriman asesmen” menampilkan “—” (bukan 0); monitoring per kegiatan memuat pill status/tanggal kegiatan (mis. Selesai · tanggal) untuk kegiatan HKI/FEB | **TERBUKTI** | Teks mentah: `Kiriman asesmen—`; snapshot strong “—”. Monitoring HKI: “DAD PK IMM HKI UM Bandung” + pill “Selesai · 27 Nov 2026 — 29 Nov 2026”. Monitoring FEB: “DAD PK IMM FEB 2026” + pill “Selesai · 13 Nov 2026 — 15 Nov 2026”. |
| 4. F-K: Dashboard Kader TIDAK memuat seksi “Pengguna menurut peran”/“Status konfigurasi sistem” dan tidak memuat nama peserta | **TERBUKTI** | Pencarian teks (`read` dan snapshot): “pengguna menurut peran” 0 hasil, “status konfigurasi sistem” 0 hasil. Heading Kader hanya “Pantau proses kaderisasi”, “Ringkasan kegiatan dan hasil final”, “Monitoring per kegiatan”. Isi teks Kader hanya menu sidebar, nama akun QA di topbar, tile hitungan, nama kegiatan HKI/FEB, dan “Aktivitas asesmen terakhir: belum ada”; tidak ada nama peserta individual. |

## Teks mentah kunci

Admin (`/dashboard`, “Ringkasan sistem”):

```text
Kiriman asesmen330
Pengguna menurut peran
Pengunjung Publik0
Admin Sistem1
Bidang Kader1
Observer5
Instruktur2
Komisariat0
Peserta0
## Status konfigurasi sistem
Hitungan konfigurasi aktif saat ini.
Versi rubrik aktif
16
Aturan pengingat aktif
10
Komisariat terdaftar
7
```

Kader (`/dashboard`, “Pantau proses kaderisasi”):

```text
Kiriman asesmen—
## Monitoring per kegiatan
DAD PK IMM HKI UM Bandung
Selesai · 27 Nov 2026 — 29 Nov 20269 peserta8 sesi · 2 penilai8 selesai8 terbit1 sementaraRata-rata 71.5
Aktivitas asesmen terakhir: belum ada
DAD PK IMM FEB 2026
Selesai · 13 Nov 2026 — 15 Nov 202635 peserta6 sesi · 4 penilai3 selesai3 terbit32 sementaraRata-rata 50.3
Aktivitas asesmen terakhir: belum ada
```

## Batas

- Butir 4 dinilai dari teks ter-render halaman `/dashboard` Kader pada sesi ini (read + snapshot + screenshot), bukan dari halaman lain.
- Angka adalah angka tampil produksi saat periksa; pemeriksa tidak mencocokkan angka itu ke basis data.
