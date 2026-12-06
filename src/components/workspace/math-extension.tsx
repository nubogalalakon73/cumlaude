"use client";

import { useMemo, useState } from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import katex from "katex";
import { Check, Pencil, X } from "lucide-react";

function MathNodeView({ node, updateAttributes, selected, displayMode }: NodeViewProps & { displayMode: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(node.attrs.latex || ""));
  const latex = String(node.attrs.latex || "");
  const rendered = useMemo(() => {
    try { return katex.renderToString(latex, { throwOnError: false, displayMode, strict: "ignore" }); }
    catch { return '<span class="text-rose-600">Rumus tidak dapat dirender</span>'; }
  }, [latex, displayMode]);

  function save() {
    updateAttributes({ latex: draft.trim() });
    setEditing(false);
  }

  return (
    <NodeViewWrapper as={displayMode ? "div" : "span"} className={displayMode ? "cumlaude-math-block" : "cumlaude-math-inline"}>
      <span className={displayMode ? "cumlaude-math-display" : "cumlaude-math-inline-render"} dangerouslySetInnerHTML={{ __html: rendered }} />
      <button type="button" contentEditable={false} aria-label="Edit rumus LaTeX" title="Edit rumus" onClick={() => { setDraft(latex); setEditing(true); }} className="cumlaude-math-edit"><Pencil size={11}/></button>
      {selected && <span className="cumlaude-math-selection" contentEditable={false}>Rumus</span>}
      {editing && <span className="cumlaude-math-editor" contentEditable={false}>
        <span className="mb-2 block text-[10px] font-semibold text-slate-600">Edit LaTeX</span>
        <textarea autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 p-2 font-mono text-xs text-slate-700 outline-none focus:border-[#8FB4D6]"/>
        <span className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => setEditing(false)} className="rounded-md border border-slate-200 px-2 py-1 text-[10px] text-slate-600"><X size={11}/></button><button type="button" onClick={save} className="inline-flex items-center gap-1 rounded-md bg-[#1162AC] px-2 py-1 text-[10px] font-semibold text-white"><Check size={11}/> Simpan</button></span>
      </span>}
    </NodeViewWrapper>
  );
}

export const InlineMath = Node.create({
  name: "inlineMath",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() { return { latex: { default: "x = y" } }; },
  parseHTML() { return [{ tag: 'span[data-type="inline-math"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["span", mergeAttributes(HTMLAttributes, { "data-type": "inline-math" }), String(HTMLAttributes.latex || "")]; },
  addNodeView() { return ReactNodeViewRenderer((props) => <MathNodeView {...props} displayMode={false}/>); },
});

export const BlockMath = Node.create({
  name: "blockMath",
  group: "block",
  atom: true,
  selectable: true,
  defining: true,
  addAttributes() { return { latex: { default: "n = \\frac{N}{1 + N e^2}" } }; },
  parseHTML() { return [{ tag: 'div[data-type="block-math"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", mergeAttributes(HTMLAttributes, { "data-type": "block-math" }), String(HTMLAttributes.latex || "")]; },
  addNodeView() { return ReactNodeViewRenderer((props) => <MathNodeView {...props} displayMode={true}/>); },
});
