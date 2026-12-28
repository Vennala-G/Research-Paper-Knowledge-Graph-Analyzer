/**
 * Real bibliographic metadata lookup (server-side only).
 *
 * The PDF text almost never contains a citation count, so we resolve the paper
 * against public scholarly indexes — OpenAlex first (it exposes
 * `cited_by_count`), Crossref as a fallback for canonical metadata.
 * Anything we cannot verify is left untouched so the UI never shows a guess.
 */

export interface ScholarlyRecord {
  doi: string;
  title: string;
  authors: string[];
  year: string;
  venue: string;
  publisher: string;
  citationCount: number | null;
  source: "OpenAlex" | "Crossref" | null;
  url: string;
}

const MAILTO = "papermind-local-research-analyzer";

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const similar = (a: string, b: string) => {
  const A = new Set(norm(a).split(" ").filter(Boolean));
  const B = new Set(norm(b).split(" ").filter(Boolean));
  if (A.size === 0 || B.size === 0) return 0;
  let hit = 0;
  A.forEach((w) => {
    if (B.has(w)) hit++;
  });
  return hit / Math.max(A.size, B.size);
};

async function getJson(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": `paper-analyzer (${MAILTO})` },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function fromOpenAlex(w: any): ScholarlyRecord {
  return {
    doi: String(w.doi ?? "").replace(/^https?:\/\/doi\.org\//i, ""),
    title: String(w.display_name ?? w.title ?? ""),
    authors: (w.authorships ?? [])
      .map((a: any) => String(a?.author?.display_name ?? ""))
      .filter(Boolean),
    year: w.publication_year ? String(w.publication_year) : "",
    venue: String(
      w.primary_location?.source?.display_name ?? w.host_venue?.display_name ?? "",
    ),
    publisher: String(
      w.primary_location?.source?.host_organization_name ?? w.host_venue?.publisher ?? "",
    ),
    citationCount:
      typeof w.cited_by_count === "number" ? w.cited_by_count : null,
    source: "OpenAlex",
    url: String(w.id ?? ""),
  };
}

function fromCrossref(m: any): ScholarlyRecord {
  return {
    doi: String(m.DOI ?? ""),
    title: String(m.title?.[0] ?? ""),
    authors: (m.author ?? [])
      .map((a: any) => [a.given, a.family].filter(Boolean).join(" ").trim())
      .filter(Boolean),
    year: String(
      m.issued?.["date-parts"]?.[0]?.[0] ?? m["published-print"]?.["date-parts"]?.[0]?.[0] ?? "",
    ),
    venue: String(m["container-title"]?.[0] ?? m.event?.name ?? ""),
    publisher: String(m.publisher ?? ""),
    citationCount:
      typeof m["is-referenced-by-count"] === "number" ? m["is-referenced-by-count"] : null,
    source: "Crossref",
    url: String(m.URL ?? ""),
  };
}

/** Extracts a DOI from raw paper text, if one is printed on the page. */
export function findDoiInText(text: string): string {
  const m = text.match(/\b10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+\b/);
  return m ? m[0].replace(/[.,;)]+$/, "") : "";
}

export async function lookupScholarly(
  title: string,
  doiHint: string,
): Promise<ScholarlyRecord | null> {
  const doi = (doiHint || "").replace(/^https?:\/\/doi\.org\//i, "").trim();

  if (doi && /^10\./.test(doi)) {
    const oa = await getJson(
      `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}?mailto=${MAILTO}`,
    );
    if (oa?.id) return fromOpenAlex(oa);
    const cr = await getJson(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
    if (cr?.message?.DOI) return fromCrossref(cr.message);
  }

  const clean = title.trim();
  if (clean.length < 12) return null;

  const oaSearch = await getJson(
    `https://api.openalex.org/works?filter=title.search:${encodeURIComponent(clean)}&per-page=5&mailto=${MAILTO}`,
  );
  const oaHit = (oaSearch?.results ?? []).find(
    (w: any) => similar(clean, String(w.display_name ?? "")) >= 0.8,
  );
  if (oaHit) return fromOpenAlex(oaHit);

  const crSearch = await getJson(
    `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(clean)}&rows=5&mailto=${MAILTO}`,
  );
  const crHit = (crSearch?.message?.items ?? []).find(
    (m: any) => similar(clean, String(m.title?.[0] ?? "")) >= 0.8,
  );
  if (crHit) return fromCrossref(crHit);

  return null;
}
