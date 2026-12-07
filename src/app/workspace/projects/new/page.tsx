"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Lightbulb, Microscope, ShieldCheck, ClipboardPaste, LockKeyhole } from "lucide-react";
import { makeProject, projectTemplates, readProjects, writeProjects, type ProjectType, type ProjectDocument } from "@/lib/projects";

const types: {id:ProjectType;icon:typeof GraduationCap;label:string;desc:string}[]=[
 {id:"thesis",icon:GraduationCap,label:"Skripsi, Tesis & Disertasi",desc:"Untuk karya ilmiah akhir jenjang sarjana, magister, dan doktor."},
 {id:"article",icon:Microscope,label:"Makalah & Jurnal Ilmiah",desc:"Artikel, makalah, dan esai dengan struktur IMRaD."},
 {id:"grant",icon:Lightbulb,label:"Proposal Hibah Kompetitif",desc:"Untuk pengajuan pendanaan riset melalui skema hibah kompetitif."}
];

function parseGuideline(raw:string): string[] {
 return raw.split(/\r?\n/).map((line)=>line.trim()).filter(Boolean);
}
function roman(value:number):string {
 const values:[[number,string]]|Array<[number,string]>=[[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
 let n=value;let result="";
 for(const [amount,symbol] of values){while(n>=amount){result+=symbol;n-=amount;}}
 return result;
}
function buildDocuments(type:ProjectType,level:"s1"|"s2"|"s3",count:"auto"|4|5|6,guideline:string):ProjectDocument[]{
 const supplied=parseGuideline(guideline);
 if(supplied.length){
  return supplied.map((title,index)=>({id:"guide-"+(index+1),title,kind:/daftar pustaka|references|bibliography/i.test(title)?"bibliography":/lampiran|appendix/i.test(title)?"appendix":"chapter",status:"draft",parentId:null}));
 }
 if(type==="article"){
  return [
   {id:"1",title:"Abstrak",kind:"section",status:"draft",parentId:null},
   {id:"2",title:"Pendahuluan",kind:"section",status:"draft",parentId:null},
   {id:"3",title:"Metode",kind:"section",status:"draft",parentId:null},
   {id:"4",title:"Hasil",kind:"section",status:"draft",parentId:null},
   {id:"5",title:"Pembahasan",kind:"section",status:"draft",parentId:null},
   {id:"6",title:"Kesimpulan",kind:"section",status:"draft",parentId:null},
   {id:"7",title:"Daftar Pustaka",kind:"bibliography",status:"draft",parentId:null},
  ];
 }
 if(type==="thesis"){
  const total=count==="auto"?(level==="s3"?6:5):count;
  const names=total===4?["Pendahuluan","Tinjauan Pustaka","Metode Penelitian","Hasil, Pembahasan, dan Kesimpulan"]:total===5?["Pendahuluan","Tinjauan Pustaka","Metode Penelitian","Hasil dan Pembahasan","Kesimpulan dan Saran"]:["Pendahuluan","Tinjauan Pustaka dan Kerangka Teoretis","Metodologi Penelitian","Hasil Penelitian","Pembahasan","Kesimpulan dan Rekomendasi"];
  return [
   {id:"brief",title:"Identitas dan Arah Penelitian",kind:"research-brief",status:"draft",parentId:null},
   ...names.map((name,index)=>({id:"chapter-"+(index+1),title:"BAB "+roman(index+1)+" · "+name,kind:"chapter",status:"draft" as const,parentId:null})),
   {id:"bibliography",title:"Daftar Pustaka",kind:"bibliography",status:"draft",parentId:null},
  ];
 }
 return projectTemplates.grant.documents.map((doc,index)=>({id:String(index+1),title:doc.title,kind:doc.kind,status:"draft",parentId:null}));
}

export default function NewProjectPage(){
 const router=useRouter();
 const [type,setType]=useState<ProjectType>("thesis");
 const [level,setLevel]=useState<"s1"|"s2"|"s3">("s1");
 const [chapterCount,setChapterCount]=useState<"auto"|4|5|6>("auto");
 const [guideline,setGuideline]=useState("");
 const [title,setTitle]=useState("");const [field,setField]=useState("");const [institution,setInstitution]=useState("");
 const [author,setAuthor]=useState("");const [supervisor,setSupervisor]=useState("");const [question,setQuestion]=useState("");
 const [error,setError]=useState("");
 const guideLines=parseGuideline(guideline);
 const docs=useMemo(()=>buildDocuments(type,level,chapterCount,guideline),[type,level,chapterCount,guideline]);
 const guideLocked=guideLines.length>0;
 function submit(e:React.FormEvent){
  e.preventDefault();
  if(!title.trim()||!author.trim()){setError("Judul proyek dan nama penulis perlu diisi.");return;}
  const project=makeProject({
   title:title.trim(),type,field:field.trim(),institution:institution.trim(),author:author.trim(),
   supervisor:supervisor.trim(),researchQuestion:question.trim(),
   academicLevel:type==="thesis"?level:undefined,chapterCount:type==="thesis"?(guideLocked?"auto":chapterCount):undefined,
   guidelineRaw:guideline.trim(),structureSource:guideLocked?"guideline":"default",
  },docs);
  const current=readProjects();writeProjects([project,...current]);router.push(`/workspace/projects/${project.id}`);
 }
 return <div className="mx-auto max-w-4xl rounded-[26px] border border-[#E4EBF2] bg-gradient-to-b from-white to-[#F8FAFC] p-5 shadow-[0_20px_60px_-48px_#173B5C88] md:p-7">
  <Link href="/workspace/projects" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-[#1162AC]"><ArrowLeft size={14}/> Semua proyek</Link>
  <div className="mt-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#47749B]">Project Manager · Langkah 01</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#14283B] md:text-3xl">Buat proyek akademik</h1><p className="mt-2 text-sm leading-6 text-slate-500">Pilih jenis naskah, tingkat pendidikan, dan pedoman struktur yang akan menjadi acuan proyek.</p></div>
  <form onSubmit={submit} className="mt-6 space-y-5">
   <section className="rounded-2xl border border-[#DDE7F0] bg-white/90 p-5 shadow-[0_12px_36px_-32px_#173B5C80] md:p-6"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#EDF4FA] text-[#1162AC]"><BookOpen size={16}/></span><div><h2 className="text-sm font-semibold text-[#172B3F]">Pilih jalur akademik</h2><p className="mt-0.5 text-[11px] text-slate-400">Struktur awal mengikuti jenis karya ilmiah.</p></div></div>
    <div className="mt-4 grid gap-3 md:grid-cols-3">{types.map(t=>{const Icon=t.icon;const active=type===t.id;return <button type="button" key={t.id} onClick={()=>setType(t.id)} className={`rounded-xl border p-4 text-left transition ${active?"border-[#1162AC] bg-[#F2F7FC] ring-2 ring-[#1162AC]/10":"border-[#E5EAF0] hover:border-[#B7CADD]"}`}><span className={`grid h-9 w-9 place-items-center rounded-lg ${active?"bg-[#1162AC] text-white":"bg-[#EDF4FA] text-[#1162AC]"}`}><Icon size={17}/></span><span className="mt-3 block text-xs font-semibold text-[#172B3F]">{t.label}</span><span className="mt-1 block text-[10px] leading-5 text-slate-500">{t.desc}</span></button>})}</div>
   </section>
   {type==="thesis"&&<section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 md:p-6">
    <h2 className="text-sm font-semibold text-[#172B3F]">Pengaturan struktur skripsi, tesis, dan disertasi</h2>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
     <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Jenjang pendidikan</span><select value={level} onChange={e=>setLevel(e.target.value as typeof level)} className="w-full rounded-xl border border-[#DCE4EC] bg-white px-3 py-3 text-sm"><option value="s1">S1 · Skripsi</option><option value="s2">S2 · Tesis</option><option value="s3">S3 · Disertasi</option></select></label>
     <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Jumlah BAB</span><select value={guideLocked?"auto":chapterCount} disabled={guideLocked} onChange={e=>setChapterCount(e.target.value==="auto"?"auto":Number(e.target.value) as 4|5|6)} className="w-full rounded-xl border border-[#DCE4EC] bg-white px-3 py-3 text-sm disabled:bg-slate-100 disabled:text-slate-400"><option value="auto">Otomatis {level==="s3"?"· 6 BAB":"· 5 BAB"}</option><option value="4">4 BAB</option><option value="5">5 BAB</option><option value="6">6 BAB</option></select>{guideLocked&&<span className="mt-1 flex items-center gap-1 text-[10px] text-amber-700"><LockKeyhole size={11}/> Dikunci oleh pedoman yang ditempel</span>}</label>
    </div>
   </section>}
   {type==="article"&&<section className="rounded-2xl border border-[#DCE7F0] bg-[#F6F9FC] p-5"><h2 className="text-sm font-semibold text-[#172B3F]">Struktur artikel · IMRaD</h2><p className="mt-1 text-[11px] text-slate-500">Tanpa kata BAB. Susunan awal mengikuti format artikel ilmiah.</p><ol className="mt-3 grid gap-2 sm:grid-cols-2">{["Abstrak","Pendahuluan","Metode","Hasil","Pembahasan","Kesimpulan"].map((name,index)=><li key={name} className="rounded-lg border border-[#E3EAF1] bg-white px-3 py-2 text-[11px] text-slate-600"><span className="mr-2 text-[10px] font-bold text-[#819DBB]">{String(index+1).padStart(2,"0")}</span>{name}</li>)}</ol></section>}
   <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 md:p-6">
    <div className="flex items-center gap-2"><ClipboardPaste size={17} className="text-[#1162AC]"/><h2 className="text-sm font-semibold text-[#172B3F]">Tempel pedoman kampus atau template jurnal</h2></div>
    <p className="mt-1 text-[11px] leading-5 text-slate-500">Salin daftar bab atau heading dari buku pedoman kampus maupun template jurnal. Setiap baris akan menjadi satu bagian dan urutan, nama, serta penomorannya dipertahankan.</p>
    <textarea value={guideline} onChange={e=>setGuideline(e.target.value)} rows={6} placeholder={"Contoh:\nBAB I PENDAHULUAN\n1.1 Latar Belakang\n1.2 Rumusan Masalah\nBAB II TINJAUAN PUSTAKA\n..."} className="mt-3 w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 font-mono text-xs leading-6 outline-none focus:border-[#1162AC]"/>
    {guideLocked&&<p className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-emerald-700"><LockKeyhole size={12}/> Pedoman aktif. Pilihan jumlah BAB dinonaktifkan agar tidak bentrok.</p>}
    <p className="mt-2 text-[10px] text-slate-400">Kosongkan bidang ini untuk kembali menggunakan struktur otomatis. Saat pedoman diisi, struktur bawaan tidak dipaksakan.</p>
   </section>
   <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 md:p-6"><h2 className="text-sm font-semibold text-[#172B3F]">Identitas proyek</h2><div className="mt-5 grid gap-4 md:grid-cols-2">
    <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-medium text-slate-700">Judul proyek <b className="text-rose-500">*</b></span><input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Judul penelitian atau artikel" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
    <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Bidang / program studi</span><input value={field} onChange={e=>setField(e.target.value)} placeholder="Desain Komunikasi Visual" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
    <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Institusi</span><input value={institution} onChange={e=>setInstitution(e.target.value)} placeholder="Nama perguruan tinggi / lembaga" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
    <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Nama penulis <b className="text-rose-500">*</b></span><input required value={author} onChange={e=>setAuthor(e.target.value)} placeholder="Nama lengkap" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
    <label><span className="mb-1.5 block text-xs font-medium text-slate-700">Dosen pembimbing / kolaborator</span><input value={supervisor} onChange={e=>setSupervisor(e.target.value)} placeholder="Opsional" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm outline-none focus:border-[#1162AC]"/></label>
    <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-medium text-slate-700">Pertanyaan atau fokus penelitian</span><textarea value={question} onChange={e=>setQuestion(e.target.value)} rows={3} placeholder="Apa persoalan utama yang ingin dijawab?" className="w-full resize-y rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-sm leading-6 outline-none focus:border-[#1162AC]"/></label>
   </div></section>
   <section className="rounded-2xl border border-[#DCE7F0] bg-[#F6F9FC] p-5"><div className="flex items-center gap-2"><ShieldCheck size={17} className="text-[#1162AC]"/><h2 className="text-xs font-semibold text-[#172B3F]">Pratinjau struktur dokumen</h2></div><p className="mt-1 text-[11px] text-slate-500">{guideLocked?"Mengikuti pedoman yang ditempel.":type==="article"?"Struktur IMRaD tanpa BAB.":type==="thesis"?"Struktur berdasarkan jenjang dan jumlah BAB.":projectTemplates.grant.description}</p><ol className="mt-3 grid gap-2 sm:grid-cols-2">{docs.map((d,i)=><li key={d.id} className="rounded-lg border border-[#E3EAF1] bg-white px-3 py-2 text-[11px] text-slate-600"><span className="mr-2 text-[10px] font-bold text-[#819DBB]">{String(i+1).padStart(2,"0")}</span>{d.title}</li>)}</ol></section>
   {error&&<p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
   <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-lg text-[10px] leading-5 text-slate-400">Proyek disimpan pada browser ini. Struktur dapat disesuaikan setelah proyek dibuat.</p><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#1162AC] px-5 py-3 text-xs font-semibold text-white shadow-md shadow-blue-900/10 hover:bg-[#0D528F]">Buat proyek <ArrowRight size={15}/></button></div>
  </form>
 </div>;
}
