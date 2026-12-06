import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteChrome } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Cumlaude AI | Scribere est cogitare",
  description: "Ruang kerja penulisan akademik yang membantu mahasiswa, dosen, dan peneliti berpikir lebih jernih.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="id"><body><SiteChrome>{children}</SiteChrome></body></html>;
}
