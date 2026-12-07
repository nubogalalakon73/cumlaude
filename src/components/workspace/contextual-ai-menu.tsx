"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { Sparkles, Quote, Languages, WandSparkles } from "lucide-react";
import { readLiterature } from "@/lib/research-context";
import { formatInTextCitation, readCitationStyle, citationStyleLabel } from "@/lib/citations";
import type { AcademicProject, ProjectDocument } from "@/lib/projects";

type Props = {
  editor: Editor | null;
  project: AcademicProject;
  document: ProjectDocument;
  projectId: string;
  selectedText: string;
  selectedRange: { from: number; to: number } | null;
  paragraphText: string;
  paragraphRange: { from: number; to: number } | null;
};

const actions = [
  "Perbaiki ejaan & tata bahasa",
  "Perbaiki tulisan",
  "Perpanjang",
  "Perpendek",
  "Sederhanakan bahasa",
  "Tambahkan ringkasan",
];

export function ContextualAiMenu({ editor, project, document, projectId, selectedText, selectedRange, paragraphText, paragraphRange }: Props) {
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState("Akademik");
  const [language, setLanguage] = useState("Indonesia");
  const [instruction, setInstruction] = useState("");
  const [result, setResult] = useState("");
  const [activeAction, setActiveAction] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [humanizeResult, setHumanizeResult] = useState("");
  const [humanizeError, setHumanizeError] = useState("");
  const [humanizeLoading, setHumanizeLoading] = useState(false);
  const sources = readLiterature(projectId);

  async function run(action: string, targetLanguage = language) {
    if (!selectedText || !editor || loading) return;
    setLoading(true);
    setError("");
    setResult("");
    setActiveAction(action);
    try {
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: action,
          tone,
          language: targetLanguage,
          instruction,
          project: {
            title: project.title,
            type: project.type,
            field: project.field,
            institution: project.institution,
            researchQuestion: project.researchQuestion,
            author: project.author,
            supervisor: project.supervisor,
          },
          document: { title: document.title, content: selectedText },
          researchBrief: undefined,
          literatureSources: sources.map(({ title, authors, year, doi, sourceType, notes, evidenceNotes, verification }) => ({
            title, authors, year, doi, sourceType, notes, evidenceNotes, verification,
          })),
        }),
      });
      const data = await response.json() as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Permintaan AI gagal diproses.");
      setResult(data.answer || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat memproses teks.");
    } finally {
      setLoading(false);
    }
  }

  async function humanizeParagraph() {
    if (!paragraphText.trim() || !editor || !paragraphRange || humanizeLoading) return;
    setHumanizeLoading(true);
    setHumanizeError("");
    setHumanizeResult("");
    try {
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "Humanize",
          project: { title: project.title, type: project.type, field: project.field, researchQuestion: project.researchQuestion, academicLevel: project.academicLevel },
          document: { title: document.title, content: paragraphText },
          instruction: "Humanize paragraf ini. Pertahankan makna, argumen, tingkat kepastian, istilah teknis, nama, angka, dan sitasi. Jangan menambahkan fakta, data, contoh, atau referensi. Keluarkan hanya satu paragraf hasil revisi."
        }),
      });
      const data = await response.json() as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Humanize gagal diproses.");
      setHumanizeResult((data.answer || "").trim());
    } catch (cause) {
      setHumanizeError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat memproses paragraf.");
    } finally {
      setHumanizeLoading(false);
    }
  }

  function acceptHumanizedParagraph() {
    if (!editor || !paragraphRange || !humanizeResult.trim()) return;
    editor.chain().focus().insertContentAt(paragraphRange, humanizeResult.trim()).run();
    setHumanizeResult("");
  }

  function accept() {
    if (!editor || !selectedRange || !result.trim()) return;
    const accepted = window.confirm("Ganti teks yang dipilih dengan hasil AI? Teks asli tetap tersedia melalui riwayat versi.");
    if (!accepted) return;
    editor.chain().focus().insertContentAt(selectedRange, result).run();
    setResult("");
    setOpen(false);
  }

  function insertCitation(sourceId: string) {
    const source = sources.find((item) => item.id === sourceId);
    if (!editor || !source) return;
    const style = readCitationStyle(projectId);
    const citation = formatInTextCitation(source, style, sources.findIndex((item) => item.id === source.id));
    editor.chain().focus().insertContent(citation).run();
  }

  return (
    <div className="sticky top-[58px] z-20 mb-3 rounded-xl border border-[#D8E2EC] bg-white p-2.5 shadow-lg">
      <div className="flex flex-wrap items-center gap-1.5">
        {paragraphText && <button type="button" title="Perbaiki alur dan kealamian paragraf tanpa mengubah substansi" onClick={humanizeParagraph} disabled={humanizeLoading} className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FA] px-2.5 py-1.5 text-[10px] font-semibold text-[#1162AC] hover:bg-[#DCEBFA] disabled:opacity-50"><WandSparkles size={12}/>{humanizeLoading ? "Memproses..." : "Humanize paragraf"}</button>}
        <span className="mr-1 max-w-[120px] truncate text-[10px] font-semibold text-slate-400" title={selectedText || paragraphText}>{selectedText ? "Teks dipilih" : "Paragraf aktif"}</span>
        <button type="button" onClick={() => run("Parafrase")} className="rounded-lg bg-[#F2F6FA] px-2.5 py-1.5 text-[10px] font-medium text-[#315B7E] hover:bg-[#E7F0F8]">Parafrase</button>
        <button type="button" onClick={() => run("Perluas")} className="rounded-lg bg-[#F2F6FA] px-2.5 py-1.5 text-[10px] font-medium text-[#315B7E] hover:bg-[#E7F0F8]">Perluas</button>
        <button type="button" onClick={() => setOpen(!open)} className="inline-flex items-center gap-1 rounded-lg bg-[#1162AC] px-2.5 py-1.5 text-[10px] font-semibold text-white"><WandSparkles size={12} /> AI</button>
        <label className="ml-auto inline-flex items-center gap-1 text-[10px] text-slate-500"><Quote size={12} />
          <select aria-label="Sisipkan sitasi dari Literature Library" defaultValue="" onChange={(event) => { if (event.target.value) insertCitation(event.target.value); event.target.value = ""; }} className="max-w-[145px] rounded-lg border border-[#E1E8EF] bg-white px-2 py-1.5">
            <option value="">Sitasi · {citationStyleLabel(readCitationStyle(projectId))}</option>
            {sources.map((source) => <option key={source.id} value={source.id}>{source.authors || "Penulis?"} ({source.year || "n.d."})</option>)}
          </select>
        </label>
      </div>

      {open && <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 md:grid-cols-[1fr_1fr]">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Nada</p>
          <div className="mt-1 flex flex-wrap gap-1">{["Akademik", "Santai", "Tegas"].map((item) => <button key={item} type="button" onClick={() => setTone(item)} className={"rounded-full border px-2.5 py-1 text-[10px] " + (tone === item ? "border-[#9DBAD4] bg-[#EAF2FA] text-[#1162AC]" : "border-slate-200 text-slate-500")}>{item}</button>)}</div>
          <p className="mt-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400">Terjemah</p>
          <div className="mt-1 flex gap-1">{["Inggris", "Indonesia"].map((item) => <button key={item} type="button" onClick={() => { setLanguage(item); run("Terjemahkan", item); }} className={"inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] " + (language === item ? "border-[#9DBAD4] bg-[#EAF2FA] text-[#1162AC]" : "border-slate-200 text-slate-500")}><Languages size={10} />{item}</button>)}</div>
          <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} rows={2} placeholder="Minta AI melakukan instruksi khusus..." className="mt-3 w-full rounded-lg border border-slate-200 p-2 text-[10px] outline-none focus:border-[#8FB4D6]" />
          <button type="button" onClick={() => run("Instruksi bebas")} disabled={loading} className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50"><Sparkles size={11} /> Jalankan instruksi</button>
        </div>
        <div className="grid grid-cols-2 content-start gap-1.5">{actions.map((action) => <button key={action} type="button" onClick={() => run(action)} disabled={loading} className="rounded-lg border border-[#E5EAF0] px-2.5 py-2 text-left text-[10px] text-slate-600 hover:border-[#B7CADD] hover:bg-slate-50 disabled:opacity-50">{action}</button>)}</div>
      </div>}

      {(humanizeError || humanizeResult || humanizeLoading) && <div className="mt-3 rounded-xl border border-[#BFD2E3] bg-[#F5F9FD] p-3">
        <div className="flex items-center justify-between"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#47749B]">Pratinjau Humanize · satu paragraf</p><button type="button" onClick={() => { setHumanizeResult(""); setHumanizeError(""); }} className="text-[9px] text-slate-400 hover:text-slate-700">Tutup</button></div>
        {humanizeLoading && <p className="mt-2 text-[10px] text-[#47749B]">Sedang menyunting paragraf...</p>}
        {humanizeError && <p role="alert" className="mt-2 text-[10px] text-rose-600">{humanizeError}</p>}
        {humanizeResult && <><p className="mt-2 whitespace-pre-wrap text-[11px] leading-5 text-slate-700">{humanizeResult}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={acceptHumanizedParagraph} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white">Terima perubahan</button><button type="button" onClick={humanizeParagraph} disabled={humanizeLoading} className="rounded-lg border border-[#BFD2E3] px-3 py-2 text-[10px] text-[#315B7E]">Coba lagi</button><button type="button" onClick={() => setHumanizeResult("")} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] text-slate-500">Abaikan</button></div></>}
        <p className="mt-2 text-[9px] leading-4 text-slate-400">Periksa istilah, sitasi, dan ketepatan makna sebelum menerima. Naskah asli tidak diganti otomatis.</p>
      </div>}
      {(error || result || loading) && <div className="mt-3 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3">
        {loading && <p className="text-[10px] text-[#47749B]">AI sedang memproses teks terpilih...</p>}
        {error && <p role="alert" className="text-[10px] text-rose-600">{error}</p>}
        {result && <><p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Pratinjau · {activeAction}</p><p className="mt-2 whitespace-pre-wrap text-[11px] leading-5 text-slate-700">{result}</p><div className="mt-3 flex gap-2"><button type="button" onClick={accept} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white">Ganti teks terpilih</button><button type="button" onClick={() => setResult("")} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] text-slate-500">Abaikan</button></div></>}
      </div>}
      <p className="mt-2 text-[9px] leading-4 text-slate-400">Hasil AI hanya mengganti teks setelah disetujui. Sitasi diambil dari Literature Library yang Anda masukkan.</p>
    </div>
  );
}
