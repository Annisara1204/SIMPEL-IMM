# Review 10 — Design system, drift token/CSS/kelas

Tanggal ukur: 10 Desember 2026. Repo lokal HEAD `ff6e250`. Produksi `b2d6522` di `http://43.173.33.195:8080/`.

Kode produksi sama dengan repo untuk lingkup ini. Bukti: `git diff b2d6522..HEAD -- app/styles lib/phase7-files.ts` kosong. Selisih `b2d6522..HEAD` hanya dokumen (BLUEPRINT, HANDOVER, docs). Jadi baris statis di bawah berlaku untuk kode ter-deploy.

Lingkup: `app/styles/{tokens,base,shell,primitives,views,responsive}.css`, pemakaian `.btn`/`.badge`/`.panel` di `app-shell.tsx`, `phase7-dashboard-home.tsx`, `phase7-report-workspace.tsx`, `observation-participant-card.tsx`, `rubric-version-card.tsx`, plus grep lintas `app/` dan `components/`. Palet brand PDF di `lib/phase7-files.ts`. Urutan cascade dari `app/globals.css:4-9`: tokens, base, primitives, shell, views, responsive.

## Jawaban singkat

- Biru eRapor: 0 hit. Klaim HANDOVER `b2d6522` teruji ulang dan benar untuk kode kini.
- `--color-primary` terkomputasi di produksi: `#8b1e3f`. `--color-primary-dark`: `#64142d`.
- Temuan: 7. P1: 0. P2: 2. P3: 5. Tidak ada regresi warna brand.

## 1. Hasil grep (perintah persis + hitungan)

| # | Perintah | Hasil |
|---|---|---|
| G1 | `grep -rn -i -E '#043874\|#032c5c\|#0b5cad\|#028ea3' app/styles/ lib/phase7-files.ts` | 0 baris, exit 1 |
| G2 | `grep -rn -i -E '#043874\|#032c5c\|#0b5cad\|#028ea3' app/ components/ lib/` | 0 baris |
| G3 | `grep -rn -E 'rgba?\((4,\s*56,\s*116\|3,\s*44,\s*92\|11,\s*92,\s*173\|2,\s*142,\s*163)' app/styles/ lib/phase7-files.ts components/ app/` | 0 baris, exit 1 |
| G4 | `grep -rn -i -E '#8b1e3f\|#64142d' app/styles/ lib/phase7-files.ts` | 9 baris: `tokens.css:6,7,14,15,69` dan `shell.css:11,12,230,231`. Di `lib/phase7-files.ts` 0 hex, karena palet PDF memakai float RGB (bagian 6) |
| G5 | `grep -rn -i -E '#[0-9a-f]{3,8}\b' app/styles/base.css app/styles/primitives.css app/styles/shell.css app/styles/views.css app/styles/responsive.css` | 28 kemunculan hex dalam 26 baris di luar `tokens.css`. Per berkas (tokens.css: 44): base 0, primitives 0, shell 25, views 1, responsive 2 |
| G6 | `grep -rn -E 'rgba?\(|hsla?\('` pada 5 berkas non-token | 10 baris, semua di `shell.css:38,78,79,93,176,181,201,254,255,260` |
| G7 | `grep -rn -E 'outline:[^;]*(transparent\|none)' app/styles/*.css` | 0 baris, exit 1 |
| G8 | `grep -n '!important' app/styles/*.css` | 4 baris saja: `base.css:111,112` dan `responsive.css:432,433`, keduanya di blok `prefers-reduced-motion` |
| G9 | `grep -n 'z-index' app/styles/*.css` | 10 hit: `base.css:92` (100), `shell.css:17` (5), `shell.css:229` (4), `responsive.css:44` (4), `views.css:238` (1), `views.css:2695` (2), `views.css:2713` (1), `views.css:2727` (2), `views.css:2969` (2), `views.css:3525` (200) |
| G10 | `grep -n '@media' app/styles/*.css` | responsive 27 blok, base 1, views 0, primitives/shell/tokens 0. `@media (max-width: 760px)` muncul 15 kali di `responsive.css` |
| G11 | `grep -rn 'frame-note' app components lib` | 0 baris, exit 1 |
| G12 | `grep -rn -E '0\.016 0\.220\|0\.012 0\.173\|0\.043 0\.361\|0\.008 0\.557\|navy\|NAVY' lib/phase7-files.ts` | 0 baris, exit 1 (float biru eRapor dan kata navy tidak ada) |
| G13 | `grep -rn -- '--color-canvas' app/styles/` | 0 baris. Token kanvas bernama `--canvas` (`tokens.css:22`), bukan `--color-canvas` |
| G14 | `grep -rn 'statusBadgeClass' app/ components/ lib/` | Helper dipakai 13 situs panggilan. Definisi `lib/badge-class.ts:2-32` |

Status token sah yang bukan temuan: `--color-success #3e7c57`, `--color-warning #8a5a1d`, `--color-danger #9b1c35`, `--color-info #315476` di `tokens.css:41-52`. Hex biru eRapor terlarang adalah empat nilai G1 saja. `--color-info` bukan salah satunya.

## 2. Token terkomputasi vs `tokens.css`

Sumber runtime: `agent-browser` 1280x800 ke produksi, `getComputedStyle(document.documentElement).getPropertyValue(...)` di `/` dan di `/login`. Nilai identik di dua rute itu.

| Token | `tokens.css` | Terkomputasi `/` | Terkomputasi `/login` | Cocok |
|---|---|---|---|---|
| `--color-primary` | `#8b1e3f` (`tokens.css:6`) | `#8b1e3f` | `#8b1e3f` | ya |
| `--color-primary-dark` | `#64142d` (`tokens.css:7`) | `#64142d` | `#64142d` | ya |
| `--color-primary-soft` | `#f8eef1` (`tokens.css:8`) | `#f8eef1` | `#f8eef1` | ya |
| `--canvas` | `#f3eff1` (`tokens.css:22`) | `#f3eff1` | `#f3eff1` | ya |
| `--color-canvas` | tidak ada | n/a | n/a | nama token beda, lihat inventaris |
| `--scrim` | `#64142d55` (`tokens.css:69`) | `#64142d55` | `#64142d55` | ya |
| `--shadow-sm` | `0 1px 3px rgba(48,28,36,.06), 0 1px 2px rgba(48,28,36,.04)` | `0 1px 3px #301c240f, 0 1px 2px #301c240a` | sama | ya, format hex 8 digit |
| `--shadow-md` | `0 14px 34px rgba(48,28,36,.09), 0 3px 8px rgba(48,28,36,.05)` | `0 14px 34px #301c2417, 0 3px 8px #301c240d` | sama | ya |
| `--shadow-lg` | `12px 0 35px rgba(21,43,32,0.08)` (`tokens.css:74`) | `12px 0 35px #152b2014` | sama | sama dengan berkas, tetapi tintunya hijau. Temuan P3-1 |
| `--color-success` / `--color-warning` / `--color-info` | `#3e7c57` / `#8a5a1d` / `#315476` | sama | sama | ya |

Bukti visual token di elemen nyata produksi (`/`):

- `.sidebar`: `background-image: linear-gradient(rgb(139, 30, 63), rgb(100, 20, 45))`, warna teks `rgb(251, 233, 238)`.
- `.topbar`: `linear-gradient(90deg, rgb(139, 30, 63), rgb(100, 20, 45))`.
- `.panel` pertama di `/` (2 elemen `.panel` di halaman): background `rgb(255,255,255)`, border `1px solid rgb(230,221,225)`, radius `12px`, shadow = `--shadow-sm`, padding `20px 22px`. Sama dengan `primitives.css:113-120`.
- `.login-card` di `/login`: border-top `4px solid rgb(139,30,63)`, radius `14px`, shadow = `--shadow-md`. Sama dengan `views.css:512-521`.
- Screenshot: `publik-beranda-1280x800.png` dan `publik-login-1280x800.png` di folder ini. Sidebar/topbar maroon dan tombol Masuk maroon terlihat di gambar.

Di `/` dan `/login` jumlah elemen nyata: `.btn` 0, `.badge` 0. `.panel` 2 di `/`, 0 di `/login`. Karena itu gaya `.btn`/`.badge` runtime diuji dengan elemen sintetis berlabel jelas pada stylesheet produksi yang sama (bagian 4, P2-1 dan P3-4). Hasil elemen nyata terotentikasi belum teruji, lihat bagian 7.

## 3. Definisi `.btn`, `.badge`, `.panel` (daftar ganda)

Urutan cascade (semakin bawah semakin menang pada specificity sama): tokens(`globals:4`) > base(`:5`) > primitives(`:6`) > shell(`:7`) > views(`:8`) > responsive(`:9`).

`.btn`: satu definisi dasar di `primitives.css:19-34`, varian di baris 36-109 (`:disabled`, `--blocked`, `--primary`, `--outline`, `--quiet`, `--sm`, `--lg`, `--block`), plus `.state-page form .btn` di `primitives.css:308-310`. Override tercakup di berkas lain:

- `shell.css:253-261`: `.topbar .btn--outline` dan `:hover` (specificity lebih tinggi, khusus topbar maroon).
- `views.css:1230`: `.draft-editor .btn { min-height: 38px }`. Nilai sama dengan `.btn` di `primitives.css:23`. No-op.
- `views.css:1417`: `.observation-cell .btn--quiet { justify-self: start }`.
- `views.css:1457`: `.observer-completion .btn { margin: 0 }`.
- `views.css:3483`: `.evaluation-actions-row .btn { margin: 0 }`.
- `responsive.css:359-365`: `.evaluation-actions-row .btn`, `.evaluation-action-form .btn` pada `<=760px`.
- `responsive.css:377-379`: `.evaluation-actions-row .btn` pada rentang 761-980px.
- `responsive.css:403-408`: `.btn--quiet, .btn--sm` pada `<=760px` (min-height 44px, padding 8px 10px). Ini menimpa `primitives.css:76-98` di mobile. Masuk akal untuk target sentuh, tetapi definisi terbelah dua berkas.

Tidak ada definisi `.btn` kedua yang berlawanan. Tidak ada override `transition` pada `.btn` di views/shell/responsive (temuan lama 4 Des sudah bersih, bagian 5).

`.badge`: satu definisi dasar `primitives.css:157-166` (tanpa background, tanpa color, tanpa border), varian `--success:169`, `--warning:174`, `--neutral:179`, `--published:184`, `--finalized:189`, `--provisional:194`. Override tercakup: `.table .badge` di `primitives.css:371-373` (white-space saja) dan `.competency-context-mapping .badge` di `views.css:2630-2633` (flex dan font-size 10px). Varian terdefinisi = 6. Semua varian `badge--*` yang dipakai di TSX (success, warning, neutral, published, finalized, provisional) terdefinisi.

`.panel`: satu definisi dasar `primitives.css:113-120`. Override: `responsive.css:97-99` (padding 15px pada `<=760px`) dan `views.css:11-13` (`.role-grid .panel { min-width: 0 }`, nilai sama dengan `primitives.css:114`, no-op). Tidak ada definisi panel berlawanan.

Pemakaian di berkas target:

- `components/app-shell.tsx`: tidak memakai `.btn`/`.badge`/`.panel`. Tombol keluar memakai `.signout-button` (`app-shell.tsx:291`, definisi `shell.css:419-433`).
- `components/phase7-dashboard-home.tsx`: `.btn btn--outline btn--sm` (`:147`), `.btn btn--quiet` (`:231`), badge langsung `badge--neutral/finalized/published/provisional` (`:115-130`), dan `statusBadgeClass(...)` tanpa awalan ganda (`:252`). Semua terdefinisi.
- `components/phase7-report-workspace.tsx`: hanya `export-button export-button-primary btn--blocked` (`:1336`) dan `export-button` polos di `:1253,1282,1314,1328`. Tanpa kelas `.btn`. Lihat P3-4.
- `components/observation-participant-card.tsx:104`: `badge ${statusBadgeClass(status)}`. Awalan `badge` ganda, karena `statusBadgeClass` sudah mengembalikan `badge badge--*`. Lihat P3-5.
- `components/rubric-version-card.tsx:478`: `btn btn--primary btn--lg`, terdefinisi. Baris 107 bermasalah, lihat P2-1.

Hitungan lintas repo untuk kelas itu (`components/` + `app/` + `lib/`): `btn` 48 kemunculan di 25 berkas, `btn--blocked` 1, `btn--lg` 9, `btn--outline` 10, `btn--primary` 21, `btn--quiet` 17, `btn--sm` 13, `badge` 47 di 19 berkas, `panel` 36 di 13 berkas, `panel-heading` 17. Semua varian itu terdefinisi kecuali suffix literal pada P2-1, yang bukan varian `badge--*`.

## 4. Temuan

### P1 — tidak ada

Brand maroon bertahan di token, di shell, di computed style produksi, dan di palet PDF. Tidak ada regresi biru.

### P2-1. Badge `done`/`live`/`next` tanpa gaya (sisa temuan lama badge live/next)

Fakta CSS: `.badge` dasar di `primitives.css:157-166` tidak punya background/color/border. Kelas `.done`, `.live`, `.next` untuk badge tidak terdefinisi di CSS mana pun:

- `grep -n -E '(^|[ ,{])\.(done|next)([ ,:{.#[]|$)' app/styles/*.css` dan pencarian `.live`: 0 hit untuk konteks badge.
- Yang terdefinisi hanya `.schedule-dot.done/.live/.next` di `views.css:116-126` untuk titik jadwal, bukan untuk badge. Nama variabel yang sama bocor ke badge.

Situs bypass di kode kini (memakai suffix literal, bukan `statusBadgeClass`):

1. `components/simulated-panels.tsx:123` — `badge ${item.color}` dengan data `color: "done"|"live"|"next"` di baris 21-38. Teks: Selesai/Berlangsung/Berikutnya, semua tanpa warna status.
2. `components/competency-material-mapping.tsx:98` — `badge ${mapping.rubricAvailable ? "done" : "next"}`, teks Rubrik tersedia/belum tersedia.
3. `components/rubric-preview.tsx:25` — pola sama, teks Rubrik tersedia/belum tersedia.
4. `components/dashboard-assessment-results.tsx:86` — `done`/`next`, teks Nilai resmi/sementara.
5. `components/rubric-version-card.tsx:107` — `badge ${version.is_trial ? "tag" : "done"}`. Kasus `done` (Resmi) tanpa gaya. Kasus `tag` memakai `.tag` di `primitives.css:412-422` yang menang atas `.badge` (berkas sama, baris lebih bawah): font 9px, padding 6px 9px, background `--color-primary-soft`, teks maroon. Jadi Percobaan bergaya sebagai tag kecil, Resmi tanpa gaya.

Kontras situs yang benar, sebagai bukti polanya sudah tersedia: `app/dashboard/penilaian/page.tsx:258-263` dan `:448-453` serta `app/dashboard/komisariat/page.tsx:108-109` memanggil `statusBadgeClass("live"|"next"|"done")`. Helper `lib/badge-class.ts:24-31` memetakan done/selesai -> `--success`, live/berlangsung -> `--neutral`, dan semua tak dikenal -> `--neutral`. Situs benar itu bergaya. Lima situs di atas melewati helper.

Computed style produksi (elemen sintetis `span.badge.done`, `span.badge.live`, `span.badge.next` pada stylesheet produksi `/login`, lalu dihapus):

- `badge done`: background `rgba(0,0,0,0)`, color `rgb(48,42,45)` (warisan ink), border-width `0px`.
- `badge live`: sama, transparan.
- `badge next`: sama, transparan.
- Pembanding `badge badge--success`: background `rgb(237,247,240)`, color `rgb(62,124,87)`. `badge--warning`: `rgb(255,245,232)` / `rgb(138,90,29)`. `badge--neutral`: `rgb(239,233,236)` / `rgb(111,90,100)`. `badge--published`: success-soft / success-deep `rgb(37,115,74)`. `badge--finalized`: `rgb(234,240,247)` / `rgb(49,84,118)`. `badge--provisional`: warning-soft / warning-ink `rgb(120,85,20)`.

Dampak: makna status hilang dari warna di halaman Kerangka, Dashboard, Penilaian (kartu versi), dan panel simulasi. Teks kata tetap terbaca, jadi bukan P1. Perbaikan yang disarankan (di luar tugas review): ganti suffix literal dengan `statusBadgeClass(...)` atau tambah varian `badge--done/live/next` yang memetakan ke token status yang ada. Jangan tambah hex baru.

### P2-2. Brand hex ditulis langsung di `shell.css`, melanggar kontrak token

`tokens.css:1-2` menulis: semua nilai di berkas CSS lain harus memakai token ini. Kenyataan:

- `shell.css:11`: `linear-gradient(180deg, #8b1e3f, #64142d)` untuk sidebar. Padahal `.brand-mark` di `shell.css:32-36` sudah memakai `var(--color-primary)` dan `var(--color-primary-dark)` untuk gradien yang sama.
- `shell.css:12`: `border-right: 1px solid #64142d`.
- `shell.css:230`: `linear-gradient(90deg, #8b1e3f, #64142d)` untuk topbar.
- `shell.css:231`: `border-bottom: 1px solid #64142d`.
- `shell.css:38`: `box-shadow: 0 4px 10px rgba(139, 30, 63, 0.25)`, yaitu RGB dari `#8b1e3f` ditulis ulang.

Total warna hardcode di luar `tokens.css`: 28 kemunculan hex (G5) + 10 baris rgba (G6) + 2 kata `white` di views (P3-3). Sebagian besar adalah tint teks di atas maroon di shell (`#ffffff`, `#e8b7c6`, `#fbe9ee`) yang memang belum punya token. Warna kini benar maroon, computed gradient produksi `rgb(139,30,63) -> rgb(100,20,45)`. Ini drift pemeliharaan, bukan regresi visual: bila token brand berubah lagi, sidebar/topbar tidak ikut berubah.

### P3-1. `--shadow-lg` masih bertinta hijau

`tokens.css:74`: `--shadow-lg: 12px 0 35px rgba(21, 43, 32, 0.08)`. Komponen RGB (21,43,32) adalah hijau gelap. Terkomputasi di produksi sebagai `#152b2014`. Satu-satunya pemakai: `responsive.css:20` untuk bayangan sidebar mobile. `--scrim` lama yang hijau sudah diganti maroon (`tokens.css:69`, computed `#64142d55`, dipakai di `responsive.css:42` dan `views.css:3529`). Sisa hijau tinggal di shadow-lg ini.

### P3-2. `responsive.css` terfragmentasi, komentar urutannya tidak benar

- Header `responsive.css:1` mengklaim urutan breakpoint dari lebar ke sempit. Urutan nyata: 1100 (`:3`), 760 (`:13`), 390 (`:109`), 900 (`:116`), 760 (`:123`), 760 (`:156`), 760 (`:173`), 760 (`:186`), 760 (`:196`), 760 (`:215`), 760 (`:225`), 760 (`:251`), 600 (`:270`), 980 (`:286`), 760 (`:298`), 600 (`:304`), 760 (`:310`), 640 (`:319`), 760 (`:329`), 680 (`:339`), 980 (`:348`), 760 (`:354`), 761-980 (`:368`), 760 (`:382`), 760 (`:394`), 320 (`:418`). Total 27 blok `@media`, 15 di antaranya `max-width: 760px` yang terpisah-pisah.
- Blok `prefers-reduced-motion` ditulis dua kali identik: `base.css:107-114` dan `responsive.css:428-435`. Dua `!important` hanya ada di sana (G8) dan itu sah untuk reduced motion.
- Selector yang sama muncul di beberapa blok: `.content` 3 kali, `.topbar` 2 kali, `.event-edit-form, .participant-add-form` 2 kali, `.evaluation-actions-row .btn` 2 kali (rentang 760 dan 761-980, tidak tumpang tindih). Tidak ditemukan konflik berlawanan yang terbukti dari urutan ini, tetapi setiap aturan mobile harus dicari di belasan tempat.

### P3-3. Token mati dan hardcode di `views.css` (inventaris terukur)

Inventaris token (`tokens.css` mendefinisikan 55 token `--*`; dihitung dari `var(--...)` pada 5 berkas non-token, total 606 pemakaian var):

- Tidak terpakai sama sekali: `--color-primary-focus` (`tokens.css:14`) 0 pemakaian, `--color-disabled` (`tokens.css:29`) 0 pemakaian. Grep di `app/ components/ lib/` juga 0 selain definisi.
- `--font-dm-sans` dan `--font-manrope` terpakai (4 dan 23 kali) tetapi didefinisikan di `app/layout.tsx:8,14` lewat `next/font`, bukan di tokens.css. Itu sah, bukan token yatim.
- Alias pendek yang dipakai: `--line` 1 kali (`shell.css:420`), `--muted-warm` 27 kali, `--canvas` 4 kali. Nama tidak seragam: sebagian `--color-*`, sebagian tanpa awalan (`--canvas`, `--ink`, `--muted`, `--line`, `--scrim`, `--shadow-*`). Tidak ada token `--color-canvas` (G13).

Hardcode di `views.css` (3621 baris):

- 892 kemunculan `px` dalam 839 baris. `font-size` px: 156 hit (12px: 49, 11px: 34, 13px: 25, 10px: 21, 14px: 9, 9px: 8, 15px: 5). Tidak ada token ukuran font, jadi sebagian wajar. Yang bertabrakan dengan token yang ada: `border-radius` ditulis literal px 81 kali (`7px` 23, `8px` 19 = `--radius-md`, `10px` 10 = `--radius-lg`, `6px` 9 = `--radius-sm`, `9px` 9 tidak ada tokennya, `12px` 4 = `--radius-xl`) versus `var(--radius-*)` hanya 13 kali.
- `views.css:2717`: `box-shadow: 2px 0 4px #241a1f14` pada kolom sticky tabel kompetensi. Hex hardcode, satu-satunya hex di views.
- `views.css:2953` `background: white` dan `views.css:2962` `color: white` pada form material link. Kata warna literal, padahal `--color-surface` tersedia.
- `box-shadow` literal lain di views adalah sah sebagai satu bayangan dengan warna token: `views.css:1900` dan `:3262` memakai `0 3px 12px var(--color-primary-glow)` dan `0 3px 10px var(--color-primary-glow)`. Itu satu shadow, bukan dobel token (bagian 5).

### P3-4. Sistem tombol paralel di luar `.btn`

Di luar `.btn` ada keluarga tombol sendiri dengan pola yang sama:

- `.export-button` di `views.css:3188-3218`: min-height 40px, padding 0 14px, border, radius literal 8px, font 12px/600, plus `.export-button-primary`. Fungsinya meniru `.btn` + `.btn--outline`/`--primary` tanpa memakai mereka.
- `components/phase7-report-workspace.tsx:1336`: `export-button export-button-primary btn--blocked` tanpa kelas `btn`. `BlockedActionButton` (`components/blocked-action-button.tsx:32-52`) hanya meneruskan className apa adanya, tidak menambah `btn`. Situs panggilan lain sudah benar: `components/evaluation-decision-form.tsx:219-221` memakai `btn btn--primary`.
- Akibat cascade terbukti runtime: pada elemen sintetis `export-button export-button-primary btn--blocked`, computed background = `rgb(139,30,63)` (maroon), bukan wash `--color-primary-wash` dari `.btn--blocked` (`primitives.css:42-47`). Sebab: `.btn--blocked` (primitives, urutan 3) dan `.export-button-primary` (views, urutan 5) specificity sama, views menang. Cursor tetap `not-allowed` dari `.btn--blocked`, display = `inline-block` (bukan inline-flex dari `.btn`), transition = `all` (tidak ada yang terdefinisi). Jadi tombol PDF laporan kegiatan terlihat aktif maroon saat blocked, hanya cursor dan perilaku klik yang menandakan blokir.
- `components/phase7-report-table.tsx:221-228`: `BlockedActionButton` bertuliskan PDF tanpa className sama sekali. Hanya gaya bawaan `<button>` ditambah `cursor: pointer` dari `base.css:57-59`.
- `shell.css:419-433` `.signout-button` (dipakai `app-shell.tsx:291`) dan `shell.css:368-392` `.period-button`: keduanya meniru `.btn--outline` (border input, radius-md, hover wash) sebagai kelas tersendiri.

### P3-5. Awalan badge ganda di kartu observasi

`components/observation-participant-card.tsx:104`: ``className={`badge ${statusBadgeClass(status)}`}``. Karena `statusBadgeClass` di `lib/badge-class.ts` sudah mengembalikan `"badge badge--success"` dan sebagainya, hasilnya `badge badge badge--success`. Tidak berbahaya secara visual (kelas duplikat diabaikan browser, varian tetap menang), tetapi tidak konsisten dengan 12 situs panggilan lain yang memakai hasil helper langsung.

## 5. CLEAN, dengan bukti (termasuk status temuan audit 4 Des)

| Temuan lama 4 Des | Status kini | Bukti |
|---|---|---|
| box-shadow dobel token (`views.css:505,2839` lama; `responsive.css:20` lama) | BERSIH | Kedelapan pemakaian `var(--shadow-*)` kini murni satu token: `primitives.css:119`, `responsive.css:20`, `shell.css:381`, `views.css:520,643,2970,2998,3538`. Tidak ada pola `box-shadow: <offset> var(--shadow-*)`. Dua shadow literal di views (`:1900`, `:3262`) hanya memakai token warna `--color-primary-glow`, tetap satu lapis bayangan |
| `:focus` transparan mengalahkan base (`views.css:577,2038` lama) | BERSIH | G7: 0 hit `outline: transparent/none`. Satu-satunya `:focus` polos adalah `.skip-link:focus` (`base.css:103`) yang memindahkan tautan ke layar. Focus-visible solid di `base.css:84` (2px `--color-primary`), `views.css:592-594`, `views.css:2145-2147`; `views.css:2722-2724` hanya mengubah offset menjadi -2px, outline tetap dari base |
| `.btn` override transition (`views.css:3027` lama) | BERSIH | Blok `.btn` di views (`:1230,1417,1457,3483`) dan shell (`:253-261`) tidak ada yang menyentuh `transition`. Computed `.btn` di produksi: transition `background, border-color, color` dari `primitives.css:30-33` |
| `--scrim` hijau (`tokens.css:69` lama) | BERSIH untuk scrim | `tokens.css:69` kini `#64142d55`, computed sama. Pemakai `responsive.css:42`, `views.css:3529`. Sisa hijau kini hanya `--shadow-lg`, dicatat sebagai P3-1 terpisah |
| `@media` bocor 900px (`views.css:1216` lama) | BERSIH | G10: `@media` di `views.css` = 0. Satu-satunya blok 900px ada di `responsive.css:116-121` (`.role-grid, .public-grid` 1 kolom), sesuai berkas responsif |
| Font dobel breakpoint | TIDAK TERREPRODUKSI sebagai konflik | `font-size` di responsive hanya 8 baris (`:35,62,92,95,144,401,407,414`), semuanya override satu arah yang disengaja untuk mobile (h1 welcome 28->23px di `:91-93`; kelompok tipografi pendukung dinaikkan ke 11px di `:393-415` sesuai komentar berkas). Tidak ada selector font yang didefinisikan dua kali secara berlawanan dalam rentang yang sama. Fragmentasi bloknya tetap dicatat di P3-2 |
| Badge live/next tak berstyle | SEBAGIAN | Lewat `statusBadgeClass` sudah bersih (penilaian, komisariat, observasi). Situs literal `done/live/next` masih ada, dicatat sebagai P2-1 |
| Hex hardcode `.frame-note` | BERSIH | G11: `frame-note` 0 hit di seluruh repo kode. Kelas itu sudah tidak ada. Hardcode hex yang tersisa adalah milik shell, dicatat sebagai P2-2 |

CLEAN lain:

- Biru eRapor 0 di semua bentuk: hex (G1, G2), RGB integer (G3), float PDF (G12). Klaim HANDOVER `b2d6522` tentang grep biru dan `--color-primary` terkomputasi `#8b1e3f` terbukti ulang, bukan disalin.
- Computed `.btn--primary` sintetis di produksi: background `rgb(139,30,63)`, teks putih, radius `8px` (`--radius-md`), min-height 38px. `.btn--outline`: background putih, border `1px solid rgb(210,198,203)` (`--color-border-input`), teks `rgb(100,20,45)`. `.btn--quiet`: transparan, teks maroon, 13px. Semua dari token.
- `!important` hanya reduced-motion (G8). Tidak ada z-index liar: nilai maksimum 200 untuk backdrop modal (`views.css:3525`), teratas setelahnya skip-link 100, sidebar 5, topbar/scrim 4. Tidak ada token skala z-index, tetapi urutannya masuk akal.
- Tidak ada selector kembar persis berlawanan di views/primitives/shell/base. Satu-satunya duplikat selector persis ada di responsive karena breakpoint (P3-2), dan tidak terbukti saling menimpa secara salah.

## 6. Palet PDF (`lib/phase7-files.ts`, brand saja)

Konstanta warna di `lib/phase7-files.ts:51-62` memakai float RGB 0-1, bukan hex:

| Konstanta | Nilai | Konversi ke byte | Padanan token web |
|---|---|---|---|
| `MAROON` (`:51`) | `0.545 0.118 0.247` | 139, 30, 63 = `#8b1e3f` | `--color-primary` persis |
| `MAROON_DARK` (`:52`) | `0.392 0.078 0.176` | 100, 20, 45 = `#64142d` | `--color-primary-dark` persis |
| `MAROON_SOFT` (`:53`) | `0.965 0.925 0.937` | 246, 236, 239 ≈ `#f6ecef` | `--color-primary-soft` adalah `#f8eef1` (248,238,241). Selisih 2 per kanal, bukan drift brand |
| `INK` (`:54`), `MUTED` (`:55`), `TRACK` (`:58`) | abu kebiruan lembut | bukan hex terlarang | teks/trek netral, di luar lingkup brand |
| `PASS_TEXT/PASS_BG`, `WARN_TEXT/WARN_BG` (`:59-62`) | hijau/kuning status | setara token sukses/warning | sah sebagai warna status |

G12 membuktikan tidak ada float biru eRapor dan tidak ada kata navy di berkas ini. Nama `PillTone` memakai `"maroon"` (`:198`, dipakai luas untuk aksen dan aturan grafik). Teks skor tidak dinilai di review ini sesuai tugas.

## 7. BELUM TERUJI

- Computed `.btn`/`.badge` pada elemen nyata terotentikasi (Dashboard, Observasi, Penilaian, Laporan). Sesi browser ini tanpa login. Penggantinya: token terkomputasi dari `:root` produksi (identik di `/` dan `/login`), `.panel`/`.sidebar`/`.topbar`/`.login-card` nyata di `/` dan `/login`, serta elemen sintetis berlabel pada stylesheet produksi yang sama untuk `.btn`/`.badge`/`.export-button`. Screenshot halaman terotentikasi yang menampilkan badge `done/next` mentah (Kerangka, kartu versi Penilaian) belum diambil.
- Tampilan mobile 390px untuk `.panel` (padding 15px, `responsive.css:97`) dan `.btn--quiet/.btn--sm` min-height 44px (`responsive.css:403`). Hanya dibaca statis.
- Berkas PDF hasil unduhan nyata tidak dirender ulang di tugas ini. Klaim palet PDF hanya dari konstanta `lib/phase7-files.ts:51-62` dan ketiadaan nilai biru (G12).
- Tidak ada uji klik/fokus keyboard di tugas ini. Bagian fokus hanya statis (G7 dan blok focus-visible) plus transition computed.

## 8. Bukti berkas

- `publik-beranda-1280x800.png`: beranda publik produksi 1280x800. Sidebar dan topbar gradien maroon, kanvas pink muda, dua kartu `.panel` putih.
- `publik-login-1280x800.png`: `/login` produksi 1280x800. Kartu login beraksen maroon, tombol Masuk maroon.
- Output mentah eval browser disimpan di luar repo (`/tmp/opencode/ds10/prod-home-eval.json`, `prod-login-eval.json`, `prod-synthetic-eval.json`) pada sesi ini. Isi intinya dikutip di bagian 2 dan 4.

Tidak ada kode yang diubah oleh review ini. Satu-satunya berkas baru adalah laporan ini dan dua PNG di folder ini.
