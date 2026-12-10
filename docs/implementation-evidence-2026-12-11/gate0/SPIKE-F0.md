# Spike F0 — Peta panel dashboard ke sumber data nyata (11 Desember 2026)

Sesi implementasi revamp. Spike ini membuktikan sumber data sebelum Batch F dikerjakan; tidak ada kode aplikasi yang diubah oleh dokumen ini. Vonis P1-04 diperbarui di sini dari bukti lokal.

## Bukti Gate 0 lokal

- Stack lokal hidup: Supabase `imm-local` (container `supabase_db_imm-local`) + Next `localhost:3100` merespons 200.
- Akun QA lokal dibuat/diverifikasi sesi ini (Auth Admin API lokal, kredensial hanya di `.env.qa-test` gitignored): Admin lokal (sudah ada), Observer A (sudah ada) + Observer B (baru), Instruktur MoT (sudah ada) + Vice MoT, Master Observer, Vice Observer, IoT, Vice IoT (baru), Bidang Kader lokal (baru), Komisariat lokal (sudah ada, baru tertaut ke Komisariat Simulasi 01 dan kata sandinya diselaraskan ke kredensial QA lokal).
- Penugasan lokal: `observer_assignments` 2 (Observer A+B ke event simulasi), `instructor_event_assignments` 6 posisi (mot, vice_mot, master_observer, vice_observer, iot, vice_iot).
- Fixture: 1 event simulasi (`Darul Arqam Dasar Simulasi`, 2026-10-24 s.d. 2026-10-26, status completed), 5 peserta (3 Komisariat Simulasi 01, 2 Komisariat Simulasi 02), 1 versi rubrik (draf). Belum ada snapshot lokal (`assessment_snapshots`=0) — uji PDF lokal ditunda; uji PDF Published dilakukan di produksi baca-saja per gate (hash `2173c721…`).

## Vonis P1-04 Komisariat: TERBUKTI (lokal)

Login Komisariat QA lokal di `http://localhost:3100/dashboard` membuka dashboard yang menampilkan panel hardcoded "Darul Arqam Dasar · Komisariat FEB" dan baris rekap "Belum tersedia" (screenshot `batch-f0-komisariat-lokal-dashboard-1280.png` di folder ini). Klaim naik dari kandidat kode menjadi terbukti pada data simulasi lokal; panel itu tidak terikat data komisariat akun (di lokal, akun tertaut ke Simulasi 01 tetapi panel tetap menampilkan teks FEB hardcoded), persis pola yang dicatat review di produksi.

## Dugaan 1 (menu Instruktur non-moderator) — hasil parsial lokal

IoT lokal: menu Evaluasi Kolektif dan Laporan & Rapor tampil; halaman Evaluasi daftar kegiatan terbuka normal, pantulan hanya terjadi sesudah memilih kegiatan (jalur kode `app/dashboard/evaluasi/page.tsx` redirect non-moderator ke `/dashboard?reason=akses`). Keputusan F-I: saring menu Evaluasi/Laporan untuk instruktur yang semua penugasannya non-moderator (IoT/Vice IoT) dengan meneruskan posisi penugasan ke AppShell dari layout dashboard, agar janji label menu tidak berujung pantulan. Observasi dan Peringkat Peserta tetap tampil untuk IoT.

## Peta per peran (panel mati → sumber nyata → keputusan)

| Peran | Panel/keadaan sekarang | Sumber data nyata yang terbukti ada | Keputusan |
|---|---|---|---|
| Observer (P1-01) | `simulated-panels.tsx:71-129` tak terjangkau; nyata hanya progres personal `loadPersonalProgressPhase7Home` (`lib/phase7-home.ts:143`) | `observer_assignments` + `events.starts_on/ends_on/status/location` (`20261029010000:7-9`; sudah dipakai `lib/phase7-home.ts:133`, `lib/supabase-rows.ts:184-185`) | **Dihubungkan (F-O):** daftar kegiatan ditugaskan + saringan "jadwal hari ini" (`starts_on ≤ hari ini ≤ ends_on`) di atas progres personal |
| Instruktur (P2-07, P2-08, P3-10) | Tugas+peserta nyata tetapi di bawah lipatan; hasil per peserta tak terjangkau karena `lib/dashboard-results.ts:56-61` hanya jalan bila `phase7Home` kosong (`app/dashboard/page.tsx:132-134`) | `instructor_event_assignments`, `InstructorDutyDashboard` yang hidup, loader `loadDashboardAssessmentData` yang sudah ada | **Dihubungkan (F-I):** tugas naik di atas tile staf; hasil per peserta dihubungkan hanya untuk instruktur moderator (IoT/Vice IoT tetap personal tanpa rekap); menu Evaluasi/Laporan disaring per subrole |
| Admin (P1-02) | `simulated-panels.tsx:303-372` tak terjangkau; nyata = loader staf yang sama dengan Kader | `profiles.role` untuk hitungan per peran; status konfigurasi dari data yang ada: hitungan versi rubrik aktif, aturan pengingat aktif (`readiness_notice_rules`), kegiatan tidak terarsip | **Dihubungkan (F-A):** seksi admin-only (parameter loader), Kader tidak ikut menerima seksi ini |
| Bidang Kader (P2-09, P3-11) | Tile "Kiriman asesmen 0" karena RLS bacaan kosong terbaca 0 (`lib/phase7-home.ts:95-121`) | Loader staf yang sama; status/tanggal dari `events.status/starts_on/ends_on` | **Diganti semantiknya (F-K):** kiriman hanya dihitung untuk peran yang boleh membaca (Admin/moderator); Kader melihat "—" (tidak tersedia), bukan 0. Pill monitoring ditambah status/tanggal kegiatan |
| Komisariat (P1-04) | `simulated-panels.tsx:205-256` statis hardcoded | RPC `get_commissariat_event_summary` (`20261124103000:4`, grant authenticated, filter `current_commissariat_id()` untuk non-admin/non-moderator `:14-24`) — belum dipakai dashboard mana pun (grep: hanya definisi). Daftar kegiatan terkait dari `participants.commissariat_id` akun | **Diganti (F-Kom):** panel statis diganti daftar kegiatan terkait komisariat akun + hasil RPC per kegiatan (total peserta, rata-rata, distribusi) — tanpa identitas peserta |
| Publik (P1-03) | `app/page.tsx` hanya agregat ambang-10 via RPC `get_public_event_aggregate` | `events` (nama, lokasi, `starts_on/ends_on/status`, `archived_at`) — akses baca anon **harus dibuktikan saat implementasi** dari respons halaman publik; profil instruktur nyata butuh persetujuan pemilik foto/profil (`BLUEPRINT.md:230`) | **Jadwal dihubungkan bila anon terbukti dapat membaca** (hanya metadata kegiatan non-arsip; bila RLS menolak, bagian ini berhenti dan dicatat — RPC/kebijakan baru dilarang). **Profil: hanya placeholder berlabel simulasi** |

## Nasib jalur mati dan panel simulasi

- `lib/dashboard-results.ts`: **dihubungkan** (F-I, moderator instruktur saja), bukan dihapus — loader dan komponennya sudah lengkap, yang mati hanya cabangnya di `page.tsx`.
- `components/simulated-panels.tsx`: tiap cabang diganti data nyata pada pecahan F peran terkait dan cabang itu dihapus hanya setelah penggantinya lulus gate pecahan itu. Cabang Peserta tidak disentuh (akun Peserta ditunda).
- Tidak ada schema/RLS/RPC baru di seluruh F. Bila implementasi F-Pub membuktikan anon tidak dapat membaca `events`, jadwal publik berhenti sebagai terblokir-tercatat; pecahan lain lanjut.

## Urutan pecahan F

F-O (Observer+jadwal) → F-I (Instruktur: urutan, hasil moderator, saring menu subrole) → F-A (Admin) → F-K (Kader) → F-Kom (Komisariat) → F-Pub (Publik). Tiap pecahan satu commit + deploy + smoke + verifikasi independen sebelum pecahan berikutnya dibuka.
