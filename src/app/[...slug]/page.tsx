import Link from "next/link";
import { notFound } from "next/navigation";

const pages: Record<string, { eyebrow: string; title: string; description: string; points: string[] }> = {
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

  return <div className="mx-auto max-w-7xl px-5 py-20 md:py-28">
    <div className="max-w-3xl">
      <p className="text-xs font-bold tracking-[.18em] text-[#1162AC]">{content.eyebrow}</p>
      <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight md:text-6xl">{content.title}</h1>
      <p className="mt-7 text-lg leading-8 text-slate-600">{content.description}</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {content.points.map((point, index) => <div key={point} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="text-sm font-semibold text-[#819DBB]">0{index + 1}</span><p className="mt-3 font-medium">{point}</p></div>)}
      </div>
      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/workspace" className="rounded-full bg-[#1162AC] px-7 py-4 font-semibold text-white">Coba Sekarang ↗</Link>
        <Link href="/" className="rounded-full border border-slate-300 px-7 py-4 font-semibold">Kembali ke beranda</Link>
      </div>
    </div>
  </div>;
}
