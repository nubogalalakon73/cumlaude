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
- `src/lib/research-context.ts` — Research Brief, Literature Library, Evidence Notes, dan status pemeriksaan sumber.
- `src/app/api/openalex/route.ts` — pencarian karya ilmiah dan lookup DOI melalui OpenAlex.
- `src/app/api/pdf/extract/route.ts` — ekstraksi teks PDF per halaman dengan batas ukuran dan jumlah halaman.
- `src/lib/pdf-library.ts` — penyimpanan file PDF asli dan teks hasil ekstraksi menggunakan IndexedDB browser.
- `src/lib/citation-import.ts` — parser impor referensi RIS dan BibTeX dari ekspor Zotero/Mendeley.
- `src/components/workspace/ghostwriter-panel.tsx` — Ghostwriter untuk menyusun draf akademik berbasis konteks riset.
- `src/components/workspace/formula-dialog.tsx` — dialog penyisipan rumus LaTeX dengan preset dan pratinjau KaTeX.
- `src/components/workspace/math-extension.tsx` — node rumus inline dan display yang tetap dapat diedit di editor.
- `src/app/workspace/projects/[projectId]/documents/[documentId]/page.tsx` — Academic Writing Studio berbasis Tiptap.
- `src/components/workspace/shell/workspace-shell.tsx` — App Shell responsif.

## Project Manager

Tersedia tiga jalur resmi:

1. Skripsi, Tesis & Disertasi
2. Makalah & Jurnal Ilmiah
3. Proposal Hibah Kompetitif

Setiap jalur menghasilkan struktur dokumen awal yang berbeda. Pengguna dapat menambah bagian dan subbagian, mengganti nama, mengurutkan bagian setingkat, menghapus bagian beserta turunannya, lalu membuka setiap bagian di Writing Studio. Metadata, struktur, dan isi dokumen disimpan pada browser menggunakan localStorage dengan kunci `cumlaude.projects.v1` dan `cumlaude.document.<projectId>.<documentId>`. Writing Studio menyimpan perubahan secara debounce, melakukan flush saat halaman ditinggalkan, membuat snapshot otomatis ketika perubahan bermakna terjadi (minimal 120 karakter) atau setelah jeda lima menit saat naskah berubah, menyediakan checkpoint manual dengan label yang ditentukan penulis, perbandingan isi versi lama dengan versi sekarang, serta pemulihan versi yang menyimpan kondisi sebelum pemulihan dan mencatat hasil pemulihan sebagai versi baru. Editor mendukung rumus LaTeX inline dan display melalui node matematika yang dirender KaTeX; rumus tersimpan sebagai sumber LaTeX di dokumen dan dapat diedit kembali melalui kontrol pada node. Riwayat dibatasi maksimal 50 snapshot per dokumen dan menggunakan kunci `cumlaude.revisions.<projectId>.<documentId>`.

**Batasan versi saat ini:** penyimpanan masih lokal pada browser/perangkat yang sama. Belum ada autentikasi, sinkronisasi lintas perangkat, atau database. AI Copilot dan Ghostwriter menggunakan endpoint server `/api/copilot` dan OpenAI Responses API. Ghostwriter menyusun draf berdasarkan Research Brief, Literature Library, Evidence Notes, dan bagian aktif; hasilnya harus ditinjau dan dimasukkan secara eksplisit oleh penulis. Konfigurasikan `OPENAI_API_KEY`, `OPENAI_MODEL`, serta `OPENALEX_API_KEY` pada environment server, bukan pada variabel `NEXT_PUBLIC_*`. OpenAlex digunakan untuk penelusuran karya ilmiah dan lookup DOI. Hasil OpenAlex merupakan metadata indeks, bukan penilaian mutu atau jaminan bahwa isi artikel telah dibaca. Salin `.env.example` sebagai acuan. Endpoint memiliki pembatasan permintaan dasar, tetapi belum menggantikan autentikasi pengguna dan rate limiting terkelola. Jangan aktifkan kunci API pada deployment publik sebelum lapisan autentikasi, pembatasan biaya, dan kebijakan privasi siap. Konteks proyek, Research Brief, metadata Literature Library, Evidence Notes, isi bagian aktif, dan isi dokumen daftar pustaka lokal dikirim ke penyedia model saat Copilot dijalankan. Status sumber "diperiksa" merupakan penandaan manual oleh penulis, bukan verifikasi DOI atau validasi eksternal oleh sistem. Jangan kirim data penelitian sensitif atau data pribadi sebelum kontrol akses dan kebijakan pengelolaan data ditetapkan.

## Evidence Intelligence

PDF Research Library now includes page-level evidence retrieval:
- Extracted text remains stored per PDF page in browser IndexedDB.
- `listPdfRecords` reads PDF records scoped to the current project.
- `searchPdfEvidence` ranks pages by literal term matches and returns filename, source ID, PDF page number, excerpt text, and a simple match score.
- `formatEvidenceContext` packages selected page excerpts with their source/page trace for AI requests.
- Project workspace exposes Evidence Index search, page excerpt preview, and a Tanya Pustaka action.
- Tanya Pustaka answers only from retrieved evidence context and is instructed to cite [filename, PDF page].
- Ghostwriter retrieves relevant PDF pages from the writing goal and includes filename/page context. If no matching pages are found, it is instructed to mark unsupported claims as [PERLU BUKTI].

### Evidence Matrix & Claim Traceability (M4.1)

- Penulis dapat mencatat klaim/pernyataan yang akan digunakan dalam naskah, bagian dokumen terkait, status dukungan bukti, dan catatan relevansi.
- Setiap catatan dapat ditautkan ke satu halaman PDF yang muncul pada hasil Evidence Index, dengan nama file dan nomor halaman yang disimpan sebagai jejak sumber.
- Status klaim dapat diperbarui menjadi Didukung, Bukti parsial, atau Belum didukung. Ringkasan jumlah status membantu melihat klaim yang masih membutuhkan bukti.
- Data disimpan lokal pada browser dengan kunci `cumlaude.evidence-matrix.<projectId>.v1`.

Limitations:
- Matriks merupakan alat pencatatan dan audit manual oleh penulis, bukan penilaian otomatis atas validitas klaim. Status dukungan tidak boleh dianggap sebagai hasil verifikasi sistem.
- Satu catatan klaim saat ini hanya mengikat satu halaman PDF. Klaim yang memerlukan beberapa sumber perlu dipecah menjadi beberapa catatan atau dicatat bertahap.
- Perubahan isi PDF atau penghapusan sumber tidak otomatis memperbarui catatan matriks. Penulis perlu memeriksa ulang tautan sumber.
- Retrieval is lexical term matching, not semantic/vector search. Query wording strongly affects results.
- Scanned/image-only pages are detected during PDF import but OCR is not yet implemented.
- Page references are PDF page indices from extraction, which may differ from printed page numbers inside the document.
- Browser-local IndexedDB/localStorage means records do not synchronize across devices or users.
- AI answers and drafts still require author review against the original PDF.

## Academic Document Control

Pembuatan proyek mendukung:
- Skripsi dan tesis: jumlah BAB otomatis 5; disertasi: otomatis 6; pengguna dapat memilih 4, 5, atau 6 BAB.
- Artikel, makalah, dan esai: struktur IMRaD berbahasa Indonesia tanpa label BAB.
- Tempel pedoman kampus atau template jurnal: setiap baris menjadi bagian dengan nama, urutan, dan penomoran yang dipertahankan. Saat pedoman berisi teks, pemilih jumlah BAB dinonaktifkan.
- Pedoman struktur disertakan sebagai instruksi eksplisit pada konteks AI Copilot/Ghostwriter.

Writing Studio menyediakan gaya sitasi APA 7, Harvard generik, Chicago author-date, dan IEEE. Sitasi yang disisipkan menggunakan node dengan identitas sumber sehingga label sitasi dapat diperbarui saat gaya berubah; penomoran IEEE dihitung dari urutan kemunculan pertama pada dokumen proyek. Daftar referensi IEEE diurutkan menurut kemunculan sitasi yang tersimpan pada dokumen.

Tombol Unduh menghasilkan Word (.docx) dan PDF untuk seluruh bagian proyek. Word menggunakan Times New Roman 12 pt, spasi 1,5, rata kiri-kanan, margin kiri/atas 4 cm dan kanan/bawah 3 cm, halaman baru untuk judul BAB, serta hanging indent pada entri daftar pustaka. Mode gelap tersedia di Workspace dan Writing Studio; preferensinya disimpan pada browser serta disinkronkan antarkomponen.

Catatan: format sitasi merupakan formatter dasar untuk metadata yang tersedia, bukan implementasi seluruh variasi pedoman kampus/jurnal. Referensi yang tidak lengkap perlu diperiksa. PDF ekspor adalah hasil render teks dan belum mempertahankan semua elemen visual kompleks, tabel, gambar, atau rumus sebagai layout setara Word.

## Research Context Manager

Setiap proyek memiliki Research Brief terstruktur (masalah/urgensi, tujuan, pertanyaan, ruang lingkup, pendekatan, kata kunci) dan Literature Library (judul, penulis, tahun, jenis sumber, DOI, URL, catatan, Evidence Notes). Sumber dapat ditandai sudah diperiksa oleh penulis atau belum diperiksa. Pencarian judul/kata kunci dan lookup DOI dilakukan melalui OpenAlex pada endpoint server `/api/openalex`. Hasil dapat ditambahkan ke Library dengan menyimpan OpenAlex ID. Penulis tetap perlu memeriksa metadata, isi sumber, dan Evidence Notes; hasil indeks bukan validasi kualitas atau bukti bahwa artikel mendukung klaim. Data disimpan lokal pada browser dengan kunci `cumlaude.research-brief.<projectId>.v1` dan `cumlaude.literature.<projectId>.v1`.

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


### Claim Audit (M4.2)

- Claim Audit analyzes up to 20 claims from the Evidence Matrix and retrieves relevant PDF pages for each claim using the existing lexical page search.
- The report distinguishes directly supported, partially supported, not found, potentially contradictory, and not assessable claims; it must explain reasoning and cite exact filename/PDF page when available.
- The audit report is advisory. It does not alter the author's recorded status in the Evidence Matrix. The author must verify every cited page in the original PDF.
- Retrieval remains lexical, so query wording and extracted PDF text affect which pages are considered. A missing match is not proof that a claim is false.


### Evidence Coverage & Research Integrity Dashboard (M4.3)

- Adds a dashboard to the Evidence Matrix showing the proportion of recorded claims linked to a PDF page, the author's recorded status distribution, and the number of distinct linked PDF files.
- Shows source concentration by linked claim count and flags when one PDF accounts for at least 60% of linked claims, prompting a review of source diversity.
- Detects potentially repetitive claims using lexical Jaccard similarity (threshold 0.60) and labels the result as a review signal, not semantic equivalence.
- Coverage is calculated only from claims explicitly entered in the matrix. It is not a measure of total manuscript coverage, research quality, truth, or scientific integrity.
- The dashboard does not alter claim statuses or make automated validity decisions. All source and claim checks remain author-reviewed.


### Research Readiness Report (M4.4)

- Generates a point-in-time readiness report from claims explicitly recorded in the Evidence Matrix.
- Includes linked/unlinked claim counts, the author's recorded status distribution, linked PDF source distribution, source-concentration warnings, and lexical claim-similarity review signals.
- Lists claims requiring follow-up and provides practical verification actions.
- Offers an in-app preview and Markdown (.md) download. The report is a snapshot; regenerate it after editing the matrix.
- It does not certify research readiness or assess overall scientific quality, validity, ethics, plagiarism, methodology, sample adequacy, or empirical truth. Coverage applies only to claims entered by the author.


### Research Integrity Gate (M4.5)

- Adds a deterministic pre-finalization gate to the Evidence Matrix with three states: Belum Siap, Perlu Revisi, and Siap Ditinjau.
- Hard blockers: no recorded claims, claims without a linked PDF page, or claims still marked unsupported by the author.
- Review warnings: partial-support claims, source concentration at or above 60%, or lexical claim-similarity pairs at or above the configured threshold.
- Requires three explicit researcher attestations: review of linked PDF page context, bibliographic metadata/citation checks, and confirmation that key manuscript claims have been entered into the matrix.
- Attestations are stored locally per project and bound to a fingerprint of the recorded claims. Changing claim text, section, evidence note, linked page, or author status invalidates the previous confirmation.
- Siap Ditinjau is an internal workflow state only. It does not certify academic integrity, factual truth, methodology, ethics, plagiarism status, or publication readiness.


## M5.1 · Supervisor Review Workspace

- Project-level review workspace for supervisor comments, revision requests, author responses, and review status tracking.
- Notes are anchored to a project document and an optional manually entered location marker (paragraph, table, subsection, etc.).
- Review Pack export/import uses a versioned JSON format to exchange review notes manually between devices or collaborators. Import merges by note ID.
- Review items can link to a checkpoint from the matching document's Version History and preview the saved text snapshot from the review workspace.
- The author remains responsible for editing the manuscript; review notes do not silently alter document content.
- Current storage is browser-local. Role selection is a workflow label, not authentication. There is no real-time sync, remote identity, notification, or multi-user access control yet.


## M5.3 · Review-to-Revision Workflow

- Each review item can link to a saved checkpoint from the corresponding document's local Version History.
- The review workspace can preview the linked text snapshot, showing which saved manuscript state is associated with a supervisor comment or revision request.
- The checkpoint link stores the snapshot ID, version number, label, timestamp, and word count. The source snapshot remains in the browser's local storage.
- Review Pack JSON carries checkpoint reference metadata but does not bundle manuscript snapshots. Cross-device imports therefore retain the reference but cannot preview a snapshot unless that snapshot exists in the receiving browser.
- The workflow is traceability, not automatic document editing: authors still make changes in Writing Studio and create a checkpoint before linking it to a review item.
- Role labels remain local workflow metadata, not authenticated identities. This feature does not activate cloud collaboration or M5.2 backend services.

## M5.2 · Cloud Collaboration Foundation

### Capabilities
- Supabase passwordless email authentication using one-time sign-in links (`/login` and `/auth/callback`).
- Authenticated workspace routes are protected by Next.js middleware when Supabase environment variables are configured. Existing local-only mode remains available when they are absent.
- A project owner can publish a cloud collaboration identity for a local project, create a seven-day single-use invitation, and assign the invited member as supervisor or author. Invitations may be restricted to a specific email address.
- Invited users accept a token from `/workspace/collaboration`; this hub lists projects they belong to and their shared review notes.
- Project membership and review records are stored centrally in Supabase Postgres. Row Level Security restricts reads and writes to project members. Review updates are limited to status and response fields.
- The original local review workspace remains available as a local fallback.

### Required setup
1. Create a Supabase project.
2. Copy `.env.example` to the deployment environment and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or the Supabase publishable key). Do not expose a service-role key in browser code.
3. Run `supabase/migrations/202612070001_collaboration.sql` in the Supabase SQL Editor or through the Supabase CLI.
4. Configure Supabase Authentication > URL Configuration with the production site URL and the allowed redirect URL `<your-site>/auth/callback`. Configure the email provider/SMTP for reliable delivery.
5. Deploy the application with the same environment variables. Users sign in using the email link, then the project owner publishes a project and shares its invitation token.

### Scope and limitations
- M5.2 synchronizes project identity, membership, and review notes only. Manuscript content, PDF files, Research Brief, Evidence Matrix, and Literature Library remain in browser-local storage and are not uploaded.
- There is no live presence, push notification, document co-editing, or revision diff synchronization yet. The collaboration hub is the shared review surface.
- Invitation tokens are single-use and expire after seven days. When an email is supplied, acceptance is restricted to that authenticated email address. Treat the token as a credential and share it privately.
- Before production use, configure SMTP, domain allowlists, backups, monitoring, and institutional privacy/retention policies.
- The migration must be applied to a Supabase project before cloud operations can succeed. Build success does not mean a live Supabase backend has been provisioned or tested.


## M6 · Manuscript Audit Engine

- Adds a six-dimension manuscript diagnosis: Research Question Quality; Literature Review & Theoretical Framework; Research Design & Methodology; Sampling & Data Collection; Data Analysis; and Findings & Implications.
- The audit can inspect the whole manuscript or one selected document. It uses document text in browser storage, the project Research Brief, Literature Library metadata, Evidence Matrix claims, and lexical PDF page retrieval when matching evidence is available.
- Findings are stored as a point-in-time local audit with dimension, criterion, severity, evidence excerpt (when available), rationale, recommendation, and associated document title.
- The structured report is advisory. Missing manuscript sections are marked as not assessable rather than automatically treated as errors. The system does not award a quality score or issue an academic verdict.
- Before running an audit, manuscript text and project context are sent to the configured AI provider through the server endpoint. Do not submit sensitive personal or research data without an appropriate privacy and access-control policy.

## M8 · Humanize Engine

- Adds a paragraph-level Humanize action to the Writing Studio contextual toolbar. The action is available when the editor cursor is inside a non-empty paragraph; it processes only that paragraph, not the whole document.
- Humanize improves natural flow, clarity, and sentence variation while preserving the author's meaning, argument, certainty level, technical terms, names, numbers, quotations, citations, and source attribution.
- The request uses the existing server-side `/api/copilot` endpoint and the configured AI provider. Only the active paragraph and minimal project/document metadata are sent for this action; the full manuscript and Literature Library are not included.
- The result appears in a preview. The author can accept, retry, or ignore it. The original paragraph is not replaced until the author accepts the revision.
- Humanize is an academic language-editing aid, not a tool to evade AI detectors or disguise AI use. Authors must review terminology, citations, and meaning before accepting.
- API availability depends on `OPENAI_API_KEY` and `OPENAI_MODEL`. Provider usage may incur costs. Existing endpoint rate limiting is basic and in-memory, not production-grade.

## M7 · Revision Intelligence & Progress Tracker

- Findings from M6 can be converted manually into revision tasks. Authors can refine the task title, description, and associated manuscript section.
- Revision Queue tracks Open, In Progress, Resolved, and Needs Review states, with a progress indicator based only on tasks manually marked Resolved.
- Each task can link to a checkpoint from the Version History of its selected document and compare the saved checkpoint text with the current local draft side by side. The task stores checkpoint metadata; the snapshot itself remains in the same browser's local storage.
- Authors continue to edit the manuscript in Writing Studio. Marking a task Resolved is a manual workflow action, not proof that the revision satisfies academic requirements.
- Re-run M6 after revisions to create a new audit snapshot. M6 audit history and M7 tasks are stored locally per project and do not synchronize across devices or users.
- The progress percentage measures task completion only. It is not a score of manuscript quality, research validity, academic integrity, or publication readiness.
