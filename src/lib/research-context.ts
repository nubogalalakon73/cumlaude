export type LiteratureSource = {
  id: string;
  openalexId?: string;
  pdfRecordId?: string;
  pdfFileName?: string;
  pdfPageCount?: number;
  pdfExtractionStatus?: "extracted" | "no_text";
  title: string;
  authors: string;
  year: string;
  doi: string;
  url: string;
  sourceType: "journal" | "book" | "conference" | "report" | "other";
  notes: string;
  evidenceNotes: string;
  verification: "unverified" | "checked";
  createdAt: string;
  updatedAt: string;
};

export type ResearchBrief = {
  problem: string;
  objectives: string;
  questions: string;
  scope: string;
  approach: string;
  keywords: string;
  updatedAt: string;
};

const sourcesKey = (projectId: string) => `cumlaude.literature.${projectId}.v1`;
const briefKey = (projectId: string) => `cumlaude.research-brief.${projectId}.v1`;

export function readLiterature(projectId: string): LiteratureSource[] {
  if (typeof window === "undefined") return [];
  try {
    const data = JSON.parse(localStorage.getItem(sourcesKey(projectId)) || "[]");
    return Array.isArray(data) ? data as LiteratureSource[] : [];
  } catch { return []; }
}

export function writeLiterature(projectId: string, sources: LiteratureSource[]) {
  localStorage.setItem(sourcesKey(projectId), JSON.stringify(sources));
}

export function readResearchBrief(projectId: string): ResearchBrief {
  const empty: ResearchBrief = { problem: "", objectives: "", questions: "", scope: "", approach: "", keywords: "", updatedAt: "" };
  if (typeof window === "undefined") return empty;
  try { return { ...empty, ...(JSON.parse(localStorage.getItem(briefKey(projectId)) || "{}") as Partial<ResearchBrief>) }; }
  catch { return empty; }
}

export function writeResearchBrief(projectId: string, brief: ResearchBrief) {
  localStorage.setItem(briefKey(projectId), JSON.stringify({ ...brief, updatedAt: new Date().toISOString() }));
}

export function sourceTypeLabel(type: LiteratureSource["sourceType"]) {
  return ({ journal: "Artikel jurnal", book: "Buku", conference: "Prosiding konferensi", report: "Laporan", other: "Lainnya" })[type];
}
