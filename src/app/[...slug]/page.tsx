import Link from "next/link";
import { notFound } from "next/navigation";

const pages: Record<string, { eyebrow: string; title: string; description: string; points: string[] }> = {
  "pricing": { eyebrow: "CUMlaude · PRICING", title: "Skema penggunaan sedang disiapkan.", description: "Halaman ini merupakan placeholder. Informasi paket, harga, batas penggunaan, dan ketentuan berlangganan akan diterbitkan setelah model layanan ditetapkan.", points: ["Rincian paket belum dipublikasikan", "Belum ada transaksi atau pembayaran aktif", "Informasi harga akan diperbarui melalui kanal resmi"] },
  "email": { eyebrow: "CUMlaude · EMAIL", title: "Pusat komunikasi sedang disiapkan.", description: "Halaman email ini masih berupa placeholder. Notifikasi, email transaksional, dan preferensi komunikasi belum diaktifkan melalui halaman ini.", points: ["Belum ada pengaturan kampanye email", "Notifikasi mengikuti konfigurasi layanan yang tersedia", "Tidak ada pengiriman email dari halaman placeholder ini"] },
  "fitur/research-context": { eyebrow: "FITUR · RESEARCH CONTEXT", title: "Konteks penelitian menjadi fondasi setiap keputusan.", description: "Research Brief menyimpan masalah, tujuan, pertanyaan, ruang lingkup, pendekatan, dan kata kunci. Literature Library mengelola sumber dan catatan proyek.", points: ["Research Brief per proyek", "Literature Library dengan metadata sumber", "Pencarian OpenAlex dan impor RIS/BibTeX"] },
  "fitur/writing-studio": { eyebrow: "FITUR · WRITING STUDIO", title: "Ruang menulis yang menjaga struktur dan jejak perubahan.", description: "Writing Studio menggabungkan editor akademik, struktur dokumen, sitasi, ekspor, dan riwayat versi. Perubahan naskah tetap berada di tangan penulis.", points: ["Editor naskah dan struktur bab", "Sitasi dan ekspor DOCX/PDF", "Checkpoint dan pemulihan versi dokumen"] },
  "fitur/evidence-intelligence": { eyebrow: "FITUR · EVIDENCE INTELLIGENCE", title: "Hubungkan klaim dengan sumber yang dapat diperiksa.", description: "PDF Evidence dan Evidence Matrix membantu menelusuri teks PDF per halaman, mencatat klaim, dan menautkan bukti. Hasil pencarian bukan validasi kebenaran.", points: ["Impor PDF dan ekstraksi teks per halaman", "Pencarian bukti dengan rujukan halaman", "Evidence Matrix dengan status pemeriksaan penulis"] },
  "fitur/manuscript-audit": { eyebrow: "FITUR · MANUSCRIPT AUDIT", title: "Tinjau naskah melalui enam dimensi penelitian.", description: "Manuscript Audit menyusun temuan, alasan, dan rekomendasi untuk pertanyaan penelitian, literatur, desain, sampling, analisis, serta temuan dan implikasi.", points: ["Audit enam dimensi naskah", "Temuan dan rekomendasi yang dapat ditinjau", "Riwayat audit tersimpan pada proyek"] },
  "fitur/revision-intelligence": { eyebrow: "FITUR · REVISION INTELLIGENCE", title: "Jadikan temuan sebagai pekerjaan revisi yang terlacak.", description: "Revision Intelligence membantu mengubah temuan audit menjadi tugas, menghubungkannya dengan bagian dokumen, dan membandingkan checkpoint dengan naskah terkini.", points: ["Revision Queue dan status tugas", "Tautan ke bagian naskah dan checkpoint", "Perbandingan versi untuk memeriksa perubahan"] },
  "fitur/supervisor-review": { eyebrow: "FITUR · SUPERVISOR REVIEW", title: "Catatan bimbingan tetap terhubung dengan proses penulisan.", description: "Supervisor Review menyediakan catatan, respons penulis, status review, dan Review Pack untuk pertukaran manual. Catatan reviewer tidak mengubah naskah otomatis.", points: ["Catatan dan permintaan revisi", "Respons penulis dan status review", "Ekspor dan impor Review Pack"] },

  "fitur/autocomplete": {
    eyebrow: "FITUR CUMlaude AI",
    title: "Gagasan mengalir, tanpa kehilangan kendali atas tulisan.",
    description: "Ghost-Text Autocomplete membantu memberi kelanjutan kalimat saat Anda menulis. Saran tetap menjadi pilihan penulis, bukan pengganti pertimbangan akademik.",
    points: ["Saran kalimat sesuai konteks paragraf", "Penulis tetap memegang kendali atas setiap perubahan", "Dukungan untuk menjaga alur saat menyusun naskah"]
  },
  "solusi/skripsi-tesis": {
    eyebrow: "UNTUK MAHASISWA",
    title: "Pendampingan menulis skripsi dan tesis yang berangkat dari nalar.",
    description: "Kelola gagasan, susun struktur bab, dan periksa kesinambungan argumentasi tanpa menyerahkan keputusan akademik kepada mesin.",
    points: ["Pengembangan kerangka naskah", "Penajaman rumusan masalah dan tujuan", "Pemeriksaan koherensi antarbagian"]
  },
  "solusi/peneliti": {
    eyebrow: "UNTUK PENELITI DAN DOSEN",
    title: "Waktu riset untuk berpikir, bukan tersesat dalam pekerjaan repetitif.",
    description: "Ruang bantu untuk mengorganisasi gagasan, mengembangkan naskah, serta mempersiapkan komunikasi hasil penelitian.",
    points: ["Pengembangan outline artikel ilmiah", "Perapian alur argumentasi", "Penyuntingan bahasa akademik"]
  },
  "solusi/proposal-hibah": {
    eyebrow: "UNTUK PENGUSUL RISET",
    title: "Bangun proposal yang runtut dari masalah hingga kontribusi.",
    description: "Susun rasional penelitian, tujuan, metode, luaran, dan dampak dalam satu alur yang dapat ditelaah secara kritis.",
    points: ["Pemetaan masalah dan kesenjangan riset", "Penyelarasan tujuan dengan metode", "Penajaman kontribusi dan luaran"]
  },
  "solusi/abstrak-konferensi": {
    eyebrow: "UNTUK PENULIS KONFERENSI",
    title: "Sampaikan inti penelitian dengan ringkas dan terukur.",
    description: "Bantu menyusun abstrak yang memperlihatkan masalah, pendekatan, temuan, dan kontribusi secara proporsional.",
    points: ["Struktur abstrak yang jelas", "Pemeriksaan fokus dan kepadatan informasi", "Penyesuaian dengan panduan konferensi"]
  },
  "solusi/penulisan-medis": {
    eyebrow: "PENULISAN ILMIAH KESEHATAN",
    title: "Kejelasan naskah untuk komunikasi ilmiah kesehatan.",
    description: "Dukungan penyuntingan dan penataan gagasan untuk naskah ilmiah bidang kesehatan. Validitas klinis dan keputusan profesional tetap berada pada penulis dan pakar terkait.",
    points: ["Perapian bahasa dan struktur", "Konsistensi istilah dalam naskah", "Kejelasan penyajian metode dan temuan"]
  },
  "publikasi": {
    eyebrow: "GALERI PUBLIKASI",
    title: "Ruang untuk menampilkan karya dan dampak riset.",
    description: "Halaman ini disiapkan sebagai katalog publikasi, prosiding, dan karya ilmiah Cumlaude AI. Data publikasi nyata dapat ditambahkan setelah verifikasi bibliografis dan izin pemilik karya.",
    points: ["Metadata publikasi dan DOI", "Kategori bidang kajian", "Tautan ke sumber penerbit atau repositori"]
  },
  "institusi": {
    eyebrow: "UNTUK INSTITUSI",
    title: "Dukungan penulisan akademik bagi kampus dan tim riset.",
    description: "Rancang pemanfaatan alat bantu penulisan yang memperhatikan tata kelola, integritas akademik, dan kebutuhan institusi.",
    points: ["Penggunaan untuk program studi dan fakultas", "Pendampingan tim riset", "Prinsip transparansi dan integritas akademik"]
  },
  "ekstensi": {
    eyebrow: "EKSTENSI REFERENSI WEB",
    title: "Simpan sumber bacaan agar mudah ditinjau kembali.",
    description: "Halaman pengenalan alat bantu penyimpanan referensi web. Integrasi ekstensi browser yang dapat dipasang memerlukan pengembangan produk tersendiri.",
    points: ["Pencatatan sumber bacaan", "Pengelompokan referensi", "Akses kembali ke sumber asli"]
  },
  "blog": {
    eyebrow: "WAWASAN AKADEMIK",
    title: "Catatan tentang menulis, riset, dan integritas akademik.",
    description: "Kumpulan panduan dan artikel editorial untuk membantu pembaca memahami proses penulisan akademik dan penggunaan teknologi secara bertanggung jawab.",
    points: ["Merumuskan pertanyaan penelitian", "Membangun argumen dan struktur tulisan", "Menggunakan AI dengan transparan dan kritis"]
  },
  "yang-baru": {
    eyebrow: "PEMBARUAN PRODUK",
    title: "Yang baru di Cumlaude AI.",
    description: "Catatan perkembangan fitur, perbaikan, dan penyempurnaan pengalaman penggunaan Cumlaude AI.",
    points: ["Penyempurnaan antarmuka penulisan", "Pengembangan alur kerja akademik", "Perbaikan navigasi dan aksesibilitas"]
  }
};

function titleFromSlug(slug: string) {
  return slug.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export default async function RoutePage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join("/");
  const page = pages[path];
  const isChangelogDetail = slug[0] === "yang-baru" && slug.length > 1;
  if (!page && !isChangelogDetail) notFound();

  const content = page ?? {
    eyebrow: "CATATAN PEMBARUAN",
    title: titleFromSlug(slug.slice(1).join("-")),
    description: "Catatan ringkas mengenai perkembangan Cumlaude AI. Informasi detail pembaruan akan ditambahkan berdasarkan rilis produk yang telah diterbitkan.",
    points: ["Ringkasan perubahan", "Dampak terhadap alur penggunaan", "Catatan kompatibilitas jika diperlukan"]
  };

  return <div className="relative isolate overflow-hidden bg-[#F6F9FC]"><div className="absolute -right-24 -top-28 h-96 w-96 rounded-full border border-[#DCE6EF]"/><div className="relative mx-auto max-w-7xl px-5 py-14 md:py-20">
    <div className="max-w-3xl">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-[#1162AC]">{content.eyebrow}</p>
      <h1 className="mt-4 max-w-4xl text-[clamp(2.1rem,4.4vw,4rem)] font-semibold leading-[1.06] tracking-[-.055em] text-[#102F50]">{content.title}</h1>
      <p className="mt-5 max-w-2xl text-[14px] leading-8 text-slate-600">{content.description}</p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {content.points.map((point, index) => <div key={point} className="min-h-[165px] rounded-2xl border border-[#DCE6EF] bg-gradient-to-br from-white via-white to-[#F1F6FA] p-6 shadow-[0_18px_46px_-34px_#173B5C70] transition hover:-translate-y-1 hover:border-[#B7CDDF] hover:shadow-[0_24px_50px_-34px_#173B5C80]"><span className="text-[10px] font-extrabold tracking-[.16em] text-[#F04F24]">0{index + 1}</span><p className="mt-5 text-[14px] font-semibold leading-6 text-[#18334D]">{point}</p></div>)}
      </div>
      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/workspace" className="rounded-full bg-[#F04F24] px-6 py-3.5 text-[12px] font-semibold text-white">Coba Sekarang ↗</Link>
        <Link href="/" className="rounded-full border border-[#CBD8E4] bg-white px-6 py-3.5 text-[12px] font-semibold text-[#18334D]">Kembali ke beranda</Link>
      </div>
    </div>
  </div></div>;
}
