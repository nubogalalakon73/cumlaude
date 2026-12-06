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
