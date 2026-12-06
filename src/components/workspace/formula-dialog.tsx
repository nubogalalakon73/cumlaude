"use client";

import { useMemo, useState } from "react";
import type { Editor } from "@tiptap/react";
import katex from "katex";
import { Calculator, X } from "lucide-react";

type Props = { editor: Editor | null; open: boolean; onClose: () => void };
const presets = [
  { category: "Pecahan", label: "Pecahan", latex: "\\frac{a}{b}" },
  { category: "Pangkat", label: "Pangkat", latex: "x^{2}" },
  { category: "Indeks", label: "Indeks", latex: "x_{i}" },
  { category: "Akar", label: "Akar", latex: "\\sqrt{x}" },
  { category: "Jumlah", label: "Jumlah", latex: "\\sum_{i=1}^{n} x_i" },
  { category: "Rata-rata", label: "Rata-rata", latex: "\\bar{x} = \\frac{\\sum x_i}{n}" },
  { category: "Regresi", label: "Regresi", latex: "Y = a + bX + \\varepsilon" },
  { category: "Slovin", label: "Slovin", latex: "n = \\frac{N}{1 + N e^{2}}" },
];
const categories = ["Pecahan", "Pangkat", "Indeks", "Akar", "Jumlah", "Rata-rata", "Regresi", "Slovin"];

export function FormulaDialog({ editor, open, onClose }: Props) {
  const [latex, setLatex] = useState("n = \\frac{N}{1 + N e^{2}}");
  const [mode, setMode] = useState<"block" | "inline">("block");
  const [error, setError] = useState("");
  const preview = useMemo(() => {
    try {
      setError("");
      return katex.renderToString(latex || "\\,", { throwOnError: true, displayMode: true, strict: "ignore" });
    } catch (cause) {
      return "";
    }
  }, [latex]);

  if (!open) return null;

  function insert() {
    if (!editor || !latex.trim()) return;
    try {
      katex.renderToString(latex, { throwOnError: true, displayMode: mode === "block", strict: "ignore" });
      editor.chain().focus().insertContent(mode === "block"
        ? { type: "blockMath", attrs: { latex: latex.trim() } }
        : { type: "inlineMath", attrs: { latex: latex.trim() } }).run();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sintaks LaTeX belum valid.");
    }
  }

  return <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/35 p-3" role="dialog" aria-modal="true" aria-labelledby="formula-dialog-title" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="w-full max-w-[540px] overflow-hidden rounded-2xl border border-[#E1E7ED] bg-white shadow-2xl">
      <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#EAF2FA] text-[#1162AC]"><Calculator size={16}/></span><h2 id="formula-dialog-title" className="text-sm font-semibold text-[#172B3F]">Sisipkan rumus</h2></div>
        <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={16}/></button>
      </header>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5">{categories.map((category) => <button key={category} type="button" onClick={() => { const item = presets.find((preset) => preset.category === category); if (item) setLatex(item.latex); setError(""); }} className="rounded-full border border-[#E1E7ED] px-2.5 py-1 text-[10px] text-slate-600 hover:border-[#AFC6DA] hover:bg-[#F4F8FB]">{category}</button>)}</div>
        <label className="block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">Tulis dalam LaTeX</span><textarea value={latex} onChange={(event) => { setLatex(event.target.value); setError(""); }} rows={3} spellCheck={false} className="w-full resize-y rounded-xl border border-[#AFC6DA] bg-white p-3 font-mono text-[11px] leading-5 text-slate-700 outline-none shadow-[0_0_0_3px_rgba(17,98,172,.06)] focus:border-[#1162AC]"/></label>
        <div className="flex min-h-[82px] items-center justify-center overflow-x-auto rounded-xl bg-[#F1F3F6] px-3 py-4">
          {preview ? <div className="text-[#172B3F]" dangerouslySetInnerHTML={{ __html: preview }}/> : <p className="text-[10px] text-rose-600">Pratinjau belum tersedia. Periksa sintaks LaTeX.</p>}
        </div>
        {error && <p role="alert" className="text-[10px] text-rose-600">Sintaks LaTeX tidak valid: {error}</p>}
        <div className="flex rounded-lg bg-[#F1F3F6] p-0.5 text-[10px]">
          <button type="button" onClick={() => setMode("block")} className={"rounded-md px-3 py-1.5 " + (mode === "block" ? "bg-white font-semibold text-[#1162AC] shadow-sm" : "text-slate-500")}>Baris sendiri</button>
          <button type="button" onClick={() => setMode("inline")} className={"rounded-md px-3 py-1.5 " + (mode === "inline" ? "bg-white font-semibold text-[#1162AC] shadow-sm" : "text-slate-500")}>Di dalam kalimat</button>
        </div>
      </div>
      <footer className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3">
        <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50">Batal</button>
        <button type="button" onClick={insert} disabled={!editor || !latex.trim()} className="rounded-lg bg-[#1162AC] px-4 py-2 text-[11px] font-semibold text-white hover:bg-[#0D528F] disabled:opacity-50">Sisipkan</button>
      </footer>
    </section>
  </div>;
}
