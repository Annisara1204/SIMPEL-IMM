# Laporan deploy rangkaian Batch CSS-1 sampai CSS-5

Satu kali deploy tanggal 11 Desember 2026 dari produksi aktif sebelumnya ke commit kode `78b195b`. Bukan deploy per batch. Bukti mentah sebelum/sesudah ada di `baseline/` dan `after/` folder ini; vonis independen di `verifier/REPORT.md`.

## Sumber yang dibaca dan konfliknya

Urutan perintah mengikuti `docs/STATUS-PRODUKSI-SATU-VERSI.md` bagian 1 (pull ff-only, npm ci, build, pm2 restart), bukan prosedur rsync lama di `docs/DEPLOYMENT.md`. `docs/PANDUAN-GIT-PRODUKSI.md` hanya dipakai untuk asal remote `prod` dan nama berkas bak yang sengaja dibiarkan; perintah `git reset --mixed` di sana tidak dipakai karena jalurnya pull ff-only. Tidak ada konflik lain antar dokumen untuk deploy ini.

Deviasi dari brief awal yang tercatat apa adanya: HEAD server sebelum pull adalah `fc1edce`, bukan `07000ad`. `fc1edce` adalah keturunan `07000ad` yang memuat commit collapse sidebar dan bukti tangkapannya, dan reflog server membuktikan pull sebelumnya berhenti di situ. Rentang `07000ad..78b195b` maupun `fc1edce..78b195b` terbukti nol berkas di `supabase/migrations/`, `package.json`, `package-lock.json`, dan `lib/phase7-files.ts`, jadi janji lingkup deploy berlaku pada kedua rentang. Nomor restart pm2 sebelum deploy adalah 105 (bukan 103 seperti tercatat sesudah `07000ad`), menjadi 106 sesudah deploy ini.

## Urutan perintah dan hasil ringkas tiap gerbang

1. Workstation: `git fetch origin` dan `git fetch prod`; tree lokal bersih; tidak ada commit darurat server di `prod/main` yang belum masuk lokal (server di `fc1edce`, leluhur `78b195b`). Server: branch `main`, origin `https://github.com/Annisara1204/SIMPEL-IMM.git`, status hanya `?? HANDOVER.md.bak-2026-11-13-1430`. Hash `.env.production` berawalan `0e854f9c`, mode `600`; `GOTRUE_DISABLE_SIGNUP=true` pada container supabase-auth; disk bebas 32G.
2. Push `78b195b` ke origin main sampai tepat commit itu (`fc1edce..78b195b`), lalu CI run `48671515199` pada `78b195b` selesai success (npm ci, typecheck, lint, format:check, test, build).
3. Worktree tepat `78b195b`: `npm ci --include=dev` exit 0, `npm run check` exit 0 (153 tes), `npm run build` exit 0.
4. Keadaan sebelum di server: pm2 `imm` online restart 105; hitungan baca-saja 59 peserta / 18 snapshot / 14 publikasi / 95 evaluasi / 81 audit ekspor.
5. Baseline produksi sebelum deploy: computed style pada 320/360/390/428/760/761/980/1280 untuk publik, login, dashboard Observer, dashboard Instruktur, dashboard Kader, laporan; observasi dan evaluasi pada lebar yang sama kecuali 761/980 mengikuti URL form yang sama; screenshot pada subset 390/760/761/980/1280; emulasi reduced-motion publik (transisi terukur 0,01ms). PDF Published Albian diunduh sebelum deploy: SHA-256 `2173c7219081f33949b56fbeadd7841f287df5f6bd529fdef8e49547d4447aa1` (audit ekspor menjadi 82).
6. Backup `/home/ubuntu/imm-deploy-backups/20261211-072826/`: salinan aplikasi (867 MB), `.env.production`, `postgres.dump` dan `auth.dump` segar. Verifikasi `pg_restore -l`: 1649 entri postgres dan 299 entri auth, exit 0. Isi folder diperiksa sebelum pull.
7. Eksekusi satu kali di server: `git pull --ff-only origin main` sampai HEAD tepat `78b195b`; `npm ci --include=dev` exit 0; `npm run build` exit 0, BUILD_ID `-TN7E-XI71a4nfKOGrEd-`; `pm2 restart imm --update-env` menjadi restart ke-106 online. Nginx, Supabase, cron, UFW, domain/TLS, dan workload lain tidak disentuh; tidak ada rotasi kunci; tidak ada rsync, tidak ada reset di server.
8. Sesudah: smoke 200 pada 16 rute lewat 8080 (termasuk raw tanpa follow); log nginx 0 status 5xx pada 334 request sesudah restart (satu baris 505 probe `HTTP/99.99` pukul 07:25 adalah sebelum restart); log error pm2 terakhir tertulis sebelum restart. Hitungan sesudah sama kecuali audit ekspor 82 sebelum unduhan sesudah; hash env tetap `0e854f9c…` mode 600. PDF Albian yang sama diunduh sesudah: SHA-256 sama persis `2173c721…`, diff `pdftotext -layout` kosong, audit ekspor menjadi 83. Baris baseline baru audit 83 ditambahkan ke `docs/baseline-pdf-sha256.csv` tanpa menimpa enam baris lama.
9. Browser sesudah pada permukaan dan lebar yang sama: `compare-deploy.py` TOTAL DIFF 2261 entri computed dan `compare -metric AE` pada 19 screenshot, semuanya masuk klasifikasi batch CSS-1 sampai CSS-5 (tombol termigrasi dan blocked wash, panel padding, btn--lg 44px, h2 dan eyebrow, pill ke badge, serialisasi alpha). Tidak ada diff di luar klasifikasi itu; overflow 0 pada 320-428; reduced-motion sesudah sama 0,01ms.
10. Celah live yang tertutup pada data produksi alami: tombol PDF Final (Instruktur) dan PDF Kader kini wash + not-allowed hidup; badge warning pengganti temporary-pill hidup di Analisis Bukti dan Peringkat Peserta; signout topbar 44px hidup. Yang tetap belum teruji hidup: badge Arsip (hanya admin_system yang bisa membuka arsip; kredensial Admin produksi tidak tersedia), Kirim pengajuan blocked, Aktifkan versi blocked, Hubungkan akun, radius `.rubric-selected-description`, tombol application-* dan observer-decision pada keadaan editable, Pengaturan Pengingat, dan login Admin/Komisariat produksi. Tidak ada data produksi yang ditulis untuk memaksa keadaan itu muncul.

## Vonis pemeriksa independen

`verifier/REPORT.md`: D1-D8 TERBUKTI (D8 terbukti untuk butir yang teruji hidup, sisanya dinyatakan tidak bisa diverifikasi apa adanya), dengan dua koreksi kecil terhadap brief awal: antara `07000ad` dan `fc1edce` ada empat commit tetapi hanya satu yang mengubah kode aplikasi dan sudah ditarik ke server sebelum baseline ditangkap; jumlah pasangan screenshot yang dibandingkan AE adalah 19. Kesimpulan pemeriksa: deploy dinyatakan selesai dan tidak perlu rollback.

## Rollback

Tidak dijalankan karena semua gerbang sesudah deploy lulus. Bila diperlukan kapan pun: pulihkan hanya aplikasi dari `/home/ubuntu/imm-deploy-backups/20261211-072826/app/` tanpa `.env*`, `node_modules`, `.next`, lalu `npm ci --include=dev`, `npm run build`, `pm2 restart imm --update-env`, ulangi smoke dan hitungan. Tidak ada migrasi dan tidak ada penulisan data selain audit ekspor dari dua unduhan QA, jadi rollback tidak menyentuh basis data.

Pengguna wajib Ctrl+F5 sesudah deploy ini.
