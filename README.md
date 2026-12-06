# Cumlaude AI — Next.js App Router

Rebuild frontend berdasarkan inventaris ZIP referensi HTML, dengan copywriting Indonesia orisinal dan sistem visual Cumlaude AI.

## Menjalankan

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

## Rute yang dibangun

- `/` — landing page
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
- `/yang-baru/[slug]` — lima catatan changelog
- `/workspace` — editor contoh yang dipertahankan sebagai rute aplikasi

## Prinsip implementasi

- Next.js App Router + TypeScript + Tailwind CSS v4 (CSS global menggunakan `@import "tailwindcss"`).
- Brand palette: primary `#1162AC`, secondary `#C4CFDB`, accent `#819DBB`, background `#FCFCFD`, text `#07090A`.
- Navigasi fitur/solusi dan footer menggunakan rute internal.
- Semua CTA utama menuju `/workspace`.
- Demo produk dibuat sebagai komponen React interaktif, tanpa memuat runtime lama.
- File HTML referensi dan bundel runtime lama tidak disertakan dalam paket aplikasi; implementasi berjalan dari komponen React/TypeScript hasil rekonstruksi.

## Batas integrasi

Workspace adalah editor frontend demonstratif. Belum ada autentikasi, penyimpanan server, model AI, sistem sitasi, ekstensi browser yang dapat dipasang, maupun integrasi pembayaran. Hubungkan layanan backend sebelum mengiklankan fungsi tersebut sebagai fitur produksi.

Konten galeri publikasi dan artikel blog adalah placeholder editorial/orisinal, bukan testimoni, statistik pengguna, atau bukti publikasi nyata. Masukkan hanya studi kasus, afiliasi, DOI, dan data yang telah mendapatkan verifikasi serta izin penggunaan.

## Uji rute

Daftar rute tersedia di `routes.json`. Jalankan pengujian browser dengan Playwright setelah dependensi dan server aplikasi tersedia.
