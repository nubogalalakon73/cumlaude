"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, FileText, FolderOpen, FolderPlus,
  Pencil, Plus, Trash2
} from "lucide-react";
import {
  orderProjectDocuments, projectTypeLabel, readProjects, writeProjects,
  type AcademicProject, type ProjectDocument
} from "@/lib/projects";

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const [project, setProject] = useState<AcademicProject | null>(null);
  const [ready, setReady] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newParent, setNewParent] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    setProject(readProjects().find((item) => item.id === params.projectId) ?? null);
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

  if (!ready) return <div className="rounded-2xl border border-[#E5EAF0] bg-white p-10 text-center text-sm text-slate-400">Memuat proyek...</div>;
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
