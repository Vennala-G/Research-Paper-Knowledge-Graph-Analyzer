import { createServerFn } from "@tanstack/react-start";
import { normalizeAnalysis, type PaperAnalysis } from "./analysis";
import { findDoiInText, lookupScholarly } from "./scholarly.server";

const UNKNOWN = "Not stated in the paper";
function section(text: string, headings: string[]): string {
  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const start = lines.findIndex((line) => headings.some((h) => new RegExp(`^${h}\\s*[:.]?$`, "i").test(line)));
  if (start < 0) return "";
  const nextHeading = /^(introduction|related work|literature review|background|methodology|methods|materials and methods|experiments|results|discussion|conclusion|references|acknowledg(e)?ments)\s*[:.]?$/i;
  return lines.slice(start + 1).filter((line, index) => index < 18 && !nextHeading.test(line)).join(" ").slice(0, 1800);
}
function sentences(text: string, limit = 6): string[] {
  return (text.match(/[^.!?]+[.!?]+/g) ?? []).map((s) => s.trim()).filter((s) => s.length > 35).slice(0, limit);
}
function extractKeywords(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z][a-z-]{4,}/g) ?? [];
  const stop = new Set("which their there these those about using based from with that this have were been into also paper method methods study research results proposed approach analysis data model system through between using".split(" "));
  const counts = new Map<string, number>();
  for (const word of words) if (!stop.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([word]) => word);
}
function localAnalysis(text: string, fileName: string, pageCount: number): PaperAnalysis {
  const lines = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const title = lines.find((line) => line.length > 15 && line.length < 220 && !/^abstract$/i.test(line)) ?? fileName.replace(/\.pdf$/i, "");
  const abstract = section(text, ["abstract"]);
  const intro = section(text, ["introduction"]);
  const methods = section(text, ["methodology", "methods", "materials and methods"]);
  const results = section(text, ["results", "experimental results"]);
  const conclusion = section(text, ["conclusion", "conclusions"]);
  const keywords = extractKeywords(text);
  const findings = sentences(results || conclusion || abstract, 5);
  const objectives = sentences(intro, 4);
  const highlights = sentences(abstract || text.slice(0, 4000), 6);
  const doi = findDoiInText(text) || UNKNOWN;
  return normalizeAnalysis({
    details: { title, authors: [], year: (text.match(/\b(?:19|20)\d{2}\b/) ?? [UNKNOWN])[0], venue: UNKNOWN, doi, publisher: UNKNOWN, paperType: "Research paper", domain: keywords.slice(0, 3).join(", ") || UNKNOWN, pages: String(pageCount), citationCount: "Not verified in offline mode", keywords },
    summary: { abstract: abstract || sentences(text, 5).join(" ") || UNKNOWN, problem: intro || UNKNOWN, motivation: UNKNOWN, solution: methods || UNKNOWN, objectives, findings, conclusion: conclusion || UNKNOWN },
    methodology: { overview: methods || "A dedicated methodology section was not detected. Review the extracted paper text for details.", steps: [
      { label: "Paper input", detail: "Text extracted from the uploaded PDF.", kind: "input" },
      { label: "Problem context", detail: intro || "Introduction section not detected.", kind: "processing" },
      { label: "Methodology", detail: methods || "Methodology section not detected.", kind: "algorithm" },
      { label: "Reported outcomes", detail: results || conclusion || "Results section not detected.", kind: "processing" },
      { label: "Analysis output", detail: "Structured summary and knowledge graph generated from extracted text.", kind: "output" }
    ] },
    results: { summary: results || UNKNOWN, metrics: [], comparisons: [], tables: [] },
    contributions: [], components: [], datasets: [], futureWork: { gaps: [], limitations: [], futureScope: [], improvements: [], relatedTechnologies: [], relatedPapers: [] },
    keywords, oneGlance: (abstract || intro || text).slice(0, 500), highlights
  });
}
export const analyzePaper = createServerFn({ method: "POST" }).inputValidator((input: { text: string; fileName: string; pageCount: number }) => {
  if (!input || typeof input.text !== "string" || input.text.trim().length < 120) throw new Error("We couldn't read enough text from this PDF. It may be a scanned image without a text layer.");
  return { text: input.text.slice(0, 400_000), fileName: String(input.fileName || "research-paper.pdf"), pageCount: Math.max(1, Math.trunc(Number(input.pageCount) || 1)) };
}).handler(async ({ data }): Promise<PaperAnalysis> => {
  const analysis = localAnalysis(data.text, data.fileName, data.pageCount);
  // Optional public scholarly metadata lookup; the app still works fully offline without it.
  try {
    const record = await lookupScholarly(analysis.details.title, analysis.details.doi === UNKNOWN ? "" : analysis.details.doi);
    if (record) {
      const d = analysis.details;
      d.citationCount = record.citationCount === null ? "Not available from index" : record.citationCount.toLocaleString("en-US");
      d.citationSource = record.source ?? ""; d.metadataUrl = record.url;
      if (d.doi === UNKNOWN && record.doi) d.doi = record.doi;
      if (d.year === UNKNOWN && record.year) d.year = record.year;
      if (d.venue === UNKNOWN && record.venue) d.venue = record.venue;
      if (!d.authors.length) d.authors = record.authors;
    }
  } catch { /* Offline mode: keep metadata as not verified. */ }
  return analysis;
});
