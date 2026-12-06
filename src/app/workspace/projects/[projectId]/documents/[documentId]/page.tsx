"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  ArrowLeft, Bold, BookOpen, Check, ChevronDown, Clock3, FileText, Heading1, Calculator,
  Heading2, Italic, List, ListOrdered, MessageSquareText, PanelLeft, Quote,
  Redo2, Save, Sparkles, Undo2, History, RotateCcw, X, GitCompare
} from "lucide-react";
import { orderProjectDocuments, projectTypeLabel, readProjects, type AcademicProject, type ProjectDocument } from "@/lib/projects";
import { readLiterature, readResearchBrief } from "@/lib/research-context";
import { GhostwriterPanel } from "@/components/workspace/ghostwriter-panel";
import { ContextualAiMenu } from "@/components/workspace/contextual-ai-menu";
import { FormulaDialog } from "@/components/workspace/formula-dialog";
import { InlineMath, BlockMath } from "@/components/workspace/math-extension";

type SaveState = "loading" | "saved" | "saving" | "error";
type StoredDocument = { content: Record<string, unknown>; updatedAt: string };
type DocumentRevision = { id: string; version: number; content: Record<string, unknown>; plainText: string; createdAt: string; summary: string; wordCount: number };
const revisionKey = (projectId: string, documentId: string) => `cumlaude.revisions.${projectId}.${documentId}`;
function readRevisions(projectId: string, documentId: string): DocumentRevision[] {
  try { return JSON.parse(window.localStorage.getItem(revisionKey(projectId, documentId)) || "[]") as DocumentRevision[]; } catch { return []; }
}
function countWords(value: string) { return value.trim() ? value.trim().split(/\s+/).length : 0; }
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
  const [revisions, setRevisions] = useState<DocumentRevision[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedRevisionId, setSelectedRevisionId] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [copilotMode, setCopilotMode] = useState("Kembangkan");
  const [copilotInstruction, setCopilotInstruction] = useState("");
  const [copilotAnswer, setCopilotAnswer] = useState("");
  const [copilotError, setCopilotError] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [selectedText, setSelectedText] = useState("");
  const [selectedRange, setSelectedRange] = useState<{ from: number; to: number } | null>(null);
  const [formulaOpen, setFormulaOpen] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentKey = useMemo(() => storageKey(projectId, documentId), [projectId, documentId]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      InlineMath,
      BlockMath,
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
    onSelectionUpdate: ({ editor: activeEditor }) => {
      const { from, to } = activeEditor.state.selection;
      if (from !== to) {
        setSelectedText(activeEditor.state.doc.textBetween(from, to, " ").trim());
        setSelectedRange({ from, to });
      } else {
        setSelectedText("");
        setSelectedRange(null);
      }
    },
    onUpdate: ({ editor: activeEditor }) => {
      const text = activeEditor.getText();
      setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
      setSaveState("saving");
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const content = activeEditor.getJSON() as Record<string, unknown>;
      const plainText = activeEditor.getText();
      saveTimer.current = setTimeout(() => {
        try {
          const now = new Date().toISOString();
          const payload: StoredDocument = { content, updatedAt: now };
          window.localStorage.setItem(currentKey, JSON.stringify(payload));
          const history = readRevisions(projectId, documentId);
          const latest = history[history.length - 1];
          const difference = latest
            ? Math.abs(plainText.length - latest.plainText.length) +
              [...plainText].filter((char, index) => char !== latest.plainText[index]).length
            : plainText.length;
          const shouldSnapshot = !latest || difference >= 120 ||
            Date.now() - new Date(latest.createdAt).getTime() >= 30000;
          if (shouldSnapshot) {
            const revision: DocumentRevision = {
              id: crypto.randomUUID(),
              version: (latest?.version ?? 0) + 1,
              content,
              plainText,
              createdAt: now,
              summary: latest ? "Perubahan naskah tersimpan" : "Versi awal dokumen",
              wordCount: countWords(plainText),
            };
            const nextHistory = [...history, revision].slice(-50);
            window.localStorage.setItem(revisionKey(projectId, documentId), JSON.stringify(nextHistory));
            setRevisions(nextHistory);
          }
          setLastSavedAt(now);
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
      setRevisions(readRevisions(projectId, documentId));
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

  useEffect(() => {
    const flushPendingSave = () => {
      if (!editor) return;
      try {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        const now = new Date().toISOString();
        const content = editor.getJSON() as Record<string, unknown>;
        const plainText = editor.getText();
        window.localStorage.setItem(currentKey, JSON.stringify({ content, updatedAt: now }));
        const history = readRevisions(projectId, documentId);
        const latest = history[history.length - 1];
        if (!latest || latest.plainText !== plainText) {
          const revision: DocumentRevision = {
            id: crypto.randomUUID(),
            version: (latest?.version ?? 0) + 1,
            content,
            plainText,
            createdAt: now,
            summary: "Snapshot saat meninggalkan dokumen",
            wordCount: countWords(plainText),
          };
          window.localStorage.setItem(revisionKey(projectId, documentId), JSON.stringify([...history, revision].slice(-50)));
        }
      } catch {
        // Browser storage may be unavailable or full; the visible save state remains authoritative.
      }
    };
    window.addEventListener("pagehide", flushPendingSave);
    return () => {
      window.removeEventListener("pagehide", flushPendingSave);
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [editor, currentKey, projectId, documentId]);

  async function runCopilot() {
    if (!project || !document || !editor || copilotLoading) return;
    setCopilotLoading(true);
    setCopilotError("");
    setCopilotAnswer("");
    try {
      const literatureDocuments = project.documents.filter((item) => item.kind === "bibliography");
      const literatureContext = literatureDocuments.map((item) => {
        try {
          const stored = JSON.parse(window.localStorage.getItem(storageKey(projectId, item.id)) || "null") as StoredDocument | null;
          const collectText = (node: unknown): string => {
            if (!node || typeof node !== "object") return "";
            const value = node as { text?: string; content?: unknown[] };
            return [value.text ?? "", ...(value.content ?? []).map(collectText)].filter(Boolean).join(" ");
          };
          return stored ? `[${item.title}] ${collectText(stored.content)}` : "";
        } catch { return ""; }
      }).filter(Boolean).join("\
\
").slice(0, 5000);
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: copilotMode,
          instruction: copilotInstruction,
          project: {
            title: project.title,
            type: projectTypeLabel(project.type),
            field: project.field,
            institution: project.institution,
            researchQuestion: project.researchQuestion,
            author: project.author,
            supervisor: project.supervisor,
          },
          document: { title: document.title, content: editor.getText() },
          literatureContext,
          researchBrief: readResearchBrief(projectId),
          literatureSources: readLiterature(projectId).map(({ title, authors, year, doi, sourceType, notes, evidenceNotes, verification }) => ({ title, authors, year, doi, sourceType, notes, evidenceNotes, verification })),
        }),
      });
      const result = await response.json() as { answer?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Copilot belum dapat memproses permintaan.");
      setCopilotAnswer(result.answer ?? "");
    } catch (error) {
      setCopilotError(error instanceof Error ? error.message : "Terjadi kesalahan saat menghubungi Copilot.");
    } finally {
      setCopilotLoading(false);
    }
  }

  function insertCopilotDraft() {
    if (!editor || !copilotAnswer.trim()) return;
    const accepted = window.confirm("Tambahkan hasil Copilot di bagian akhir naskah? Isi yang sudah ada tidak akan diganti.");
    if (!accepted) return;
    editor.chain().focus().insertContentAt(editor.state.doc.content.size, [
      { type: "paragraph" },
      { type: "paragraph", content: [{ type: "text", text: copilotAnswer }] },
    ]).run();
    setCopilotAnswer("");
  }

  const saveLabel = saveState === "loading" ? "Memuat..." : saveState === "saving" ? "Menyimpan..." : saveState === "error" ? "Gagal menyimpan" : "Tersimpan";
  const selectedRevision = revisions.find((revision) => revision.id === selectedRevisionId) ?? null;
  const currentText = editor?.getText() ?? "";
  const currentContent = editor?.getJSON() as Record<string, unknown> | undefined;
  const currentWordCount = countWords(currentText);
  const saveTimeLabel = lastSavedAt ? new Date(lastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "";

  function restoreRevision(revision: DocumentRevision) {
    if (!editor || !currentContent) return;
    const confirmed = window.confirm(`Pulihkan versi ${revision.version}? Versi saat ini akan disimpan terlebih dahulu sebagai revisi baru.`);
    if (!confirmed) return;
    try {
      const now = new Date().toISOString();
      const history = readRevisions(projectId, documentId);
      const latest = history[history.length - 1];
      const currentSnapshot: DocumentRevision = { id: crypto.randomUUID(), version: (latest?.version ?? 0) + 1, content: currentContent, plainText: currentText, createdAt: now, summary: "Snapshot sebelum pemulihan versi", wordCount: currentWordCount };
      const nextHistory = [...history, currentSnapshot].slice(-50);
      window.localStorage.setItem(revisionKey(projectId, documentId), JSON.stringify(nextHistory));
      setRevisions(nextHistory);
      editor.commands.setContent(revision.content as never, false);
      const restoredText = editor.getText();
      const updatedAt = new Date().toISOString();
      window.localStorage.setItem(currentKey, JSON.stringify({ content: revision.content, updatedAt }));
      const restoredRevision: DocumentRevision = { id: crypto.randomUUID(), version: currentSnapshot.version + 1, content: revision.content, plainText: restoredText, createdAt: updatedAt, summary: `Dipulihkan dari versi ${revision.version}`, wordCount: countWords(restoredText) };
      const finalHistory = [...nextHistory, restoredRevision].slice(-50);
      window.localStorage.setItem(revisionKey(projectId, documentId), JSON.stringify(finalHistory));
      setRevisions(finalHistory); setWordCount(countWords(restoredText)); setLastSavedAt(updatedAt); setSaveState("saved"); setSelectedRevisionId(null);
    } catch { setSaveState("error"); }
  }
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
        <span className="hidden items-center gap-1.5 text-[10px] text-slate-400 sm:inline-flex" title={lastSavedAt ? `Terakhir disimpan ${new Date(lastSavedAt).toLocaleString("id-ID")}` : saveLabel}>{saveIcon}{saveLabel}{saveTimeLabel ? ` · ${saveTimeLabel}` : ""}</span>
        <button type="button" onClick={() => setHistoryOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EC] px-2.5 py-2 text-[10px] font-semibold text-slate-600 hover:border-[#B7CADD]"><History size={13}/> Riwayat <span className="rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[9px]">{revisions.length}</span></button>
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
            <span className="mx-1 h-5 w-px bg-slate-200"/>
            <button type="button" onClick={() => setFormulaOpen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10px] font-medium text-slate-600 hover:bg-[#EAF2FA] hover:text-[#1162AC]" title="Sisipkan rumus LaTeX"><Calculator size={14}/> Rumus</button>
          </div>
          {selectedText && project && document && <ContextualAiMenu editor={editor} project={project} document={document} projectId={projectId} selectedText={selectedText} selectedRange={selectedRange} />}
          <section className="min-h-[760px] border border-[#E3E8EE] bg-white px-6 py-10 shadow-[0_12px_35px_-28px_rgba(15,40,65,.35)] md:px-16 md:py-14">
            <div className="mx-auto max-w-[650px]"><EditorContent editor={editor}/></div>
          </section>
          <div className="flex items-center justify-between py-3 text-[10px] text-slate-400"><span>Draft · Penyimpanan lokal browser · Riwayat maks. 50 versi</span><span>{saveLabel}</span></div>
        </div>
      </main>

      <aside className="hidden min-h-0 overflow-y-auto border-l border-[#E2E8EF] bg-white xl:block">
        <div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#EAF2FA] text-[#1162AC]"><Sparkles size={14}/></span><div><p className="text-xs font-semibold text-slate-700">AI Copilot</p><p className="text-[10px] text-slate-400">Pendamping berpikir akademik</p></div></div></div>
        <div className="space-y-4 p-4">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Mode kerja</p>
            <div className="grid grid-cols-2 gap-2">{modeLabels.map((label) => <button key={label} type="button" onClick={() => setCopilotMode(label)} className={`rounded-lg border px-2.5 py-2 text-left text-[10px] transition ${copilotMode === label ? "border-[#A8C4DE] bg-[#EAF2FA] font-semibold text-[#1162AC]" : "border-[#E5EAF0] text-slate-500 hover:bg-slate-50"}`}>{label}</button>)}</div>
          </div>
          <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-semibold text-slate-700">Instruksi tambahan</p>
            <textarea value={copilotInstruction} onChange={(event) => setCopilotInstruction(event.target.value)} rows={3} maxLength={2000} placeholder="Contoh: fokus pada koherensi rumusan masalah..." className="mt-2 w-full resize-y rounded-lg border border-[#E1E8EF] bg-white p-2.5 text-[10px] leading-5 text-slate-600 outline-none focus:border-[#8FB4D6]"/>
            <button type="button" onClick={runCopilot} disabled={copilotLoading || !editor || !project || !document} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1162AC] px-3 py-2.5 text-[10px] font-semibold text-white hover:bg-[#0D528F] disabled:cursor-not-allowed disabled:opacity-50">{copilotLoading ? <Clock3 size={13} className="animate-spin"/> : <Sparkles size={13}/>}{copilotLoading ? "Menganalisis konteks..." : "Jalankan Copilot"}</button>
          </div>
          {copilotError && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-800">{copilotError}</div>}
          {copilotAnswer && <div className="rounded-xl border border-[#D7E1EA] bg-white p-3">
            <div className="flex items-center justify-between"><p className="text-[10px] font-semibold text-slate-700">Hasil Copilot</p><button type="button" onClick={() => setCopilotAnswer("")} className="text-[9px] text-slate-400 hover:text-slate-700">Tutup</button></div>
            <div className="mt-3 max-h-[390px] overflow-y-auto whitespace-pre-wrap text-[10px] leading-5 text-slate-600">{copilotAnswer}</div>
            <button type="button" onClick={insertCopilotDraft} className="mt-3 w-full rounded-lg border border-[#BFD2E3] bg-[#F2F7FB] px-3 py-2 text-[10px] font-semibold text-[#1162AC] hover:bg-[#EAF2FA]">Tambahkan ke akhir naskah</button>
            <p className="mt-2 text-[9px] leading-4 text-slate-400">Hasil tidak mengubah naskah sebelum Anda menyetujuinya.</p>
          </div>}
          <div className="rounded-xl border border-dashed border-[#D7E1EA] p-3">
            <p className="text-[10px] font-semibold text-slate-700">Empat lapisan konteks</p>
            <ul className="mt-2 space-y-1.5 text-[9px] leading-4 text-slate-500"><li>• Research: metadata dan pertanyaan proyek.</li><li>• Literature: isi dokumen daftar pustaka lokal.</li><li>• Document: bagian aktif yang sedang ditulis.</li><li>• Author: penulis dan pembimbing/kolaborator.</li></ul>
          </div>
          <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Prinsip kerja</p><ul className="mt-2 space-y-2 text-[10px] leading-5 text-slate-500"><li>• Naskah asli tidak diganti otomatis.</li><li>• Saran AI harus ditinjau penulis.</li><li>• Sumber dan sitasi tidak boleh direka.</li></ul></div>
        {project && document && <GhostwriterPanel editor={editor} project={project} document={document} projectId={projectId} />}
        </div>
      </aside>
    </div>

    {historyOpen && <div className="fixed inset-0 z-[70] flex justify-end bg-slate-900/25" onMouseDown={(event) => { if (event.target === event.currentTarget) setHistoryOpen(false); }}>
      <section className="flex h-full w-full max-w-[760px] flex-col overflow-hidden bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><p className="text-xs font-semibold text-[#172B3F]">Version History</p><p className="mt-1 text-[10px] text-slate-400">Snapshot otomatis dari perkembangan naskah</p></div><button onClick={() => setHistoryOpen(false)} aria-label="Tutup riwayat" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={17}/></button></header>
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[250px_minmax(0,1fr)]">
          <div className="overflow-y-auto border-b border-slate-100 p-3 md:border-b-0 md:border-r">{revisions.length === 0 && <p className="p-4 text-xs leading-5 text-slate-400">Belum ada snapshot. Versi pertama akan dibuat setelah perubahan naskah tersimpan.</p>}{[...revisions].reverse().map((revision) => <button key={revision.id} onClick={() => setSelectedRevisionId(revision.id)} className={`mb-2 w-full rounded-xl border p-3 text-left transition ${selectedRevisionId === revision.id ? "border-[#8FB4D6] bg-[#F0F6FB]" : "border-[#E5EAF0] hover:bg-slate-50"}`}><div className="flex items-center justify-between"><span className="text-[11px] font-semibold text-slate-700">Versi {revision.version}</span><span className="text-[9px] text-slate-400">{new Date(revision.createdAt).toLocaleDateString("id-ID")}</span></div><p className="mt-1 text-[10px] text-slate-500">{revision.summary}</p><p className="mt-2 text-[9px] text-slate-400">{new Date(revision.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} · {revision.wordCount} kata</p></button>)}</div>
          <div className="min-h-0 overflow-y-auto p-4 md:p-5">{selectedRevision ? <><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-semibold text-slate-700">Perbandingan versi {selectedRevision.version}</p><p className="mt-1 text-[10px] text-slate-400">Versi terpilih dibandingkan dengan isi editor saat ini.</p></div><button onClick={() => restoreRevision(selectedRevision)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#0D528F]"><RotateCcw size={12}/> Pulihkan versi ini</button></div><div className="mt-4 grid gap-3"><div className="rounded-xl border border-[#E5EAF0] p-3"><p className="text-[10px] font-semibold text-[#47749B]">VERSI {selectedRevision.version} · {selectedRevision.wordCount} KATA</p><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-sans text-[11px] leading-5 text-slate-600">{selectedRevision.plainText || "(Dokumen kosong)"}</pre></div><div className="rounded-xl border border-[#E5EAF0] p-3"><p className="text-[10px] font-semibold text-[#47749B]">VERSI SEKARANG · {currentWordCount} KATA</p><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-sans text-[11px] leading-5 text-slate-600">{currentText || "(Dokumen kosong)"}</pre></div></div></> : <div className="flex h-full min-h-64 flex-col items-center justify-center text-center"><GitCompare size={24} className="text-slate-300"/><p className="mt-3 text-xs font-semibold text-slate-600">Pilih versi untuk membandingkan</p><p className="mt-1 max-w-xs text-[10px] leading-5 text-slate-400">Isi versi lama dan isi dokumen saat ini akan ditampilkan berdampingan.</p></div>}</div>
        </div>
        <footer className="border-t border-slate-100 px-5 py-3 text-[9px] text-slate-400">Riwayat disimpan lokal pada browser ini. Maksimal 50 snapshot per dokumen.</footer>
      </section>
    </div>}

    <FormulaDialog editor={editor} open={formulaOpen} onClose={() => setFormulaOpen(false)}/>
    <footer className="flex h-8 shrink-0 items-center justify-between border-t border-[#E2E8EF] bg-white px-4 text-[9px] text-slate-400"><span className="inline-flex items-center gap-1.5"><BookOpen size={11}/> Cumlaude Academic Writing Studio</span><span>Human-in-the-loop · {wordCount} kata</span></footer>
  </div>;
}
