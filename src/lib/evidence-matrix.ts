export type EvidenceClaimStatus = "supported" | "partial" | "unsupported";
export type EvidenceClaim = {
  id: string;
  claim: string;
  section: string;
  status: EvidenceClaimStatus;
  sourceId: string;
  fileName: string;
  pageNumber: number | null;
  evidenceNote: string;
  createdAt: string;
  updatedAt: string;
};

const key = (projectId: string) => `cumlaude.evidence-matrix.${projectId}.v1`;

export function readEvidenceClaims(projectId: string): EvidenceClaim[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(localStorage.getItem(key(projectId)) || "[]");
    return Array.isArray(value) ? value as EvidenceClaim[] : [];
  } catch { return []; }
}

export function writeEvidenceClaims(projectId: string, claims: EvidenceClaim[]) {
  localStorage.setItem(key(projectId), JSON.stringify(claims));
}
