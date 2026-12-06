import { NextResponse } from "next/server";

export const runtime = "nodejs";

type CopilotMode = "Kembangkan" | "Diagnosis" | "Perhalus" | "Jelaskan" | "Uji argumen";
type ContextPayload = {
  project: {
    title?: string;
    type?: string;
    field?: string;
    institution?: string;
    researchQuestion?: string;
    author?: string;
    supervisor?: string;
  };
  document: { title?: string; content?: string };
  literatureContext?: string;
  mode: CopilotMode;
  instruction?: string;
};

const requestCounts = new Map<string, { count: number; resetAt: number }>();\n\nconst modeGuidance: Record<CopilotMode, string> = {
  Kembangkan: "Bantu mengembangkan gagasan yang sudah ada. Ajukan struktur, kemungkinan elaborasi, dan pertanyaan pengarah. Jangan mengarang data.",
  Diagnosis: "Diagnosis koherensi, kejelasan, konsistensi istilah, dan kecukupan argumentasi. Tunjukkan masalah beserta alasan dan prioritas perbaikannya.",
  Perhalus: "Perhalus kejelasan, alur, ketepatan diksi, dan keterbacaan akademik tanpa mengubah maksud atau menambahkan klaim baru.",
  Jelaskan: "Jelaskan konsep, istilah, atau bagian naskah dengan bahasa yang jernih. Tandai bagian yang masih ambigu.",
  "Uji argumen": "Uji kekuatan klaim, hubungan premis dan kesimpulan, bukti yang dibutuhkan, asumsi tersembunyi, serta kemungkinan sanggahan."
};

function clean(value: unknown, limit: number): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !model) {
    return NextResponse.json(
      { error: "AI belum dikonfigurasi. Tambahkan OPENAI_API_KEY dan OPENAI_MODEL pada environment server." },
      { status: 503 }
    );
  }

  let body: ContextPayload;
  try {
    body = await request.json() as ContextPayload;
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const allowedModes = Object.keys(modeGuidance);
  if (!body || !allowedModes.includes(body.mode)) {
    return NextResponse.json({ error: "Mode Copilot tidak dikenal." }, { status: 400 });
  }

  const project = body.project ?? {};
  const document = body.document ?? {};
  const context = [
    "RESEARCH CONTEXT",
    `Judul proyek: ${clean(project.title, 300) || "Tidak tersedia"}`,
    `Jenis proyek: ${clean(project.type, 120) || "Tidak tersedia"}`,
    `Bidang: ${clean(project.field, 200) || "Tidak tersedia"}`,
    `Institusi: ${clean(project.institution, 200) || "Tidak tersedia"}`,
    `Pertanyaan penelitian: ${clean(project.researchQuestion, 1500) || "Belum diisi"}`,
    "",
    "LITERATURE CONTEXT (disediakan penulis, belum diverifikasi eksternal)",
    clean(body.literatureContext, 5000) || "Belum ada konteks literatur yang disediakan.",
    "",
    "DOCUMENT CONTEXT",
    `Bagian aktif: ${clean(document.title, 300) || "Tidak diketahui"}`,
    clean(document.content, 9000) || "Naskah bagian ini masih kosong.",
    "",
    "AUTHOR CONTEXT",
    `Penulis: ${clean(project.author, 200) || "Tidak tersedia"}`,
    `Pembimbing/kolaborator: ${clean(project.supervisor, 200) || "Tidak tersedia"}`,
    "",
    "INSTRUKSI PENULIS",
    clean(body.instruction, 2000) || "Tidak ada instruksi tambahan."
  ].join("\n");

  const instructions = [
    "Anda adalah Cumlaude AI, pendamping berpikir akademik yang kritis, jujur, dan membantu penulis mempertahankan kendali intelektual.",
    modeGuidance[body.mode],
    "Gunakan hanya informasi dan sumber yang benar-benar tersedia dalam konteks. Jangan menciptakan referensi, nama penulis, DOI, kutipan, angka, hasil penelitian, atau fakta.",
    "Jika bukti atau konteks tidak tersedia, katakan secara eksplisit apa yang belum tersedia dan ajukan pertanyaan atau kebutuhan verifikasi.",
    "Bedakan observasi terhadap naskah, interpretasi, dan rekomendasi. Pertahankan maksud penulis dan jangan mengklaim telah memverifikasi literatur.",
    "Berikan jawaban terstruktur dan praktis dalam bahasa Indonesia. Jangan menulis ulang seluruh naskah kecuali diminta."
  ].join("\n");

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        instructions,
        input: [{ role: "user", content: [{ type: "input_text", text: context }] }],
        max_output_tokens: 1400
      }),
      signal: AbortSignal.timeout(45000)
    });

    const result = await response.json() as {
      error?: { message?: string };
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    };
    if (!response.ok) {
      return NextResponse.json(
        { error: response.status === 401 ? "Kunci API tidak diterima. Periksa konfigurasi server." : result.error?.message || "Layanan AI sedang tidak tersedia." },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const answer = result.output?.flatMap((item) => item.content ?? [])
      .filter((item) => item.type === "output_text")
      .map((item) => item.text ?? "")
      .join("\n")
      .trim();

    if (!answer) return NextResponse.json({ error: "AI tidak menghasilkan teks. Silakan coba kembali." }, { status: 502 });
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: "Permintaan AI gagal atau melewati batas waktu. Coba kembali." }, { status: 502 });
  }
}
