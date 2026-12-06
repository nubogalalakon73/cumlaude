"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  ArrowLeft, Bold, BookOpen, Check, ChevronDown, Clock3, FileText, Heading1,
  Heading2, Italic, List, ListOrdered, MessageSquareText, PanelLeft, Quote,
  Redo2, Save, Sparkles, Undo2
} from "lucide-react";
import { orderProjectDocuments, projectTypeLabel, readProjects, type AcademicProject, type ProjectDocument } from "@/lib/projects";

type SaveState = "loading" | "saved" | "saving" | "error";
type StoredDocument = { content: Record<string, unknown>; updatedAt: string };
const storageKey = (projectId: string, documentId: string) => `cumlaude.document.${projectId}.${documentId}`;

function ToolbarButton({ editor, command, active, label, children }: {
  editor: Editor | null; command: () => void; active?: boolean; label: string; children: React.ReactNode;
}) {
  return <button type="button" aria-label={label} title={label} disabled={!editor} onClick={command}
    className={`grid h-8 w-8 place-items-center rounded-lg transition disabled:opacity-30 ${active ? "bg-[#EAF2FA] text-[#1162AC]" : "text-slate-500 hover:bg-slate-100"}`}>
    {children}
  </button>;
}

export default function AcademicDocumentEditorPage() {
  const params = useParams<{ projectId: string; documentId: string }>();
  const projectId = params.projectId;
  const documentId = params.documentId;
  const [project, setProject] = useState<AcademicProject | null>(null);
  const [document, setDocument] = useState<ProjectDocument | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [wordCount, setWordCount] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentKey = useMemo(() => storageKey(projectId, documentId), [projectId, documentId]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Mulai menulis gagasan Anda di sini..." }),
    ],
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "cumlaude-editor-content focus:outline-none",
        spellcheck: "true",
        "aria-label": "Area penulisan dokumen akademik",
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      const text = activeEditor.getText();
      setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
      setSaveState("saving");
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const content = activeEditor.getJSON() as Record<string, unknown>;
      saveTimer.current = setTimeout(() => {
        try {
          const payload: StoredDocument = { content, updatedAt: new Date().toISOString() };
          window.localStorage.setItem(currentKey, JSON.stringify(payload));
          setSaveState("saved");
        } catch {
          setSaveState("error");
        }
      }, 700);
    },
  });

  useEffect(() => {
    const foundProject = readProjects().find((item) => item.id === projectId) ?? null;
    const foundDocument = foundProject?.documents.find((item) => item.id === documentId) ?? null;
    setProject(foundProject);
    setDocument(foundDocument);
    if (!foundProject || !foundDocument) {
      setSaveState("error");
      return;
    }
    try {
      const raw = window.localStorage.getItem(storageKey(projectId, documentId));
      const stored = raw ? JSON.parse(raw) as StoredDocument : null;
      const initialContent = stored?.content ?? {
        type: "doc",
        content: [
          { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: foundDocument.title }] },
          { type: "paragraph", content: [{ type: "text", text: "Tuliskan gagasan, bukti, dan argumentasi Anda. Gunakan ruang ini untuk membangun naskah secara bertahap." }] },
          { type: "paragraph" },
        ],
      };
      editor?.commands.setContent(initialContent as never, false);
      const text = editor?.getText() ?? "";
      setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [projectId, documentId, editor]);

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, []);

  const saveLabel = saveState === "loading" ? "Memuat..." : saveState === "saving" ? "Menyimpan..." : saveState === "error" ? "Belum tersimpan" : "Tersimpan";
  const saveIcon = saveState === "saving" ? <Clock3 size={13}/> : saveState === "error" ? <Save size={13}/> : <Check size={13}/>;

  if (saveState === "error" && (!project || !document)) {
    return <div className="mx-auto max-w-xl rounded-2xl border border-[#E5EAF0] bg-white p-10 text-center">
      <h1 className="text-lg font-semibold text-[#172B3F]">Dokumen tidak ditemukan</h1>
      <p className="mt-2 text-sm text-slate-500">Dokumen ini tidak tersedia pada proyek di browser ini.</p>
      <Link href="/workspace/projects" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#1162AC]"><ArrowLeft size={15}/> Kembali ke proyek</Link>
    </div>;
  }

  const sections = orderProjectDocuments(project?.documents ?? []);
  const modeLabels = ["Kembangkan", "Diagnosis", "Perhalus", "Jelaskan", "Uji argumen"];

  return <div className="fixed inset-0 z-40 flex flex-col bg-[#F3F6F9] text-[#172B3F] lg:left-[248px]">
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#E2E8EF] bg-white px-3 md:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <Link href={`/workspace/projects/${projectId}`} aria-label="Kembali ke proyek" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><ArrowLeft size={17}/></Link>
        <div className="min-w-0"><p className="truncate text-xs font-semibold text-[#172B3F]">{project?.title ?? "Memuat proyek..."}</p><p className="truncate text-[10px] text-slate-400">{document?.title ?? "Memuat dokumen..."}</p></div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden items-center gap-1.5 text-[10px] text-slate-400 sm:inline-flex">{saveIcon}{saveLabel}</span>
        <button type="button" disabled className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EC] px-3 py-2 text-[10px] font-semibold text-slate-400" title="Ekspor akan tersedia pada tahap berikutnya">Ekspor <ChevronDown size={13}/></button>
      </div>
    </header>

    <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden xl:grid-cols-[220px_minmax(0,1fr)_290px]">
      <aside className="hidden min-h-0 overflow-y-auto border-r border-[#E2E8EF] bg-white xl:block">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Navigator</p><p className="mt-1 text-xs font-semibold text-slate-700">Struktur dokumen</p></div><PanelLeft size={15} className="text-slate-400"/></div>
        <div className="p-2">{sections.map((item, index) => <Link key={item.id} href={`/workspace/projects/${projectId}/documents/${item.id}`} style={{ marginLeft: item.parentId ? 12 : 0 }} className={`mb-1 flex items-start gap-2 rounded-lg px-3 py-2.5 text-[11px] leading-5 transition ${item.id === documentId ? "bg-[#EAF2FA] font-semibold text-[#1162AC]" : "text-slate-500 hover:bg-slate-50"}`}><span className="mt-0.5 text-[9px] text-slate-300">{String(index + 1).padStart(2, "0")}</span><span>{item.title.replace(/^\d+ · /, "")}</span></Link>)}</div>
        <div className="mx-3 mt-4 rounded-xl bg-[#F7F9FB] p-3"><p className="text-[10px] font-semibold text-slate-600">Jalur akademik</p><p className="mt-1 text-[10px] leading-5 text-slate-400">{project ? projectTypeLabel(project.type) : "Academic project"}</p></div>
      </aside>

      <main className="min-h-0 overflow-y-auto px-3 py-5 md:px-7 md:py-8">
        <div className="mx-auto max-w-[820px]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#47749B]">Writing Studio</p><h1 className="mt-1 text-lg font-semibold tracking-tight text-[#172B3F]">{document?.title}</h1></div><span className="rounded-full border border-[#DCE5ED] bg-white px-3 py-1.5 text-[10px] text-slate-500">{wordCount.toLocaleString("id-ID")} kata</span></div>
          <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-1 rounded-xl border border-[#E2E8EF] bg-white p-2 shadow-sm">
            <ToolbarButton editor={editor} label="Undo" command={() => editor?.chain().focus().undo().run()}><Undo2 size={15}/></ToolbarButton>
            <ToolbarButton editor={editor} label="Redo" command={() => editor?.chain().focus().redo().run()}><Redo2 size={15}/></ToolbarButton>
            <span className="mx-1 h-5 w-px bg-slate-200"/>
            <ToolbarButton editor={editor} label="Heading 1" active={!!editor?.isActive("heading", { level: 1 })} command={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 size={16}/></ToolbarButton>
            <ToolbarButton editor={editor} label="Heading 2" active={!!editor?.isActive("heading", { level: 2 })} command={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={16}/></ToolbarButton>
            <ToolbarButton editor={editor} label="Bold" active={!!editor?.isActive("bold")} command={() => editor?.chain().focus().toggleBold().run()}><Bold size={15}/></ToolbarButton>
            <ToolbarButton editor={editor} label="Italic" active={!!editor?.isActive("italic")} command={() => editor?.chain().focus().toggleItalic().run()}><Italic size={15}/></ToolbarButton>
            <span className="mx-1 h-5 w-px bg-slate-200"/>
            <ToolbarButton editor={editor} label="Bullet list" active={!!editor?.isActive("bulletList")} command={() => editor?.chain().focus().toggleBulletList().run()}><List size={16}/></ToolbarButton>
            <ToolbarButton editor={editor} label="Numbered list" active={!!editor?.isActive("orderedList")} command={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={16}/></ToolbarButton>
            <ToolbarButton editor={editor} label="Block quote" active={!!editor?.isActive("blockquote")} command={() => editor?.chain().focus().toggleBlockquote().run()}><Quote size={15}/></ToolbarButton>
          </div>
          <section className="min-h-[760px] border border-[#E3E8EE] bg-white px-6 py-10 shadow-[0_12px_35px_-28px_rgba(15,40,65,.35)] md:px-16 md:py-14">
            <div className="mx-auto max-w-[650px]"><EditorContent editor={editor}/></div>
          </section>
          <div className="flex items-center justify-between py-3 text-[10px] text-slate-400"><span>Draft · Penyimpanan lokal browser</span><span>{saveLabel}</span></div>
        </div>
      </main>

      <aside className="hidden min-h-0 overflow-y-auto border-l border-[#E2E8EF] bg-white xl:block">
        <div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#EAF2FA] text-[#1162AC]"><Sparkles size={14}/></span><div><p className="text-xs font-semibold text-slate-700">AI Copilot</p><p className="text-[10px] text-slate-400">Pendamping berpikir akademik</p></div></div></div>
        <div className="space-y-5 p-4">
          <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Mode kerja</p><div className="grid grid-cols-2 gap-2">{modeLabels.map((label) => <div key={label} className="rounded-lg border border-[#E5EAF0] px-2.5 py-2 text-[10px] text-slate-500">{label}</div>)}</div></div>
          <div className="rounded-xl border border-dashed border-[#D7E1EA] bg-[#F8FAFC] p-4"><MessageSquareText size={17} className="text-[#819DBB]"/><p className="mt-3 text-xs font-semibold text-slate-700">AI bekerja dengan konteks, bukan sekadar perintah.</p><p className="mt-2 text-[10px] leading-5 text-slate-500">Copilot akan membaca konteks proyek dan bagian naskah yang dipilih. Integrasi AI aktif pada tahap M3.4.</p></div>
          <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Prinsip kerja</p><ul className="mt-2 space-y-2 text-[10px] leading-5 text-slate-500"><li>• Naskah asli tidak diganti otomatis.</li><li>• Saran AI harus ditinjau penulis.</li><li>• Sumber dan sitasi tidak boleh direka.</li></ul></div>
        </div>
      </aside>
    </div>

    <footer className="flex h-8 shrink-0 items-center justify-between border-t border-[#E2E8EF] bg-white px-4 text-[9px] text-slate-400"><span className="inline-flex items-center gap-1.5"><BookOpen size={11}/> Cumlaude Academic Writing Studio</span><span>Human-in-the-loop · {wordCount} kata</span></footer>
  </div>;
}
