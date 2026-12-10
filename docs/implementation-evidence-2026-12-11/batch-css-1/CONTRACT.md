# Kontrak maksud visual — batch-css-1 dan seterusnya

Tabel ini yang menentukan benar/salah tiap batch. Kanonik = implementasi yang wajib dipakai. Varian diizinkan = pengecualian tertulis; varian lain adalah deviasi untuk dibatch berikutnya, bukan selera baru. Warna maroon `tokens.css:6-7` terkunci.

| Maksud | Kanonik | Varian diizinkan | Deviasi tercatat saat kontrak dibuat |
|---|---|---|---|
| Tombol primer | `.btn.btn--primary` (min-height 38px, radius `--radius-md`, 14px/700) | `.btn--lg` untuk aksi utama halaman; di ≤760px `.btn--sm` naik ke 44px (`responsive.css:403-408`) | `.btn--lg` masih 40px, di bawah target aksi utama 44px (Batch 3) |
| Tombol outline | `.btn.btn--outline` | Di topbar di atas maroon boleh memakai latar surface lewat konteks `.topbar` | `.period-button` dan `.signout-button` meniru outline sebagai kelas sendiri (Batch 3) |
| Tombol teks kecil | `.btn.btn--quiet` | `.btn--sm` untuk kepadatan, min-height desktop 34px (≥24px) | `.remove-button` varian keempat di luar sistem (Batch 3) |
| Tombol ikon shell | Kelas shell khusus (`.sidebar-toggle`, `.mobile-menu`, `.mobile-close`) | Ukuran 36px ciut desktop; 44px di mobile | Bukan deviasi: fungsi ikon, bukan tombol teks |
| Tombol submit form telanjang | **Tidak kanonik.** Target akhir semua lewat `.btn` + varian | Pengecualian: toggle di dalam field sandi (`.password-toggle`) | 57 situs form/state tanpa `.btn` (Batch 3) |
| Keadaan terblokir | `.btn--blocked` selalu bersama varian primernya dan harus menang cascade; elemen membawa `aria-disabled` | Warna blocked hanya dari `.btn--blocked`, bukan campuran primer | Cascade saat ini kalah dan sedang dibatch 2 kerjakan terpisah |
| Lencana status | `statusBadgeClass(nilai)` dari `lib/badge-class.ts:8-31` menghasilkan `.badge` + satu modifier | `.tag` hanya label kategori kecil, bukan status; `.monitoring-pills` hanya wadah, isinya badge | `.badge` polos tanpa modifier tidak kanonik; `.tag` 9px; `.temporary-pill` duplikat warna warning |
| Panel | `.panel` (`primitives.css:113`) | `.event-manage-card` hanya boleh berbeda margin pada dashboard | Dua definisi permukaan kembar (Batch 3) |
| Kartu metrik | Basis `.users-metrics-grid > article`; modifier `.metric-card--*` hanya warna border-top | Article tanpa kelas di dalam grid yang sama selama basisnya selector induk | Kelas dasar `.metric-card` sendiri tak punya aturan (Batch 3) |
| Tabel | `.table` di dalam `.table-wrap[role=region][aria-label][tabindex=0]` | `.competency-matrix` sistem kedua khusus matriks sticky kolom pertama | Sesuai kontrak sekarang |
| Input/select | Aturan elemen `base.css:15-47`: min-height 40px, padding 8px 12px, radius `--radius-md` | views.css boleh mengatur lebar, grid, dan min-height textarea per konteks | Deklarasi padding/radius input di views kalah spesifisitas: tidak efektif, dibersihkan Batch 3 |
| Textarea | Basis base (padding 10px 12px) + min-height konteks di views | Rentang min-height konteks tercatat per form | Sesuai kontrak selama radius dari token |
| h1 | 28px/800 Manrope pada heading halaman (terbukti konsisten) | — | Sesuai kontrak |
| h2 | 16px/700 dari `base.css:68-74` | 18px hanya heading halaman non-panel, ditandai sebagai varian tertulis untuk diratifikasi atau dihapus di Batch 3 | Dua rupa hidup |
| Eyebrow | Satu gaya eyebrow halaman | — | `.eyebrow` dan `.login-eyebrow` beda letter-spacing (Batch 3 menyatukan) |
| summary/details | Min-height 44px di semua konteks kartu/panel | Warna maroon di dalam kartu, tinta strong untuk kartu luar: hierarki tertulis | Tinggi datang dari aturan generik; kelasnya sendiri sebagian tak terdefinisi (Batch 3) |
| Target sentuh | Aksi utama ≥44px (`getBoundingClientRect`); kontrol mandiri ≥24px | Nav sidebar 34–36px keputusan kepadatan HANDOVER yang sadar, dicatat sebagai pengecualian | `.btn--lg` 40px dan nav 34px adalah pengecualian/deviasi di atas |
| B-lima lebar | Setiap perubahan responsive dibuktikan pada route pemakainya di 320/360/390/428/1280 | Blok agregat tanpa konflik boleh ditunda sebagai sisa tercatat | P3-24 |

## Keputusan Batch CSS-2 (ditulis sebelum kode disentuh)

- D2-1 Cascade: `.btn--blocked` dipindah sesudah `.btn--primary` dan hovernya, selector menjadi `.btn--blocked, .btn--primary.btn--blocked`, ditambah penjaga hover `.btn--primary.btn--blocked:not(:disabled):hover` dengan latar wash yang sama. Tanpa `!important`, tanpa warna baru. Urutan sesudah perbaikan: `.btn`, `.btn:disabled`, `.btn--primary:disabled`, `.btn--primary`, hover primer, lalu blocked. Spesifisitas pasangan (0,2,0) menyamai `.btn--primary:disabled` dan menang lewat urutan; penjaga hover (0,4,0) mengalahkan hover primer (0,3,0).
- D2-2 `components/phase7-report-workspace.tsx:1367`: kelas `btn--blocked` dibuat kondisional dengan kondisi yang sama persis dengan prop `blocked` (`busy || !finalized.length`). Keadaan aktif kembali menjadi `btn btn--primary` murni.
- D2-3 Rambatan visual blocked: situs `BlockedActionButton` lain hanya diberi kelas kondisional `btn--blocked` bila permukaannya terukur lokal pada batch ini. Yang masuk sekarang: tombol Finalisasi di `components/evaluation-decision-form.tsx:219` (terukur blocked di form evaluasi lokal). Yang ditunda ke Batch CSS-3 dengan alasan belum terukur pada keadaan yang relevan di lokal: PDF baris Final dan PDF Kader di `components/phase7-report-table.tsx:207-255` (tidak ada baris snapshot final/diterbitkan pada data simulasi lokal), `components/submission-card.tsx:314`, `components/rubric-version-card.tsx:518`. Penundaan dicatat di sini, bukan diam-diam.
- D2-4 Kontras terblokir diukur dari nilai terhitung sesudah perubahan dan dilaporkan apa adanya; token warna tidak diubah pada batch ini.
