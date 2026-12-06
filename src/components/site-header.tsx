import Link from "next/link";

const features = [{href:"/fitur/autocomplete",label:"Ghost-Text Autocomplete"}];
const solutions = [
{href:"/solusi/skripsi-tesis",label:"Skripsi & Tesis"},
{href:"/solusi/peneliti",label:"Peneliti & Dosen"},
{href:"/solusi/proposal-hibah",label:"Proposal Riset & Hibah"},
{href:"/solusi/abstrak-konferensi",label:"Abstrak Konferensi"},
{href:"/solusi/penulisan-medis",label:"Penulisan Ilmiah & Kesehatan"}
];
export function SiteHeader() {
 return <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
  <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
   <Link href="/" className="text-xl font-bold tracking-tight text-[#1162AC]">cumlaude<span className="text-slate-900">.ai</span></Link>
   <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
    <div className="group relative"><Link href="/fitur/autocomplete">Fitur ▾</Link><div className="invisible absolute left-0 top-full min-w-56 rounded-xl border bg-white p-2 opacity-0 shadow-xl group-hover:visible group-hover:opacity-100">{features.map(x=><Link key={x.href} className="block rounded-lg px-3 py-2 hover:bg-slate-50" href={x.href}>{x.label}</Link>)}</div></div>
    <div className="group relative"><Link href="/solusi/skripsi-tesis">Solusi ▾</Link><div className="invisible absolute left-0 top-full min-w-60 rounded-xl border bg-white p-2 opacity-0 shadow-xl group-hover:visible group-hover:opacity-100">{solutions.map(x=><Link key={x.href} className="block rounded-lg px-3 py-2 hover:bg-slate-50" href={x.href}>{x.label}</Link>)}</div></div>
    <Link href="/publikasi">Publikasi</Link><Link href="/institusi">Institusi</Link><Link href="/blog">Blog</Link><Link href="/yang-baru">Yang Baru</Link>
   </nav>
   <Link href="/workspace" className="rounded-full bg-[#1162AC] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d4f8d]">Mulai Menulis Gratis</Link>
  </div>
 </header>;
}
