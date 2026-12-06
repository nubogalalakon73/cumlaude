export type ExtractedPdfPage = { pageNumber: number; text: string };
export type PdfLibraryRecord = {
  id: string;
  projectId: string;
  sourceId: string;
  fileName: string;
  blob: Blob;
  pages: ExtractedPdfPage[];
  pageCount: number;
  totalCharacters: number;
  scannedPages: number[];
  createdAt: string;
};

const DB_NAME = "cumlaude-research-library";
const STORE_NAME = "pdf-documents";
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB tidak tersedia di browser ini."));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Database PDF tidak dapat dibuka."));
  });
}

export async function savePdfRecord(record: PdfLibraryRecord) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("PDF gagal disimpan."));
    transaction.onabort = () => reject(transaction.error || new Error("Penyimpanan PDF dibatalkan."));
  });
  db.close();
}

export async function readPdfRecord(id: string): Promise<PdfLibraryRecord | null> {
  const db = await openDatabase();
  const record = await new Promise<PdfLibraryRecord | null>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve((request.result as PdfLibraryRecord | undefined) ?? null);
    request.onerror = () => reject(request.error || new Error("PDF tidak dapat dibaca."));
  });
  db.close();
  return record;
}

export async function deletePdfRecord(id: string) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("PDF gagal dihapus."));
  });
  db.close();
}


export type EvidenceHit = {
  recordId: string;
  sourceId: string;
  fileName: string;
  pageNumber: number;
  text: string;
  score: number;
};

export async function listPdfRecords(projectId: string): Promise<PdfLibraryRecord[]> {
  const db = await openDatabase();
  const records = await new Promise<PdfLibraryRecord[]>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve((request.result as PdfLibraryRecord[]).filter((record) => record.projectId === projectId));
    request.onerror = () => reject(request.error || new Error("Daftar PDF tidak dapat dibaca."));
  });
  db.close();
  return records;
}

function evidenceTerms(query: string) {
  return [...new Set(query.toLowerCase().match(/[\\p{L}\\p{N}]{3,}/gu) || [])]
    .filter((term) => !["yang", "dan", "dari", "untuk", "dengan", "pada", "dalam", "atau", "the", "and", "for", "with"].includes(term));
}

export async function searchPdfEvidence(projectId: string, query: string, limit = 8): Promise<EvidenceHit[]> {
  const terms = evidenceTerms(query);
  if (!terms.length) return [];
  const records = await listPdfRecords(projectId);
  const hits: EvidenceHit[] = [];
  for (const record of records) {
    for (const page of record.pages) {
      const text = page.text.trim();
      if (!text) continue;
      const normalized = text.toLowerCase();
      let score = 0;
      for (const term of terms) {
        const matches = normalized.match(new RegExp(term.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&"), "gu"));
        if (matches) score += Math.min(matches.length, 5) * (term.length >= 7 ? 2 : 1);
      }
      if (score > 0) hits.push({ recordId: record.id, sourceId: record.sourceId, fileName: record.fileName, pageNumber: page.pageNumber, text, score });
    }
  }
  return hits.sort((a, b) => b.score - a.score || a.fileName.localeCompare(b.fileName) || a.pageNumber - b.pageNumber).slice(0, Math.max(1, Math.min(limit, 20)));
}

export function formatEvidenceContext(hits: EvidenceHit[], maxCharacters = 12000) {
  let remaining = maxCharacters;
  const lines: string[] = [];
  for (const hit of hits) {
    const excerpt = hit.text.slice(0, Math.min(2600, remaining));
    if (!excerpt) continue;
    lines.push(`[Sumber: ${hit.fileName} | Halaman PDF: ${hit.pageNumber} | Source ID: ${hit.sourceId}]
${excerpt}`);
    remaining -= excerpt.length;
    if (remaining <= 0) break;
  }
  return lines.join("\n\n").slice(0, maxCharacters);
}
