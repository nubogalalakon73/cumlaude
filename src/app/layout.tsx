import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Cumlaude AI | Scribere est cogitare",
  description: "Ruang kerja penulisan akademik yang membantu mahasiswa, dosen, dan peneliti berpikir lebih jernih.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="id"><body><SiteHeader /><main>{children}</main><SiteFooter /></body></html>;
}
