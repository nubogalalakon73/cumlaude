"use client";

import Link from "next/link";
import { useState } from "react";

export default function WorkspacePage() {
  const [title, setTitle] = useState("Judul penelitian");
  const [body, setBody] = useState("Mulailah menuliskan gagasan, masalah penelitian, atau kerangka argumentasi Anda di sini.\n\nRuang ini merupakan demonstrasi editor frontend. Simpan otomatis, sinkronisasi, dan bantuan AI belum terhubung ke layanan backend.");
  return <div className="min-h-[75vh] bg-[#F4F7FA] px-4 py-10 md:px-8">
    <div className="mx-auto max-w-6xl">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-xs font-bold tracking-[.18em] text-[#1162AC]">CUMlaude AI WORKSPACE</p><h1 className="mt-2 text-3xl font-semibold">Ruang Penulisan</h1><p className="mt-2 text-sm text-slate-500">Tempat mengembangkan gagasan menjadi naskah yang tertata.</p></div>
        <Link href="/" className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold">← Beranda</Link>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3"><span className="text-sm font-semibold">Dokumen baru</span><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">Mode demo · belum tersimpan ke server</span></div>
        <div className="grid md:grid-cols-[1fr_260px]">
          <div className="p-5 md:p-10">
            <input aria-label="Judul dokumen" value={title} onChange={e=>setTitle(e.target.value)} className="w-full border-0 text-2xl font-semibold outline-none placeholder:text-slate-300 focus:ring-0 md:text-3xl" />
            <textarea aria-label="Isi dokumen" value={body} onChange={e=>setBody(e.target.value)} className="mt-8 min-h-[440px] w-full resize-y border-0 text-base leading-8 text-slate-700 outline-none focus:ring-0" />
            <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-400">{body.trim() ? body.trim().split(/\s+/).length : 0} kata · Penghitung lokal</div>
          </div>
          <aside className="border-t border-slate-100 bg-[#FAFBFC] p-5 md:border-l md:border-t-0"><h2 className="font-semibold">Panduan menulis</h2><p className="mt-3 text-sm leading-6 text-slate-500">Mulai dengan satu persoalan yang jelas. Catat alasan mengapa persoalan itu layak diteliti sebelum mengembangkan bagian lain.</p><div className="mt-6 rounded-xl border border-[#C4CFDB] bg-white p-4"><p className="text-xs font-bold text-[#1162AC]">PERTANYAAN PEMANTIK</p><p className="mt-2 text-sm leading-6">Apa yang belum dipahami, belum terjawab, atau perlu diuji dari topik ini?</p></div><p className="mt-6 text-xs leading-5 text-slate-400">Fitur AI, penyimpanan, sitasi, dan akun belum diaktifkan pada demonstrasi ini.</p></aside>
        </div>
      </div>
    </div>
  </div>;
}
