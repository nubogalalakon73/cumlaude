export type ProjectType = "thesis" | "article" | "grant";
export type ProjectDocument = { id: string; title: string; kind: string; status: "draft" | "ready"; parentId?: string | null; };
export type AcademicProject = {
  id: string; title: string; type: ProjectType; field: string; institution: string;
  author: string; supervisor: string; researchQuestion: string; createdAt: string;
  updatedAt: string; documents: ProjectDocument[];\n  academicLevel?: "s1" | "s2" | "s3";\n  chapterCount?: "auto" | 4 | 5 | 6;\n  guidelineRaw?: string;\n  structureSource?: "default" | "guideline";
};

export const PROJECT_STORAGE_KEY = "cumlaude.projects.v1";

export const projectTemplates: Record<ProjectType, { label: string; description: string; documents: { title: string; kind: string }[] }> = {
  thesis: { label: "Skripsi, Tesis & Disertasi", description: "Ruang penelitian bertahap untuk karya ilmiah akhir jenjang sarjana hingga doktoral.", documents: [
    { title: "01 · Identitas dan Arah Penelitian", kind: "research-brief" },
    { title: "02 · Pendahuluan", kind: "chapter" },
    { title: "03 · Tinjauan Pustaka dan Kerangka Teoretis", kind: "chapter" },
    { title: "04 · Metodologi Penelitian", kind: "chapter" },
    { title: "05 · Hasil dan Pembahasan", kind: "chapter" },
    { title: "06 · Simpulan dan Saran", kind: "chapter" },
    { title: "Daftar Pustaka", kind: "bibliography" },
  ]},
  article: { label: "Makalah & Jurnal Ilmiah", description: "Struktur manuskrip untuk makalah akademik, prosiding, dan publikasi jurnal.", documents: [
    { title: "01 · Article Brief", kind: "research-brief" },
    { title: "02 · Abstract", kind: "section" },
    { title: "03 · Introduction", kind: "section" },
    { title: "04 · Methods", kind: "section" },
    { title: "05 · Results", kind: "section" },
    { title: "06 · Discussion", kind: "section" },
    { title: "07 · Conclusion", kind: "section" },
    { title: "References", kind: "bibliography" },
  ]},
  grant: { label: "Proposal Hibah Kompetitif", description: "Kerangka proposal yang menautkan urgensi, kebaruan, metode, luaran, dan rencana anggaran.", documents: [
    { title: "01 · Ringkasan Eksekutif", kind: "section" },
    { title: "02 · Latar Belakang dan Urgensi", kind: "section" },
    { title: "03 · Rumusan Masalah dan Tujuan", kind: "section" },
    { title: "04 · Tinjauan Pustaka dan Kebaruan", kind: "section" },
    { title: "05 · Metode dan Tahapan Penelitian", kind: "section" },
    { title: "06 · Luaran dan Indikator Capaian", kind: "section" },
    { title: "07 · Jadwal dan Rencana Anggaran", kind: "section" },
    { title: "Daftar Pustaka", kind: "bibliography" },
  ]},
};

export function projectTypeLabel(type: ProjectType): string {
  return projectTemplates[type]?.label ?? "Proyek akademik";
}

export function readProjects(): AcademicProject[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PROJECT_STORAGE_KEY) || "[]") as AcademicProject[];
    return parsed.map((project) => ({
      ...project,
      type: project.type === ("academic_paper" as ProjectType) ? "article" : project.type === ("competitive_grant" as ProjectType) ? "grant" : project.type,
    }));
  } catch { return []; }
}
export function writeProjects(projects: AcademicProject[]) {
  window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects));
}
export function makeProject(input: Omit<AcademicProject, "id" | "createdAt" | "updatedAt" | "documents">, customDocuments?: ProjectDocument[]): AcademicProject {
  const now = new Date().toISOString();
  const documents = customDocuments?.length\n    ? customDocuments.map((doc) => ({ ...doc, status: "draft" as const, parentId: doc.parentId ?? null }))\n    : projectTemplates[input.type].documents.map((doc, index) => ({ id: `${index + 1}`, ...doc, status: "draft" as const, parentId: null }));
  return { ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now, documents };
}


export function orderProjectDocuments(documents: ProjectDocument[]): ProjectDocument[] {
  const result: ProjectDocument[] = [];
  const visited = new Set<string>();
  const appendChildren = (parentId: string | null) => {
    documents.filter((item) => (item.parentId ?? null) === parentId).forEach((item) => {
      if (visited.has(item.id)) return;
      visited.add(item.id);
      result.push(item);
      appendChildren(item.id);
    });
  };
  appendChildren(null);
  documents.forEach((item) => {
    if (!visited.has(item.id)) result.push(item);
  });
  return result;
}
