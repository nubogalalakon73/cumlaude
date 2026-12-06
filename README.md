# Cumlaude AI

Cumlaude AI adalah ruang kerja penulisan akademik berbasis Next.js App Router, TypeScript, React, dan Tailwind CSS v4.

## Menjalankan secara lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Build produksi

```bash
npm run build
npm start
```

## Arsitektur aplikasi

- `src/app/layout.tsx` — root layout dan metadata.
- `src/app/page.tsx` — landing page.
- `src/app/[...slug]/page.tsx` — halaman pemasaran.
- `src/app/workspace/layout.tsx` — layout khusus Workspace.
- `src/app/workspace/page.tsx` — Academic Command Center.
- `src/app/workspace/projects/page.tsx` — daftar proyek akademik.
- `src/app/workspace/projects/new/page.tsx` — pembuatan proyek dan pemilihan template.
- `src/app/workspace/projects/[projectId]/page.tsx` — detail proyek dan pengelolaan hierarki dokumen.
- `src/lib/projects.ts` — model proyek, template, dan penyimpanan lokal.
- `src/app/workspace/projects/[projectId]/documents/[documentId]/page.tsx` — Academic Writing Studio berbasis Tiptap.
- `src/components/workspace/shell/workspace-shell.tsx` — App Shell responsif.

## Project Manager

Tersedia tiga jalur resmi:

1. Skripsi, Tesis & Disertasi
2. Makalah & Jurnal Ilmiah
3. Proposal Hibah Kompetitif

Setiap jalur menghasilkan struktur dokumen awal yang berbeda. Pengguna dapat menambah bagian dan subbagian, mengganti nama, mengurutkan bagian setingkat, menghapus bagian beserta turunannya, lalu membuka setiap bagian di Writing Studio. Metadata, struktur, dan isi dokumen disimpan pada browser menggunakan localStorage dengan kunci `cumlaude.projects.v1` dan `cumlaude.document.<projectId>.<documentId>`. Writing Studio menyimpan perubahan secara debounce, melakukan flush saat halaman ditinggalkan, membuat snapshot riwayat otomatis pada perubahan bermakna atau interval waktu, menyediakan perbandingan isi versi lama dengan versi sekarang, serta pemulihan versi yang tetap mempertahankan snapshot sebelum pemulihan. Riwayat dibatasi maksimal 50 snapshot per dokumen dan menggunakan kunci `cumlaude.revisions.<projectId>.<documentId>`.

**Batasan versi saat ini:** penyimpanan masih lokal pada browser/perangkat yang sama. Belum ada autentikasi, sinkronisasi lintas perangkat, database, editor isi dokumen, maupun integrasi AI pada modul Project Manager. Jangan memasukkan data penelitian sensitif sebelum backend dan kontrol akses tersedia.

## Rute utama

- `/`
- `/fitur/autocomplete`
- `/solusi/skripsi-tesis`
- `/solusi/peneliti`
- `/solusi/proposal-hibah`
- `/solusi/abstrak-konferensi`
- `/solusi/penulisan-medis`
- `/publikasi`
- `/institusi`
- `/ekstensi`
- `/blog`
- `/yang-baru`
- `/workspace`
- `/workspace/projects`
- `/workspace/projects/new`
- `/workspace/projects/[projectId]`
- `/workspace/projects/[projectId]/documents/[documentId]`

## Deployment ke Vercel

Import repository ini di Vercel dengan pengaturan:

- Framework Preset: **Next.js**
- Root Directory: **./**
- Build Command: `npm run build`
- Install Command: `npm install`
- Output Directory: default Next.js.

Konten contoh tidak mewakili testimoni, statistik, afiliasi, atau publikasi nyata. Masukkan data faktual hanya setelah diverifikasi dan memperoleh izin yang diperlukan.
