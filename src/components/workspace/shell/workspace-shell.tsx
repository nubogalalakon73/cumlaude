"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity, BookOpen, ChevronDown, CircleHelp, FileText, FolderKanban,
  GraduationCap, LayoutDashboard, Library, Menu, Microscope, PanelLeftClose, Users,
  PanelLeftOpen, Plus, Quote, Search, Settings, Sparkles, X, Bell, UserRound, Moon, Sun
} from "lucide-react";

const primaryNav = [
  { href: "/workspace", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/workspace/projects", label: "My Projects", icon: FolderKanban },
  { href: "/workspace/collaboration", label: "Collaboration", icon: Users },
  { href: "/workspace/documents", label: "My Documents", icon: FileText },
  { href: "/workspace/activity", label: "Recent Activity", icon: Activity },
];
const researchNav = [
  { href: "/workspace/library", label: "Research Library", icon: Library },
  { href: "/workspace/citations", label: "Citation Manager", icon: Quote },
  { href: "/workspace/reviews", label: "Research Review", icon: Microscope },
];

function NavLinks({ onNavigate, pathname }: { onNavigate?: () => void; pathname: string }) {
  return <nav className="space-y-6">
    <div>
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace</p>
      <div className="space-y-1">{primaryNav.map(item => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return <Link key={item.href} href={item.href} onClick={onNavigate} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${active ? "bg-[#EAF2FA] text-[#1162AC]" : "text-slate-600 hover:bg-slate-50 hover:text-[#1162AC]"}`}>
          <Icon size={17} strokeWidth={active ? 2.2 : 1.8}/><span>{item.label}</span>{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#1162AC]"/>}
        </Link>;
      })}</div>
    </div>
    <div>
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Research tools</p>
      <div className="space-y-1">{researchNav.map(item => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return <Link key={item.href} href={item.href} onClick={onNavigate} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${active ? "bg-[#EAF2FA] text-[#1162AC]" : "text-slate-600 hover:bg-slate-50 hover:text-[#1162AC]"}`}>
          <Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>
        </Link>;
      })}</div>
    </div>
  </nav>;
}

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return <div className="flex h-full flex-col bg-white">
    <div className="flex h-[68px] items-center gap-3 border-b border-[#E9EEF3] px-5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#1162AC] text-sm font-bold text-white shadow-sm shadow-blue-900/15">c.</span>
      <div className="min-w-0"><p className="text-[17px] font-bold tracking-[-.055em] text-[#152B40]">cumlaude<span className="text-[#1162AC]">.ai</span></p><p className="text-[10px] text-slate-400">Research & Writing OS</p></div>
    </div>
    <div className="flex-1 overflow-y-auto px-3 py-6"><NavLinks pathname={pathname} onNavigate={onNavigate}/></div>
    <div className="border-t border-[#E9EEF3] p-3">
      <Link href="/workspace/settings" onClick={onNavigate} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium ${pathname.startsWith("/workspace/settings") ? "bg-[#EAF2FA] text-[#1162AC]" : "text-slate-600 hover:bg-slate-50"}`}><Settings size={17}/> Settings</Link>
      <Link href="/workspace/help" onClick={onNavigate} className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"><CircleHelp size={17}/> Help Center</Link>
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-[#F7F9FB] p-3">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-[#DCE8F3] text-xs font-bold text-[#285E8D]">DS</div>
        <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-800">Academic user</p><p className="text-[10px] text-slate-400">Local workspace</p></div>
        <ChevronDown size={14} className="text-slate-400"/>
      </div>
    </div>
  </div>;
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  useEffect(() => { const sync = () => { const enabled = window.localStorage.getItem("cumlaude.dark-mode") === "true"; setDarkMode(enabled); document.documentElement.classList.toggle("cumlaude-app-dark", enabled); }; sync(); window.addEventListener("cumlaude-theme-change", sync); return () => window.removeEventListener("cumlaude-theme-change", sync); }, []);
  function toggleTheme() {
    setDarkMode((current) => {
      const next = !current;
      window.localStorage.setItem("cumlaude.dark-mode", String(next));
      document.documentElement.classList.toggle("cumlaude-app-dark", next);
      window.dispatchEvent(new Event("cumlaude-theme-change"));
      return next;
    });
  }

  return <div className={`min-h-screen ${darkMode ? "cumlaude-shell-dark bg-[#0B1220] text-slate-100" : "bg-[#F7F9FC] text-[#17212B]"}`}>
    <aside className={`fixed inset-y-0 left-0 z-40 hidden border-r border-[#E7ECF1] bg-white transition-[width] duration-200 lg:block ${collapsed ? "w-[76px]" : "w-[248px]"}`}>
      {collapsed ? <div className="flex h-full flex-col items-center bg-white py-4">
        <Link href="/workspace" className="grid h-9 w-9 place-items-center rounded-xl bg-[#1162AC] text-sm font-bold text-white">c.</Link>
        <button onClick={() => setCollapsed(false)} aria-label="Expand sidebar" className="mt-8 rounded-lg p-2 text-slate-500 hover:bg-slate-100"><PanelLeftOpen size={18}/></button>
        <div className="mt-5 flex flex-col gap-3">{[...primaryNav,...researchNav].map(item=>{const Icon=item.icon;const active=pathname===item.href;return <Link key={item.href} href={item.href} title={item.label} className={`rounded-lg p-2.5 ${active?"bg-[#EAF2FA] text-[#1162AC]":"text-slate-500 hover:bg-slate-100"}`}><Icon size={18}/></Link>})}</div>
        <div className="mt-auto"><Link href="/workspace/settings" title="Settings" className="block rounded-lg p-2.5 text-slate-500 hover:bg-slate-100"><Settings size={18}/></Link></div>
      </div> : <><SidebarContent pathname={pathname}/><button onClick={() => setCollapsed(true)} aria-label="Collapse sidebar" className="absolute right-3 top-[84px] rounded-md p-1.5 text-slate-400 hover:bg-slate-100"><PanelLeftClose size={15}/></button></>}
    </aside>

    {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden">
      <button aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-950/35"/>
      <aside className="absolute inset-y-0 left-0 w-[min(300px,85vw)] shadow-2xl"><div className="absolute right-3 top-4 z-10"><button onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="rounded-lg bg-white p-2 text-slate-500 shadow"><X size={18}/></button></div><SidebarContent pathname={pathname} onNavigate={() => setMobileOpen(false)}/></aside>
    </div>}

    <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]"}`}>
      <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#E7ECF1] bg-white/90 px-4 backdrop-blur-xl md:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={19}/></button>
          <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span>Workspace</span><span>/</span><span className="font-semibold text-slate-700">{pathname === "/workspace" ? "Dashboard" : pathname.split("/").filter(Boolean).slice(1).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" / ")}</span></div>
          <div className="sm:hidden"><p className="text-sm font-semibold text-slate-800">Cumlaude AI</p><p className="text-[10px] text-slate-400">Academic Workspace</p></div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={toggleTheme} aria-label={darkMode?"Mode terang":"Mode gelap"} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100">{darkMode?<Sun size={18}/>:<Moon size={18}/>}</button>
          <button onClick={() => setSearchOpen(!searchOpen)} aria-label="Search workspace" className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"><Search size={18}/></button>
          <button aria-label="Notifications" className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"><Bell size={18}/><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#1162AC]"/></button>
          <button aria-label="User profile" className="ml-1 grid h-9 w-9 place-items-center rounded-full border border-[#DCE5ED] bg-[#F0F5FA] text-[#285E8D]"><UserRound size={17}/></button>
        </div>
        {searchOpen && <div className="absolute right-4 top-[58px] w-[min(420px,calc(100vw-32px))] rounded-2xl border border-[#E5EAF0] bg-white p-3 shadow-xl md:right-7"><div className="flex items-center gap-2"><Search size={16} className="text-slate-400"/><input autoFocus placeholder="Cari proyek atau dokumen..." className="w-full border-0 text-sm outline-none placeholder:text-slate-400"/></div><p className="mt-2 px-6 text-[10px] text-slate-400">Pencarian akan aktif setelah data proyek terhubung.</p></div>}
      </header>
      <main className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1680px] px-4 py-7 md:px-8 md:py-9 xl:px-10">{children}</main>
      <footer className="border-t border-[#E9EEF3] bg-white px-5 py-3 text-center text-[10px] text-slate-400">Cumlaude · Scribere est cogitare · Human-led research workspace</footer>
    </div>
  </div>;
}
