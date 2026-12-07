import { NextResponse } from "next/server";

export const runtime = "nodejs";

type CopilotMode = "Kembangkan" | "Diagnosis" | "Perhalus" | "Jelaskan" | "Uji argumen" | "Parafrase" | "Perluas" | "Terjemahkan" | "Perbaiki ejaan & tata bahasa" | "Perbaiki tulisan" | "Perpanjang" | "Perpendek" | "Sederhanakan bahasa" | "Tambahkan ringkasan" | "Instruksi bebas" | "Ghostwriter" | "Tanya Pustaka" | "Claim Audit" | "Manuscript Audit" | "Humanize";
type ContextPayload = {
  project: {
    title?: string;
    type?: string;
    field?: string;
    institution?: string;
    researchQuestion?: string;
    author?: string;
    supervisor?: string;
    academicLevel?: string;
    chapterCount?: string | number;
    guidelineRaw?: string;
    structureSource?: string;
  };
  document: { title?: string; content?: string };
  literatureContext?: string;
  evidenceContext?: string;
  researchBrief?: { problem?: string; objectives?: string; questions?: string; scope?: string; approach?: string; keywords?: string };
  literatureSources?: Array<{ title?: string; authors?: string; year?: string; doi?: string; sourceType?: string; notes?: string; evidenceNotes?: string; verification?: string }>;
  mode: CopilotMode;
  instruction?: string;
  tone?: string;
  language?: string;
};

const requestCounts = new Map<string, { count: number; resetAt: number }>();

const modeGuidance: Record<CopilotMode, string> = {
  Kembangkan: "Bantu mengembangkan gagasan yang sudah ada. Ajukan struktur, kemungkinan elaborasi, dan pertanyaan pengarah. Jangan mengarang data.",
  Diagnosis: "Diagnosis koherensi, kejelasan, konsistensi istilah, dan kecukupan argumentasi. Tunjukkan masalah beserta alasan dan prioritas perbaikannya.",
  Perhalus: "Perhalus kejelasan, alur, ketepatan diksi, dan keterbacaan akademik tanpa mengubah maksud atau menambahkan klaim baru.",
  Jelaskan: "Jelaskan konsep, istilah, atau bagian naskah dengan bahasa yang jernih. Tandai bagian yang masih ambigu.",
  "Uji argumen": "Uji kekuatan klaim, hubungan premis dan kesimpulan, bukti yang dibutuhkan, asumsi tersembunyi, serta kemungkinan sanggahan.",
  "Parafrase": "Tulis ulang teks terpilih dengan susunan kalimat berbeda tanpa mengubah makna, tingkat kepastian, atau atribusi sumber.",
  "Perluas": "Kembangkan teks terpilih dengan penjelasan lebih lengkap. Jangan menambah fakta atau bukti yang tidak tersedia.",
  "Terjemahkan": "Terjemahkan teks terpilih secara akurat ke bahasa yang diminta. Pertahankan istilah teknis dan makna akademik.",
  "Perbaiki ejaan & tata bahasa": "Perbaiki ejaan, tanda baca, dan tata bahasa tanpa mengubah substansi.",
  "Perbaiki tulisan": "Perbaiki kejelasan, kohesi, diksi, dan alur kalimat tanpa menambah klaim.",
  "Perpanjang": "Perpanjang teks secara proporsional dengan elaborasi yang memang tersirat. Tandai kebutuhan bukti bila diperlukan.",
  "Perpendek": "Ringkas teks dengan mempertahankan gagasan inti, batasan, dan nuansa penting.",
  "Sederhanakan bahasa": "Sederhanakan struktur dan pilihan kata tanpa menghilangkan ketepatan konsep.",
  "Tambahkan ringkasan": "Buat ringkasan singkat dari teks terpilih tanpa memasukkan informasi baru.",
  "Instruksi bebas": "Ikuti instruksi khusus penulis terhadap teks terpilih. Jika instruksi tidak jelas, minta klarifikasi.",
  "Ghostwriter": "Bantu penulis menyusun draf akademik berdasarkan tujuan penulisan, Research Brief, Literature Library, Evidence Notes, kutipan bukti PDF per halaman, dan konteks bagian aktif. Susun sebagai draf yang dapat ditinjau, bukan naskah final. Setiap klaim berbasis PDF wajib menyebut nama file dan halaman yang tersedia dalam Evidence Context. Jangan membuat sitasi atau referensi. Jika bukti tidak cukup, gunakan penanda [PERLU BUKTI] atau jelaskan kekosongannya.",
  "Tanya Pustaka": "Jawab pertanyaan penulis hanya berdasarkan Evidence Context dan metadata sumber yang diberikan. Setiap jawaban faktual dari PDF harus mencantumkan rujukan ringkas [Nama file, hlm. X]. Bedakan isi eksplisit sumber, sintesis lintas sumber, dan interpretasi. Jika bukti tidak ditemukan atau tidak cukup, katakan secara tegas. Jangan mengarang kutipan, halaman, data, DOI, atau referensi.",
  "Claim Audit": "Lakukan audit keterlacakan klaim akademik secara konservatif. Gunakan hanya daftar klaim dan PDF Evidence Context yang tersedia. Untuk setiap klaim, bedakan: didukung langsung, didukung sebagian, tidak ditemukan bukti, atau terdapat indikasi pertentangan. Kutip nama file dan halaman PDF hanya jika benar-benar tersedia dalam konteks. Jangan menganggap kecocokan kata sebagai bukti dukungan; periksa makna cuplikan, batasan, konteks, dan tingkat kepastian. Jelaskan alasan dan langkah verifikasi. Jika cuplikan tidak cukup, nyatakan tidak dapat dinilai. Jangan mengubah status yang dicatat penulis, jangan membuat skor numerik, dan jangan mengarang sumber, kutipan, atau halaman.",
  "Humanize": "Sunting satu paragraf akademik agar alurnya lebih alami, jelas, dan tidak monoton. Pertahankan secara ketat makna, argumen, tingkat kepastian, sudut pandang, istilah teknis, nama, angka, kutipan, sitasi, dan atribusi sumber. Jangan menambah, mengurangi, atau mengarang fakta, data, contoh, penjelasan, atau referensi. Jangan mengubah posisi argumentatif penulis. Hindari bahasa percakapan dan jangan sengaja membuat kesalahan agar lolos pendeteksi AI. Keluarkan hanya satu paragraf hasil suntingan, tanpa label, pembukaan, atau penjelasan.",
  "Manuscript Audit": "Lakukan diagnosis kritis terhadap manuskrip yang disediakan pada enam dimensi: Research Question Quality (question), Literature Review & Theoretical Framework (literature), Research Design & Methodology (design), Sampling & Data Collection (sampling), Data Analysis (analysis), serta Findings & Implications (findings). Sesuaikan ekspektasi dengan jenis proyek dan jenjang yang tersedia; jangan menerapkan asumsi disertasi pada artikel atau proposal hibah. Hanya gunakan isi naskah, Research Brief, dan metadata literatur yang disediakan. Jangan menganggap metadata sebagai bukti bahwa sumber telah dibaca. Jika teks tidak memuat bagian yang diperlukan, tandai sebagai belum dapat dinilai dan jelaskan konteks apa yang kurang. Jangan menciptakan kutipan, data, referensi, atau persyaratan institusi. Kembalikan JSON valid saja dengan bentuk {\"summary\":\"ringkasan singkat\",\"findings\":[{\"dimension\":\"question|literature|design|sampling|analysis|findings\",\"criterion\":\"kriteria yang diperiksa\",\"severity\":\"critical|major|minor|observation\",\"evidence\":\"kutipan singkat persis dari naskah atau nyatakan tidak tersedia\",\"rationale\":\"alasan diagnosis\",\"recommendation\":\"tindakan revisi yang konkret\",\"documentTitle\":\"judul bagian bila diketahui\"}]}. Jika tidak ada dasar cukup untuk temuan, findings boleh kosong. Hindari skor numerik dan jangan memberi vonis kelulusan."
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
  const brief = body.researchBrief ?? {};
  const sourceContext = (Array.isArray(body.literatureSources) ? body.literatureSources : [])
    .slice(0, 20)
    .map((source, index) => [
      `Sumber ${index + 1}: ${clean(source.title, 300)}`,
      `Penulis/tahun: ${clean(source.authors, 300)} / ${clean(source.year, 20)}`,
      `Jenis/DOI: ${clean(source.sourceType, 80)} / ${clean(source.doi, 200)}`,
      `Status: ${source.verification === "checked" ? "ditandai diperiksa oleh penulis, belum diverifikasi sistem" : "belum diperiksa oleh penulis"}`,
      `Catatan: ${clean(source.notes, 1000)}`,
      `Evidence notes: ${clean(source.evidenceNotes, 1500)}`
    ].join(" "))
    .join(" ")
    .slice(0, 10000);

  const context = [
    "RESEARCH CONTEXT",
    `Judul proyek: ${clean(project.title, 300) || "Tidak tersedia"}`,
    `Jenis proyek: ${clean(project.type, 120) || "Tidak tersedia"}`,
    `Bidang: ${clean(project.field, 200) || "Tidak tersedia"}`,
    `Institusi: ${clean(project.institution, 200) || "Tidak tersedia"}`,
    `Pertanyaan penelitian: ${clean(project.researchQuestion, 1500) || "Belum diisi"}`,
    `Jenjang: ${clean(project.academicLevel, 20) || "Tidak ditentukan"}`,
    `Jumlah BAB: ${clean(String(project.chapterCount ?? ""), 20) || "Otomatis/tidak berlaku"}`,
    `Sumber struktur: ${clean(project.structureSource, 40) || "template bawaan"}`,
    "PEDOMAN STRUKTUR DOKUMEN (otoritas tertinggi; pertahankan urutan, nama bagian, dan penomoran persis; jangan menambah/menghapus BAB atau mengganti label):",
    clean(project.guidelineRaw, 12000) || "Tidak ada pedoman khusus. Ikuti struktur dokumen proyek yang diberikan.",
    `Masalah dan urgensi: ${clean(brief.problem, 2500) || "Belum diisi"}`,
    `Tujuan: ${clean(brief.objectives, 1500) || "Belum diisi"}`,
    `Pertanyaan penelitian terstruktur: ${clean(brief.questions, 2000) || "Belum diisi"}`,
    `Ruang lingkup: ${clean(brief.scope, 1500) || "Belum diisi"}`,
    `Pendekatan/metode: ${clean(brief.approach, 1500) || "Belum diisi"}`,
    `Kata kunci: ${clean(brief.keywords, 500) || "Belum diisi"}`,
    "",
    "LITERATURE CONTEXT (disediakan penulis, belum diverifikasi eksternal)",
    clean(body.literatureContext, 5000) || "Belum ada konteks literatur yang disediakan.",
    "PDF EVIDENCE INDEX (hasil ekstraksi teks PDF; kutip nama file dan nomor halaman persis, jangan menganggap teks ekstraksi bebas kesalahan)",
    clean(body.evidenceContext, 12000) || "Belum ada cuplikan bukti PDF yang diambil untuk pertanyaan ini.",
    "",
    "LITERATURE LIBRARY & EVIDENCE NOTES (metadata dan catatan yang dimasukkan penulis; belum diverifikasi eksternal)",
    sourceContext || "Belum ada sumber dalam Literature Library.",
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
    "Jika pedoman struktur dokumen disediakan, patuhi secara persis urutan, nama bagian, dan penomorannya. Jangan mengubah struktur atas inisiatif sendiri. Struktur pedoman mengalahkan template umum.",
    "Gunakan hanya informasi dan sumber yang benar-benar tersedia dalam konteks. Jangan menciptakan referensi, nama penulis, DOI, kutipan, angka, hasil penelitian, atau fakta. Metadata dan Evidence Notes berasal dari input penulis dan tidak otomatis berarti sumber telah diverifikasi.",
    "Jika bukti atau konteks tidak tersedia, katakan secara eksplisit apa yang belum tersedia dan ajukan pertanyaan atau kebutuhan verifikasi.",
    "Jangan menyimpulkan isi dokumen dari judul file atau metadata. Gunakan hanya cuplikan bukti yang disertakan. Nomor halaman merujuk pada nomor halaman PDF hasil ekstraksi, bukan selalu nomor halaman cetak yang tertera di dalam dokumen.",
    "Bedakan observasi terhadap naskah, interpretasi, dan rekomendasi. Pertahankan maksud penulis dan jangan mengklaim telah memverifikasi literatur.",
    `Gunakan nada yang diminta penulis: ${clean(body.tone, 40) || "Akademik"}.`,
    `Untuk terjemahan, gunakan bahasa tujuan: ${clean(body.language, 40) || "Indonesia"}.`,
    "Untuk aksi pada teks terpilih, keluarkan hanya hasil revisi/terjemahan/ringkasan yang diminta, tanpa pembukaan atau komentar tambahan.",
    `Gunakan nada yang diminta penulis: ${clean(body.tone, 40) || "Akademik"}.`,
    `Untuk terjemahan, gunakan bahasa tujuan: ${clean(body.language, 40) || "Indonesia"}.`,
    "Untuk aksi pada teks terpilih, keluarkan hanya hasil revisi/terjemahan/ringkasan yang diminta, tanpa pembukaan atau komentar tambahan.",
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
      .join(" ")
      .trim();

    if (!answer) return NextResponse.json({ error: "AI tidak menghasilkan teks. Silakan coba kembali." }, { status: 502 });
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: "Permintaan AI gagal atau melewati batas waktu. Coba kembali." }, { status: 502 });
  }
}
