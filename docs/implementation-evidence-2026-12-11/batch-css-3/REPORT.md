# Laporan Batch CSS-3: satukan pola hidup paralel

Baseline baru dibekukan dari `93fd407` di `baseline/` (18 permukaan lokal: publik, login, daftar, dashboard Admin 1280/390, pengguna, kegiatan, peserta, komisariat, penilaian Admin dan Kader, impor-tes, profil, profil-peserta sebagai instruktur, analitik Admin, evaluasi Vice MoT, kerangka Kader, observasi Observer B dengan kartu terbuka). Keputusan D3-1 sampai D3-12 ditulis di `batch-css-1/CONTRACT.md` sebelum kode disentuh.

## Hitungan tombol (koreksi pemeriksa independen)

Total `<button>` tetap 101. Berisi token `btn`: 34 menjadi **86**. Tanpa className: 50 menjadi **10**, semuanya pengecualian tercatat (tombol state-page dan error, tombol konflik observasi yang digayakan induknya, dan dua wrapper yang meneruskan kelas dari pemanggil). Berkelas tanpa `btn`: 5 (password-toggle dan ikon shell). Angka 84/12 pada laporan awal implementer adalah salah hitung regex tautan kelas kondisional; angka benar adalah hitungan pemeriksa independen (Y1).

## Perubahan dan diff computed yang disengaja

- `.btn--lg` 40px menjadi 44px: tombol Kirim observasi kini 44px terukur.
- `.period-button` dan `.signout-button` pensiun ke `btn btn--outline` dan `btn btn--outline btn--lg` (keluar topbar tetap 44px pada 1280 dan 390); kelas CSS shell dihapus, jarak panah hero dipertahankan lewat konteks `.welcome-row .btn span`.
- Submit form bermigrasi ke `.btn` + varian di login, daftar, profil personal, role-edit, commission-add/edit, event-edit, participant-add/edit, import-setup, observer-decision, rubric-add (termasuk moderasi evaluasi dan Hubungkan akun), rubric-copy, assessment-material-link, arsip (outline), application-event-row, application-file-form, generik Laporan (Terbitkan, Batalkan, Unduh PDF peserta, Terbitkan rapor ini). Aturan button ter-scope induk dihapus pada langkah yang sama; override tata letak yang dipertahankan tercatat per aturan (`.login-form .btn` min-height 44px, align-self/justify-self form grid, min-width tombol file pengajuan).
- `.remove-button` pensiun ke `btn btn--outline btn--sm` (min-height 34px kini terjamin); `.temporary-pill` pensiun ke `badge badge--warning`; badge polos Arsip dan Materi ini saja menjadi `badge--neutral`.
- Panel disatukan: 40 elemen `.event-manage-card` mendapat kelas `panel`; aturan dasarnya menyusut ke margin saja. Padding berubah disengaja 22px menjadi 20px/22px; scrollHeight turun kecil konsisten (mis. kerangka 8.021 menjadi 7.999, observasi terbuka 1.954 menjadi 1.950).
- `.metric-card` mendapat aturan dasar lewat selector gabungan yang sama persis (nol perubahan visual pada dirinya).
- Eyebrow disatukan: letter-spacing `.eyebrow` 0,1em menjadi 0,12em mengikuti kanonik `.login-eyebrow`.
- h2 disatukan ke 16px: override 18px (event-manage-title), 17px (import-review), dan 1.08rem (competency-rubric-card) dihapus; margin dipertahankan.
- Deklarasi input views yang terbukti kalah dari base dihapus per properti (tinggi, border, radius, padding pada input biasa); deklarasi select yang hidup (radius 7px, padding) dan layout (lebar, min-width, min-height textarea konteks) dipertahankan. Satu diff tak disengaja ditemukan dan diperbaiki di tengah batch: font-size input login sempat 14px menjadi 13px setelah deklarasi views dihapus; deklarasi `font-size: 14px` dikembalikan dan tangkapan diulang sampai diff input terlihat nol. Sisa diff computed pada input hanya elemen `type=hidden` (display none) di daftar/profil dan pergeseran rect akibat panel/tombol di sekitarnya.
- Inline `style` profil-peserta dipindah ke aturan `.event-manage-card.participant-profile-form` di views.css; select mengikuti gaya dasar (border menjadi token, radius tetap 7px dari aturan select yang ada, tinggi tetap 40px dari min-height base). Lebar bar dinamis di workspace tetap inline sebagai pengecualian data.
- Sisa rambatan blocked D2-3 diterapkan kondisional/statis di Kirim pengajuan, Aktifkan versi, dan PDF baris Final/Kader, dengan selector pasangan outline di primitives.

Diff computed tak disengaja pada permukaan yang diklaim: tidak ada selain yang sudah diperbaiki di atas dan knock-on tata letak dari perubahan panel/tombol yang tercatat (pergeseran y beberapa piksel, lebar tombol role-edit mengikuti padding kanonik).

## Gerbang

- `npm run check` exit 0: 153 tes pass, 0 fail, tidak ada assertion berubah. Kegagalan format pertama hanya whitespace pada berkas yang diedit; dirapikan dengan prettier lalu diulang lulus.
- `npm run build` exit 0.
- Overflow 0 pada permukaan terukur; klik tugas utama tidak berubah (jumlah klik navigasi sama, hanya kelas berubah).

## Vonis pemeriksa independen

`verifier/REPORT.md`: Y2, Y3, Y5, Y6, Y8 TERBUKTI penuh; Y4 terbukti untuk observasi/analitik/remove-button dengan elemen Arsip TIDAK BISA DIVERIFIKASI hidup (tidak hadir pada data lokal, terbukti dari kode); Y7 terbukti dari kode, tidak terukur hidup (Kirim pengajuan tidak terjangkau akun lokal yang tersedia, Aktifkan versi tidak ada draf pada data lokal, PDF baris tidak ada pada laporan lokal); Y1 angka implementer dikoreksi pemeriksa menjadi 86 btn / 10 tanpa className. Kesimpulan pemeriksa: batch boleh selesai dengan koreksi angka itu.

## Belum teruji

- Elemen Arsip hidup, Kirim pengajuan blocked hidup, Aktifkan versi blocked hidup, PDF Final/Kader hidup, Hubungkan akun hidup, tombol form penilaian dalam (rubric-add di dalam kartu versi yang butuh draf), application-file/event-row pada pengajuan hidup: semuanya terbukti dari kode dan pola kelas yang sama pada permukaan terukur lain, bukan dari elemen hidupnya sendiri.
- Keadaan aktif tombol PDF kegiatan dari Batch CSS-2 tetap hanya dari kode.

## Rollback

`git revert <hash commit Batch CSS-3>` (dicatat di HANDOVER).
