import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  Download,
  FileText,
  Loader2,
  Network,
  Printer,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ComponentsSection,
  ContributionsSection,
  DatasetsSection,
  FutureWorkSection,
  KeywordsSection,
  MethodologySection,
  OneGlanceSection,
  PaperDetailsSection,
  ResultsSection,
  SummarySection,
} from "@/components/dashboard/sections";
import { KnowledgeGraph } from "@/components/knowledge-graph";
import { MithraAssistant } from "@/components/mithra-chat";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { normalizeAnalysis, type PaperAnalysis } from "@/lib/analysis";
import { getOwnerKey } from "@/lib/owner-key";
import { getPaper } from "@/lib/paper-store.functions";

export const Route = createFileRoute("/paper/$id")({
  head: () => ({
    meta: [
      { title: "Paper analysis · Knowledge Graph Analyzer" },
      {
        name: "description",
        content:
          "An AI-generated dashboard of this research paper: summary, methodology, datasets, results, contributions and an interactive knowledge graph.",
      },
      { property: "og:title", content: "Research paper analysis dashboard" },
      {
        property: "og:description",
        content:
          "Explore this paper's problem, methods, datasets, results and future work as an interactive knowledge graph.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaperDashboard,
});

interface PaperRow {
  id: string;
  title: string;
  file_name: string;
  page_count: number;
  paper_text: string;
  analysis: unknown;
  created_at: string;
}

const NAV = [
  { id: "graph", label: "Knowledge graph" },
  { id: "glance", label: "One glance" },
  { id: "details", label: "Paper details" },
  { id: "summary", label: "Summary" },
  { id: "methodology", label: "Methodology" },
  { id: "datasets", label: "Datasets" },
  { id: "results", label: "Results" },
  { id: "contributions", label: "Contributions" },
  { id: "components", label: "Components" },
  { id: "future", label: "Future work" },
  { id: "keywords", label: "Keywords" },
];

function PaperDashboard() {
  const { id } = Route.useParams();
  const [askSeed, setAskSeed] = useState(0);
  const fetchPaper = useServerFn(getPaper);

  const { data, isLoading, error } = useQuery({
    queryKey: ["paper", id],
    queryFn: async () => {
      const ownerKey = getOwnerKey();
      const row = await fetchPaper({ data: { id, ownerKey } });
      return row as unknown as PaperRow;
    },
  });

  const analysis: PaperAnalysis | null = useMemo(
    () => (data ? normalizeAnalysis(data.analysis) : null),
    [data],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-aurora">
        <div className="text-center">
          <Loader2 className="mx-auto size-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  if (error || !data || !analysis) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-aurora px-5">
        <div className="max-w-md text-center">
          <h1 className="font-display text-2xl font-semibold">Analysis not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "This paper is no longer available."}
          </p>
          <Button asChild className="mt-6">
            <Link to="/">
              <ArrowLeft className="size-4" />
              Analyse another paper
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(analysis, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${data.file_name.replace(/\.pdf$/i, "")}-analysis.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-aurora pb-24">
      <header className="no-print sticky top-0 z-30 border-b border-border glass-panel">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card transition-colors hover:bg-accent"
            aria-label="Back to upload"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-sm font-semibold sm:text-base">
              {analysis.details.title}
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              <FileText className="mr-1 inline size-3" />
              {data.file_name} · {data.page_count} pages
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={downloadJson}>
              <Download className="size-4" />
              <span className="hidden sm:inline">JSON</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="size-4" />
              <span className="hidden sm:inline">Print</span>
            </Button>
            <ThemeToggle />
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-2.5 scrollbar-slim sm:px-6">
          {NAV.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <section
          id="graph"
          className="scroll-mt-32 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5"
        >
          <header className="mb-4 flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Network className="size-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Central view
              </p>
              <h2 className="font-display text-xl font-semibold">Knowledge Graph</h2>
            </div>
          </header>
          <KnowledgeGraph analysis={analysis} />
        </section>

        <OneGlanceSection
          oneGlance={analysis.oneGlance}
          highlights={analysis.highlights}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <PaperDetailsSection details={analysis.details} />
          <SummarySection summary={analysis.summary} />
        </div>

        <MethodologySection methodology={analysis.methodology} />
        <DatasetsSection datasets={analysis.datasets} />
        <ResultsSection results={analysis.results} />

        <div className="grid gap-6 lg:grid-cols-2">
          <ContributionsSection contributions={analysis.contributions} />
          <ComponentsSection components={analysis.components} />
        </div>

        <FutureWorkSection futureWork={analysis.futureWork} />
        <KeywordsSection
          keywords={analysis.keywords}
          onSelect={() => setAskSeed((n) => n + 1)}
        />
      </main>

      <MithraAssistant
        key={askSeed}
        paperTitle={analysis.details.title}
        paperText={data.paper_text}
      />
    </div>
  );
}
