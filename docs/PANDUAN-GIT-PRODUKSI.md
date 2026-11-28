# Panduan Git — direktori produksi

**Tanggal:** 29 November 2026

Direktori `/home/ubuntu/imm-app` sekarang sudah menjadi repositori Git dengan:
- branch `main`,
- remote `origin` = `https://github.com/Annisara1204/SIMPEL-IMM.git`,
- identitas lokal repo: `IMM Operator <operator@imm-observer.invalid>` (boleh diganti),
- `.gitignore` sudah mengabaikan `.env*`, `node_modules/`, `.next/`, `tsconfig.tsbuildinfo`, dan `next-env.d.ts`.

Satu berkas lama tidak terlacak: `HANDOVER.md.bak-2026-11-13-1430`. Sengaja dibiarkan.

## Kalau ada perubahan darurat langsung di server

Di server:

```bash
cd /home/ubuntu/imm-app
git status --short
git add -A
git commit -m "Perubahan darurat: <jelasan singkat>"
npm run check && npm run build && pm2 restart imm --update-env
```

Di workstation, repo ini sudah punya remote `prod` yang memakai kunci SSH produksi:

```bash
git fetch prod
git log --oneline HEAD..prod/main
git merge --ff-only prod/main
```

Setelah itu perbaiki atau uji di lokal seperti biasa, lalu push ke `origin/main`.

## Setelah deploy rsync dari workstation

Deploy tetap memakai `rsync` tanpa `--delete` seperti di `docs/DEPLOYMENT.md`. rsync tidak menyalin `.git`, jadi setelah deploy, samakan posisi Git di server:

```bash
ssh -i ~/.ssh/imm_prod_43-173-33-195 ubuntu@43.173.33.195
cd /home/ubuntu/imm-app
git fetch origin
git status --short          # perubahan langsung yang belum di-commit akan tampil di sini
git reset --mixed origin/main
```

`git reset --mixed` hanya menggeser HEAD dan indeks. Isi berkas tidak ditimpa. Kalau ada perubahan langsung yang belum di-commit, commit dulu sebelum menjalankan perintah itu.

## Rollback

Rollback aplikasi tetap memakai backup di `/home/ubuntu/imm-deploy-backups/`, **bukan** `git reset --hard`, karena direktori produksi berisi `.env.production`, `node_modules`, dan `.next` yang tidak ikut tersalin.
