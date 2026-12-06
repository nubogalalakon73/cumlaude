export type CitationStyle = "apa7" | "ieee" | "harvard" | "chicago-author-date";

export const citationStyleOptions: { value: CitationStyle; label: string; detail: string }[] = [
  { value: "apa7", label: "APA 7", detail: "Author-date" },
  { value: "ieee", label: "IEEE", detail: "Numeric" },
  { value: "harvard", label: "Harvard", detail: "Author-date · generic" },
  { value: "chicago-author-date", label: "Chicago", detail: "Author-date" },
];

export function citationStyleLabel(style: CitationStyle) {
  return citationStyleOptions.find((item) => item.value === style)?.label ?? "APA 7";
}

function authorsOf(value: string) {
  return value.split(/\s*;\s*|\s*\|\s*/).map((name) => name.trim()).filter(Boolean);
}

function familyName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] || fullName;
}

function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  const family = parts.pop() || "";
  return { family, given: parts.map((part) => part.split("-").map((bit) => bit[0]?.toUpperCase() + ".").join("-")).join(" ") };
}

function apaAuthors(value: string) {
  const authors = authorsOf(value);
  if (!authors.length) return "Penulis tidak diketahui";
  const formatted = authors.map((author) => {
    const name = initials(author);
    return name.given ? name.family + ", " + name.given : name.family;
  });
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return formatted[0] + ", & " + formatted[1];
  if (formatted.length <= 20) return formatted.slice(0, -1).join(", ") + ", & " + formatted[formatted.length - 1];
  return formatted.slice(0, 19).join(", ") + ", ... " + formatted[formatted.length - 1];
}

export function formatInTextCitation(source: { authors: string; year: string }, style: CitationStyle, index: number) {
  const authors = authorsOf(source.authors);
  const first = familyName(authors[0] || "Penulis tidak diketahui");
  const second = familyName(authors[1] || "");
  const year = source.year || "n.d.";
  if (style === "ieee") return "[" + (index + 1) + "]";
  if (style === "apa7") {
    const label = authors.length > 2 ? first + " et al." : authors.length === 2 ? first + " & " + second : first;
    return "(" + label + ", " + year + ")";
  }
  if (style === "harvard") {
    const label = authors.length > 2 ? first + " et al." : authors.length === 2 ? first + " and " + second : first;
    return "(" + label + " " + year + ")";
  }
  const label = authors.length > 3 ? first + " et al." : authors.length === 2 ? first + " and " + second : first;
  return "(" + label + " " + year + ")";
}

function doiUrl(doi: string) {
  return doi ? (doi.startsWith("http") ? doi : "https://doi.org/" + doi.replace(/^doi:\s*/i, "")) : "";
}

export function formatReference(source: {
  authors: string; year: string; title: string; doi: string; url: string;
  sourceType: string; notes?: string;
}, style: CitationStyle, index: number) {
  const authors = authorsOf(source.authors);
  const year = source.year || "n.d.";
  const title = source.title.trim();
  const link = doiUrl(source.doi) || source.url;
  const apaAuthor = apaAuthors(source.authors);
  const harvardAuthor = authors.length > 1 ? authors.slice(0, -1).map(familyName).join(", ") + " and " + familyName(authors[authors.length - 1]) : familyName(authors[0] || "Penulis tidak diketahui");
  const chicagoAuthor = authors.length > 1 ? familyName(authors[0]) + ", " + authors.slice(1).join(", ") : apaAuthor;
  const venue = source.notes?.match(/(?:Jurnal\/sumber|Journal)\s*:\s*([^\n]+)/i)?.[1]?.trim() || "";
  if (style === "ieee") return "[" + (index + 1) + "] " + authors.join(", ") + (authors.length ? ", " : "") + '"' + title + ',"' + (venue ? " " + venue + "," : "") + " " + year + "." + (link ? " " + link : "");
  if (style === "harvard") return harvardAuthor + " (" + year + ") '" + title + "'." + (venue ? " " + venue + "." : "") + (link ? " Available at: " + link + "." : "");
  if (style === "chicago-author-date") return chicagoAuthor + ". " + year + ". '" + title + "'." + (venue ? " " + venue + "." : "") + (link ? " " + link + "." : "");
  return apaAuthor + " (" + year + "). " + title + "." + (venue ? " " + venue + "." : "") + (link ? " " + link + "." : "");
}

const styleKey = (projectId: string) => "cumlaude.citation-style." + projectId;

export function readCitationStyle(projectId: string): CitationStyle {
  if (typeof window === "undefined") return "apa7";
  const value = window.localStorage.getItem(styleKey(projectId));
  return citationStyleOptions.some((item) => item.value === value) ? value as CitationStyle : "apa7";
}

export function writeCitationStyle(projectId: string, style: CitationStyle) {
  window.localStorage.setItem(styleKey(projectId), style);
}
