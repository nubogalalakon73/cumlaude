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
import { ReviewWorkspace } from "@/components/workspace/review-workspace";
import { CloudCollaboration } from "@/components/workspace/cloud-collaboration";
import { ManuscriptAuditWorkspace } from "@/components/workspace/manuscript-audit-workspace";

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
  const [contextNotice, setContextNotice] = useState("");
  const [openAlexQuery, setOpenAlexQuery] = useState("");
  const [openAlexResults, setOpenAlexResults] = useState<Array<{openalexId:string;title:string;authors:string;year:string;doi:string;url:string;sourceType:LiteratureSource["sourceType"];journal:string;citedByCount:number;provider:string}>>([]);
  const [openAlexLoading, setOpenAlexLoading] = useState(false);
  const [openAlexError, setOpenAlexError] = useState("");
  const [openAlexNotice, setOpenAlexNotice] = useState("");
  const [citationStyle, setCitationStyle] = useState<CitationStyle>("apa7");
  const [citationNotice, setCitationNotice] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfImporting, setPdfImporting] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [pdfNotice, setPdfNotice] = useState("");
  const [citationFile, setCitationFile] = useState<File | null>(null);
  const [citationImportNotice, setCitationImportNotice] = useState("");
  const [citationImportError, setCitationImportError] = useState("");
  const [evidenceQuery, setEvidenceQuery] = useState("");
  const [evidenceHits, setEvidenceHits] = useState<EvidenceHit[]>([]);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");
  const [libraryAnswer, setLibraryAnswer] = useState("");
  const [askingLibrary, setAskingLibrary] = useState(false);


  useEffect(() => {
    setProject(readProjects().find((item) => item.id === params.projectId) ?? null);
    setSources(readLiterature(params.projectId));
    setBrief(readResearchBrief(params.projectId));
    setCitationStyle(readCitationStyle(params.projectId));
    setReady(true);
  }, [params.projectId]);

  const orderedDocuments = useMemo(
    () => orderProjectDocuments(project?.documents ?? []),
    [project]
  );

  function commit(next: AcademicProject) {
    next.updatedAt = new Date().toISOString();
    const all = readProjects().map((item) => item.id === next.id ? next : item);
    writeProjects(all);
    setProject({ ...next, documents: [...next.documents] });
  }

  function saveBrief() {
    writeResearchBrief(params.projectId, brief);
    setContextNotice("Research Brief tersimpan di browser ini.");
    window.setTimeout(() => setContextNotice(""), 2500);
  }

  async function searchOpenAlex(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!openAlexQuery.trim() || openAlexLoading) return;
    setOpenAlexLoading(true); setOpenAlexError(""); setOpenAlexNotice(""); setOpenAlexResults([]);
    try {
      const isDoi = /^(https?:\/\/doi\.org\/)?10\.\d{4,9}\//i.test(openAlexQuery.trim());
      const response = await fetch("/api/openalex?" + (isDoi ? "doi=" : "q=") + encodeURIComponent(openAlexQuery.trim()));
      const data = await response.json() as {results?: typeof openAlexResults; error?: string};
      if (!response.ok) throw new Error(data.error || "Pencarian OpenAlex gagal.");
      setOpenAlexResults(data.results || []);
      if (!(data.results || []).length) setOpenAlexNotice("Tidak ditemukan rekaman yang cocok di OpenAlex.");
    } catch (error) {
      setOpenAlexError(error instanceof Error ? error.message : "Tidak dapat menghubungi OpenAlex.");
    } finally { setOpenAlexLoading(false); }
  }

  function addOpenAlexSource(item: typeof openAlexResults[number]) {
    if (sources.some((source) => source.openalexId === item.openalexId || (item.doi && source.doi.toLowerCase() === item.doi.toLowerCase()))) {
      setOpenAlexNotice("Sumber ini sudah ada di Literature Library.");
      return;
    }
    const now = new Date().toISOString();
    const source: LiteratureSource = {
      id: crypto.randomUUID(), openalexId: item.openalexId, title: item.title, authors: item.authors,
      year: item.year, doi: item.doi, url: item.url, sourceType: item.sourceType,
      notes: item.journal ? "Jurnal/sumber: " + item.journal : "", evidenceNotes: "",
      verification: "unverified", createdAt: now, updatedAt: now,
    };
    const next = [source, ...sources];
    writeLiterature(params.projectId, next); setSources(next);
    setOpenAlexNotice("Sumber ditambahkan. Periksa metadata dan isi Evidence Notes sebelum menggunakannya sebagai bukti.");
  }



  async function importCitationFile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!citationFile) return;
    setCitationImportError(""); setCitationImportNotice("");
    try {
      if (citationFile.size > 5 * 1024 * 1024) throw new Error("File referensi maksimal 5 MB.");
      const content = await citationFile.text();
      const extension = citationFile.name.toLowerCase().split(".").pop();
      const imported = extension === "ris" ? parseRis(content) : extension === "bib" || extension === "bibtex" ? parseBibTeX(content) : [];
      if (!imported.length) throw new Error("Tidak ditemukan rekaman bibliografi yang dapat diimpor.");
      const now = new Date().toISOString();
      const existing = new Set(sources.map((source) => source.doi.toLowerCase()).filter(Boolean));
      const existingTitles = new Set(sources.map((source) => source.title.toLowerCase()));
      const additions = imported.filter((item) => {
        const doi = item.doi.toLowerCase();
        const title = item.title.toLowerCase();
        return !(doi && existing.has(doi)) && !existingTitles.has(title);
      }).map((item) => ({
        ...item, id: crypto.randomUUID(), verification: "unverified" as const,
        evidenceNotes: "", createdAt: now, updatedAt: now,
      }));
      const next = [...additions, ...sources];
      writeLiterature(params.projectId, next); setSources(next);
      setCitationImportNotice(additions.length + " referensi ditambahkan. " + (imported.length - additions.length) + " duplikat dilewati. Periksa kembali metadata setiap sumber.");
      setCitationFile(null);
      const input = document.getElementById("cumlaude-citation-upload") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (error) {
      setCitationImportError(error instanceof Error ? error.message : "File referensi gagal diimpor.");
    }
  }

  async function importPdf(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pdfFile || pdfImporting) return;
    setPdfImporting(true); setPdfError(""); setPdfNotice("");
    try {
      const form = new FormData();
      form.set("file", pdfFile);
      const response = await fetch("/api/pdf/extract", { method: "POST", body: form });
      const data = await response.json() as {
        fileName: string; pageCount: number; pages: ExtractedPdfPage[];
        totalCharacters: number; scannedPages: number[];
        extractionStatus: "extracted" | "no_text"; ocrRequired: boolean; error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Impor PDF gagal.");
      const sourceId = crypto.randomUUID();
      const recordId = crypto.randomUUID();
      await savePdfRecord({
        id: recordId, projectId: params.projectId, sourceId, fileName: pdfFile.name,
        blob: pdfFile, pages: data.pages, pageCount: data.pageCount,
        totalCharacters: data.totalCharacters, scannedPages: data.scannedPages,
        createdAt: new Date().toISOString(),
      });
      const now = new Date().toISOString();
      const source: LiteratureSource = {
        id: sourceId, title: pdfFile.name.replace(/\.pdf$/i, ""), authors: "", year: "", doi: "",
        url: "", sourceType: "journal", notes: "Diimpor dari PDF · " + data.pageCount + " halaman",
        evidenceNotes: "", verification: "unverified", createdAt: now, updatedAt: now,
        pdfRecordId: recordId, pdfFileName: pdfFile.name, pdfPageCount: data.pageCount,
        pdfExtractionStatus: data.extractionStatus,
      };
      const next = [source, ...sources];
      writeLiterature(params.projectId, next); setSources(next);
      setPdfFile(null);
      const input = document.getElementById("cumlaude-pdf-upload") as HTMLInputElement | null;
      if (input) input.value = "";
      setPdfNotice(data.ocrRequired
        ? "PDF tersimpan. Sebagian halaman berupa pindai atau tidak memiliki teks; OCR diperlukan sebelum kontennya dapat ditelusuri."
        : "PDF berhasil diimpor. Teks " + data.pageCount + " halaman tersimpan.");
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : "PDF gagal diimpor.");
    } finally { setPdfImporting(false); }
  }

  async function searchEvidence(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!evidenceQuery.trim() || evidenceLoading) return;
    setEvidenceLoading(true); setEvidenceError(""); setEvidenceHits([]); setLibraryAnswer("");
    try {
      const hits = await searchPdfEvidence(params.projectId, evidenceQuery, 8);
      setEvidenceHits(hits);
      if (!hits.length) setEvidenceError("Tidak ditemukan kecocokan teks pada PDF yang sudah diekstrak. Periksa kata kunci atau status OCR dokumen.");
    } catch (error) {
      setEvidenceError(error instanceof Error ? error.message : "Indeks bukti tidak dapat dibaca.");
    } finally { setEvidenceLoading(false); }
  }

  async function openEvidencePage(hit: EvidenceHit) {
    try {
      const record = await readPdfRecord(hit.recordId);
      if (!record) throw new Error("PDF tidak ditemukan di penyimpanan browser ini.");
      const url = URL.createObjectURL(record.blob);
      window.open(url + "#page=" + hit.pageNumber, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      setEvidenceError(error instanceof Error ? error.message : "Halaman PDF tidak dapat dibuka.");
    }
  }

  async function askLibrary() {
    if (!evidenceQuery.trim() || !evidenceHits.length || askingLibrary) return;
    setAskingLibrary(true); setEvidenceError(""); setLibraryAnswer("");
    try {
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "Tanya Pustaka",
          instruction: "Pertanyaan penulis: " + evidenceQuery.trim() + "\nJawab hanya dari bukti halaman yang disediakan. Sertakan rujukan [nama file, hlm. X] pada setiap poin faktual.",
          project: { title: project?.title, type: project?.type, field: project?.field, institution: project?.institution, researchQuestion: project?.researchQuestion, author: project?.author, supervisor: project?.supervisor, academicLevel: project?.academicLevel, chapterCount: project?.chapterCount, guidelineRaw: project?.guidelineRaw, structureSource: project?.structureSource },
          document: { title: "Tanya Pustaka", content: "" },
          researchBrief: brief,
          literatureSources: sources.map(({ title, authors, year, doi, sourceType, notes, evidenceNotes, verification }) => ({ title, authors, year, doi, sourceType, notes, evidenceNotes, verification })),
          evidenceContext: formatEvidenceContext(evidenceHits),
        }),
      });
      const data = await response.json() as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Tanya Pustaka tidak dapat menjawab.");
      setLibraryAnswer(data.answer || "");
    } catch (error) {
      setEvidenceError(error instanceof Error ? error.message : "Tanya Pustaka gagal dijalankan.");
    } finally { setAskingLibrary(false); }
  }

  async function openImportedPdf(source: LiteratureSource) {
    if (!source.pdfRecordId) return;
    try {
      const record = await readPdfRecord(source.pdfRecordId);
      if (!record) throw new Error("PDF tidak ditemukan di penyimpanan browser ini.");
      const url = URL.createObjectURL(record.blob);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : "PDF tidak dapat dibuka.");
    }
  }

  function changeCitationStyle(value: CitationStyle) {
    setCitationStyle(value);
    writeCitationStyle(params.projectId, value);
  }

  function citationOrder(sourceId: string) {
    if (!project) return Number.MAX_SAFE_INTEGER;
    const seen: string[] = [];
    for (const doc of orderProjectDocuments(project.documents)) {
      try {
        const stored = JSON.parse(window.localStorage.getItem(`cumlaude.document.${project.id}.${doc.id}`) || "null") as { content?: unknown } | null;
        const walk = (node: unknown) => {
          if (!node || typeof node !== "object") return;
          const value = node as { type?: string; attrs?: { sourceId?: string }; content?: unknown[] };
          if (value.type === "citation" && value.attrs?.sourceId && !seen.includes(value.attrs.sourceId)) seen.push(value.attrs.sourceId);
          (value.content || []).forEach(walk);
        };
        walk(stored?.content);
      } catch { /* Ignore unreadable local document snapshots. */ }
    }
    const index = seen.indexOf(sourceId);
    return index < 0 ? seen.length + sources.findIndex((item) => item.id === sourceId) : index;
  }

  async function copyReference(source: LiteratureSource, index: number) {
    const text = formatReference(source, citationStyle, index);
    try {
      await navigator.clipboard.writeText(text);
      setCitationNotice("Format referensi disalin.");
    } catch {
      setCitationNotice("Clipboard tidak tersedia pada browser ini.");
    }
    window.setTimeout(() => setCitationNotice(""), 2500);
  }

  function addSource(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sourceDraft.title.trim()) return;
    const now = new Date().toISOString();
    const source: LiteratureSource = {
      ...sourceDraft,
      id: crypto.randomUUID(),
      title: sourceDraft.title.trim(),
      authors: sourceDraft.authors.trim(),
      year: sourceDraft.year.trim(),
      doi: sourceDraft.doi.trim(),
      url: sourceDraft.url.trim(),
      notes: sourceDraft.notes.trim(),
      evidenceNotes: sourceDraft.evidenceNotes.trim(),
      verification: "unverified",
      createdAt: now,
      updatedAt: now,
    };
    const next = [source, ...sources];
    writeLiterature(params.projectId, next);
    setSources(next);
    setSourceDraft({ title: "", authors: "", year: "", doi: "", url: "", sourceType: "journal", notes: "", evidenceNotes: "" });
    setShowSourceForm(false);
  }

  async function removeSource(sourceId: string) {
    if (!window.confirm("Hapus sumber ini dari Literature Library? File PDF yang diimpor juga akan dihapus dari penyimpanan browser.")) return;
    const source = sources.find((item) => item.id === sourceId);
    if (source?.pdfRecordId) await deletePdfRecord(source.pdfRecordId);
    const next = sources.filter((item) => item.id !== sourceId);
    writeLiterature(params.projectId, next);
    setSources(next);
  }

  function toggleSourceVerification(sourceId: string) {
    const next = sources.map((source) => source.id === sourceId
      ? { ...source, verification: source.verification === "checked" ? "unverified" as const : "checked" as const, updatedAt: new Date().toISOString() }
      : source);
    writeLiterature(params.projectId, next);
    setSources(next);
  }

  function addDocument() {
    const title = newTitle.trim();
    if (!project || !title) return;
    const document: ProjectDocument = {
      id: crypto.randomUUID(),
      title,
      kind: "section",
      status: "draft",
      parentId: newParent,
    };
    commit({ ...project, documents: [...project.documents, document] });
    setNewTitle("");
    setNewParent(null);
    setShowAdd(false);
  }

  function renameDocument(document: ProjectDocument) {
    if (!project) return;
    const title = window.prompt("Nama bagian dokumen", document.title);
    if (!title?.trim() || title.trim() === document.title) return;
    commit({
      ...project,
      documents: project.documents.map((item) =>
        item.id === document.id ? { ...item, title: title.trim() } : item
      ),
    });
  }

  function deleteDocument(document: ProjectDocument) {
    if (!project) return;
    const descendants = new Set<string>([document.id]);
    let changed = true;
    while (changed) {
      changed = false;
      project.documents.forEach((item) => {
        if (item.parentId && descendants.has(item.parentId) && !descendants.has(item.id)) {
          descendants.add(item.id);
          changed = true;
        }
      });
    }
    const count = descendants.size;
    const confirmed = window.confirm(
      count > 1
        ? `Hapus bagian "${document.title}" beserta ${count - 1} subbagian? Isi dokumen terkait juga akan dihapus dari browser ini.`
        : `Hapus bagian "${document.title}"? Isi dokumen juga akan dihapus dari browser ini.`
    );
    if (!confirmed) return;
    descendants.forEach((id) => window.localStorage.removeItem(`cumlaude.document.${project.id}.${id}`));
    commit({ ...project, documents: project.documents.filter((item) => !descendants.has(item.id)) });
  }

  function moveDocument(document: ProjectDocument, direction: -1 | 1) {
    if (!project) return;
    const siblings = orderedDocuments.filter((item) => (item.parentId ?? null) === (document.parentId ?? null));
    const index = siblings.findIndex((item) => item.id === document.id);
    const target = siblings[index + direction];
    if (!target) return;
    const currentPosition = project.documents.findIndex((item) => item.id === document.id);
    const targetPosition = project.documents.findIndex((item) => item.id === target.id);
    const next = [...project.documents];
    [next[currentPosition], next[targetPosition]] = [next[targetPosition], next[currentPosition]];
    commit({ ...project, documents: next });
  }

  if (!ready) return <div className="rounded-2xl border border-[#DDE7F0] bg-gradient-to-br from-white to-[#F8FAFC] shadow-[0_14px_38px_-34px_#173B5C80] p-10 text-center text-sm text-slate-400">Memuat proyek...</div>;
  if (!project) return <div className="rounded-2xl border border-[#E5EAF0] bg-white p-10 text-center"><h1 className="text-lg font-semibold text-[#172B3F]">Proyek tidak ditemukan</h1><p className="mt-2 text-xs text-slate-500">Pastikan proyek dibuat pada browser yang sama.</p><Link href="/workspace/projects" className="mt-4 inline-block text-xs font-semibold text-[#1162AC]">Kembali ke proyek</Link></div>;

  return <div className="mx-auto max-w-[1100px]">
    <Link href="/workspace/projects" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-[#1162AC]"><ArrowLeft size={14}/> My Projects</Link>
    <div className="mt-5 rounded-2xl border border-[#E5EAF0] bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><span className="rounded-lg bg-[#EDF4FA] px-2.5 py-1.5 text-[10px] font-semibold text-[#1162AC]">{projectTypeLabel(project.type)}</span><h1 className="mt-4 max-w-3xl text-2xl font-semibold leading-tight tracking-tight text-[#14283B]">{project.title}</h1><p className="mt-2 text-xs text-slate-500">{[project.field, project.institution, project.author].filter(Boolean).join(" · ")}</p></div>
        <span className="rounded-xl bg-[#F4F7FA] p-3 text-[#1162AC]"><FolderOpen size={22}/></span>
      </div>
      <div className="mt-7 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
        <div><p className="text-[10px] uppercase tracking-wider text-slate-400">Penulis</p><p className="mt-1 text-xs font-medium text-slate-700">{project.author}</p></div>
        <div><p className="text-[10px] uppercase tracking-wider text-slate-400">Pembimbing / kolaborator</p><p className="mt-1 text-xs font-medium text-slate-700">{project.supervisor || "Belum ditentukan"}</p></div>
        <div><p className="text-[10px] uppercase tracking-wider text-slate-400">Dibuat</p><p className="mt-1 text-xs font-medium text-slate-700">{new Date(project.createdAt).toLocaleDateString("id-ID")}</p></div>
      </div>
      {project.researchQuestion && <div className="mt-5 rounded-xl bg-[#F7F9FC] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[#47749B]">Fokus penelitian</p><p className="mt-2 text-xs leading-6 text-slate-700">{project.researchQuestion}</p></div>}
    </div>

    <section className="mt-7 rounded-2xl border border-[#DCE7F0] bg-white p-5 md:p-6">
      <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">Evidence Intelligence</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Evidence Index · Tanya Pustaka</h2><p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500">Cari isi PDF berdasarkan teks yang diekstrak per halaman. Pertanyaan AI hanya memakai halaman yang ditemukan dan wajib menyebut sumber serta nomor halaman.</p></div><FileSearch size={20} className="text-[#1162AC]"/></div>
      <form onSubmit={searchEvidence} className="mt-4 flex flex-col gap-2 sm:flex-row"><input value={evidenceQuery} onChange={(event)=>setEvidenceQuery(event.target.value)} placeholder="Contoh: bagaimana penulis mendefinisikan literasi visual?" className="min-w-0 flex-1 rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-xs outline-none focus:border-[#1162AC]"/><button type="submit" disabled={!evidenceQuery.trim()||evidenceLoading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1162AC] px-4 py-3 text-xs font-semibold text-white disabled:opacity-50">{evidenceLoading?"Menelusuri...":"Cari bukti"}</button></form>
      {evidenceError&&<p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-5 text-amber-800">{evidenceError}</p>}
      {evidenceHits.length>0&&<div className="mt-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-semibold text-slate-600">{evidenceHits.length} halaman relevan ditemukan</p><button type="button" onClick={askLibrary} disabled={askingLibrary} className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B55A2] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50"><BookOpen size={12}/>{askingLibrary?"Menyusun jawaban...":"Tanyakan pada Pustaka"}</button></div>
        <div className="mt-3 grid gap-2">{evidenceHits.map((hit,index)=><article key={hit.recordId+"-"+hit.pageNumber} className="rounded-xl border border-[#E5EAF0] bg-[#FAFBFD] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-semibold text-slate-700">{hit.fileName}</p><p className="mt-0.5 text-[9px] text-[#47749B]">Halaman PDF {hit.pageNumber} · Skor kecocokan {hit.score}</p></div><button type="button" onClick={()=>openEvidencePage(hit)} className="rounded-lg border border-[#C9D9E7] bg-white px-2.5 py-1.5 text-[9px] font-semibold text-[#1162AC]">Buka halaman</button></div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-600">{hit.text.slice(0,850)}{hit.text.length>850?"…":""}</p></article>)}</div>
      </div>}
      {libraryAnswer&&<div className="mt-4 rounded-xl border border-[#DAD8EE] bg-[#FAFAFE] p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-[#5B55A2]">Jawaban Tanya Pustaka</p><div className="mt-2 whitespace-pre-wrap text-[11px] leading-6 text-slate-700">{libraryAnswer}</div><p className="mt-3 border-t border-[#E6E4F3] pt-2 text-[9px] leading-4 text-slate-400">Jawaban hanya berdasar cuplikan hasil pencarian. Periksa kembali halaman PDF asli sebelum mengutip.</p></div>}
      <p className="mt-3 text-[9px] leading-4 text-slate-400">Indeks ini menggunakan pencocokan istilah sederhana, bukan pemahaman semantik. PDF pindai yang memerlukan OCR belum dapat ditelusuri sampai teksnya tersedia.</p>
    </section>

    <ManuscriptAuditWorkspace projectId={params.projectId} project={project} documents={orderedDocuments} brief={brief} sources={sources} />
    <EvidenceMatrix projectId={params.projectId} hits={evidenceHits} />
    <ReviewWorkspace projectId={params.projectId} projectTitle={project.title} author={project.author} supervisor={project.supervisor} documents={orderedDocuments} />
    <CloudCollaboration projectId={params.projectId} projectTitle={project.title} documents={orderedDocuments} />

    <section className="mt-7 grid gap-5 xl:grid-cols-[1fr_1fr]">
      <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 md:p-6">
        <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">Research Context</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Research Brief</h2><p className="mt-1 text-[11px] leading-5 text-slate-500">Catat pijakan penelitian. Brief ini menjadi konteks eksplisit bagi AI, bukan pengganti proposal.</p></div><BookOpen size={19} className="text-[#819DBB]"/></div>
        <div className="mt-4 space-y-3">
          {([{key:"problem",label:"Masalah dan urgensi",placeholder:"Apa masalah utama dan mengapa perlu diteliti?"},{key:"objectives",label:"Tujuan penelitian",placeholder:"Apa yang hendak dicapai?"},{key:"questions",label:"Pertanyaan penelitian",placeholder:"Tuliskan pertanyaan utama dan turunannya."},{key:"scope",label:"Ruang lingkup dan batasan",placeholder:"Apa yang termasuk dan tidak termasuk?"},{key:"approach",label:"Pendekatan/metode sementara",placeholder:"Pendekatan, metode, objek, atau subjek yang direncanakan."},{key:"keywords",label:"Kata kunci",placeholder:"Pisahkan kata kunci dengan koma."}] as const).map((field) => <label key={field.key} className="block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">{field.label}</span><textarea value={brief[field.key]} onChange={(event) => setBrief((current) => ({ ...current, [field.key]: event.target.value }))} rows={field.key === "problem" || field.key === "questions" ? 3 : 2} placeholder={field.placeholder} className="w-full resize-y rounded-lg border border-[#E1E8EF] px-3 py-2.5 text-[11px] leading-5 text-slate-700 outline-none focus:border-[#8FB4D6]"/></label>)}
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
