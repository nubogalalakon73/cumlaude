"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, MessageSquareText, Plus, RotateCcw, Send, Trash2 } from "lucide-react";
import type { ProjectDocument } from "@/lib/projects";

type ReviewStatus = "open" | "revision" | "resolved";
type LinkedRevision = { id: string; version: number; summary: string; createdAt: string; wordCount: number };
type RevisionOption = LinkedRevision & { documentId: string; plainText: string };
type ReviewItem = {
  id: string;
  documentId: string;
  documentTitle: string;
  anchor: string;
  kind: "comment" | "revision";
  message: string;
  author: string;
  role: "author" | "supervisor";
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  response?: string;
  linkedRevision?: LinkedRevision;
};
type ReviewPack = { format: "cumlaude-review-pack"; version: 1; projectId: string; exportedAt: string; items: ReviewItem[] };
const storageKey = (id: string) => `cumlaude.review-workspace.${id}.v1`;

export function ReviewWorkspace({ projectId, projectTitle, author, supervisor, documents }: {
  projectId: string; projectTitle: string; author: string; supervisor: string; documents: ProjectDocument[];
}) {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<"author" | "supervisor">("supervisor");
  const [documentId, setDocumentId] = useState(documents[0]?.id || "");
  const [anchor, setAnchor] = useState("");
  const [kind, setKind] = useState<"comment" | "revision">("revision");
  const [message, setMessage] = useState("");
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>({});
  const [revisionOptions, setRevisionOptions] = useState<RevisionOption[]>([]);
  const [selectedRevisionByItem, setSelectedRevisionByItem] = useState<Record<string, string>>({});
  const [previewRevision, setPreviewRevision] = useState<RevisionOption | null>(null);
  const [notice, setNotice] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey(projectId)) || "[]");
      setItems(Array.isArray(parsed) ? parsed : []);
    } catch { setItems([]); }
    setReady(true);
  }, [projectId]);

  useEffect(() => {
    if (ready) localStorage.setItem(storageKey(projectId), JSON.stringify(items));
  }, [items, projectId, ready]);

  useEffect(() => {
    if (!ready) return;
    const options: RevisionOption[] = [];
    documents.forEach((doc) => {
      try {
        const raw = localStorage.getItem(`cumlaude.revisions.${projectId}.${doc.id}`);
        const revisions = raw ? JSON.parse(raw) as Array<{id:string;version:number;summary:string;createdAt:string;wordCount:number;plainText:string}> : [];
        revisions.forEach((revision) => {
          if (revision && typeof revision.id === "string" && typeof revision.plainText === "string") {
            options.push({ id: revision.id, version: revision.version, summary: revision.summary || "Snapshot", createdAt: revision.createdAt, wordCount: revision.wordCount || 0, plainText: revision.plainText, documentId: doc.id });
          }
        });
      } catch { /* Ignore malformed local history for this document. */ }
    });
    setRevisionOptions(options.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
  }, [documents, projectId, ready]);

  const sorted = useMemo(() => [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [items]);
  const counts = useMemo(() => ({ open: items.filter((item) => item.status === "open").length, revision: items.filter((item) => item.status === "revision").length, resolved: items.filter((item) => item.status === "resolved").length }), [items]);

  function addReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const doc = documents.find((item) => item.id === documentId);
    if (!doc || !message.trim()) return;
    const now = new Date().toISOString();
    setItems((current) => [{ id: crypto.randomUUID(), documentId, documentTitle: doc.title, anchor: anchor.trim(), kind, message: message.trim(), author: role === "supervisor" ? supervisor || "Pembimbing" : author || "Penulis", role, status: kind === "revision" ? "revision" : "open", createdAt: now, updatedAt: now }, ...current]);
    setMessage(""); setAnchor(""); setNotice("Catatan review tersimpan di browser ini.");
  }

  function updateItem(id: string, patch: Partial<ReviewItem>) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item));
  }

  function exportPack() {
    const pack: ReviewPack = { format: "cumlaude-review-pack", version: 1, projectId, exportedAt: new Date().toISOString(), items };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = `cumlaude-review-${projectId}.json`; link.click(); URL.revokeObjectURL(url);
    setNotice("Review Pack diekspor. Kirim berkas JSON ini kepada pihak lain untuk pertukaran review.");
  }

  async function importPack(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as ReviewPack;
      if (parsed.format !== "cumlaude-review-pack" || parsed.version !== 1 || !Array.isArray(parsed.items)) throw new Error("Format Review Pack tidak dikenali.");
      const valid = parsed.items.filter((item) => item && typeof item.id === "string" && typeof item.message === "string" && typeof item.documentTitle === "string" && ["comment", "revision"].includes(item.kind) && ["open", "revision", "resolved"].includes(item.status));
      if (!valid.length && parsed.items.length) throw new Error("Tidak ada catatan review yang valid.");
      setItems((current) => {
        const merged = new Map(current.map((item) => [item.id, item]));
        valid.forEach((item) => merged.set(item.id, { ...item, documentId: documents.some((doc) => doc.id === item.documentId) ? item.documentId : "", updatedAt: item.updatedAt || item.createdAt || new Date().toISOString() }));
        return [...merged.values()];
      });
      setNotice(`${valid.length} catatan diimpor. Catatan dengan ID sama diperbarui; catatan lain digabungkan.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Berkas tidak dapat diimpor."); }
    finally { event.target.value = ""; }
  }

  function attachRevision(item: ReviewItem) {
    const revision = revisionOptions.find((option) => option.id === selectedRevisionByItem[item.id] && option.documentId === item.documentId);
    if (!revision) { setNotice("Pilih checkpoint dari dokumen yang sesuai."); return; }
    updateItem(item.id, { linkedRevision: { id: revision.id, version: revision.version, summary: revision.summary, createdAt: revision.createdAt, wordCount: revision.wordCount } });
    setNotice(`Versi ${revision.version} ditautkan ke catatan review.`);
  }

  function openLinkedRevision(item: ReviewItem) {
    if (!item.linkedRevision) return;
    const revision = revisionOptions.find((option) => option.id === item.linkedRevision?.id && option.documentId === item.documentId);
    if (revision) setPreviewRevision(revision);
    else setNotice("Snapshot tertaut tidak ditemukan di browser ini. Data riwayat mungkin telah dihapus atau berasal dari perangkat lain.");
  }

  function clearReviews() {
    if (!window.confirm("Hapus seluruh catatan review pada proyek ini? Tindakan ini tidak dapat dibatalkan.")) return;
    setItems([]); setNotice("Seluruh catatan review dihapus dari browser ini.");
  }

  return <section className="mt-7 rounded-2xl border border-[#DCE7F0] bg-white p-5 md:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">M5.1 · Supervisor Review</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Meja Bimbingan & Review</h2><p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500">Catat komentar, permintaan revisi, dan respons berdasarkan bagian naskah. Penulis tetap memegang kendali atas perubahan manuskrip.</p></div>
      <MessageSquareText size={20} className="text-[#1162AC]"/>
    </div>
    <div className="mt-4 grid grid-cols-3 gap-2">
      <div className="rounded-xl bg-[#F7F9FC] p-3"><p className="text-[9px] text-slate-500">Terbuka</p><p className="mt-1 text-lg font-semibold text-[#172B3F]">{counts.open}</p></div>
      <div className="rounded-xl bg-[#FFF8ED] p-3"><p className="text-[9px] text-amber-700">Perlu revisi</p><p className="mt-1 text-lg font-semibold text-amber-800">{counts.revision}</p></div>
      <div className="rounded-xl bg-[#F0F8F3] p-3"><p className="text-[9px] text-emerald-700">Selesai</p><p className="mt-1 text-lg font-semibold text-emerald-800">{counts.resolved}</p></div>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF0] p-3">
      <div><p className="text-[10px] font-semibold text-slate-700">Mode pencatatan</p><p className="mt-0.5 text-[9px] text-slate-400">Pilih identitas peran saat menambahkan catatan atau respons.</p></div>
      <div className="flex rounded-lg bg-[#F1F4F7] p-1"><button type="button" onClick={() => setRole("supervisor")} className={`rounded-md px-3 py-1.5 text-[10px] font-semibold ${role === "supervisor" ? "bg-white text-[#1162AC] shadow-sm" : "text-slate-500"}`}>Pembimbing</button><button type="button" onClick={() => setRole("author")} className={`rounded-md px-3 py-1.5 text-[10px] font-semibold ${role === "author" ? "bg-white text-[#1162AC] shadow-sm" : "text-slate-500"}`}>Penulis</button></div>
    </div>
    <form onSubmit={addReview} className="mt-4 rounded-xl border border-[#DCE4EC] bg-[#F8FAFC] p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">Bagian naskah</span><select required value={documentId} onChange={(event) => setDocumentId(event.target.value)} className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[10px]">{documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">Jenis catatan</span><select value={kind} onChange={(event) => setKind(event.target.value as "comment" | "revision")} className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[10px]"><option value="revision">Permintaan revisi</option><option value="comment">Komentar / diskusi</option></select></label>
      </div>
      <label className="mt-3 block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">Penanda lokasi (opsional)</span><input value={anchor} onChange={(event) => setAnchor(event.target.value)} placeholder="Contoh: paragraf 3, tabel 2, atau subjudul ..." className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[10px]"/></label>
      <label className="mt-3 block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">Isi catatan</span><textarea required rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={kind === "revision" ? "Jelaskan bagian yang perlu diperbaiki dan alasan akademiknya..." : "Tuliskan komentar atau pertanyaan untuk didiskusikan..."} className="w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[10px] leading-5"/></label>
      <div className="mt-3 flex justify-end"><button type="submit" disabled={!documents.length || !message.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1162AC] px-3.5 py-2.5 text-[10px] font-semibold text-white disabled:opacity-40"><Plus size={12}/> Simpan catatan</button></div>
      {notice && <p role="status" className="mt-2 text-[9px] leading-4 text-[#47749B]">{notice}</p>}
    </form>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <p className="text-[10px] font-semibold text-slate-600">Riwayat review · {items.length} catatan</p>
      <div className="flex flex-wrap gap-2"><button type="button" onClick={() => importRef.current?.click()} className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EC] px-2.5 py-2 text-[9px] font-semibold text-[#47749B]"><ArrowUpFromLine size={11}/> Impor Review Pack</button><button type="button" onClick={exportPack} disabled={!items.length} className="inline-flex items-center gap-1 rounded-lg border border-[#BFD2E3] px-2.5 py-2 text-[9px] font-semibold text-[#1162AC] disabled:opacity-40"><ArrowDownToLine size={11}/> Ekspor Review Pack</button><button type="button" onClick={clearReviews} disabled={!items.length} aria-label="Hapus semua review" className="rounded-lg border border-[#E5EAF0] p-2 text-slate-400 hover:text-rose-600 disabled:opacity-40"><Trash2 size={11}/></button><input ref={importRef} type="file" accept="application/json,.json" onChange={importPack} className="hidden"/></div>
    </div>
    <div className="mt-3 space-y-3">
      {!sorted.length && <div className="rounded-xl border border-dashed border-[#D5E0E9] p-6 text-center text-[10px] leading-5 text-slate-400">Belum ada catatan. Pembimbing dapat menambahkan permintaan revisi, lalu penulis memberi respons dan memperbarui statusnya.</div>}
      {sorted.map((item) => <article key={item.id} className="rounded-xl border border-[#E5EAF0] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-md px-2 py-1 text-[9px] font-semibold ${item.kind === "revision" ? "bg-amber-50 text-amber-800" : "bg-[#EDF4FA] text-[#47749B]"}`}>{item.kind === "revision" ? "Permintaan revisi" : "Komentar"}</span><span className="text-[9px] text-slate-400">{item.documentTitle}{item.anchor ? ` · ${item.anchor}` : ""}</span></div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-700">{item.message}</p><p className="mt-2 text-[9px] text-slate-400">{item.author} · {item.role === "supervisor" ? "Pembimbing" : "Penulis"} · {new Date(item.createdAt).toLocaleString("id-ID")}</p></div><select aria-label="Status review" value={item.status} onChange={(event) => updateItem(item.id, { status: event.target.value as ReviewStatus })} className="rounded-lg border border-[#DCE4EC] bg-white px-2 py-1.5 text-[9px]"><option value="open">Terbuka</option><option value="revision">Perlu revisi</option><option value="resolved">Selesai</option></select></div>
        {item.response && <div className="mt-3 rounded-lg bg-[#F7F9FC] p-3"><p className="text-[9px] font-semibold text-[#47749B]">Respons terakhir</p><p className="mt-1 whitespace-pre-wrap text-[10px] leading-5 text-slate-600">{item.response}</p></div>}
        <div className="mt-3 rounded-lg border border-[#E5EAF0] bg-[#FAFCFE] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[9px] font-semibold text-slate-600">Jejak revisi naskah</p>{item.linkedRevision ? <button type="button" onClick={() => openLinkedRevision(item)} className="text-[9px] font-semibold text-[#1162AC] hover:underline">Buka versi {item.linkedRevision.version} · {item.linkedRevision.summary}</button> : <span className="text-[9px] text-slate-400">Belum ada versi yang ditautkan</span>}</div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <select aria-label="Pilih checkpoint untuk catatan review" value={selectedRevisionByItem[item.id] ?? ""} onChange={(event) => setSelectedRevisionByItem((current) => ({ ...current, [item.id]: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-[#DCE4EC] bg-white px-2.5 py-2 text-[9px]">
              <option value="">Pilih checkpoint dokumen ini…</option>
              {revisionOptions.filter((revision) => revision.documentId === item.documentId).map((revision) => <option key={revision.id} value={revision.id}>V{revision.version} · {revision.summary} · {new Date(revision.createdAt).toLocaleDateString("id-ID")}</option>)}
            </select>
            <button type="button" onClick={() => attachRevision(item)} disabled={!revisionOptions.some((revision) => revision.id === selectedRevisionByItem[item.id] && revision.documentId === item.documentId)} className="rounded-lg border border-[#BFD2E3] px-3 py-2 text-[9px] font-semibold text-[#1162AC] disabled:opacity-40">Tautkan versi</button>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={responseDrafts[item.id] ?? item.response ?? ""} onChange={(event) => setResponseDrafts((current) => ({ ...current, [item.id]: event.target.value }))} placeholder={role === "author" ? "Tanggapan penulis atau ringkasan revisi..." : "Catatan tindak lanjut pembimbing..."} className="min-w-0 flex-1 rounded-lg border border-[#E5EAF0] px-3 py-2 text-[9px]"/><button type="button" onClick={() => { updateItem(item.id, { response: responseDrafts[item.id] ?? item.response ?? "" }); setNotice("Respons tersimpan."); }} disabled={!((responseDrafts[item.id] ?? item.response ?? "").trim())} className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#BFD2E3] px-3 py-2 text-[9px] font-semibold text-[#1162AC] disabled:opacity-40"><Send size={10}/> Simpan respons</button><button type="button" onClick={() => updateItem(item.id, { status: "resolved" })} className="inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[9px] text-emerald-700 hover:bg-emerald-50"><CheckCircle2 size={11}/> Selesaikan</button></div>
      </article>)}
    </div>
    {previewRevision && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-label="Pratinjau versi tertaut">
      <section className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-slate-100 p-4"><div><p className="text-xs font-semibold text-[#172B3F]">Checkpoint versi {previewRevision.version}</p><p className="mt-1 text-[10px] text-slate-400">{previewRevision.summary} · {new Date(previewRevision.createdAt).toLocaleString("id-ID")} · {previewRevision.wordCount} kata</p></div><button type="button" onClick={() => setPreviewRevision(null)} className="rounded-lg px-3 py-1.5 text-[10px] text-slate-500 hover:bg-slate-100">Tutup</button></header>
        <pre className="overflow-auto whitespace-pre-wrap p-5 font-sans text-[11px] leading-6 text-slate-700">{previewRevision.plainText || "(Dokumen kosong)"}</pre>
      </section>
    </div>}
    <p className="mt-4 rounded-lg bg-[#F7F9FC] p-3 text-[9px] leading-5 text-slate-500"><strong>Batasan saat ini:</strong> data review dan riwayat versi tersimpan lokal pada browser/perangkat ini. Tautan checkpoint menyimpan identitas versi dan dapat dibuka selama snapshot masih tersedia pada browser yang sama. Mode Pembimbing dan Penulis hanya label peran, bukan akun atau autentikasi. Untuk bertukar lintas perangkat, ekspor dan impor Review Pack JSON; snapshot dokumen tidak ikut dalam Review Pack. Belum ada sinkronisasi real-time atau notifikasi.</p>
  </section>;
}
