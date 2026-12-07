export type AuditSeverity = "critical" | "major" | "minor" | "observation";
export type AuditDimension = "question" | "literature" | "design" | "sampling" | "analysis" | "findings";
export type AuditFinding = {
  id: string; dimension: AuditDimension; criterion: string; severity: AuditSeverity;
  evidence: string; rationale: string; recommendation: string; documentTitle?: string;
};
export type ManuscriptAudit = {
  id: string; projectId: string; createdAt: string; scope: string;
  summary: string; findings: AuditFinding[]; rawReport?: string;
};
export type RevisionTaskStatus = "open" | "in_progress" | "resolved" | "needs_review";
export type RevisionTask = {
  id: string; auditId: string; findingId: string; dimension: AuditDimension;
  title: string; description: string; recommendation: string; documentId: string;
  status: RevisionTaskStatus; createdAt: string; updatedAt: string;
  linkedRevision?: { id: string; version: number; summary: string; createdAt: string; wordCount: number };
};
const auditKey = (id: string) => `cumlaude.manuscript-audit.${id}.v1`;
const taskKey = (id: string) => `cumlaude.revision-tasks.${id}.v1`;
export function readManuscriptAudits(id: string): ManuscriptAudit[] {
  if (typeof window === "undefined") return [];
  try { const value = JSON.parse(localStorage.getItem(auditKey(id)) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; }
}
export function writeManuscriptAudits(id: string, value: ManuscriptAudit[]) { localStorage.setItem(auditKey(id), JSON.stringify(value)); }
export function readRevisionTasks(id: string): RevisionTask[] {
  if (typeof window === "undefined") return [];
  try { const value = JSON.parse(localStorage.getItem(taskKey(id)) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; }
}
export function writeRevisionTasks(id: string, value: RevisionTask[]) { localStorage.setItem(taskKey(id), JSON.stringify(value)); }
