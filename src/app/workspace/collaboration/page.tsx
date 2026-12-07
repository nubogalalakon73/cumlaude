"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Cloud, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Project = { id:string; local_project_id:string; title:string; owner_id:string };
type Review = { id:string; project_id:string; document_title:string; anchor:string; kind:string; message:string; author_label:string; status:"open"|"revision"|"resolved"; response:string|null; created_at:string };

export default function CollaborationHubPage(){
 const [configured]=useState(isSupabaseConfigured());
 const [user,setUser]=useState<{id:string;email?:string}|null>(null);
 const [token,setToken]=useState("");
 const [projects,setProjects]=useState<Project[]>([]);
 const [reviews,setReviews]=useState<Review[]>([]);
 const [responseDraft,setResponseDraft]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const load=useCallback(async()=>{
  const supabase=createClient();
  const {data:{user:current}}=await supabase.auth.getUser();
  if(!current){setUser(null);return;}
  setUser({id:current.id,email:current.email});
  const {data:members,error:memberError}=await supabase.from("collab_project_members").select("project_id,role").eq("user_id",current.id);
  if(memberError)throw memberError;
  const ids=(members||[]).map(m=>m.project_id);
  if(!ids.length){setProjects([]);setReviews([]);return;}
  const [{data:projectRows,error:projectError},{data:reviewRows,error:reviewError}]=await Promise.all([
   supabase.from("collab_projects").select("id,local_project_id,title,owner_id").in("id",ids),
   supabase.from("collab_reviews").select("id,project_id,document_title,anchor,kind,message,author_label,status,response,created_at").in("project_id",ids).order("created_at",{ascending:false})
  ]);
  if(projectError)throw projectError;if(reviewError)throw reviewError;
  setProjects(projectRows||[]);setReviews((reviewRows||[]) as Review[]);
 },[]);
 useEffect(()=>{if(!configured)return;load().catch(e=>setError(e instanceof Error?e.message:"Gagal memuat ruang kolaborasi."));},[configured,load]);
 async function accept(event:React.FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError("");setNotice("");try{const supabase=createClient();const {error}=await supabase.rpc("accept_collab_invite",{p_token:token.trim()});if(error)throw error;await load();setToken("");setNotice("Undangan diterima. Proyek kini muncul pada daftar kolaborasi Anda.");}catch(e){setError(e instanceof Error?e.message:"Undangan tidak dapat diterima.");}finally{setBusy(false);}}
 async function update(item:Review,patch:Partial<Review>){setBusy(true);setError("");try{const supabase=createClient();const {error}=await supabase.from("collab_reviews").update({...patch, ...(patch.response!==undefined?{response_by:user?.id}:{}),updated_at:new Date().toISOString()}).eq("id",item.id);if(error)throw error;await load();}catch(e){setError(e instanceof Error?e.message:"Gagal memperbarui review.");}finally{setBusy(false);}}
 return <main className="min-h-screen bg-[radial-gradient(circle_at_10%_0%,#EAF2F9,transparent_34%),#F7F9FC] px-5 py-7 text-[#172B3F]"><div className="mx-auto max-w-5xl"><Link href="/workspace" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500"><ArrowLeft size={14}/> Workspace</Link><header className="mt-6 flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#47749B]">Cumlaude · M5.2</p><h1 className="mt-1 text-2xl font-semibold">Ruang Kolaborasi</h1><p className="mt-2 text-xs text-slate-500">Daftar proyek yang Anda ikuti dan percakapan review lintas perangkat.</p></div><Cloud size={24} className="text-[#1162AC]"/></header>
 {!configured?<div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">Supabase belum dikonfigurasi. Isi environment deployment dan jalankan migrasi database M5.2.</div>:!user?<div className="mt-6 rounded-2xl border border-[#DCE4EC] bg-white p-6 shadow-[0_16px_42px_-34px_#173B5C88]"><p className="text-sm font-semibold">Masuk diperlukan</p><Link href="/login" className="mt-3 inline-flex rounded-lg bg-[#1162AC] px-3 py-2 text-xs font-semibold text-white">Masuk ke Cumlaude</Link></div>:<>
 <div className="mt-6 rounded-2xl border border-[#DCE4EC] bg-gradient-to-br from-white to-[#F8FAFC] p-5 shadow-[0_14px_40px_-34px_#173B5C88]"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold">Terima undangan proyek</p><p className="mt-1 text-[10px] text-slate-500">Masukkan kode undangan yang dibagikan pemilik proyek.</p></div><ShieldCheck size={18} className="text-[#1162AC]"/></div><form onSubmit={accept} className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={token} onChange={e=>setToken(e.target.value)} placeholder="Kode undangan sekali pakai" className="min-w-0 flex-1 rounded-lg border border-[#DCE4EC] px-3 py-2.5 text-xs"/><button disabled={busy||!token.trim()} className="rounded-lg bg-[#1162AC] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{busy?<LoaderCircle size={13} className="animate-spin"/>:"Terima undangan"}</button></form></div>
 <div className="mt-6 flex items-center justify-between"><div><h2 className="text-sm font-semibold">Proyek yang diikuti</h2><p className="mt-1 text-[10px] text-slate-500">Akun: {user.email}</p></div><button onClick={()=>load().catch(e=>setError(e.message))} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1162AC]"><RefreshCw size={12}/> Segarkan</button></div>
 {projects.length===0?<div className="mt-3 rounded-2xl border border-dashed border-[#D5E0E9] bg-white p-10 text-center text-xs text-slate-400">Belum ada proyek kolaborasi. Terima kode undangan untuk mulai.</div>:<div className="mt-3 space-y-4">{projects.map(project=>{const rows=reviews.filter(r=>r.project_id===project.id);return <section key={project.id} className="rounded-2xl border border-[#DCE4EC] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-semibold">{project.title}</h3><p className="mt-1 text-[9px] text-slate-400">{rows.length} catatan review · ID proyek {project.local_project_id}</p></div><span className="rounded-md bg-[#EDF4FA] px-2 py-1 text-[9px] font-semibold text-[#47749B]">Cloud workspace</span></div><div className="mt-3 space-y-2">{rows.length===0?<p className="rounded-lg bg-[#F7F9FC] p-3 text-[10px] text-slate-400">Belum ada catatan review.</p>:rows.map(item=><article key={item.id} className="rounded-xl border border-[#E5EAF0] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-semibold text-slate-700">{item.document_title}{item.anchor?` · ${item.anchor}`:""}</p><select value={item.status} onChange={e=>update(item,{status:e.target.value as Review["status"]})} className="rounded-md border border-[#DCE4EC] px-2 py-1 text-[9px]"><option value="open">Terbuka</option><option value="revision">Perlu revisi</option><option value="resolved">Selesai</option></select></div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-600">{item.message}</p><p className="mt-1 text-[9px] text-slate-400">{item.author_label} · {new Date(item.created_at).toLocaleString("id-ID")}</p>{item.response&&<p className="mt-2 rounded-lg bg-[#F7F9FC] p-2 text-[10px] leading-5 text-slate-600">Respons: {item.response}</p>}<div className="mt-2 flex gap-2"><input value={responseDraft[item.id]??item.response??""} onChange={e=>setResponseDraft(s=>({...s,[item.id]:e.target.value}))} placeholder="Respons review..." className="min-w-0 flex-1 rounded-lg border border-[#E5EAF0] px-2.5 py-2 text-[9px]"/><button disabled={busy||!(responseDraft[item.id]??item.response??"").trim()} onClick={()=>update(item,{response:responseDraft[item.id]??item.response??""})} className="rounded-lg border border-[#BFD2E3] px-3 py-2 text-[9px] font-semibold text-[#1162AC]">Simpan</button></div></article>)}</div></section>})}</div>}
 </>}
 {(notice||error)&&<p role={error?"alert":"status"} className={`mt-4 rounded-lg p-3 text-[10px] ${error?"bg-rose-50 text-rose-700":"bg-emerald-50 text-emerald-800"}`}>{error||notice}</p>}
 <p className="mt-6 flex items-start gap-2 rounded-xl bg-white p-4 text-[9px] leading-5 text-slate-500"><CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#47749B]"/> Halaman ini menampilkan proyek dan catatan review yang disimpan di cloud. Editor manuskrip dan PDF masih berada pada penyimpanan lokal pemilik proyek.</p>
 </div></main>;
}
