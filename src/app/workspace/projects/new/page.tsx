"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Lightbulb, Microscope, ShieldCheck } from "lucide-react";
import { makeProject, projectTemplates, readProjects, writeProjects, type ProjectType } from "@/lib/projects";

const types: {id:ProjectType;icon:typeof GraduationCap;label:string;desc:string}[]=[
 {id:"thesis",icon:GraduationCap,label:"Skripsi & Tesis",desc:"Untuk penelitian tugas akhir jenjang sarjana dan pascasarjana."},
 {id:"article",icon:Microscope,label:"Artikel Ilmiah",desc:"Untuk manuskrip jurnal, prosiding, dan publikasi ilmiah."},
 {id:"grant",icon:Lightbulb,label:"Proposal Hibah",desc:"Untuk proposal pendanaan penelitian dan program akademik."}
];
export default function NewProjectPage(){
 const router=useRouter();const params=useSearchParams();
 const initial=(["thesis","article","grant"].includes(params.get("type")||"")?params.get("type"):"thesis") as ProjectType;
 const [type,setType]=useState<ProjectType>(initial);
 const [title,setTitle]=useState("");const [field,setField]=useState("");const [institution,setInstitution]=useState("");
 const [author,setAuthor]=useState("");const [supervisor,setSupervisor]=useState("");const [question,setQuestion]=useState("");
 const [error,setError]=useState("");
 function submit(e:React.FormEvent){e.preventDefault();if(!title.trim()||!author.trim()){setError("Judul proyek dan nama penulis perlu diisi.");return;}
 const project=makeProject({title:title.trim(),type,field:field.trim(),institution:institution.trim(),author:author.trim(),supervisor:supervisor.trim(),researchQuestion:question.trim()});
 const current=readProjects();writeProjects([project,...current]);router.push(`/workspace/projects/${project.id}`);
 }
 return <div className="mx-auto max-w-4xl">
  <Link href="/workspace/projects" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-[#1162AC]"><ArrowLeft size={14}/> Semua proyek</Link>
  <div className="mt-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#47749B]">Project Manager · Langkah 01</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#14283B] md:text-3xl">Buat proyek akademik</h1><p className="mt-2 text-sm leading-6 text-slate-500">Tentukan konteks kerja. Cumlaude AI akan menyiapkan struktur dokumen awal yang bisa Anda ubah kapan saja.</p></div>
  <form onSubmit={submit} className="mt-7 space-y-6">
   <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 md:p-6"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#EDF4FA] text-[#1162AC]"><BookOpen size={16}/></span><div><h2 className="text-sm font-semibold text-[#172B3F]">Pilih jalur akademik</h2><p className="mt-0.5 text-[11px] text-slate-400">Template menentukan susunan awal dokumen.</p></div></div>
    <div className="mt-4 grid gap-3 md:grid-cols-3">{types.map(t=>{const Icon=t.icon;const active=type===t.id;return <button type="button" key={t.id} onClick={()=>setType(t.id)} className={`rounded-xl border p-4 text-left transition ${active?"border-[#1162AC] bg-[#F2F7FC] ring-2 ring-[#1162AC]/10":"border-[#E5EAF0] hover:border-[#B7CADD]"}`}><span className={`grid h-9 w-9 place-items-center rounded-lg ${active?"bg-[#1162AC] text-white":"bg-[#EDF4FA] text-[#1162AC]"}`}><Icon size={17}/></span><span className="mt-3 block text-xs font-semibold text-[#172B3F]">{t.label}</span><span className="mt-1 block text-[10px] leading-5 text-slate-500">{t.desc}</span></button>})}</div>
   </section>
   <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 md:p-6"><h2 className="text-sm font-semibold text-[#172B3F]">Identitas proyek</h2><p className="mt-1 text-[11px] text-slate-400">Informasi dasar untuk mengenali proyek Anda.</p>
    <div className="mt-5 grid gap-4 md:grid-cols-2">
     <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-medium text-slate-700">Judul proyek <b className="text-rose-500">*</b></span><input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Contoh: Pengaruh literasi visual terhadap..." className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none transition focus:border-[#1162AC] focus:ring-3 focus:ring-[#1162AC]/10"/></label>
     <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Bidang / program studi</span><input value={field} onChange={e=>setField(e.target.value)} placeholder="Contoh: Desain Komunikasi Visual" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
     <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Institusi</span><input value={institution} onChange={e=>setInstitution(e.target.value)} placeholder="Nama perguruan tinggi / lembaga" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
     <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Nama penulis <b className="text-rose-500">*</b></span><input required value={author} onChange={e=>setAuthor(e.target.value)} placeholder="Nama lengkap" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
     <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Dosen pembimbing / kolaborator</span><input value={supervisor} onChange={e=>setSupervisor(e.target.value)} placeholder="Opsional" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
     <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-medium text-slate-700">Pertanyaan atau fokus penelitian</span><textarea value={question} onChange={e=>setQuestion(e.target.value)} rows={3} placeholder="Apa persoalan utama yang ingin dijawab oleh penelitian ini?" className="w-full resize-y rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm leading-6 outline-none focus:border-[#1162AC]"/></label>
    </div>
   </section>
   <section className="rounded-2xl border border-[#DCE7F0] bg-[#F6F9FC] p-5"><div className="flex items-center gap-2"><ShieldCheck size={17} className="text-[#1162AC]"/><h2 className="text-xs font-semibold text-[#172B3F]">Struktur dokumen yang akan dibuat</h2></div><p className="mt-1 text-[11px] text-slate-500">{projectTemplates[type].description}</p><ol className="mt-3 grid gap-2 sm:grid-cols-2">{projectTemplates[type].documents.map((d,i)=><li key={d.title} className="rounded-lg border border-[#E3EAF1] bg-white px-3 py-2 text-[11px] text-slate-600"><span className="mr-2 text-[10px] font-bold text-[#819DBB]">{String(i+1).padStart(2,"0")}</span>{d.title}</li>)}</ol></section>
   {error&&<p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
   <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-lg text-[10px] leading-5 text-slate-400">Versi awal menyimpan proyek pada browser ini. Sinkronisasi akun dan lintas perangkat memerlukan backend.</p><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#1162AC] px-5 py-3 text-xs font-semibold text-white shadow-md shadow-blue-900/10 hover:bg-[#0D528F]">Buat proyek <ArrowRight size={15}/></button></div>
  </form>
 </div>;
}
