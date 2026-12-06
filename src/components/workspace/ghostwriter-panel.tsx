"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { Feather, Sparkles, Clock3 } from "lucide-react";
import { readLiterature, readResearchBrief } from "@/lib/research-context";
import type { AcademicProject, ProjectDocument } from "@/lib/projects";
import { searchPdfEvidence, formatEvidenceContext, type EvidenceHit } from "@/lib/pdf-library";

type Props = { editor: Editor | null; project: AcademicProject; document: ProjectDocument; projectId: string };

export function GhostwriterPanel({ editor, project, document, projectId }: Props) {
  const [goal, setGoal] = useState("");
  const [target, setTarget] = useState("Paragraf");
  const [length, setLength] = useState("Sedang (2-4 paragraf)");
  const [tone, setTone] = useState("Akademik formal");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [evidenceUsed, setEvidenceUsed] = useState<EvidenceHit[]>([]);

  async function generate() {
    if (!editor || !goal.trim() || loading) return;
    setLoading(true); setError(""); setDraft(""); setEvidenceUsed([]);
    try {
      const evidence = await searchPdfEvidence(projectId, goal.trim(), 6);
      setEvidenceUsed(evidence);
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "Ghostwriter",
          instruction: [
            "Tujuan penulisan: " + goal.trim(),
            "Bentuk keluaran: " + target,
            "Panjang sasaran: " + length,
            "Gaya: " + tone,
            "Gunakan struktur dan istilah sesuai konteks penelitian. Tulis draf yang dapat ditinjau, bukan klaim final.",
            "Gunakan bukti PDF terpilih bila relevan. Setiap klaim berbasis PDF harus mencantumkan [nama file, hlm. X]. Jika tidak ada bukti yang cocok, tandai [PERLU BUKTI].",
          ].join("\n"),
          project: { title: project.title, type: project.type, field: project.field, institution: project.institution, researchQuestion: project.researchQuestion, author: project.author, supervisor: project.supervisor, academicLevel: project.academicLevel, chapterCount: project.chapterCount, guidelineRaw: project.guidelineRaw, structureSource: project.structureSource },
          document: { title: document.title, content: editor.getText() },
          researchBrief: readResearchBrief(projectId),
          literatureSources: readLiterature(projectId).map(({ title, authors, year, doi, sourceType, notes, evidenceNotes, verification }) => ({ title, authors, year, doi, sourceType, notes, evidenceNotes, verification })),
          evidenceContext: formatEvidenceContext(evidence),
        }),
      });
      const data = await response.json() as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Ghostwriter gagal menyusun draf.");
      setDraft(data.answer || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat menyusun draf.");
    } finally { setLoading(false); }
  }

  function insertDraft() {
    if (!editor || !draft.trim()) return;
    if (!window.confirm("Tambahkan draf Ghostwriter di akhir bagian ini? Draf akan masuk sebagai teks baru dan dapat Anda sunting.")) return;
    editor.chain().focus().insertContentAt(editor.state.doc.content.size, [
      { type: "paragraph" },
      { type: "paragraph", content: [{ type: "text", text: draft }] },
    ]).run();
    setDraft("");
  }

  return <section className="border-t border-slate-100 p-4">
    <div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#F1F0FA] text-[#5B55A2]"><Feather size={14}/></span><div><p className="text-xs font-semibold text-slate-700">Ghostwriter</p><p className="text-[10px] text-slate-400">Bangun draf berbasis konteks riset</p></div></div>
    <div className="mt-3 space-y-2.5">
      <label className="block"><span className="mb-1 block text-[10px] font-semibold text-slate-600">Apa yang ingin ditulis?</span><textarea value={goal} onChange={(event) => setGoal(event.target.value)} rows={3} maxLength={1500} placeholder="Contoh: susun paragraf yang menjelaskan urgensi literasi digital dalam evaluasi sumber ilmiah..." className="w-full resize-y rounded-lg border border-[#E1E8EF] p-2.5 text-[10px] leading-5 outline-none focus:border-[#8FB4D6]"/></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block"><span className="mb-1 block text-[9px] text-slate-500">Bentuk</span><select value={target} onChange={(event) => setTarget(event.target.value)} className="w-full rounded-lg border border-[#E1E8EF] bg-white px-2 py-2 text-[10px]"><option>Paragraf</option><option>Subbagian</option><option>Argumentasi</option><option>Sintesis literatur</option><option>Transisi antarbagian</option></select></label>
        <label className="block"><span className="mb-1 block text-[9px] text-slate-500">Panjang</span><select value={length} onChange={(event) => setLength(event.target.value)} className="w-full rounded-lg border border-[#E1E8EF] bg-white px-2 py-2 text-[10px]"><option>Singkat (1 paragraf)</option><option>Sedang (2-4 paragraf)</option><option>Panjang (5-7 paragraf)</option></select></label>
      </div>
      <label className="block"><span className="mb-1 block text-[9px] text-slate-500">Gaya penulisan</span><select value={tone} onChange={(event) => setTone(event.target.value)} className="w-full rounded-lg border border-[#E1E8EF] bg-white px-2 py-2 text-[10px]"><option>Akademik formal</option><option>Argumentatif kritis</option><option>Deskriptif analitis</option><option>Ringkas dan lugas</option></select></label>
      <button type="button" onClick={generate} disabled={loading || !goal.trim()} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5B55A2] px-3 py-2.5 text-[10px] font-semibold text-white hover:bg-[#4B458F] disabled:opacity-50">{loading ? <Clock3 size={12} className="animate-spin"/> : <Sparkles size={12}/>} {loading ? "Menyusun draf..." : "Susun dengan Ghostwriter"}</button>
      {error && <p role="alert" className="text-[10px] text-rose-600">{error}</p>}
      {draft && <div className="rounded-xl border border-[#DEDDF0] bg-[#FAFAFE] p-3"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#6862A8]">Draf untuk ditinjau</p><p className="mt-1 text-[9px] leading-4 text-slate-500">{evidenceUsed.length ? evidenceUsed.length+" halaman bukti PDF disertakan." : "Tidak ada halaman PDF yang cocok. Klaim yang membutuhkan dukungan harus ditandai [PERLU BUKTI]."}</p><div className="mt-2 max-h-[340px] overflow-y-auto whitespace-pre-wrap text-[10px] leading-5 text-slate-700">{draft}</div><button type="button" onClick={insertDraft} className="mt-3 w-full rounded-lg border border-[#C9C6E7] bg-white px-3 py-2 text-[10px] font-semibold text-[#5B55A2] hover:bg-[#F4F3FC]">Tambahkan ke naskah</button></div>}
      <p className="text-[9px] leading-4 text-slate-400">Ghostwriter menggunakan Research Brief, sumber Library, Evidence Notes, dan halaman PDF yang cocok dengan tujuan penulisan. Klaim berbasis PDF wajib mencantumkan nama file dan halaman. Ia tidak boleh menciptakan rujukan atau bukti. Periksa setiap klaim sebelum dipakai.</p>
    </div>
  </section>;
}
