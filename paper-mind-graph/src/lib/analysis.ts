/**
 * Shared analysis contract.
 *
 * The AI returns a `PaperAnalysis` object; the dashboard renders it and the
 * knowledge graph is derived deterministically from it (see `buildGraph`).
 * Every field is optional-tolerant at runtime — `normalizeAnalysis` fills in
 * safe defaults so a partial model response can never crash the UI.
 */

export interface PaperDetails {
  title: string;
  authors: string[];
  year: string;
  venue: string;
  doi: string;
  publisher: string;
  paperType: string;
  domain: string;
  pages: string;
  citationCount: string;
  /** Where the citation count / bibliographic data was verified (e.g. "OpenAlex"). */
  citationSource: string;
  /** Canonical record URL for the verified metadata, if any. */
  metadataUrl: string;
  keywords: string[];
}

export interface ExecutiveSummary {
  abstract: string;
  problem: string;
  motivation: string;
  solution: string;
  objectives: string[];
  findings: string[];
  conclusion: string;
}

export type StepKind = "input" | "processing" | "algorithm" | "model" | "output";

export interface MethodStep {
  label: string;
  detail: string;
  kind: StepKind;
}

export interface Methodology {
  overview: string;
  steps: MethodStep[];
}

export interface DatasetInfo {
  name: string;
  size: string;
  source: string;
  domain: string;
  features: string[];
  preprocessing: string[];
}

export interface MetricValue {
  name: string;
  value: number;
  display: string;
}

export interface ComparisonRow {
  method: string;
  metric: string;
  value: number;
  isProposed: boolean;
}

export interface ResultTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface Results {
  summary: string;
  metrics: MetricValue[];
  comparisons: ComparisonRow[];
  tables: ResultTable[];
}

export interface Contribution {
  title: string;
  description: string;
  category: string;
}

export interface KeyComponent {
  name: string;
  category: string;
  description: string;
}

export interface RelatedPaper {
  title: string;
  reason: string;
}

export interface FutureWork {
  gaps: string[];
  limitations: string[];
  futureScope: string[];
  improvements: string[];
  relatedTechnologies: string[];
  relatedPapers: RelatedPaper[];
}

export interface PaperAnalysis {
  details: PaperDetails;
  summary: ExecutiveSummary;
  methodology: Methodology;
  datasets: DatasetInfo[];
  results: Results;
  contributions: Contribution[];
  components: KeyComponent[];
  futureWork: FutureWork;
  keywords: string[];
  oneGlance: string;
  highlights: string[];
}

export interface PaperRecord {
  id: string;
  title: string;
  file_name: string;
  page_count: number;
  paper_text: string;
  analysis: PaperAnalysis;
  created_at: string;
}

/* ------------------------------------------------------------------ */
/* Normalisation helpers                                               */
/* ------------------------------------------------------------------ */

const str = (v: unknown, fallback = ""): string =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : fallback;

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const strArray = (v: unknown): string[] =>
  arr(v)
    .map((x) => str(x))
    .filter(Boolean);

const num = (v: unknown): number => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const parsed = parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const STEP_KINDS: StepKind[] = ["input", "processing", "algorithm", "model", "output"];

export function normalizeAnalysis(raw: unknown): PaperAnalysis {
  const r = (raw ?? {}) as any;
  const d = (r.details ?? {}) as any;
  const s = (r.summary ?? {}) as any;
  const m = (r.methodology ?? {}) as any;
  const res = (r.results ?? {}) as any;
  const fw = (r.futureWork ?? {}) as any;

  const unknown = "Not stated in the paper";

  return {
    details: {
      title: str(d.title, "Untitled research paper"),
      authors: strArray(d.authors),
      year: str(d.year, unknown),
      venue: str(d.venue, unknown),
      doi: str(d.doi, unknown),
      publisher: str(d.publisher, unknown),
      paperType: str(d.paperType, unknown),
      domain: str(d.domain, unknown),
      pages: str(d.pages, unknown),
      citationCount: str(d.citationCount, unknown),
      citationSource: str(d.citationSource),
      metadataUrl: str(d.metadataUrl),
      keywords: strArray(d.keywords),
    },
    summary: {
      abstract: str(s.abstract, unknown),
      problem: str(s.problem, unknown),
      motivation: str(s.motivation, unknown),
      solution: str(s.solution, unknown),
      objectives: strArray(s.objectives),
      findings: strArray(s.findings),
      conclusion: str(s.conclusion, unknown),
    },
    methodology: {
      overview: str(m.overview, unknown),
      steps: arr(m.steps).map((x) => {
        const step = (x ?? {}) as any;
        const kind = str(step.kind).toLowerCase() as StepKind;
        return {
          label: str(step.label, "Step"),
          detail: str(step.detail),
          kind: STEP_KINDS.includes(kind) ? kind : "processing",
        };
      }),
    },
    datasets: arr(r.datasets).map((x) => {
      const ds = (x ?? {}) as any;
      return {
        name: str(ds.name, "Dataset"),
        size: str(ds.size, unknown),
        source: str(ds.source, unknown),
        domain: str(ds.domain, unknown),
        features: strArray(ds.features),
        preprocessing: strArray(ds.preprocessing),
      };
    }),
    results: {
      summary: str(res.summary),
      metrics: arr(res.metrics).map((x) => {
        const mt = (x ?? {}) as any;
        return {
          name: str(mt.name, "Metric"),
          value: num(mt.value),
          display: str(mt.display) || str(mt.value),
        };
      }),
      comparisons: arr(res.comparisons).map((x) => {
        const c = (x ?? {}) as any;
        return {
          method: str(c.method, "Method"),
          metric: str(c.metric, "Score"),
          value: num(c.value),
          isProposed: Boolean(c.isProposed),
        };
      }),
      tables: arr(res.tables).map((x) => {
        const t = (x ?? {}) as any;
        return {
          title: str(t.title, "Table"),
          columns: strArray(t.columns),
          rows: arr(t.rows).map((row) => strArray(row)),
        };
      }),
    },
    contributions: arr(r.contributions).map((x) => {
      const c = (x ?? {}) as any;
      return {
        title: str(c.title, "Contribution"),
        description: str(c.description),
        category: str(c.category, "Novelty"),
      };
    }),
    components: arr(r.components).map((x) => {
      const c = (x ?? {}) as any;
      return {
        name: str(c.name, "Component"),
        category: str(c.category, "Technique"),
        description: str(c.description),
      };
    }),
    futureWork: {
      gaps: strArray(fw.gaps),
      limitations: strArray(fw.limitations),
      futureScope: strArray(fw.futureScope),
      improvements: strArray(fw.improvements),
      relatedTechnologies: strArray(fw.relatedTechnologies),
      relatedPapers: arr(fw.relatedPapers).map((x) => {
        const p = (x ?? {}) as any;
        return { title: str(p.title, "Related work"), reason: str(p.reason) };
      }),
    },
    keywords: strArray(r.keywords),
    oneGlance: str(r.oneGlance),
    highlights: strArray(r.highlights),
  };
}

/* ------------------------------------------------------------------ */
/* Knowledge graph derivation                                          */
/* ------------------------------------------------------------------ */

export type NodeGroup =
  | "root"
  | "problem"
  | "objective"
  | "method"
  | "architecture"
  | "algorithm"
  | "model"
  | "dataset"
  | "result"
  | "metric"
  | "contribution"
  | "keyword"
  | "future"
  | "related";

export interface GraphNode {
  id: string;
  label: string;
  group: NodeGroup;
  detail: string;
  parent: string | null;
  depth: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const clip = (text: string, max = 46) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/** Builds the knowledge graph deterministically from the analysis object. */
export function buildGraph(analysis: PaperAnalysis): KnowledgeGraph {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  const addNode = (n: Omit<GraphNode, "depth">, depth: number) => {
    nodes.push({ ...n, depth });
    if (n.parent) {
      edges.push({
        id: `${n.parent}->${n.id}`,
        source: n.parent,
        target: n.id,
        label: "",
      });
    }
  };

  addNode(
    {
      id: "root",
      label: clip(analysis.details.title || "Research Paper", 40),
      group: "root",
      detail: analysis.oneGlance || analysis.summary.abstract,
      parent: null,
    },
    0,
  );

  const branch = (
    id: string,
    label: string,
    group: NodeGroup,
    detail: string,
    children: { label: string; detail: string; group?: NodeGroup }[],
  ) => {
    if (!detail && children.length === 0) return;
    addNode({ id, label, group, detail, parent: "root" }, 1);
    children.slice(0, 7).forEach((child, i) => {
      addNode(
        {
          id: `${id}-${i}`,
          label: clip(child.label, 34),
          group: child.group ?? group,
          detail: child.detail || child.label,
          parent: id,
        },
        2,
      );
    });
  };

  branch(
    "problem",
    "Problem Statement",
    "problem",
    analysis.summary.problem,
    [{ label: "Motivation", detail: analysis.summary.motivation }].filter((c) => c.detail),
  );

  branch(
    "objectives",
    "Objectives",
    "objective",
    analysis.summary.objectives.join(" · "),
    analysis.summary.objectives.map((o) => ({ label: o, detail: o })),
  );

  branch(
    "methodology",
    "Methodology",
    "method",
    analysis.methodology.overview,
    analysis.methodology.steps.map((s) => ({ label: s.label, detail: s.detail })),
  );

  const algos = analysis.components.filter((c) =>
    /algorithm|technique|math/i.test(c.category),
  );
  branch(
    "algorithms",
    "Algorithms",
    "algorithm",
    algos.map((a) => a.name).join(", "),
    algos.map((a) => ({ label: a.name, detail: a.description })),
  );

  const models = analysis.components.filter((c) =>
    /model|network|framework|librar/i.test(c.category),
  );
  branch(
    "models",
    "Models & Frameworks",
    "model",
    models.map((a) => a.name).join(", "),
    models.map((a) => ({ label: a.name, detail: a.description })),
  );

  branch(
    "datasets",
    "Datasets",
    "dataset",
    analysis.datasets.map((d) => d.name).join(", "),
    analysis.datasets.map((d) => ({
      label: d.name,
      detail: `${d.size} · ${d.source}`,
    })),
  );

  branch(
    "results",
    "Results",
    "result",
    analysis.results.summary,
    analysis.results.metrics.map((mt) => ({
      label: `${mt.name}: ${mt.display}`,
      detail: `${mt.name} reported as ${mt.display}`,
      group: "metric" as NodeGroup,
    })),
  );

  branch(
    "contributions",
    "Contributions",
    "contribution",
    analysis.contributions.map((c) => c.title).join(" · "),
    analysis.contributions.map((c) => ({ label: c.title, detail: c.description })),
  );

  branch(
    "keywords",
    "Keywords",
    "keyword",
    analysis.keywords.join(", "),
    analysis.keywords.map((k) => ({ label: k, detail: k })),
  );

  branch(
    "future",
    "Future Work",
    "future",
    analysis.futureWork.futureScope.join(" · "),
    [
      ...analysis.futureWork.futureScope.map((f) => ({ label: f, detail: f })),
      ...analysis.futureWork.limitations.map((f) => ({
        label: f,
        detail: `Limitation: ${f}`,
      })),
    ],
  );

  branch(
    "related",
    "Related Papers",
    "related",
    analysis.futureWork.relatedPapers.map((p) => p.title).join(" · "),
    analysis.futureWork.relatedPapers.map((p) => ({ label: p.title, detail: p.reason })),
  );

  return { nodes, edges };
}

export const GROUP_COLORS: Record<NodeGroup, string> = {
  root: "var(--color-primary)",
  problem: "var(--color-rose)",
  objective: "var(--color-amber)",
  method: "var(--color-violet)",
  architecture: "var(--color-violet)",
  algorithm: "var(--color-teal)",
  model: "var(--color-primary)",
  dataset: "var(--color-emerald)",
  result: "var(--color-amber)",
  metric: "var(--color-amber)",
  contribution: "var(--color-violet)",
  keyword: "var(--color-teal)",
  future: "var(--color-rose)",
  related: "var(--color-muted-foreground)",
};
