# Keterjangkauan cabang simulasi (keputusan terpisah, TIDAK dihapus di Batch 1)

Pertanyaan: apakah `components/simulated-panels.tsx` (`DashboardContent`) dan blok CSS
pendukungnya di `views.css:1-390` bisa ter-render pada route/peran mana pun?

## Bukti dari kode (HEAD fc1edce)

- `app/dashboard/page.tsx:29-36`: `allowedRoles` tepat enam nilai
  (`admin_system`, `bidang_kader`, `observer`, `instruktur`, `komisariat`, `peserta`).
- `app/dashboard/page.tsx:66-81`: peran di luar daftar itu berhenti di halaman
  "Akun sedang menunggu penetapan akses", tidak sampai ke cabang simulasi.
- `app/dashboard/page.tsx:117-140`: `phase7Home` diisi untuk lima peran
  (admin_system dan bidang_kader di `:118-122`, instruktur moderator dan personal di
  `:123-131`, observer di `:132-137`, peserta di `:138-140`). Hanya `komisariat` yang
  membuat `phase7Home` tetap `null`.
- `app/dashboard/page.tsx:335-415`: susunan rendernya
  `phase7Home ? Phase7DashboardHome : role === "komisariat" ? cabang komisariat
  (:337-404) : DashboardContent simulasi (:407-410)`.

## Kesimpulan

Cabang simulasi hanya bisa tercapai bila `phase7Home` null **dan** peran bukan
komisariat. Kedua syarat itu tidak pernah terpenuhi bersama untuk keenam peran yang
diizinkan: lima peran selalu mengisi `phase7Home`, komisariat jatuh ke cabangnya
sendiri. Loader yang gagal akan melempar ke error boundary, bukan jatuh ke simulasi.

Kelas-kelas di blok simulasi tetap terhitung "hidup" oleh inventaris token karena
`simulated-panels.tsx` masih ada di repo dan memakai kelasnya. Karena itu blok
`views.css:1-390` **tidak** termasuk Batch 1. Penghapusannya adalah keputusan
terpisah (Batch B2 pada rencana): hapus komponen, impor, cabang render, CSS, dan
footer simulasi dalam satu commit, dengan bukti keterjangkauan ini sebagai dasar.
