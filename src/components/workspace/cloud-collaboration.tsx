"use client";

import { useCallback, useEffect, useState } from "react";
import { Cloud, Copy, LoaderCircle, LogIn, RefreshCw, Send, ShieldCheck, Users } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { ProjectDocument } from "@/lib/projects";

type CloudReview = { id: string; document_id: string; document_title: string; anchor: string; kind: "comment"|"revision"; message: string; author_label: string; status: "open"|"revision"|"resolved"; response: string|null; created_at: string };

export function CloudCollaboration({ projectId, projectTitle, documents }: { projectId: string; projectTitle: string; documents: ProjectDocument[] }) {
  const [configured] = useState(isSupabaseConfigured());
  const [user, setUser] = useState<{id:string;email?:string} | null>(null);
  const [cloudId, setCloudId] = useState("");
  const [role, setRole] = useState("");
  const [members, setMembers] = useState<Array<{role:string;user_id:string}>>([]);
  const [reviews, setReviews] = useState<CloudReview[]>([]);
  const [inviteToken, setInviteToken] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"supervisor"|"author">("supervisor");
  const [documentId, setDocumentId] = useState(documents[0]?.id || "");
  const [anchor, setAnchor] = useState("");
  const [kind, setKind] = useState<"comment"|"revision">("revision");
  const [message, setMessage] = useState("");
  const [responseDraft, setResponseDraft] = useState<Record<string,string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadCloud = useCallback(async (uid: string) => {
    const supabase = createClient();
    const { data: project, error: projectError } = await supabase.from("collab_projects").select("id").eq("local_project_id", projectId).maybeSingle();
    if (projectError) throw projectError;
    if (!project) { setCloudId(""); setRole(""); setMembers([]); setReviews([]); return; }
    setCloudId(project.id);
    const [{data: membership,error: membershipError},{data: memberRows,error: memberError},{data: reviewRows,error: reviewError}] = await Promise.all([
      supabase.from("collab_project_members").select("role").eq("project_id",project.id).eq("user_id",uid).maybeSingle(),
      supabase.from("collab_project_members").select("role,user_id").eq("project_id",project.id),
      supabase.from("collab_reviews").select("id,document_id,document_title,anchor,kind,message,author_label,status,response,created_at").eq("project_id",project.id).order("created_at",{ascending:false}),
    ]);
    if (membershipError) throw membershipError; if (memberError) throw memberError; if (reviewError) throw reviewError;
    setRole(membership?.role || ""); setMembers(memberRows || []); setReviews((reviewRows || []) as CloudReview[]);
  }, [projectId]);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    supabase.auth.getUser().then(async ({data}) => {
      if (data.user) { setUser({id:data.user.id,email:data.user.email}); try { await loadCloud(data.user.id); } catch(e) { setError(e instanceof Error ? e.message : "Gagal memuat kolaborasi."); } }
    });
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,session)=>{
      const nextUser=session?.user;
      setUser(nextUser?{id:nextUser.id,email:nextUser.email}:null);
      if (!nextUser) {setCloudId("");setRole("");setMembers([]);setReviews([]);}
    });
    return ()=>subscription.unsubscribe();
  }, [configured, loadCloud]);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); } catch(e) { setError(e instanceof Error ? e.message : "Operasi kolaborasi gagal."); }
    finally { setBusy(false); }
  }
  async function publishProject() {
    if (!user) return;
    await run(async()=>{
      const supabase=createClient();
      const {data,error}=await supabase.rpc("ensure_collab_project",{p_local_project_id:projectId,p_title:projectTitle});
      if(error)throw error;
      setCloudId(data as string); await loadCloud(user.id); setNotice("Proyek dipublikasikan ke ruang kolaborasi. Data manuskrip lokal belum disinkronkan.");
    });
  }
  async function createInvite(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(!cloudId)return;
    await run(async()=>{const supabase=createClient();const {data,error}=await supabase.rpc("create_collab_invite",{p_project_id:cloudId,p_role:inviteRole,p_email:inviteEmail.trim()||null});if(error)throw error;setInviteToken(data as string);setNotice("Undangan dibuat. Salin kode dan kirim kepada pengguna yang dituju.");});
  }
  async function acceptInvite(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(!inviteToken.trim()||!user)return;
    await run(async()=>{const supabase=createClient();const {error}=await supabase.rpc("accept_collab_invite",{p_token:inviteToken.trim()});if(error)throw error;await loadCloud(user.id);setNotice("Undangan diterima. Anda kini menjadi anggota proyek.");setInviteToken("");});
  }
  async function addReview(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();const doc=documents.find(d=>d.id===documentId);if(!doc||!cloudId||!user||!message.trim())return;
    await run(async()=>{const supabase=createClient();const {error}=await supabase.from("collab_reviews").insert({project_id:cloudId,document_id:doc.id,document_title:doc.title,anchor:anchor.trim(),kind,message:message.trim(),author_id:user.id,author_label:user.email||"Anggota proyek",status:kind==="revision"?"revision":"open"});if(error)throw error;setMessage("");setAnchor("");await loadCloud(user.id);});
  }
  async function updateReview(item:CloudReview, patch:Partial<CloudReview>) {
    if(!user)return;
    await run(async()=>{const supabase=createClient();const {error}=await supabase.from("collab_reviews").update(patch).eq("id",item.id);if(error)throw error;await loadCloud(user.id);});
  }
  async function signOut(){const supabase=createClient();await supabase.auth.signOut();window.location.href="/login";}
  const canManage=role==="owner";

  return <section className="mt-7 rounded-2xl border border-[#C9D9E7] bg-white p-5 md:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#47749B]">M5.2 · Cloud Collaboration</p><h2 className="mt-1 text-base font-semibold text-[#172B3F]">Ruang Kolaborasi Terpusat</h2><p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500">Autentikasi email, undangan anggota, dan catatan review bersama dengan kontrol akses database.</p></div><Cloud size={20} className="text-[#1162AC]"/></div>
    {!configured ? <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs font-semibold text-amber-900">Supabase belum dikonfigurasi</p><p className="mt-1 text-[10px] leading-5 text-amber-800">Isi URL dan publishable/anon key Supabase di environment deployment, lalu jalankan migrasi <code>supabase/migrations/202612070001_collaboration.sql</code>. Setelah itu autentikasi dan kolaborasi cloud dapat diaktifkan.</p><a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="mt-2 inline-block text-[10px] font-semibold text-[#1162AC]">Buka Supabase Dashboard ↗</a></div> : !user ? <div className="mt-4 rounded-xl bg-[#F7F9FC] p-4"><p className="text-xs font-semibold text-slate-700">Masuk untuk mengaktifkan kolaborasi</p><p className="mt-1 text-[10px] text-slate-500">Setiap pembimbing dan penulis harus menggunakan akun masing-masing.</p><a href="/login" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white"><LogIn size={12}/> Masuk ke Cumlaude</a></div> : <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF0] p-3"><div><p className="text-[10px] font-semibold text-slate-700">Akun aktif</p><p className="mt-1 text-[10px] text-slate-500">{user.email} {role?`· ${role}`:"· belum menjadi anggota proyek ini"}</p></div><button type="button" onClick={signOut} className="text-[9px] font-semibold text-slate-500 hover:text-rose-600">Keluar</button></div>
      {!cloudId && <div className="mt-4 rounded-xl bg-[#F7F9FC] p-4"><p className="text-xs font-semibold text-slate-700">Proyek belum memiliki ruang cloud</p><p className="mt-1 text-[10px] leading-5 text-slate-500">Publikasikan identitas proyek agar dapat mengundang pembimbing. Manuskrip, PDF, dan pustaka lokal tidak otomatis diunggah.</p><button type="button" onClick={publishProject} disabled={busy} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">{busy?<LoaderCircle size={12} className="animate-spin"/>:<Cloud size={12}/>} Publikasikan ruang proyek</button></div>}
      {cloudId && <>
        <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl bg-[#F7F9FC] p-3"><p className="text-[9px] text-slate-500">Anggota proyek</p><p className="mt-1 text-lg font-semibold text-[#172B3F]">{members.length}</p></div><div className="rounded-xl bg-[#F7F9FC] p-3"><p className="text-[9px] text-slate-500">Catatan review cloud</p><p className="mt-1 text-lg font-semibold text-[#172B3F]">{reviews.length}</p></div></div>
        {canManage && <form onSubmit={createInvite} className="mt-4 rounded-xl border border-[#DCE4EC] bg-[#F8FAFC] p-4"><div className="flex items-center gap-2"><Users size={14} className="text-[#1162AC]"/><p className="text-[10px] font-semibold text-slate-700">Undang anggota proyek</p></div><div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]"><input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="Email tujuan (opsional)" className="min-w-0 rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/><select value={inviteRole} onChange={e=>setInviteRole(e.target.value as "supervisor"|"author")} className="rounded-lg border border-[#DCE4EC] bg-white px-2 py-2 text-[10px]"><option value="supervisor">Pembimbing</option><option value="author">Penulis</option></select><button disabled={busy} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">Buat undangan</button></div>{inviteToken&&<div className="mt-3 rounded-lg border border-[#BFD2E3] bg-white p-3"><p className="text-[9px] text-slate-500">Kode undangan · berlaku 7 hari · sekali pakai</p><div className="mt-1 flex flex-wrap items-center justify-between gap-2"><code className="break-all text-[10px] font-semibold text-[#1162AC]">{inviteToken}</code><button type="button" onClick={()=>navigator.clipboard.writeText(inviteToken)} className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#1162AC]"><Copy size={11}/> Salin kode</button></div></div>}</form>}
        {!role && <form onSubmit={acceptInvite} className="mt-4 rounded-xl border border-[#DCE4EC] p-4"><p className="text-[10px] font-semibold text-slate-700">Terima undangan proyek</p><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input value={inviteToken} onChange={e=>setInviteToken(e.target.value)} placeholder="Tempel kode undangan" className="min-w-0 flex-1 rounded-lg border border-[#DCE4EC] px-3 py-2 text-[10px]"/><button disabled={busy||!inviteToken.trim()} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">Terima undangan</button></div></form>}
        {role && <><form onSubmit={addReview} className="mt-4 rounded-xl border border-[#DCE4EC] bg-[#F8FAFC] p-4"><p className="text-[10px] font-semibold text-slate-700">Tambahkan catatan review bersama</p><div className="mt-3 grid gap-2 sm:grid-cols-2"><select value={documentId} onChange={e=>setDocumentId(e.target.value)} className="rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]">{documents.map(doc=><option key={doc.id} value={doc.id}>{doc.title}</option>)}</select><select value={kind} onChange={e=>setKind(e.target.value as "comment"|"revision")} className="rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"><option value="revision">Permintaan revisi</option><option value="comment">Komentar</option></select></div><input value={anchor} onChange={e=>setAnchor(e.target.value)} placeholder="Lokasi dalam dokumen (opsional)" className="mt-2 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px]"/><textarea required rows={3} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Tulis catatan untuk anggota proyek..." className="mt-2 w-full rounded-lg border border-[#DCE4EC] bg-white px-3 py-2 text-[10px] leading-5"/><div className="mt-2 flex justify-end"><button disabled={busy||!message.trim()||!documents.length} className="rounded-lg bg-[#1162AC] px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50">Simpan ke cloud</button></div></form>
        <div className="mt-4 flex items-center justify-between"><p className="text-[10px] font-semibold text-slate-600">Riwayat bersama</p><button type="button" onClick={()=>user&&run(()=>loadCloud(user.id))} className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#1162AC]"><RefreshCw size={11}/> Segarkan</button></div>
        <div className="mt-2 space-y-2">{reviews.length===0&&<p className="rounded-xl border border-dashed border-[#D5E0E9] p-5 text-center text-[10px] text-slate-400">Belum ada catatan cloud.</p>}{reviews.map(item=><article key={item.id} className="rounded-xl border border-[#E5EAF0] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-semibold text-slate-700">{item.document_title}{item.anchor?` · ${item.anchor}`:""}</p><select value={item.status} onChange={e=>updateReview(item,{status:e.target.value as CloudReview["status"]})} className="rounded-md border border-[#DCE4EC] px-2 py-1 text-[9px]"><option value="open">Terbuka</option><option value="revision">Perlu revisi</option><option value="resolved">Selesai</option></select></div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-600">{item.message}</p><p className="mt-1 text-[9px] text-slate-400">{item.author_label} · {new Date(item.created_at).toLocaleString("id-ID")}</p>{item.response&&<p className="mt-2 rounded-lg bg-[#F7F9FC] p-2 text-[10px] leading-5 text-slate-600">Respons: {item.response}</p>}<div className="mt-2 flex gap-2"><input value={responseDraft[item.id]??item.response??""} onChange={e=>setResponseDraft(s=>({...s,[item.id]:e.target.value}))} placeholder="Respons anggota..." className="min-w-0 flex-1 rounded-lg border border-[#E5EAF0] px-2.5 py-2 text-[9px]"/><button type="button" disabled={busy||!(responseDraft[item.id]??item.response??"").trim()} onClick={()=>updateReview(item,{response:responseDraft[item.id]??item.response??""})} className="rounded-lg border border-[#BFD2E3] px-2.5 py-2 text-[9px] font-semibold text-[#1162AC]">Simpan</button></div></article>)}</div></>}
      </>}
    </>}
    {(notice||error)&&<p role={error?"alert":"status"} className={`mt-3 rounded-lg p-3 text-[9px] leading-5 ${error?"bg-rose-50 text-rose-700":"bg-emerald-50 text-emerald-800"}`}>{error||notice}</p>}
    <p className="mt-4 flex items-start gap-2 rounded-lg bg-[#F7F9FC] p-3 text-[9px] leading-5 text-slate-500"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-[#47749B]"/> Database menerapkan Row Level Security. Anggota hanya dapat membaca proyek dan review yang diikutinya. Naskah, PDF, Research Brief, dan Literature Library masih lokal pada tahap ini, belum ikut disinkronkan.</p>
  </section>;
}
