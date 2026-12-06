import { NextResponse } from "next/server";
import { extractText, getDocumentProxy, inspectPages } from "unpdf";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_PAGES = 300;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Pilih file PDF terlebih dahulu." }, { status: 400 });
    if (!file.name.toLowerCase().endsWith(".pdf") || file.type && file.type !== "application/pdf") {
      return NextResponse.json({ error: "Format file harus PDF." }, { status: 415 });
    }
    if (file.size < 8 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "Ukuran PDF harus di bawah 20 MB." }, { status: 413 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const signature = new TextDecoder().decode(bytes.slice(0, 5));
    if (signature !== "%PDF-") return NextResponse.json({ error: "File tidak memiliki signature PDF yang valid." }, { status: 415 });

    const pdf = await getDocumentProxy(bytes, { maxImageSize: 16_777_216 });
    if (pdf.numPages > MAX_PAGES) {
      return NextResponse.json({ error: "PDF melebihi batas 300 halaman untuk impor tahap awal." }, { status: 413 });
    }

    const [extracted, inspection] = await Promise.all([
      extractText(pdf, { mergePages: false }),
      inspectPages(pdf),
    ]);
    const rawPages = Array.isArray(extracted.text) ? extracted.text : [String(extracted.text || "")];
    const pages = rawPages.map((text, index) => ({
      pageNumber: index + 1,
      text: String(text || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim(),
    }));
    const scannedPages = inspection.pages
      .map((page, index) => ({ pageNumber: index + 1, textLength: page.textLength, imageCoverage: page.imageCoverage }))
      .filter((page) => page.textLength < 20 && page.imageCoverage > 0.5)
      .map((page) => page.pageNumber);
    const totalCharacters = pages.reduce((sum, page) => sum + page.text.length, 0);
    return NextResponse.json({
      fileName: file.name,
      fileSize: file.size,
      pageCount: pdf.numPages,
      pages,
      totalCharacters,
      scannedPages,
      extractionStatus: totalCharacters > 0 ? "extracted" : "no_text",
      ocrRequired: scannedPages.length > 0 || totalCharacters === 0,
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "PDF gagal diproses." }, { status: 422 });
  }
}
