"use client";

import { useEffect, useMemo, useState } from "react";
import { ClipboardList, FileSearch, ListChecks, Plus, RefreshCw, CheckCircle2 } from "lucide-react";
import type { AcademicProject, ProjectDocument } from "@/lib/projects";
import type { LiteratureSource, ResearchBrief } from "@/lib/research-context";
import { readEvidenceClaims } from "@/lib/evidence-matrix";
import { searchPdfEvidence, formatEvidenceContext } from "@/lib/pdf-library";
import { readManuscriptAudits, writeManuscriptAudits, readRevisionTasks, writeRevisionTasks, type AuditDimension, type AuditFinding, type AuditSeverity, type ManuscriptAudit, type RevisionTask, type RevisionTaskStatus } from "@/lib/manuscript-audit";

const dimensions: { id: AuditDimension; title: string; description: string }[] = [
  { id: "question", title: "Research Question Quality", description: "Kejelasan masalah, fokus, batasan, dan keterjawaban pertanyaan penelitian." },
  { id: "literature", title: "Literature Review & Theoretical Framework", description: "Relevansi literatur, sintesis, posisi riset, konsep, dan kerangka teoretis." },
  { id: "design", title: "Research Design & Methodology", description: "Kesesuaian desain, metode, prosedur, operasionalisasi, dan justifikasi." },
  { id: "sampling", title: "Sampling & Data Collection", description: "Populasi/unit analisis, pemilihan sampel/informan, instrumen, dan prosedur pengumpulan." },
  { id: "analysis", title: "Data Analysis", description: "Kecocokan teknik analisis, transparansi proses, keterlacakan, dan kecukupan data." },
  { id: "findings", title: "Findings & Implications", description: "Kesesuaian temuan dengan data/pertanyaan, pembahasan, kontribusi, dan implikasi." },
];
const severityLabel: Record<AuditSeverity,string> = { critical:"Kritis", major:"Mayor", minor:"Minor", observation:"Observasi" };
const statusLabel: Record<RevisionTaskStatus,string> = { open:"Open", in_progress:"In Progress", resolved:"Resolved", needs_review:"Needs Review" };
const statusStyle: Record<RevisionTaskStatus,string> = { open:"bg-slate-100 text-slate-700", in_progress:"bg-blue-50 text-blue-700", resolved:"bg-emerald-50 text-emerald-700", needs_review:"bg-amber-50 text-amber-800" };

export function ManuscriptAuditWorkspace({ projectId, project, documents, brief, sources }: {
  projectId: string; project: AcademicProject; documents: ProjectDocument[]; brief: ResearchBrief; sources: LiteratureSource[];
}) {
  const [audits,setAudits] = useState<ManuscriptAudit[]>([]);
  const [tasks,setTasks] = useState<RevisionTask[]>([]);
  const [selectedDoc,setSelectedDoc] = useState("all");
  const [running,setRunning] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [activeAudit,setActiveAudit] = useState("");
  const [newTask,setNewTask] = useState<{finding:AuditFinding;auditId:string;documentId:string}|null>(null);
  const [taskTitle,setTaskTitle] = useState("");
  const [taskDescription,setTaskDescription] = useState("");
  const [taskDocument,setTaskDocument] = useState("");
  const [ready,setReady] = useState(false);

  useEffect(() => { setAudits(readManuscriptAudits(projectId)); setTasks(readRevisionTasks(projectId)); setReady(true); },[projectId]);
  useEffect(() => { if(ready) writeManuscriptAudits(projectId,audits); },[audits,projectId,ready]);
  useEffect(() => { if(ready) writeRevisionTasks(projectId,tasks); },[tasks,projectId,ready]);
  const currentAudit = audits.find(item=>item.id===activeAudit) || audits[0];
  const taskCounts = useMemo(()=>({open:tasks.filter(t=>t.status==="open").length,progress:tasks.filter(t=>t.status==="in_progress").length,resolved:tasks.filter(t=>t.status==="resolved").length,review:tasks.filter(t=>t.status==="needs_review").length}),[tasks]);

  async function runAudit() {
    if(running) return;
    setRunning(true); setError(""); setNotice("");
    try {
      const selected = documents.filter(doc=>selectedDoc==="all" || doc.id===selectedDoc);
      const manuscript = selected.map(doc=>{
        let content="";
        try { content=localStorage.getItem(`cumlaude.document.${projectId}.${doc.id}`) || ""; } catch {}
        return `## ${doc.title}\n${content.replace(/<[^>]+>/g," ").slice(0,6500)}`;
      }).filter(item=>item.trim().length>3).join("\n\n").slice(0,18000);
      if(!manuscript.trim()) throw new Error("Belum ada isi naskah pada bagian yang dipilih. Isi dokumen disimpan di browser ini.");
      const claims=readEvidenceClaims(projectId);
      const evidencePages=await Promise.all(claims.slice(0,12).map(claim=>searchPdfEvidence(projectId,claim.claim,2)));
      const uniqueEvidence=[...new Map(evidencePages.flat().map(hit=>[hit.fileName+":"+hit.pageNumber,hit])).values()].slice(0,16);
      const claimContext=claims.slice(0,20).map((claim,index)=>[
        `Claim ${index+1}: ${claim.claim}`,
        `Bagian: ${claim.section||"Tidak ditentukan"}`,
        `Status menurut penulis: ${claim.status}`,
        `Tautan: ${claim.fileName?claim.fileName+" | PDF hlm. "+claim.pageNumber:"Belum ditautkan"}`,
        `Catatan bukti: ${claim.evidenceNote||"Tidak ada"}`
      ].join("\\n")).join("\\n\\n");
      const response=await fetch("/api/copilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        mode:"Manuscript Audit",
        project:{title:project.title,type:project.type,field:project.field,institution:project.institution,researchQuestion:project.researchQuestion,academicLevel:project.academicLevel,guidelineRaw:project.guidelineRaw,structureSource:project.structureSource},
        researchBrief:brief,
        literatureSources:sources.slice(0,20),
        document:{title:selectedDoc==="all"?"Seluruh naskah":selected.find(d=>d.id===selectedDoc)?.title,content:manuscript},
        instruction:"Lakukan diagnosis enam dimensi secara proporsional terhadap jenis proyek dan jenjang. Jika bagian yang diperlukan belum tersedia, tandai sebagai belum dapat dinilai, bukan otomatis salah. Jangan menciptakan data, referensi, kutipan, atau persyaratan institusi."
      })});
      const data=await response.json() as {answer?:string;error?:string};
      if(!response.ok) throw new Error(data.error||"Audit naskah gagal.");
      const raw=data.answer||"";
      let parsed:{summary?:string;findings?:Array<Partial<AuditFinding>>};
      try { const clean=raw.replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,""); parsed=JSON.parse(clean); }
      catch { parsed={summary:"Respons AI tidak mengikuti format terstruktur. Laporan mentah tetap disimpan untuk ditinjau.",findings:[]}; }
      const findings:AuditFinding[]=(Array.isArray(parsed.findings)?parsed.findings:[]).map((item)=>({
        id:crypto.randomUUID(),dimension:dimensions.some(d=>d.id===item.dimension)?item.dimension as AuditDimension:"question",
        criterion:String(item.criterion||"Kriteria belum ditentukan").slice(0,240),
        severity:(["critical","major","minor","observation"].includes(String(item.severity))?item.severity:"observation") as AuditSeverity,
        evidence:String(item.evidence||"Tidak ada kutipan spesifik yang disediakan").slice(0,1200),
        rationale:String(item.rationale||"").slice(0,1800),
        recommendation:String(item.recommendation||"").slice(0,1800),
        documentTitle:String(item.documentTitle||"").slice(0,240)
      }));
      const audit:ManuscriptAudit={id:crypto.randomUUID(),projectId,createdAt:new Date().toISOString(),scope:selectedDoc==="all"?"Seluruh naskah":selected.find(d=>d.id===selectedDoc)?.title||"Bagian terpilih",summary:String(parsed.summary||"Audit selesai. Periksa temuan dan batas interpretasinya."),findings,rawReport:raw};
      setAudits(current=>[audit,...current]); setActiveAudit(audit.id);
      setNotice(`Audit tersimpan. ${findings.length} temuan terstruktur dapat ditinjau dan diteruskan ke daftar revisi.`);
    } catch(e) { setError(e instanceof Error?e.message:"Audit tidak dapat dijalankan."); }
    finally { setRunning(false); }
  }

  function beginTask(audit:ManuscriptAudit,finding:AuditFinding) {
    setNewTask({finding,auditId:audit.id,documentId:documents.find(d=>d.title===finding.documentTitle)?.id||selectedDoc!=="all"?selectedDoc:""});
    setTaskTitle(finding.criterion); setTaskDescription(finding.rationale); setTaskDocument(documents.find(d=>d.title===finding.documentTitle)?.id||"");
  }
  function saveTask() {
    if(!newTask||!taskTitle.trim()) return;
    const now=new Date().toISOString();
    const task:RevisionTask={id:crypto.randomUUID(),auditId:newTask.auditId,findingId:newTask.finding.id,dimension:newTask.finding.dimension,title:taskTitle.trim(),description:taskDescription.trim(),recommendation:newTask.finding.recommendation,documentId:taskDocument,status:"open",createdAt:now,updatedAt:now};
    setTasks(current=>[task,...current]); setNewTask(null); setNotice("Temuan ditambahkan ke Revision Queue.");
  }
  function updateTask(id:string,patch:Partial<RevisionTask>) { setTasks(current=>current.map(t=>t.id===id?{...t,...patch,updatedAt:new Date().toISOString()}:t)); }
  function linkCheckpoint(task:RevisionTask,revisionId:string) {
    try {
      const raw=localStorage.getItem(`cumlaude.revisions.${projectId}.${task.documentId}`);
      const revisions=raw?JSON.parse(raw) as Array<{id:string;version:number;summary:string;createdAt:string;wordCount:number}>:[];
      const item=revisions.find(r=>r.id===revisionId);
      if(!item) { setNotice("Checkpoint tidak ditemukan pada riwayat dokumen ini."); return; }
      updateTask(task.id,{linkedRevision:{id:item.id,version:item.version,summary:item.summary,createdAt:item.createdAt,wordCount:item.wordCount}});
      setNotice(`Checkpoint versi ${item.version} ditautkan.`);
    } catch { setNotice("Riwayat versi tidak dapat dibaca."); }
  }

  return <div className="mt-7 space-y-6">
    <section className="rounded-2xl border border-[#DCE7F0] bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">M6 · Manuscript Audit Engine</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Audit enam dimensi naskah</h2><p className="mt-1 max-w-3xl text-[11px] leading-5 text-slate-500">Diagnosis berbasis isi naskah, Research Brief, dan metadata literatur yang tersedia. AI memberi sinyal pemeriksaan, bukan keputusan akademik.</p></div><FileSearch size={21} className="text-[#1162AC]"/></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{dimensions.map(d=><div key={d.id} className="rounded-xl border border-[#E5EAF0] bg-[#FAFBFD] p-3"><p className="text-[10px] font-semibold text-[#172B3F]">{d.title}</p><p className="mt-1 text-[9px] leading-4 text-slate-500">{d.description}</p></div>)}</div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row"><select value={selectedDoc} onChange={e=>setSelectedDoc(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#DCE4EC] bg-white px-3 py-2.5 text-[10px]"><option value="all">Seluruh bagian naskah</option>{documents.map(doc=><option key={doc.id} value={doc.id}>{doc.title}</option>)}</select><button type="button" disabled={running} onClick={runAudit} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1162AC] px-4 py-2.5 text-[10px] font-semibold text-white disabled:opacity-50">{running?<RefreshCw size={13} className="animate-spin"/>:<ClipboardList size={13}/>} {running?"Mengaudit…":"Jalankan audit M6"}</button></div>
      {error&&<p className="mt-3 rounded-lg bg-rose-50 p-3 text-[10px] text-rose-700">{error}</p>}{notice&&<p className="mt-3 rounded-lg bg-blue-50 p-3 text-[10px] text-blue-800">{notice}</p>}
      <p className="mt-3 text-[9px] leading-4 text-slate-400">Sebelum menjalankan audit, isi naskah terpilih dan konteks proyek akan dikirim ke penyedia model AI melalui server Cumlaude. Jangan kirim data sensitif. Temuan bergantung pada kelengkapan teks dan konteks yang tersedia.</p>
      {audits.length>0&&<div className="mt-5 border-t border-slate-100 pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[11px] font-semibold text-slate-700">Riwayat audit</h3><select value={currentAudit?.id||""} onChange={e=>setActiveAudit(e.target.value)} className="max-w-full rounded-lg border border-slate-200 px-2.5 py-2 text-[10px]">{audits.map(a=><option key={a.id} value={a.id}>{new Date(a.createdAt).toLocaleString("id-ID")} · {a.scope}</option>)}</select></div>
        {currentAudit&&<div className="mt-3 rounded-xl border border-[#DCE7F0] p-4"><p className="text-[10px] font-semibold text-[#172B3F]">{currentAudit.summary}</p><p className="mt-1 text-[9px] text-slate-400">{currentAudit.scope} · {currentAudit.findings.length} temuan · {new Date(currentAudit.createdAt).toLocaleString("id-ID")}</p>
          {currentAudit.findings.length?currentAudit.findings.map(f=><article key={f.id} className="mt-3 rounded-lg border border-slate-200 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[9px] font-semibold text-[#47749B]">{dimensions.find(d=>d.id===f.dimension)?.title}</span><span className={`rounded-full px-2 py-1 text-[8px] font-semibold ${f.severity==="critical"?"bg-rose-50 text-rose-700":f.severity==="major"?"bg-amber-50 text-amber-800":"bg-slate-100 text-slate-600"}`}>{severityLabel[f.severity]}</span></div><h4 className="mt-2 text-[10px] font-semibold text-slate-800">{f.criterion}</h4><p className="mt-1 text-[9px] leading-5 text-slate-600"><b>Bukti:</b> {f.evidence}</p><p className="mt-1 text-[9px] leading-5 text-slate-600"><b>Analisis:</b> {f.rationale}</p><p className="mt-1 text-[9px] leading-5 text-slate-600"><b>Rekomendasi:</b> {f.recommendation}</p><button type="button" onClick={()=>beginTask(currentAudit,f)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#BFD2E2] px-3 py-2 text-[9px] font-semibold text-[#1162AC]"><Plus size={12}/> Jadikan tugas revisi</button></article>):<div className="mt-3 rounded-lg bg-amber-50 p-3 text-[9px] leading-5 text-amber-800">Laporan tidak menghasilkan temuan JSON terstruktur. Laporan mentah tetap tersimpan sebagai catatan audit.</div>}
          {currentAudit.rawReport&&<details className="mt-3"><summary className="cursor-pointer text-[9px] font-semibold text-slate-500">Lihat laporan mentah AI</summary><pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-[9px] leading-5 text-slate-600">{currentAudit.rawReport}</pre></details>}
        </div>}
      </div>}
    </section>

    <section className="rounded-2xl border border-[#DCE7F0] bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">M7 · Revision Intelligence</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Revision Queue & Progress</h2><p className="mt-1 text-[11px] leading-5 text-slate-500">Ubah temuan audit menjadi pekerjaan revisi yang dapat dilacak. Perubahan naskah tetap dilakukan penulis di Writing Studio.</p></div><ListChecks size={21} className="text-[#1162AC]"/></div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"><div className="rounded-xl bg-slate-50 p-3"><p className="text-[9px] text-slate-500">Open</p><p className="mt-1 text-xl font-semibold">{taskCounts.open}</p></div><div className="rounded-xl bg-blue-50 p-3"><p className="text-[9px] text-blue-700">In Progress</p><p className="mt-1 text-xl font-semibold text-blue-800">{taskCounts.progress}</p></div><div className="rounded-xl bg-emerald-50 p-3"><p className="text-[9px] text-emerald-700">Resolved</p><p className="mt-1 text-xl font-semibold text-emerald-800">{taskCounts.resolved}</p></div><div className="rounded-xl bg-amber-50 p-3"><p className="text-[9px] text-amber-700">Needs Review</p><p className="mt-1 text-xl font-semibold text-amber-800">{taskCounts.review}</p></div></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-[#1162AC]" style={{width:`${tasks.length?Math.round(taskCounts.resolved/tasks.length*100):0}%`}}/></div><p className="mt-1 text-right text-[9px] text-slate-400">{tasks.length?Math.round(taskCounts.resolved/tasks.length*100):0}% tugas revisi ditandai selesai · bukan skor kualitas naskah</p>
      {tasks.length?tasks.map(task=><article key={task.id} className="mt-3 rounded-xl border border-slate-200 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[9px] font-semibold text-[#47749B]">{dimensions.find(d=>d.id===task.dimension)?.title}</span><span className={`rounded-full px-2 py-1 text-[8px] font-semibold ${statusStyle[task.status]}`}>{statusLabel[task.status]}</span></div><h3 className="mt-2 text-[10px] font-semibold text-slate-800">{task.title}</h3><p className="mt-1 text-[9px] leading-5 text-slate-600">{task.description}</p><p className="mt-1 text-[9px] leading-5 text-slate-500"><b>Tindakan:</b> {task.recommendation}</p><div className="mt-3 flex flex-wrap gap-2"><select value={task.status} onChange={e=>updateTask(task.id,{status:e.target.value as RevisionTaskStatus})} className="rounded-lg border border-slate-200 px-2 py-2 text-[9px]">{Object.entries(statusLabel).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>{task.documentId&&<a href={`/workspace/projects/${projectId}/documents/${task.documentId}`} className="rounded-lg border border-slate-200 px-3 py-2 text-[9px] font-semibold text-[#1162AC]">Buka Writing Studio</a>}</div>
        {task.documentId&&<CheckpointLink projectId={projectId} task={task} onLink={revisionId=>linkCheckpoint(task,revisionId)}/>}
      </article>):<div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-[10px] text-slate-400">Belum ada tugas. Pilih “Jadikan tugas revisi” pada temuan M6 untuk memulai antrean.</div>}
      <p className="mt-4 text-[9px] leading-4 text-slate-400">Status selesai adalah pencatatan penulis, bukan validasi otomatis. Tautan checkpoint menyimpan metadata versi lokal; isi snapshot tetap berada pada Version History browser yang sama. Setelah revisi, jalankan ulang audit M6 untuk evaluasi baru.</p>
    </section>
    {newTask&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"><h3 className="text-sm font-semibold text-slate-800">Buat tugas revisi</h3><label className="mt-3 block text-[10px] font-semibold text-slate-600">Judul tugas<input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[10px]"/></label><label className="mt-3 block text-[10px] font-semibold text-slate-600">Catatan temuan<textarea value={taskDescription} onChange={e=>setTaskDescription(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[10px]"/></label><label className="mt-3 block text-[10px] font-semibold text-slate-600">Bagian dokumen terkait<select value={taskDocument} onChange={e=>setTaskDocument(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[10px]"><option value="">Belum ditentukan</option>{documents.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={()=>setNewTask(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px]">Batal</button><button type="button" onClick={saveTask} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white">Simpan tugas</button></div></div></div>}
  </div>;
}

function CheckpointLink({projectId,task,onLink}:{projectId:string;task:RevisionTask;onLink:(id:string)=>void}) {
 const [options,setOptions]=useState<Array<{id:string;version:number;summary:string;createdAt:string;wordCount:number;plainText?:string}>>([]);
 const [comparison,setComparison]=useState<{before:string;after:string}|null>(null);
 useEffect(()=>{try{const raw=localStorage.getItem(`cumlaude.revisions.${projectId}.${task.documentId}`);setOptions(raw?JSON.parse(raw):[]);}catch{setOptions([]);}},[projectId,task.documentId]);
 return <div className="mt-2">
  <div className="flex flex-wrap items-center gap-2">
   <select defaultValue="" onChange={e=>e.target.value&&onLink(e.target.value)} className="min-w-0 rounded-lg border border-slate-200 px-2 py-2 text-[9px]"><option value="">Tautkan checkpoint versi…</option>{options.map(o=><option key={o.id} value={o.id}>v{o.version} · {o.summary} · {new Date(o.createdAt).toLocaleDateString("id-ID")}</option>)}</select>
   {task.linkedRevision&&<><span className="text-[9px] text-emerald-700"><CheckCircle2 size={11} className="mr-1 inline"/>Checkpoint v{task.linkedRevision.version} tertaut</span><button type="button" onClick={()=>{const saved=options.find(o=>o.id===task.linkedRevision?.id);if(!saved?.plainText){setComparison({before:"Snapshot tidak tersedia di browser ini.",after:""});return;}const raw=localStorage.getItem(`cumlaude.document.${projectId}.${task.documentId}`)||"";const after=raw.replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\\s+/g," ").trim();setComparison({before:saved.plainText,after});}} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[9px] font-semibold text-[#1162AC]">Bandingkan checkpoint & draft kini</button></>}
  </div>
  {comparison&&<div className="mt-3 grid gap-2 md:grid-cols-2"><div className="rounded-lg bg-slate-50 p-3"><p className="mb-2 text-[9px] font-semibold text-slate-500">SEBELUM · CHECKPOINT</p><pre className="max-h-56 overflow-auto whitespace-pre-wrap text-[9px] leading-4 text-slate-600">{comparison.before}</pre></div><div className="rounded-lg bg-blue-50/60 p-3"><p className="mb-2 text-[9px] font-semibold text-blue-700">SEKARANG · DRAFT LOKAL</p><pre className="max-h-56 overflow-auto whitespace-pre-wrap text-[9px] leading-4 text-slate-600">{comparison.after||"Belum ada teks draft saat ini."}</pre></div><button type="button" onClick={()=>setComparison(null)} className="text-left text-[9px] font-semibold text-slate-400">Tutup perbandingan</button></div>}
 </div>;
}
