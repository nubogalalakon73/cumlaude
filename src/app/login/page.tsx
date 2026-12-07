"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function sendLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/workspace` } });
      if (authError) throw authError;
      setNotice("Tautan masuk telah diminta. Periksa kotak masuk dan folder spam email Anda.");
    } catch (e) { setError(e instanceof Error ? e.message : "Tidak dapat mengirim tautan masuk."); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-[#F7F9FC] px-5 py-7 text-[#172B3F]">
    <div className="mx-auto max-w-md">
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500"><ArrowLeft size={14}/> Kembali ke Cumlaude</Link>
      <section className="mt-7 rounded-[26px] border border-[#DDE7F0] bg-gradient-to-br from-white to-[#F4F8FB] p-7 shadow-[0_24px_70px_-42px_#173B5C70]">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#EDF4FA] text-[#1162AC]"><ShieldCheck size={23}/></div>
        <p className="mt-6 text-[10px] font-bold uppercase tracking-[.15em] text-[#47749B]">Cumlaude · Secure Workspace</p>
        <h1 className="mt-2 text-[22px] font-semibold tracking-tight">Masuk ke ruang akademik</h1>
        <p className="mt-2 text-xs leading-6 text-slate-500">Gunakan tautan sekali pakai yang dikirim ke email. Tidak perlu membuat atau mengingat kata sandi.</p>
        {!isSupabaseConfigured() && <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900">Autentikasi belum aktif. Administrator perlu mengisi konfigurasi Supabase dan menjalankan skema database terlebih dahulu.</div>}
        <form onSubmit={sendLink} className="mt-6 space-y-3">
          <label className="block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">Email institusi / email terdaftar</span><input required type="email" autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="nama@institusi.ac.id" className="w-full rounded-xl border border-[#DCE4EC] px-3.5 py-3 text-xs outline-none focus:border-[#1162AC]"/></label>
          <button disabled={busy || !isSupabaseConfigured()} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1162AC] px-4 py-3 text-xs font-semibold text-white disabled:opacity-40"><Mail size={14}/>{busy ? "Mengirim..." : "Kirim tautan masuk"}</button>
        </form>
        {notice && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-[10px] leading-5 text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-[10px] leading-5 text-rose-700">{error}</p>}
        <div className="mt-6 border-t border-slate-100 pt-4"><p className="text-[9px] leading-5 text-slate-400">Dengan masuk, akses proyek dan data review mengikuti kebijakan akses yang diterapkan pada database.</p><p className="mt-3 text-[10px] text-slate-500">Belum memiliki akun? <Link href="/register" className="font-semibold text-[#1162AC] hover:underline">Lihat informasi pendaftaran</Link></p></div>
      </section>
    </div>
  </main>;
}
