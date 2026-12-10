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

## Keputusan Batch CSS-3 (ditulis sebelum kode disentuh)

- D3-1 `.btn--lg` min-height 40px menjadi 44px (`primitives.css`). Aksi utama pemakainya (Kirim observasi, Kirim pengajuan, Aktifkan versi) memenuhi target sentuh utama di kontrak.
- D3-2 `.period-button` pensiun: pemakainya (tautan hero publik, submit profil-peserta) memakai `btn btn--outline`; aturan jarak panah dipindah ke konteks `.welcome-row .btn span`. `.signout-button` pensiun: tombol keluar memakai `btn btn--outline btn--lg` (44px sesudah D3-1). Kedua blok CSS shell dihapus.
- D3-3 `.eyebrow` letter-spacing disatukan ke nilai kanonik `.login-eyebrow` (0.12em). Kelas `.eyebrow` dan titiknya dipertahankan karena konteks hero berbeda.
- D3-4 Panel: semua elemen `.event-manage-card` mendapat kelas `panel` tambahan; aturan dasar `.event-manage-card` menyusut menjadi margin saja. Padding berubah disengaja dari 22px semua sisi menjadi 20px 22px di desktop (nilai `.panel`); pada ≤760px kedua aturan sudah 15px. Aturan turunan `.event-manage-card ...` tidak berubah.
- D3-5 Kartu metrik: selector basis menjadi `.users-metrics-grid > article, .metric-card` dengan deklarasi yang sama persis (nol perubahan visual).
- D3-6 `.temporary-pill` pensiun ke `badge badge--warning` di kelima situsnya; aturan CSS dihapus. Perubahan ukuran disengaja mengikuti lencana kanonik.
- D3-7 `.remove-button` pensiun ke `btn btn--outline btn--sm` di semua situsnya; aturan CSS dihapus. Perubahan disengaja: min-height 34px terjamin, padding mengikuti `.btn--sm`.
- D3-8 Submit form: kelas `btn btn--primary` (arsip memakai `--outline`) ditambah di TSX dan aturan button ter-scope induknya dihapus pada langkah yang sama, per form: login/daftar/profil personal (override layout `.login-form .btn { min-height: 44px }` dipertahankan sebagai pengganti tinggi 44 lama; aturan disabled scoped login dihapus mengikuti kanonik `.btn:disabled`; tombol `.state-page` mempertahankan aturan scoped lamanya sebagai pengecualian tercatat), role-edit, commission-add, event-edit dan participant-add (berbagi satu aturan), participant-edit, import-setup, observer-decision, rubric-add, rubric-copy, assessment-material-link, event-archive (outline), application-event-row dan application-file-form sesuai warna aturannya yang terbaca dari kode.
- D3-9 Input: deklarasi yang terbukti kalah dari rantai `:not()` base dihapus per properti pada blok input views; deklarasi layout (lebar, grid, margin) dan min-height textarea per konteks dipertahankan. Blok berkelompok input+select dibelah: select mempertahankan deklarasinya yang hidup.
- D3-10 Inline profil-peserta: properti inline form, label, dan select dipindah ke aturan `.participant-profile-form` yang sudah ada di views.css; select kehilangan inline sepenuhnya dan mengikuti gaya dasar base (koreksi disengaja: border `#ded7da` menjadi token `--color-border-input`, radius 7px menjadi `--radius-md`; latar putih sama dengan token surface). Lebar bar dinamis di `phase7-report-workspace.tsx` tetap inline karena nilainya data, dicatat sebagai pengecualian sah.
- D3-11 h2 disatukan ke kanonik 16px: override font-size `.event-manage-title h2` (18px), `.import-review h2` (17px), dan `.competency-rubric-card h2` (1.08rem) dihapus; margin dan properti lain dipertahankan.
- D3-12 Sisa rambatan blocked D2-3 (PDF Final/Kader, submission-card, rubric-version-card) hanya diubah bila keadaan relevan terukur hidup pada baseline batch ini; selain itu tetap ditunda tercatat, bukan diam-diam.

## Keputusan Batch CSS-4 (ditulis sebelum kode disentuh)

- D4-1 Token baru dengan nilai sama persis dari literal yang ada: `--color-on-primary: #fbe9ee`, `--color-on-primary-muted: #e8b7c6`, `--radius-4: 4px`, `--radius-7: 7px`, `--radius-9: 9px`, `--font-size-9: 9px`, `--font-size-10: 10px`. Tidak ada nilai warna, radius, atau ukuran yang diubah.
- D4-2 `#ffffff` literal menjadi `var(--color-surface)` (nilai identik). `rgba(255,255,255,alpha)` di shell menjadi `rgb(from var(--color-surface) r g b / alpha)` dengan alpha yang sama. Chrome saat ini menserialkan kedua bentuk token itu sebagai `color(srgb 1 1 1 / alpha)`; kanal dan alpha sama persis dengan `rgba(255, 255, 255, alpha)`, jadi diff computed pada properti ini diklasifikasikan serialisasi-saja dan dibuktikan identik visualnya oleh screenshot 0 piksel.
- D4-3 Radius px seskala token menjadi token padanannya (6/8/10/12/14/999), 7px dan 9px menjadi token D4-1. Pengecualian tercatat per baris: `border-radius: 2px` pada titik eyebrow shell (1 situs, nilai dekoratif titik 7px) dan radius 4px pada satu aturan views (keputusan akhir mengikuti situsnya saat implementasi; bila polisinya berubah nilai, dicatat sebagai perubahan disengaja per properti, bukan tokenisasi diam-diam).
- D4-4 Hex `#241a1f14` pada bayangan kolom sticky views dipertahankan sebagai pengecualian tercatat satu baris: tidak ada token warna yang sama persis (`--shadow-lg` adalah nilai bayangan utuh dengan rgb dan alpha yang sama, bukan token warna).
- D4-5 `background: white` satu situs (select material-link) menjadi `var(--color-surface)`.
- D4-6 Font-size 9px dan 10px menjadi token D4-1. Ukuran huruf lain tetap literal keputusan komponen (tidak ada skala token font selain dua nilai kecil ini pada batch ini).

## Keputusan Batch CSS-5 (ditulis sebelum kode disentuh)

- D5-1 Struktur akhir responsive.css: kelompok breakpoint menurun 1100, 980 (dua blok lama digabung), rentang 761-980, 900, 760 (semua blok lama digabung menjadi satu dengan urutan aturan internal yang sama persis), 680, 640, 600 (dua blok lama digabung), 390, 320. Komentar kepala berkas diperbaiki agar sesuai urutan nyata ini.
- D5-2 Urutan yang wajib dijaga demi hasil akhir yang sama: padding `.content` 760 sebelum blok 390; grid `.evaluation-notes-grid` 760 sesudah blok 980. Keduanya terpenuhi oleh urutan D5-1. Blok rentang 761-980 tidak tumpang tindih dengan blok 760 sehingga posisinya sebelum 760 tidak mengubah hasil.
- D5-3 Blok `prefers-reduced-motion` di responsive.css dihapus; sumber tunggalnya `base.css` (isi identik byte per byte, terverifikasi diff skrip agen audit #8).
- D5-4 Blok `@media` di shell.css (max-height 860px, toggle ≤760px, ciut ≥761px) tidak disentuh pada batch ini; mereka tinggal di berkas definisi dasarnya dan dicatat sebagai sisa terstruktur, bukan digabung paksa.
- D5-5 Gerbang per lebar: computed dan screenshot harus identik sebelum/sesudah pada 320/360/390/428/1280 untuk permukaan pemakai blok yang disentuh. Perubahan apa pun di luar itu adalah kegagalan batch, bukan klasifikasi disengaja.
