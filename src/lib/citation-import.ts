import type { LiteratureSource } from "@/lib/research-context";

type ImportedReference = Pick<LiteratureSource, "title" | "authors" | "year" | "doi" | "url" | "sourceType" | "notes">;

function sourceType(value: string): LiteratureSource["sourceType"] {
  const type = value.toLowerCase();
  if (type.includes("book")) return "book";
  if (type.includes("conference") || type.includes("proceedings") || type === "cpaper") return "conference";
  if (type.includes("report") || type === "rprt") return "report";
  if (type.includes("journal") || type === "jour" || type === "article") return "journal";
  return "other";
}

function clean(value: string) {
  return value.replace(/[{}]/g, "").replace(/\\\\&/g, "&").replace(/\\\\%/g, "%").replace(/\\\\_/g, "_").replace(/\s+/g, " ").trim();
}

export function parseRis(input: string): ImportedReference[] {
  const records: string[] = [];
  let current: string[] = [];
  for (const line of input.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    if (/^ER\s+-/.test(line.trim())) {
      if (current.length) records.push(current.join("\n"));
      current = [];
    } else if (line.trim()) current.push(line);
  }
  if (current.length) records.push(current.join("\n"));

  return records.map((record) => {
    const fields = new Map<string, string[]>();
    for (const line of record.split("\n")) {
      const match = line.match(/^([A-Z0-9]{2})\s+-\s+(.*)$/);
      if (!match) continue;
      const values = fields.get(match[1]) || [];
      values.push(clean(match[2]));
      fields.set(match[1], values);
    }
    const get = (...keys: string[]) => keys.flatMap((key) => fields.get(key) || []).find(Boolean) || "";
    const authors = [...(fields.get("AU") || []), ...(fields.get("A1") || [])].filter(Boolean).join("; ");
    const type = get("TY");
    return {
      title: get("TI", "T1", "CT"),
      authors,
      year: (get("PY", "Y1").match(/\d{4}/) || [""])[0],
      doi: get("DO"),
      url: get("UR"),
      sourceType: sourceType(type),
      notes: get("JO", "JF", "T2", "BT") ? "Jurnal/sumber: " + get("JO", "JF", "T2", "BT") : "",
    };
  }).filter((item) => item.title);
}

function readBibField(block: string, key: string) {
  const match = block.match(new RegExp("\\b" + key + "\\s*=\\s*", "i"));
  if (!match || match.index === undefined) return "";
  let index = match.index + match[0].length;
  while (/\s/.test(block[index] || "")) index++;
  const opening = block[index];
  if (opening === "{" || opening === '"') {
    const closing = opening === "{" ? "}" : '"';
    let depth = 0;
    let value = "";
    for (; index < block.length; index++) {
      const char = block[index];
      if (char === opening) depth++;
      if (char === closing) {
        depth--;
        if (depth === 0) break;
      }
      if (depth > 0 && !(char === opening && index === match.index + match[0].length)) value += char;
    }
    return clean(value);
  }
  return clean((block.slice(index).match(/^[^,\n]+/) || [""])[0]);
}

export function parseBibTeX(input: string): ImportedReference[] {
  const records: ImportedReference[] = [];
  const starts = [...input.matchAll(/@([a-zA-Z]+)\s*\{/g)];
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i].index ?? 0;
    const end = starts[i + 1]?.index ?? input.length;
    const block = input.slice(start, end);
    const kind = starts[i][1].toLowerCase();
    if (["comment", "preamble", "string"].includes(kind)) continue;
    const rawAuthors = readBibField(block, "author");
    const authors = rawAuthors.split(/\s+and\s+/i).map((name) => name.trim()).filter(Boolean).join("; ");
    const title = readBibField(block, "title");
    if (!title) continue;
    const venue = readBibField(block, "journal") || readBibField(block, "booktitle") || readBibField(block, "publisher");
    records.push({
      title, authors, year: readBibField(block, "year"), doi: readBibField(block, "doi"),
      url: readBibField(block, "url"),
      sourceType: sourceType(kind),
      notes: venue ? "Jurnal/sumber: " + venue : "",
    });
  }
  return records;
}
