"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, CircleAlert, Plus, Trash2, ScanSearch, LoaderCircle, FileDown, ClipboardCheck, ShieldCheck, ShieldAlert, RotateCcw } from "lucide-react";
import { readEvidenceClaims, writeEvidenceClaims, type EvidenceClaim, type EvidenceClaimStatus } from "@/lib/evidence-matrix";
import { formatEvidenceContext, searchPdfEvidence, type EvidenceHit } from "@/lib/pdf-library";

const statusLabel: Record<EvidenceClaimStatus, string> = { supported: "Didukung", partial: "Bukti parsial", unsupported: "Belum didukung" };
const statusStyle: Record<EvidenceClaimStatus, string> = {
  supported: "border-emerald-200 bg-emerald-50 text-emerald-700",
  partial: "border-amber-200 bg-amber-50 text-amber-700",
  unsupported: "border-rose-200 bg-rose-50 text-rose-700",
};

export function EvidenceMatrix({ projectId, hits }: { projectId: string; hits: EvidenceHit[] }) {
  const [claims, setClaims] = useState<EvidenceClaim[]>([]);
  const [claim, setClaim] = useState("");
  const [section, setSection] = useState("");
  const [status, setStatus] = useState<EvidenceClaimStatus>("unsupported");
  const [selectedHit, setSelectedHit] = useState("");
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState("");
  const [auditReport, setAuditReport] = useState("");
  const [auditEvidenceCount, setAuditEvidenceCount] = useState(0);
  const [readinessReport, setReadinessReport] = useState("");
  const [gateChecks, setGateChecks] = useState([false, false, false]);
  const [gateSavedAt, setGateSavedAt] = useState("");

  useEffect(() => {
    setClaims(readEvidenceClaims(projectId));
    try {
      const saved = JSON.parse(localStorage.getItem(`cumlaude.integrity-gate.${projectId}.v1`) || "null") as { checks?: boolean[]; savedAt?: string } | null;
      setGateChecks(saved?.checks?.length === 3 ? saved.checks : [false, false, false]);
      setGateSavedAt(saved?.savedAt || "");
    } catch { setGateChecks([false, false, false]); setGateSavedAt(""); }
    setReady(true);
  }, [projectId]);
  useEffect(() => { if (ready) writeEvidenceClaims(projectId, claims); }, [claims, projectId, ready]);

  const counts = useMemo(() => ({
    supported: claims.filter((item) => item.status === "supported").length,
    partial: claims.filter((item) => item.status === "partial").length,
    unsupported: claims.filter((item) => item.status === "unsupported").length,
  }), [claims]);

  const coverage = useMemo(() => {
    const linked = claims.filter((item) => item.fileName.trim() && item.pageNumber !== null);
    const bySource = new Map<string, number>();
    for (const item of linked) bySource.set(item.fileName, (bySource.get(item.fileName) || 0) + 1);
    const sources = [...bySource.entries()].sort((a, b) => b[1] - a[1]);
    const tokens = (value: string) => new Set(value.toLocaleLowerCase("id-ID").match(/[\p{L}\p{N}]{3,}/gu) || []);
    const overlaps: { first: string; second: string; similarity: number }[] = [];
    for (let i = 0; i < claims.length; i++) for (let j = i + 1; j < claims.length; j++) {
      const a = tokens(claims[i].claim), b = tokens(claims[j].claim);
      if (a.size < 3 || b.size < 3) continue;
      const intersection = [...a].filter((token) => b.has(token)).length;
      const similarity = intersection / (a.size + b.size - intersection);
      if (similarity >= 0.6) overlaps.push({ first: claims[i].claim, second: claims[j].claim, similarity });
    }
    const sections = new Set(claims.map((item) => item.section.trim()).filter(Boolean));
    return {
      linked: linked.length,
      unlinked: claims.length - linked.length,
      ratio: claims.length ? Math.round((linked.length / claims.length) * 100) : 0,
      sources,
      topSourceShare: linked.length && sources.length ? Math.round((sources[0][1] / linked.length) * 100) : 0,
      overlaps: overlaps.slice(0, 5),
      sectionCount: sections.size,
    };
  }, [claims]);

  const gateBlockers = useMemo(() => {
    const items: string[] = [];
    if (!claims.length) items.push("Belum ada klaim yang dicatat dalam Evidence Matrix.");
    if (coverage.unlinked) items.push(`${coverage.unlinked} klaim belum ditautkan ke halaman PDF.`);
    if (counts.unsupported) items.push(`${counts.unsupported} klaim masih berstatus belum didukung menurut penulis.`);
    return items;
  }, [claims.length, coverage.unlinked, counts.unsupported]);
  const gateWarnings = useMemo(() => {
    const items: string[] = [];
    if (counts.partial) items.push(`${counts.partial} klaim masih berstatus bukti parsial.`);
    if (coverage.topSourceShare >= 60) items.push(`Konsentrasi sumber teratas mencapai ${coverage.topSourceShare}%.`);
    if (coverage.overlaps.length) items.push(`${coverage.overlaps.length} pasangan klaim memiliki kemiripan leksikal tinggi.`);
    return items;
  }, [counts.partial, coverage.topSourceShare, coverage.overlaps.length]);
  const gateReady = Boolean(gateSavedAt) && gateChecks.every(Boolean) && gateBlockers.length === 0 && gateWarnings.length === 0;
  const gateStatus = gateReady ? "Siap Ditinjau" : gateBlockers.length || !gateChecks.every(Boolean) || !gateSavedAt ? "Belum Siap" : "Perlu Revisi";
  const gateFingerprint = `${claims.map((item) => `${item.id}:${item.status}:${item.fileName}:${item.pageNumber}:${item.claim}:${item.section}:${item.evidenceNote}`).join("|")}`;

  useEffect(() => {
    if (!gateSavedAt) return;
    try {
      const saved = JSON.parse(localStorage.getItem(`cumlaude.integrity-gate.${projectId}.v1`) || "null") as { fingerprint?: string } | null;
      if (!saved || saved.fingerprint !== gateFingerprint) {
        localStorage.removeItem(`cumlaude.integrity-gate.${projectId}.v1`);
        setGateSavedAt("");
        setGateChecks([false, false, false]);
      }
    } catch {
      localStorage.removeItem(`cumlaude.integrity-gate.${projectId}.v1`);
      setGateSavedAt("");
      setGateChecks([false, false, false]);
    }
  }, [gateFingerprint, gateSavedAt, projectId]);

  function toggleGateCheck(index: number, checked: boolean) {
    setGateChecks((current) => current.map((value, i) => i === index ? checked : value));
    setGateSavedAt("");
  }

  function resetGateChecks() {
    setGateChecks([false, false, false]);
    setGateSavedAt("");
    localStorage.removeItem(`cumlaude.integrity-gate.${projectId}.v1`);
  }

  function confirmIntegrityGate() {
    if (!gateChecks.every(Boolean) || gateBlockers.length || gateWarnings.length) return;
    const savedAt = new Date().toISOString();
    localStorage.setItem(`cumlaude.integrity-gate.${projectId}.v1`, JSON.stringify({ checks: gateChecks, savedAt, fingerprint: gateFingerprint }));
    setGateSavedAt(savedAt);
  }

  function generateReadinessReport() {
    const now = new Date();
    const dateLabel = now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    const lines = [
      "# Research Readiness Report",
      "",
      `Tanggal dibuat: ${dateLabel}`,
      `Project ID: ${projectId}`,
      "",
      "> Laporan ini merangkum pencatatan Evidence Matrix. Ini bukan sertifikasi kelayakan, penilaian mutu ilmiah, atau validasi kebenaran penelitian.",
      "",
      "## 1. Ringkasan keterlacakan",
      `- Klaim tercatat: ${claims.length}`,
      `- Klaim tertaut ke halaman PDF: ${coverage.linked}`,
      `- Klaim belum tertaut: ${coverage.unlinked}`,
      `- Rasio keterlacakan pencatatan: ${coverage.ratio}%`,
      `- Status menurut penulis: ${counts.supported} didukung; ${counts.partial} parsial; ${counts.unsupported} belum didukung`,
      `- Dokumen PDF berbeda yang ditautkan: ${coverage.sources.length}`,
      "",
      "## 2. Klaim yang perlu ditindaklanjuti",
      ...(claims.filter((item) => item.status !== "supported" || !item.fileName || item.pageNumber === null).length
        ? claims.filter((item) => item.status !== "supported" || !item.fileName || item.pageNumber === null).map((item, index) => `${index + 1}. **${item.claim}**
   - Bagian: ${item.section || "Belum ditentukan"}
   - Status penulis: ${statusLabel[item.status]}
   - Rujukan: ${item.fileName ? `${item.fileName}, PDF hlm. ${item.pageNumber}` : "Belum ditautkan"}
   - Catatan: ${item.evidenceNote || "Belum ada catatan"}`)
        : ["Tidak ada klaim berstatus parsial/belum didukung atau tanpa tautan pada matriks saat laporan dibuat."]),
      "",
      "## 3. Distribusi sumber",
      ...(coverage.sources.length ? coverage.sources.map(([name, count]) => `- ${name}: ${count} klaim (${coverage.linked ? Math.round(count / coverage.linked * 100) : 0}% dari klaim tertaut)`) : ["Belum ada sumber PDF yang ditautkan."]),
      coverage.topSourceShare >= 60 ? `- **Sinyal konsentrasi:** sumber teratas mencakup ${coverage.topSourceShare}% klaim tertaut. Periksa kecukupan dan keragaman sumber.` : "- Tidak ada sumber tunggal yang mencapai ambang peringatan konsentrasi 60%.",
      "",
      "## 4. Kemiripan klaim yang perlu diperiksa",
      ...(coverage.overlaps.length ? coverage.overlaps.map((pair, index) => `${index + 1}. ${pair.first}
   - Berpotensi mirip dengan: ${pair.second}
   - Kemiripan leksikal: ${Math.round(pair.similarity * 100)}%`) : ["Tidak ada pasangan klaim yang melewati ambang kemiripan leksikal 60%. Ini tidak membuktikan bahwa seluruh klaim berbeda secara makna."]),
      "",
      "## 5. Rekomendasi tindak lanjut",
      ...(claims.length === 0 ? ["- Masukkan klaim utama dari naskah ke Evidence Matrix sebelum menggunakan laporan kesiapan."] : []),
      ...(coverage.unlinked ? [`- Tautkan ${coverage.unlinked} klaim yang belum memiliki rujukan halaman PDF dan catat bagian teks yang relevan.`] : []),
      ...(counts.unsupported ? [`- Telusuri bukti primer untuk ${counts.unsupported} klaim yang penulis tandai belum didukung.`] : []),
      ...(counts.partial ? [`- Periksa batasan dan kecukupan bukti pada ${counts.partial} klaim berstatus parsial.`] : []),
      ...(coverage.topSourceShare >= 60 ? ["- Tambahkan atau tinjau sumber independen yang relevan; jangan menambah referensi hanya demi kuantitas."] : []),
      ...(coverage.overlaps.length ? ["- Tinjau pasangan klaim yang mirip: gabungkan, bedakan ruang lingkup, atau jelaskan fungsi masing-masing."] : []),
      "- Buka setiap halaman PDF asli dan pastikan konteks kutipan benar-benar mendukung klaim, bukan sekadar memuat kata yang sama.",
      "- Periksa kelengkapan metadata bibliografi dan konsistensi sitasi sebelum finalisasi.",
      "",
      "## 6. Batas interpretasi",
      "- Cakupan hanya menghitung klaim yang secara manual dicatat dalam Evidence Matrix, bukan seluruh klaim dalam manuskrip.",
      "- Status didukung/parsial/belum didukung merupakan catatan penulis, bukan hasil verifikasi otomatis.",
      "- Retrieval PDF menggunakan pencocokan leksikal. Halaman yang tidak ditemukan bukan bukti bahwa klaim salah.",
      "- Kemiripan klaim dihitung dari kemiripan kata (Jaccard), bukan pemahaman semantik.",
      "- Konsentrasi sumber adalah sinyal untuk pemeriksaan, bukan bukti bahwa sumber tidak kredibel.",
      "- Laporan ini tidak memeriksa plagiarisme, validitas metode, kecukupan sampel, etika penelitian, atau kebenaran data empiris.",
      "",
      "---",
      "Dihasilkan oleh Cumlaude · Evidence Intelligence"
    ];
    setReadinessReport(lines.join("\n"));
  }

  function downloadReadinessReport() {
    if (!readinessReport) return;
    const blob = new Blob([readinessReport], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `cumlaude-research-readiness-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function addClaim(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!claim.trim()) return;
    const hit = hits.find((item) => item.recordId + ":" + item.pageNumber === selectedHit);
    const now = new Date().toISOString();
    setClaims((current) => [{
      id: crypto.randomUUID(), claim: claim.trim(), section: section.trim(), status,
      sourceId: hit?.sourceId || "", fileName: hit?.fileName || "", pageNumber: hit?.pageNumber ?? null,
      evidenceNote: note.trim(), createdAt: now, updatedAt: now,
    }, ...current]);
    setClaim(""); setSection(""); setStatus("unsupported"); setSelectedHit(""); setNote("");
  }

  function updateStatus(id: string, nextStatus: EvidenceClaimStatus) {
    setClaims((current) => current.map((item) => item.id === id ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() } : item));
  }

  async function auditClaims() {
    if (!claims.length || auditLoading) return;
    setAuditLoading(true); setAuditError(""); setAuditReport("");
    try {
      const pageResults = await Promise.all(claims.slice(0, 20).map(async (item) => {
        const hitsForClaim = await searchPdfEvidence(projectId, item.claim, 5);
        const linked = item.fileName && item.pageNumber !== null
          ? hitsForClaim.filter((hit) => hit.fileName === item.fileName && hit.pageNumber === item.pageNumber)
          : hitsForClaim;
        return linked.length ? linked : hitsForClaim.slice(0, 2);
      }));
      const evidence = [...new Map(pageResults.flat().map((hit) => [hit.fileName + ":" + hit.pageNumber, hit])).values()].slice(0, 24);
      setAuditEvidenceCount(evidence.length);
      const claimContext = claims.slice(0, 20).map((item, index) => [
        `Klaim ${index + 1}: ${item.claim}`,
        `Bagian naskah: ${item.section || "Tidak ditentukan"}`,
        `Status menurut penulis: ${statusLabel[item.status]}`,
        `Rujukan tercatat: ${item.fileName ? item.fileName + " | PDF hlm. " + item.pageNumber : "Belum ditautkan"}`,
        `Catatan penulis: ${item.evidenceNote || "Tidak ada"}`,
      ].join("\n")).join("\n\n");
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "Claim Audit",
          instruction: "Audit setiap klaim secara terpisah. Keluarkan laporan dengan struktur: Ringkasan audit; tabel/daftar per klaim berisi status analisis (didukung/parsial/tidak ditemukan/bertentangan), alasan, bukti spesifik, rujukan [nama file, hlm. X], dan tindakan revisi/verifikasi. Bedakan status yang dicatat penulis dari hasil analisis. Jika bukti tidak cukup, jangan menebak. Jangan ubah status matriks secara otomatis.",
          document: { title: "Evidence Matrix Claim Audit", content: claimContext },
          evidenceContext: formatEvidenceContext(evidence, 16000),
        }),
      });
      const data = await response.json() as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Audit klaim gagal dijalankan.");
      setAuditReport(data.answer || "AI tidak menghasilkan laporan audit.");
    } catch (error) {
      setAuditError(error instanceof Error ? error.message : "Audit klaim gagal dijalankan.");
    } finally { setAuditLoading(false); }
  }

  return <section className="mt-7 rounded-2xl border border-[#DCE7F0] bg-white p-5 md:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">Evidence Intelligence · M4.5</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Evidence Matrix · Claim Traceability</h2><p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500">Petakan klaim naskah ke sumber dan halaman PDF. Status bukti ditetapkan penulis, bukan diputuskan otomatis oleh AI.</p></div>
      <div className="flex flex-wrap gap-1.5 text-[9px] font-semibold"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">{counts.supported} didukung</span><span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">{counts.partial} parsial</span><span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">{counts.unsupported} belum didukung</span></div>
    </div>
    <div className="mt-5 grid gap-3 md:grid-cols-3">
      <div className="rounded-xl border border-[#E5EAF0] bg-[#FAFBFD] p-3">
        <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Keterlacakan bukti</p>
        <div className="mt-1 flex items-end justify-between"><strong className="text-2xl text-[#172B3F]">{coverage.ratio}%</strong><span className="text-[9px] text-slate-400">klaim tertaut</span></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-[#1162AC]" style={{ width: `${coverage.ratio}%` }}/></div>
        <p className="mt-2 text-[9px] text-slate-500">{coverage.linked} tertaut · {coverage.unlinked} belum tertaut · {claims.length} klaim dicatat</p>
      </div>
      <div className="rounded-xl border border-[#E5EAF0] bg-[#FAFBFD] p-3">
        <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Distribusi status penulis</p>
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-slate-200"><div className="bg-emerald-500" style={{ width: `${claims.length ? counts.supported / claims.length * 100 : 0}%` }}/><div className="bg-amber-400" style={{ width: `${claims.length ? counts.partial / claims.length * 100 : 0}%` }}/><div className="bg-rose-400" style={{ width: `${claims.length ? counts.unsupported / claims.length * 100 : 0}%` }}/></div>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-slate-500"><span>{counts.supported} didukung</span><span>{counts.partial} parsial</span><span>{counts.unsupported} belum didukung</span></div>
      </div>
      <div className="rounded-xl border border-[#E5EAF0] bg-[#FAFBFD] p-3">
        <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Sebaran sumber</p>
        <strong className="mt-1 block text-2xl text-[#172B3F]">{coverage.sources.length}</strong>
        <p className="mt-1 text-[9px] leading-4 text-slate-500">Dokumen PDF berbeda ditautkan ke klaim. {coverage.sources.length ? `Sumber teratas menopang ${coverage.topSourceShare}% klaim tertaut.` : "Belum ada sumber yang ditautkan."}</p>
      </div>
    </div>
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      <div className="rounded-xl border border-[#E5EAF0] p-3">
        <p className="text-[10px] font-semibold text-slate-700">Konsentrasi sumber</p>
        {coverage.sources.length ? <div className="mt-2 space-y-2">{coverage.sources.slice(0, 4).map(([name, count]) => <div key={name}><div className="flex justify-between gap-2 text-[9px] text-slate-500"><span className="min-w-0 truncate">{name}</span><span>{count} klaim</span></div><div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#819DBB]" style={{ width: `${coverage.linked ? count / coverage.linked * 100 : 0}%` }}/></div></div>)}</div> : <p className="mt-2 text-[9px] text-slate-400">Tautkan klaim ke halaman PDF untuk melihat konsentrasi sumber.</p>}
        {coverage.topSourceShare >= 60 && <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[9px] leading-4 text-amber-800">Perhatian: satu dokumen menjadi rujukan bagi sebagian besar klaim tertaut. Periksa kecukupan dan keragaman literatur.</p>}
      </div>
      <div className="rounded-xl border border-[#E5EAF0] p-3">
        <p className="text-[10px] font-semibold text-slate-700">Pemeriksaan pola klaim</p>
        {coverage.overlaps.length ? <div className="mt-2 space-y-2">{coverage.overlaps.map((pair, index) => <div key={index} className="rounded-lg bg-amber-50 px-2.5 py-2 text-[9px] leading-4 text-amber-900"><p>{pair.first}</p><p className="mt-1 border-t border-amber-200 pt-1">{pair.second}</p><span className="mt-1 block text-amber-700">Kemiripan leksikal {Math.round(pair.similarity * 100)}% · periksa kemungkinan pengulangan</span></div>)}</div> : <p className="mt-2 text-[9px] leading-4 text-slate-400">Belum ditemukan pasangan klaim dengan kemiripan kata yang tinggi. Pemeriksaan ini hanya mendeteksi kemiripan leksikal, bukan kesamaan makna.</p>}
      </div>
    </div>
    <p className="mt-3 rounded-lg bg-[#F3F6F9] px-3 py-2 text-[9px] leading-4 text-slate-500">Dashboard ini mengukur kelengkapan pencatatan klaim, bukan mutu atau kebenaran penelitian. Cakupan hanya berlaku pada klaim yang dimasukkan ke matriks. Konsentrasi sumber dan kemiripan klaim adalah sinyal untuk ditinjau, bukan vonis.</p>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE7F0] bg-[#F7FAFC] p-3">
      <div className="flex items-start gap-2"><ClipboardCheck size={16} className="mt-0.5 text-[#1162AC]"/><div><p className="text-[10px] font-semibold text-slate-700">Research Readiness Report · M4.4</p><p className="mt-0.5 text-[9px] leading-4 text-slate-500">Susun ringkasan kesiapan berdasarkan klaim, tautan PDF, distribusi sumber, dan sinyal pemeriksaan.</p></div></div>
      <button type="button" onClick={generateReadinessReport} disabled={!claims.length} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">Buat laporan kesiapan</button>
    </div>
    {readinessReport && <div className="mt-3 rounded-xl border border-[#DCE4EC] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-bold text-slate-700">Pratinjau laporan</p><button type="button" onClick={downloadReadinessReport} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EC] px-3 py-2 text-[9px] font-semibold text-[#1162AC]"><FileDown size={12}/>Unduh Markdown</button></div><pre className="mt-3 max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#FAFBFD] p-3 text-[9px] leading-5 text-slate-600">{readinessReport}</pre><p className="mt-2 text-[9px] leading-4 text-slate-400">Laporan merupakan snapshot saat tombol ditekan. Buat ulang setelah memperbarui matriks agar isinya mengikuti data terbaru.</p></div>}
    <div className="mt-4 rounded-xl border border-[#DCE4EC] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2"><ShieldCheck size={17} className="mt-0.5 text-[#1162AC]"/><div><p className="text-[10px] font-bold text-slate-800">Research Integrity Gate · M4.5</p><p className="mt-0.5 text-[9px] leading-4 text-slate-500">Gerbang pemeriksaan internal sebelum naskah masuk tahap finalisasi. Bukan sertifikasi integritas atau validasi ilmiah.</p></div></div>
        <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${gateStatus === "Siap Ditinjau" ? "bg-emerald-50 text-emerald-700" : gateStatus === "Perlu Revisi" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>{gateStatus}</span>
      </div>
      {(gateBlockers.length > 0 || gateWarnings.length > 0) && <div className="mt-3 space-y-2">{gateBlockers.map((item, i) => <p key={`b${i}`} className="flex gap-2 rounded-lg bg-rose-50 px-3 py-2 text-[9px] leading-4 text-rose-700"><ShieldAlert size={12} className="mt-0.5 shrink-0"/>{item}</p>)}{gateWarnings.map((item, i) => <p key={`w${i}`} className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[9px] leading-4 text-amber-800"><CircleAlert size={12} className="mt-0.5 shrink-0"/>{item}</p>)}</div>}
      <div className="mt-4"><p className="text-[10px] font-semibold text-slate-700">Konfirmasi peneliti</p><p className="mt-0.5 text-[9px] text-slate-400">Centang setelah pemeriksaan dilakukan secara manual.</p>
        <div className="mt-2 space-y-2">
          {["Saya telah membuka dan memeriksa konteks setiap halaman PDF yang ditautkan ke klaim.","Saya telah memeriksa metadata bibliografi dan kecocokan sitasi dengan sumber asli.","Saya telah meninjau seluruh klaim utama dalam naskah dan memasukkan klaim yang perlu dilacak ke matriks."] .map((label, index) => <label key={index} className="flex cursor-pointer items-start gap-2 rounded-lg bg-[#FAFBFD] p-2.5 text-[9px] leading-4 text-slate-600"><input type="checkbox" checked={gateChecks[index]} onChange={(e)=>toggleGateCheck(index,e.target.checked)} className="mt-0.5 accent-[#1162AC]"/><span>{label}</span></label>)}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-[9px] text-slate-400">{gateSavedAt ? `Konfirmasi tersimpan ${new Date(gateSavedAt).toLocaleString("id-ID")}` : "Konfirmasi belum disimpan."}</p><div className="flex gap-2"><button type="button" onClick={resetGateChecks} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-[9px] font-semibold text-slate-600"><RotateCcw size={11}/>Reset</button><button type="button" onClick={confirmIntegrityGate} disabled={!gateChecks.every(Boolean) || gateBlockers.length > 0 || gateWarnings.length > 0} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[9px] font-semibold text-white disabled:opacity-40">Konfirmasi pemeriksaan</button></div></div>
      {gateReady && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[9px] leading-4 text-emerald-800">Pemeriksaan internal selesai. Naskah berstatus Siap Ditinjau, bukan otomatis siap diterbitkan atau terbukti benar.</p>}
    </div>
    <form onSubmit={addClaim} className="mt-4 grid gap-2 rounded-xl border border-[#E5EAF0] bg-[#FAFBFD] p-3">
      <label className="text-[10px] font-semibold text-slate-600">Klaim atau pernyataan yang perlu ditopang bukti<textarea value={claim} onChange={(e)=>setClaim(e.target.value)} required rows={2} placeholder="Tuliskan satu klaim yang akan digunakan dalam naskah..." className="mt-1.5 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[11px] leading-5 outline-none focus:border-[#1162AC]"/></label>
      <div className="grid gap-2 sm:grid-cols-2"><label className="text-[10px] font-semibold text-slate-600">Bagian naskah<input value={section} onChange={(e)=>setSection(e.target.value)} placeholder="Contoh: BAB II · Tinjauan Pustaka" className="mt-1.5 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[11px] outline-none focus:border-[#1162AC]"/></label><label className="text-[10px] font-semibold text-slate-600">Status bukti<select value={status} onChange={(e)=>setStatus(e.target.value as EvidenceClaimStatus)} className="mt-1.5 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[11px]"><option value="unsupported">Belum didukung</option><option value="partial">Bukti parsial</option><option value="supported">Didukung</option></select></label></div>
      <label className="text-[10px] font-semibold text-slate-600">Tautkan halaman dari hasil Evidence Index<select value={selectedHit} onChange={(e)=>setSelectedHit(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[11px]"><option value="">Belum ada halaman dipilih</option>{hits.map((hit)=><option key={hit.recordId+":"+hit.pageNumber} value={hit.recordId+":"+hit.pageNumber}>{hit.fileName} · PDF hlm. {hit.pageNumber}</option>)}</select></label>
      <label className="text-[10px] font-semibold text-slate-600">Catatan relevansi bukti<textarea value={note} onChange={(e)=>setNote(e.target.value)} rows={2} placeholder="Bagian mana dari halaman ini yang mendukung atau membatasi klaim?" className="mt-1.5 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[11px] outline-none focus:border-[#1162AC]"/></label>
      <div className="flex justify-end"><button type="submit" disabled={!claim.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1162AC] px-3.5 py-2.5 text-[10px] font-semibold text-white disabled:opacity-50"><Plus size={13}/>Catat klaim</button></div>
    </form>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-semibold text-slate-700">Audit klaim berbantuan AI</p><p className="mt-0.5 text-[9px] text-slate-400">Mencocokkan klaim dengan halaman PDF yang tersedia. Hasil perlu ditinjau penulis.</p></div><button type="button" onClick={auditClaims} disabled={!claims.length || auditLoading} className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B55A2] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">{auditLoading ? <LoaderCircle size={12} className="animate-spin"/> : <ScanSearch size={12}/>} {auditLoading ? "Mengaudit klaim..." : "Jalankan Claim Audit"}</button></div>
    {auditError&&<p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[10px] text-rose-700">{auditError}</p>}
    {auditReport&&<div className="mt-3 rounded-xl border border-[#DAD8EE] bg-[#FAFAFE] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-bold uppercase tracking-wide text-[#5B55A2]">Laporan Claim Audit</p><span className="text-[9px] text-slate-400">{auditEvidenceCount} halaman PDF diperiksa · {new Date().toLocaleString("id-ID")}</span></div><div className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-700">{auditReport}</div><p className="mt-3 border-t border-[#E6E4F3] pt-2 text-[9px] leading-4 text-slate-400">Laporan AI adalah analisis awal atas cuplikan yang ditemukan, bukan validasi ilmiah. Periksa sumber asli. Status matriks tidak berubah otomatis.</p></div>}
    <div className="mt-4 space-y-2">{claims.length === 0 ? <p className="rounded-xl border border-dashed border-[#DCE4EC] px-4 py-6 text-center text-[10px] text-slate-400">Belum ada klaim yang dipetakan. Mulai dari klaim utama dalam naskah.</p> : claims.map((item) => <article key={item.id} className="rounded-xl border border-[#E5EAF0] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="text-[11px] font-medium leading-5 text-slate-800">{item.claim}</p>{item.section&&<p className="mt-1 text-[9px] text-slate-400">{item.section}</p>}</div><button type="button" onClick={()=>setClaims((current)=>current.filter((entry)=>entry.id!==item.id))} aria-label="Hapus klaim" className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={13}/></button></div>
      <div className="mt-2 flex flex-wrap items-center gap-2"><span className={`rounded-full border px-2 py-1 text-[9px] font-semibold ${statusStyle[item.status]}`}>{item.status === "supported" ? <Check size={10} className="mr-1 inline"/> : <CircleAlert size={10} className="mr-1 inline"/>}{statusLabel[item.status]}</span><select aria-label="Ubah status bukti" value={item.status} onChange={(e)=>updateStatus(item.id,e.target.value as EvidenceClaimStatus)} className="rounded-md border border-slate-200 px-2 py-1 text-[9px] text-slate-600"><option value="unsupported">Belum didukung</option><option value="partial">Bukti parsial</option><option value="supported">Didukung</option></select>{item.fileName&&<span className="text-[9px] text-[#47749B]">{item.fileName} · PDF hlm. {item.pageNumber}</span>}</div>
      {item.evidenceNote&&<p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-500">Catatan: {item.evidenceNote}</p>}
      {!item.fileName&&<p className="mt-2 text-[9px] text-rose-600">Belum ditautkan ke halaman PDF.</p>}
    </article>)}</div>
    <p className="mt-3 text-[9px] leading-4 text-slate-400">Matriks tersimpan pada browser ini. Satu klaim dapat membutuhkan beberapa sumber; untuk saat ini setiap catatan mengikat satu halaman PDF. Periksa isi halaman asli sebelum menetapkan status “Didukung”.</p>
  </section>;
}
