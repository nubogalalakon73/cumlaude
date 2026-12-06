import { NextResponse } from "next/server";

export const runtime = "nodejs";

type OpenAlexAuthor = { author?: { display_name?: string } };
type OpenAlexWork = {
  id?: string;
  doi?: string | null;
  display_name?: string;
  publication_year?: number | null;
  authorships?: OpenAlexAuthor[];
  type?: string;
  primary_location?: { source?: { display_name?: string } | null } | null;
  cited_by_count?: number;
};

function normalizeDoi(value: string) {
  return value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "");
}

function mapWork(work: OpenAlexWork) {
  return {
    openalexId: work.id || "",
    title: work.display_name || "",
    authors: (work.authorships || []).map((item) => item.author?.display_name).filter(Boolean).join("; "),
    year: work.publication_year ? String(work.publication_year) : "",
    doi: work.doi ? normalizeDoi(work.doi) : "",
    url: work.doi || work.id || "",
    sourceType: work.type === "book" ? "book" : work.type === "proceedings-article" ? "conference" : "journal",
    journal: work.primary_location?.source?.display_name || "",
    citedByCount: work.cited_by_count ?? 0,
    provider: "OpenAlex",
  };
}

async function queryOpenAlex(url: URL) {
  const apiKey = process.env.OPENALEX_API_KEY;
  if (!apiKey) throw new Error("OPENALEX_API_KEY belum dikonfigurasi pada environment server.");
  url.searchParams.set("api_key", apiKey);
  const response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (!response.ok) throw new Error(response.status === 429 ? "Batas permintaan OpenAlex tercapai. Coba beberapa saat lagi." : "OpenAlex tidak dapat memproses permintaan saat ini.");
  return response.json();
}

export async function GET(request: Request) {
  const incoming = new URL(request.url);
  const query = (incoming.searchParams.get("q") || "").trim().slice(0, 240);
  const doi = normalizeDoi(incoming.searchParams.get("doi") || "");
  if (!query && !doi) return NextResponse.json({ error: "Masukkan kata kunci atau DOI." }, { status: 400 });

  try {
    const base = new URL("https://api.openalex.org/works");
    base.searchParams.set("per_page", "10");
    base.searchParams.set("select", "id,doi,display_name,publication_year,authorships,type,primary_location,cited_by_count");
    if (doi) {
      base.searchParams.set("filter", "doi:" + doi);
    } else {
      base.searchParams.set("search", query);
      base.searchParams.set("sort", "relevance_score:desc");
    }
    const data = await queryOpenAlex(base) as { meta?: { count?: number }; results?: OpenAlexWork[] };
    const works = (data.results || []).map(mapWork);
    return NextResponse.json({ results: works, count: data.meta?.count ?? works.length, provider: "OpenAlex" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Pencarian OpenAlex gagal." }, { status: 502 });
  }
}
