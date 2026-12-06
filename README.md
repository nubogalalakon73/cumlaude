# Cumlaude AI

Aplikasi Cumlaude AI dibangun menggunakan Next.js App Router, TypeScript, React, dan Tailwind CSS v4.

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

## Struktur aplikasi

- `src/app/layout.tsx` — root layout dan metadata.
- `src/app/page.tsx` — landing page.
- `src/app/[...slug]/page.tsx` — halaman fitur, solusi, publikasi, institusi, ekstensi, blog, dan changelog.
- `src/app/workspace/page.tsx` — editor demonstrasi.
- `src/components` — header dan footer bersama.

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
- `/yang-baru` dan `/yang-baru/[slug]`
- `/workspace`

## Deployment ke Vercel

Import repository ini di Vercel. Gunakan pengaturan berikut:

- Framework Preset: **Next.js**
- Root Directory: **./** (root repository, jangan diarahkan ke `src`)
- Build Command: `npm run build`
- Install Command: `npm install`
- Output Directory: biarkan default Next.js.

## Catatan status produk

Workspace yang tersedia saat ini adalah demonstrasi editor frontend. Autentikasi, penyimpanan dokumen, integrasi model AI, sistem sitasi, ekstensi browser, dan pembayaran belum dihubungkan ke backend.

Konten contoh tidak mewakili testimoni, statistik, afiliasi, atau publikasi nyata. Masukkan data faktual hanya setelah diverifikasi dan memperoleh izin yang diperlukan.
