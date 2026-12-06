"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, FileText, FolderOpen, FolderPlus, FileUp, FileSearch,
  Pencil, Plus, Trash2, BookOpen, BookmarkCheck, ShieldCheck, Copy
} from "lucide-react";
import {
  orderProjectDocuments, projectTypeLabel, readProjects, writeProjects,
  type AcademicProject, type ProjectDocument
} from "@/lib/projects";
import { readLiterature, writeLiterature, readResearchBrief, writeResearchBrief, sourceTypeLabel, type LiteratureSource, type ResearchBrief } from "@/lib/research-context";
import { citationStyleOptions, formatReference, readCitationStyle, writeCitationStyle, type CitationStyle } from "@/lib/citations";
import { savePdfRecord, readPdfRecord, deletePdfRecord, searchPdfEvidence, formatEvidenceContext, type ExtractedPdfPage, type EvidenceHit } from "@/lib/pdf-library";
import { parseRis, parseBibTeX } from "@/lib/citation-import";
import { EvidenceMatrix } from "@/components/workspace/evidence-matrix";

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const [project, setProject] = useState<AcademicProject | null>(null);
  const [ready, setReady] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newParent, setNewParent] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [sources, setSources] = useState<LiteratureSource[]>([]);
  const [brief, setBrief] = useState<ResearchBrief>({ problem: "", objectives: "", questions: "", scope: "", approach: "", keywords: "", updatedAt: "" });
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [sourceDraft, setSourceDraft] = useState({ title: "", authors: "", year: "", doi: "", url: "", sourceType: "journal" as LiteratureSource["sourceType"], notes: "", evidenceNotes: "" });
  const [contextNotice, setContextNotice] = useState("
…[1 chars truncated — re-run with head/grep/tail for full output]…
px] leading-5 text-slate-700 outline-none focus:border-[#8FB4D6]"/></label>)}
          <div className="flex items-center justify-between gap-2"><span className="text-[9px] text-slate-400">{brief.updatedAt ? `Terakhir disimpan ${new Date(brief.updatedAt).toLocaleString("id-ID")}` : "Belum disimpan"}</span><button type="button" onClick={saveBrief} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white">Simpan Research Brief</button></div>
          {contextNotice && <p role="status" className="text-[10px] text-emerald-700">{contextNotice}</p>}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 md:p-6">
        <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">Literature Context</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Literature Library</h2><p className="mt-1 text-[11px] leading-5 text-slate-500">Sumber yang Anda masukkan sendiri. Status verifikasi adalah catatan manual, bukan validasi otomatis.</p></div><BookOpen size={19} className="text-[#819DBB]"/></div>
        <div className="mt-4 flex items-center justify-between"><span className="text-[10px] text-slate-500">{sources.length} sumber tersimpan · {sources.filter((source) => source.verification === "checked").length} ditandai diperiksa</span><button type="button" onClick={() => setShowSourceForm((value) => !value)} className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EC] px-3 py-2 text-[10px] font-semibold text-[#1162AC]"><Plus size={12}/> Tambah sumber</button></div>
        <div className="mt-3 rounded-xl border border-[#DCE4EC] bg-[#F8FAFC] p-3">
          <label className="block text-[10px] font-semibold text-slate-700">Gaya sitasi proyek</label>
          <select value={citationStyle} onChange={(event) => changeCitationStyle(event.target.value as CitationStyle)} className="mt-2 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]">
            {citationStyleOptions.map((style) => <option key={style.value} value={style.value}>{style.label} · {style.detail}</option>)}
          </select>
          <p className="mt-1.5 text-[9px] leading-4 text-slate-400">Pilihan ini digunakan saat menyisipkan sitasi dan menyalin referensi. Harvard memiliki variasi antar institusi, sehingga format ini merupakan gaya generik yang perlu dicocokkan dengan pedoman kampus/jurnal.</p>
          {citationNotice && <p role="status" className="mt-2 text-[9px] text-emerald-700">{citationNotice}</p>}
        </div>
        <form onSubmit={importCitationFile} className="mt-3 rounded-xl border border-[#DCE4EC] bg-white p-3">
          <p className="text-[10px] font-semibold text-slate-700">Impor referensi Zotero / Mendeley</p>
          <p className="mt-1 text-[9px] leading-4 text-slate-400">Ekspor koleksi dari Zotero atau Mendeley sebagai RIS atau BibTeX, lalu impor di sini.</p>
          <input id="cumlaude-citation-upload" type="file" accept=".ris,.bib,.bibtex,application/x-research-info-systems,text/plain" onChange={(event) => { setCitationFile(event.target.files?.[0] || null); setCitationImportError(""); setCitationImportNotice(""); }} className="mt-2 block w-full text-[10px] text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-[#F1F3F6] file:px-3 file:py-2 file:text-[10px] file:font-semibold file:text-slate-600"/>
          <button type="submit" disabled={!citationFile} className="mt-2 rounded-lg border border-[#DCE4EC] px-3 py-2 text-[10px] font-semibold text-[#1162AC] disabled:opacity-50">Impor RIS / BibTeX</button>
          {citationImportError && <p role="alert" className="mt-2 text-[10px] text-rose-600">{citationImportError}</p>}
          {citationImportNotice && <p role="status" className="mt-2 text-[10px] leading-4 text-[#47749B]">{citationImportNotice}</p>}
        </form>
        <form onSubmit={importPdf} className="mt-3 rounded-xl border border-[#DCE4EC] bg-[#F8FAFC] p-3">
          <div className="flex items-start gap-2"><FileUp size={16} className="mt-0.5 text-[#1162AC]"/><div><p className="text-[10px] font-semibold text-slate-700">Impor PDF ke Research Library</p><p className="mt-1 text-[9px] leading-4 text-slate-400">PDF hingga 20 MB dan 300 halaman. Teks diekstrak per halaman untuk penelusuran bukti.</p></div></div>
          <input id="cumlaude-pdf-upload" type="file" accept="application/pdf,.pdf" onChange={(event) => { setPdfFile(event.target.files?.[0] || null); setPdfError(""); setPdfNotice(""); }} className="mt-3 block w-full text-[10px] text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAF2FA] file:px-3 file:py-2 file:text-[10px] file:font-semibold file:text-[#1162AC]"/>
          <button type="submit" disabled={!pdfFile || pdfImporting} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50"><FileSearch size={12}/>{pdfImporting ? "Mengekstrak PDF..." : "Impor dan ekstrak teks"}</button>
          {pdfError && <p role="alert" className="mt-2 text-[10px] text-rose-600">{pdfError}</p>}
          {pdfNotice && <p role="status" className="mt-2 text-[10px] leading-4 text-[#47749B]">{pdfNotice}</p>}
        </form>
        <form onSubmit={searchOpenAlex} className="mt-3 rounded-xl border border-[#DCE4EC] bg-[#F8FAFC] p-3">
          <label className="block text-[10px] font-semibold text-slate-700">Telusuri OpenAlex</label>
          <div className="mt-2 flex gap-2"><input value={openAlexQuery} onChange={(event) => setOpenAlexQuery(event.target.value)} placeholder="Kata kunci, judul, atau DOI..." className="min-w-0 flex-1 rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/><button type="submit" disabled={openAlexLoading || !openAlexQuery.trim()} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">{openAlexLoading ? "Mencari..." : "Cari"}</button></div>
          <p className="mt-1.5 text-[9px] text-slate-400">Metadata bibliografis dari OpenAlex. Hasil pencarian bukan penilaian kualitas artikel.</p>
          {openAlexError && <p role="alert" className="mt-2 text-[10px] text-rose-600">{openAlexError}</p>}
          {openAlexNotice && <p role="status" className="mt-2 text-[10px] text-[#47749B]">{openAlexNotice}</p>}
          {openAlexResults.length > 0 && <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">{openAlexResults.map((item) => <article key={item.openalexId} className="rounded-lg border border-[#E5EAF0] bg-white p-3"><p className="text-[10px] font-semibold leading-5 text-slate-700">{item.title}</p><p className="mt-1 text-[9px] leading-4 text-slate-500">{[item.authors,item.year,item.journal].filter(Boolean).join(" · ")}</p><p className="mt-1 text-[9px] text-slate-400">Sitasi terindeks: {item.citedByCount.toLocaleString("id-ID")} · OpenAlex</p><button type="button" onClick={() => addOpenAlexSource(item)} className="mt-2 rounded-lg border border-[#BFD2E3] px-2.5 py-1.5 text-[9px] font-semibold text-[#1162AC] hover:bg-[#F2F7FB]">Tambahkan ke Library</button></article>)}</div>}
        </form>
        {showSourceForm && <form onSubmit={addSource} className="mt-3 space-y-2 rounded-xl border border-[#DCE4EC] bg-[#F8FAFC] p-3">
          <input required value={sourceDraft.title} onChange={(event) => setSourceDraft((d) => ({...d,title:event.target.value}))} placeholder="Judul sumber *" className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/>
          <div className="grid grid-cols-2 gap-2"><input value={sourceDraft.authors} onChange={(event) => setSourceDraft((d) => ({...d,authors:event.target.value}))} placeholder="Penulis" className="min-w-0 rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/><input value={sourceDraft.year} onChange={(event) => setSourceDraft((d) => ({...d,year:event.target.value}))} placeholder="Tahun" className="min-w-0 rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/></div>
          <div className="grid grid-cols-2 gap-2"><select value={sourceDraft.sourceType} onChange={(event) => setSourceDraft((d) => ({...d,sourceType:event.target.value as LiteratureSource["sourceType"]}))} className="min-w-0 rounded-lg border border-[#DCE4EC] bg-white px-2 py-2 text-[10px]"><option value="journal">Artikel jurnal</option><option value="book">Buku</option><option value="conference">Prosiding konferensi</option><option value="report">Laporan</option><option value="other">Lainnya</option></select><input value={sourceDraft.doi} onChange={(event) => setSourceDraft((d) => ({...d,doi:event.target.value}))} placeholder="DOI (opsional)" className="min-w-0 rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/></div>
          <input value={sourceDraft.url} onChange={(event) => setSourceDraft((d) => ({...d,url:event.target.value}))} placeholder="URL sumber (opsional)" className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/>
          <textarea value={sourceDraft.notes} onChange={(event) => setSourceDraft((d) => ({...d,notes:event.target.value}))} rows={2} placeholder="Catatan bibliografis atau ringkasan dari penulis" className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/>
          <textarea value={sourceDraft.evidenceNotes} onChange={(event) => setSourceDraft((d) => ({...d,evidenceNotes:event.target.value}))} rows={2} placeholder="Evidence Notes: temuan, kutipan pendek, halaman, atau data penting" className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowSourceForm(false)} className="rounded-lg px-3 py-2 text-[10px] text-slate-500">Batal</button><button type="submit" className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white">Simpan sumber</button></div>
        </form>}
        <div className="mt-3 max-h-[570px] space-y-2 overflow-y-auto">
          {sources.length === 0 && <div className="rounded-xl border border-dashed border-[#D5E0E9] p-6 text-center text-[10px] leading-5 text-slate-400">Belum ada sumber. Tambahkan referensi dan catatan bukti yang sudah Anda periksa.</div>}
          {(citationStyle === "ieee" ? [...sources].sort((a,b) => citationOrder(a.id)-citationOrder(b.id)) : sources).map((source) => <article key={source.id} className="rounded-xl border border-[#E5EAF0] p-3">
            <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-[11px] font-semibold leading-5 text-slate-700">{source.title}</p><p className="mt-1 text-[9px] text-slate-400">{[source.authors,source.year,sourceTypeLabel(source.sourceType)].filter(Boolean).join(" · ")}</p></div><button type="button" onClick={() => removeSource(source.id)} aria-label="Hapus sumber" className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={13}/></button></div>
            {source.pdfRecordId && <div className="mt-2 flex flex-wrap items-center gap-2"><span className="rounded-md bg-[#EAF2FA] px-2 py-1 text-[9px] font-semibold text-[#1162AC]">PDF · {source.pdfPageCount} halaman</span><button type="button" onClick={() => openImportedPdf(source)} className="text-[9px] font-semibold text-[#1162AC]">Buka PDF</button><span className="text-[9px] text-slate-400">{source.pdfExtractionStatus === "extracted" ? "Teks diekstrak" : "Tidak ada teks terbaca"}</span></div>}
            {(source.doi || source.url) && <p className="mt-2 break-all text-[9px] text-[#47749B]">{source.doi ? `DOI: ${source.doi}` : source.url}</p>}
            {source.notes && <p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-600">{source.notes}</p>}
            {source.evidenceNotes && <div className="mt-2 rounded-lg bg-[#F7F9FC] p-2.5"><p className="text-[9px] font-semibold text-[#47749B]">Evidence Notes</p><p className="mt-1 whitespace-pre-wrap text-[10px] leading-5 text-slate-600">{source.evidenceNotes}</p></div>}
            <div className="mt-2 flex items-center justify-between"><span className="text-[9px] text-slate-400">{source.verification === "checked" ? "Ditandai sudah diperiksa" : "Belum diperiksa"}</span><button type="button" onClick={() => toggleSourceVerification(source.id)} className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#1162AC]">{source.verification === "checked" ? <ShieldCheck size={11}/> : <BookmarkCheck size={11}/>} {source.verification === "checked" ? "Batalkan tanda" : "Tandai diperiksa"}</button></div>
            <div className="mt-2 rounded-lg bg-[#F8FAFC] p-2.5"><p className="text-[9px] font-semibold text-slate-500">{citationStyleOptions.find((item) => item.value === citationStyle)?.label} · Pratinjau referensi</p><p className="mt-1 text-[9px] leading-4 text-slate-600">{formatReference(source, citationStyle, citationStyle === "ieee" ? citationOrder(source.id) : sources.findIndex((item) => item.id === source.id))}</p><button type="button" onClick={() => copyReference(source, citationStyle === "ieee" ? citationOrder(source.id) : sources.findIndex((item) => item.id === source.id))} className="mt-2 inline-flex items-center gap-1 text-[9px] font-semibold text-[#1162AC]"><Copy size={10}/> Salin referensi</button></div>
          </article>)}
        </div>
      </div>
    </section>

    <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-base font-semibold text-[#172B3F]">Struktur dokumen</h2><p className="mt-1 text-xs text-slate-500">Atur urutan, nama bagian, dan subbagian naskah.</p></div>
      <div className="flex items-center gap-2"><span className="rounded-full bg-white px-3 py-1.5 text-[10px] text-slate-500">{project.documents.length} bagian</span><button onClick={() => { setNewParent(null); setShowAdd(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1162AC] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[#0D528F]"><Plus size={14}/> Tambah bagian</button></div>
    </div>

    {showAdd && <form onSubmit={(event) => { event.preventDefault(); addDocument(); }} className="mt-4 flex flex-col gap-2 rounded-xl border border-[#C9D9E7] bg-white p-3 sm:flex-row">
      <input autoFocus value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder={newParent ? "Nama subbagian baru..." : "Nama bagian baru..."} className="min-w-0 flex-1 rounded-lg border border-[#DCE4EC] px-3 py-2.5 text-xs outline-none focus:border-[#1162AC]"/>
      <button type="submit" disabled={!newTitle.trim()} className="rounded-lg bg-[#1162AC] px-4 py-2.5 text-[11px] font-semibold text-white disabled:opacity-40">Simpan</button>
      <button type="button" onClick={() => { setShowAdd(false); setNewTitle(""); }} className="rounded-lg px-3 py-2.5 text-[11px] text-slate-500 hover:bg-slate-50">Batal</button>
    </form>}

    <div className="mt-4 space-y-2">
      {orderedDocuments.map((doc) => {
        const siblings = orderedDocuments.filter((item) => (item.parentId ?? null) === (doc.parentId ?? null));
        const siblingIndex = siblings.findIndex((item) => item.id === doc.id);
        const depth = doc.parentId ? 1 : 0;
        return <div key={doc.id} style={{ marginLeft: depth ? 24 : 0 }} className="flex items-center gap-2 rounded-xl border border-[#E5EAF0] bg-white p-3 transition hover:border-[#C7D7E5] sm:gap-3 sm:p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EDF4FA] text-[#1162AC]"><FileText size={16}/></span>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-700">{doc.title}</p><p className="mt-1 text-[10px] text-slate-400">{doc.parentId ? "Subbagian" : doc.kind === "bibliography" ? "Referensi dan daftar pustaka" : doc.kind === "research-brief" ? "Konteks dan arah penelitian" : "Bagian utama"}</p></div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button onClick={() => moveDocument(doc, -1)} disabled={siblingIndex === 0} aria-label="Pindah ke atas" title="Pindah ke atas" className="rounded-md p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-25"><ArrowUp size={14}/></button>
            <button onClick={() => moveDocument(doc, 1)} disabled={siblingIndex === siblings.length - 1} aria-label="Pindah ke bawah" title="Pindah ke bawah" className="rounded-md p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-25"><ArrowDown size={14}/></button>
            <button onClick={() => { setNewParent(doc.id); setShowAdd(true); }} aria-label="Tambah subbagian" title="Tambah subbagian" className="rounded-md p-2 text-slate-400 hover:bg-[#EAF2FA] hover:text-[#1162AC]"><FolderPlus size={14}/></button>
            <button onClick={() => renameDocument(doc)} aria-label="Ubah nama bagian" title="Ubah nama" className="rounded-md p-2 text-slate-400 hover:bg-slate-100"><Pencil size={14}/></button>
            <Link href={`/workspace/projects/${project.id}/documents/${doc.id}`} aria-label="Buka editor" title="Buka editor" className="rounded-md p-2 text-[#1162AC] hover:bg-[#EAF2FA]"><FileText size={14}/></Link>
            <button onClick={() => deleteDocument(doc)} aria-label="Hapus bagian" title="Hapus bagian" className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14}/></button>
          </div>
        </div>;
      })}
      {project.documents.length === 0 && <div className="rounded-xl border border-dashed border-[#D5E0E9] bg-white p-10 text-center text-xs text-slate-400">Belum ada bagian. Tambahkan bagian pertama untuk mulai menyusun naskah.</div>}
    </div>
    <p className="mt-4 rounded-xl border border-dashed border-[#D5E0E9] bg-white p-4 text-[10px] leading-5 text-slate-500">Perubahan struktur dan isi dokumen disimpan pada browser ini. Penghapusan bagian juga menghapus isi dokumen terkait dari penyimpanan lokal.</p>
  </div>;
}
