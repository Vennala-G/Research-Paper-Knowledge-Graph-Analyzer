import {
  ArrowRight,
  Beaker,
  BookOpen,
  Boxes,
  Brain,
  Compass,
  Cpu,
  Database,
  FlaskConical,
  GitBranch,
  Layers,
  Library,
  Lightbulb,
  ListChecks,
  Quote,
  Rocket,
  Sigma,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Radar,
  RadarChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  Contribution,
  DatasetInfo,
  ExecutiveSummary,
  FutureWork,
  KeyComponent,
  MethodStep,
  Methodology,
  PaperDetails,
  Results,
} from "@/lib/analysis";

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

export function SectionShell({
  id,
  icon: Icon,
  eyebrow,
  title,
  children,
  className = "",
}: {
  id: string;
  icon: React.ElementType;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6 ${className}`}
    >
      <header className="mb-5 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-5" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {eyebrow}
          </p>
          <h2 className="font-display text-xl font-semibold">{title}</h2>
        </div>
      </header>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background/60 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium">{value || "—"}</p>
    </div>
  );
}

function Bullets({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0)
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2 text-sm leading-relaxed">
          <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* 1 — Paper details                                                   */
/* ------------------------------------------------------------------ */

export function PaperDetailsSection({ details }: { details: PaperDetails }) {
  return (
    <SectionShell id="details" icon={BookOpen} eyebrow="Section 1" title="Paper Details">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label="Title" value={details.title} />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label="Authors" value={details.authors.join(", ")} />
        </div>
        <Field label="Year" value={details.year} />
        <Field label="Journal / Conference" value={details.venue} />
        <Field label="DOI" value={details.doi} />
        <Field label="Publisher" value={details.publisher} />
        <Field label="Paper type" value={details.paperType} />
        <Field label="Research domain" value={details.domain} />
        <Field label="Pages" value={details.pages} />
        <div>
          <Field label="Citation count" value={details.citationCount} />
          {details.citationSource ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Verified via{" "}
              {details.metadataUrl ? (
                <a
                  href={details.metadataUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline underline-offset-2"
                >
                  {details.citationSource}
                </a>
              ) : (
                details.citationSource
              )}
            </p>
          ) : null}
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Metadata is taken verbatim from the PDF and cross-checked against OpenAlex and
        Crossref. Fields that could not be verified are shown as “Not stated in the paper”.
      </p>
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* 2 — Executive summary                                               */
/* ------------------------------------------------------------------ */

export function SummarySection({ summary }: { summary: ExecutiveSummary }) {
  const blocks = [
    { label: "Abstract summary", value: summary.abstract, tone: "primary" },
    { label: "Problem addressed", value: summary.problem, tone: "rose" },
    { label: "Research motivation", value: summary.motivation, tone: "amber" },
    { label: "Proposed solution", value: summary.solution, tone: "violet" },
    { label: "Conclusion", value: summary.conclusion, tone: "teal" },
  ];

  const toneClass: Record<string, string> = {
    primary: "border-l-primary",
    rose: "border-l-rose",
    amber: "border-l-amber",
    violet: "border-l-violet",
    teal: "border-l-teal",
  };

  return (
    <SectionShell
      id="summary"
      icon={Sparkles}
      eyebrow="Section 2"
      title="Executive Summary"
    >
      <div className="space-y-3">
        {blocks.map((block) => (
          <div
            key={block.label}
            className={`rounded-2xl border border-border border-l-4 bg-background/60 p-4 ${toneClass[block.tone]}`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
              {block.label}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed">{block.value}</p>
          </div>
        ))}

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-background/60 p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Target className="size-4 text-primary" /> Main objectives
            </p>
            <Bullets items={summary.objectives} empty="No explicit objectives listed." />
          </div>
          <div className="rounded-2xl border border-border bg-background/60 p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <TrendingUp className="size-4 text-violet" /> Main findings
            </p>
            <Bullets items={summary.findings} empty="No explicit findings listed." />
          </div>
        </div>
      </div>
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* 3 — Methodology pipeline                                            */
/* ------------------------------------------------------------------ */

const STEP_STYLE: Record<MethodStep["kind"], { color: string; icon: React.ElementType }> =
  {
    input: { color: "var(--color-teal)", icon: Layers },
    processing: { color: "var(--color-primary)", icon: Cpu },
    algorithm: { color: "var(--color-amber)", icon: Sigma },
    model: { color: "var(--color-violet)", icon: Brain },
    output: { color: "var(--color-emerald)", icon: Trophy },
  };

export function MethodologySection({ methodology }: { methodology: Methodology }) {
  return (
    <SectionShell
      id="methodology"
      icon={GitBranch}
      eyebrow="Section 3"
      title="Methodology & Architecture"
    >
      <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
        {methodology.overview}
      </p>

      {methodology.steps.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No pipeline could be extracted from this paper.
        </p>
      ) : (
        <ol className="relative space-y-3">
          {methodology.steps.map((step, i) => {
            const style = STEP_STYLE[step.kind];
            const Icon = style.icon;
            return (
              <li key={i} className="relative flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-2xl border-2"
                    style={{ borderColor: style.color, color: style.color }}
                  >
                    <Icon className="size-4" />
                  </span>
                  {i < methodology.steps.length - 1 && (
                    <span
                      className="my-1 w-0.5 flex-1 rounded-full opacity-40"
                      style={{ background: style.color }}
                    />
                  )}
                </div>
                <div className="flex-1 rounded-2xl border border-border bg-background/60 p-4 hover-lift">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold">
                      {i + 1}. {step.label}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{ background: `${style.color}22`, color: style.color }}
                    >
                      {step.kind}
                    </span>
                  </div>
                  {step.detail && (
                    <p className="mt-1.5 text-sm text-muted-foreground">{step.detail}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* 4 — Datasets                                                        */
/* ------------------------------------------------------------------ */

export function DatasetsSection({ datasets }: { datasets: DatasetInfo[] }) {
  return (
    <SectionShell id="datasets" icon={Database} eyebrow="Section 4" title="Datasets">
      {datasets.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No datasets were reported in this paper.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {datasets.map((dataset, i) => (
            <article
              key={i}
              className="rounded-2xl border border-border bg-background/60 p-4 hover-lift"
            >
              <h3 className="font-display text-base font-semibold">{dataset.name}</h3>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <Field label="Size" value={dataset.size} />
                <Field label="Domain" value={dataset.domain} />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Source: </span>
                {dataset.source}
              </p>
              {dataset.features.length > 0 && (
                <div className="mt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Features
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {dataset.features.map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] text-primary"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {dataset.preprocessing.length > 0 && (
                <div className="mt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Preprocessing
                  </p>
                  <Bullets items={dataset.preprocessing} empty="" />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* 5 — Results                                                         */
/* ------------------------------------------------------------------ */

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

export function ResultsSection({ results }: { results: Results }) {
  const metricData = results.metrics.map((m) => ({ name: m.name, value: m.value }));
  const radarData = metricData.slice(0, 6);
  const comparisonData = results.comparisons.map((c) => ({
    name: c.method,
    value: c.value,
    isProposed: c.isProposed,
  }));

  return (
    <SectionShell id="results" icon={TrendingUp} eyebrow="Section 5" title="Results">
      {results.summary && (
        <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
          {results.summary}
        </p>
      )}

      {results.metrics.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {results.metrics.map((metric, i) => (
            <div
              key={`${metric.name}-${i}`}
              className="rounded-2xl border border-border bg-background/60 p-4 text-center hover-lift"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {metric.name}
              </p>
              <p
                className="mt-1 font-display text-2xl font-bold"
                style={{ color: CHART_COLORS[i % CHART_COLORS.length] }}
              >
                {metric.display || metric.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {metricData.length > 0 && (
          <ChartCard title="Reported metrics">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={metricData} margin={{ top: 8, right: 8, bottom: 8, left: -18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {metricData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {radarData.length >= 3 && (
          <ChartCard title="Performance profile">
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--color-border)" />
                <PolarAngleAxis dataKey="name" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis tick={{ fontSize: 10 }} stroke="var(--color-border)" />
                <Radar
                  dataKey="value"
                  stroke="var(--color-chart-2)"
                  fill="var(--color-chart-2)"
                  fillOpacity={0.35}
                />
              </RadarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {comparisonData.length > 0 && (
          <ChartCard title="Comparison with previous methods" wide>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={comparisonData}
                layout="vertical"
                margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={140}
                  tick={{ fontSize: 11 }}
                  stroke="var(--color-muted-foreground)"
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="value" name="Score" radius={[0, 8, 8, 0]}>
                  {comparisonData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        entry.isProposed ? "var(--color-chart-2)" : "var(--color-chart-1)"
                      }
                      fillOpacity={entry.isProposed ? 1 : 0.45}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {results.tables.length > 0 && (
        <div className="mt-6 space-y-5">
          {results.tables.map((table, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-border">
              <p className="border-b border-border bg-muted/60 px-4 py-2 text-sm font-semibold">
                {table.title}
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-background/60">
                    <tr>
                      {table.columns.map((col) => (
                        <th
                          key={col}
                          className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, r) => (
                      <tr key={r} className="border-t border-border">
                        {row.map((cell, c) => (
                          <td key={c} className="px-4 py-2">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {results.metrics.length === 0 &&
        results.comparisons.length === 0 &&
        results.tables.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No quantitative results were reported in this paper.
          </p>
        )}
    </SectionShell>
  );
}

function ChartCard({
  title,
  children,
  wide,
}: {
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-border bg-background/60 p-4 ${wide ? "lg:col-span-2" : ""}`}
    >
      <p className="mb-3 text-sm font-semibold">{title}</p>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 6 — Contributions                                                   */
/* ------------------------------------------------------------------ */

export function ContributionsSection({
  contributions,
}: {
  contributions: Contribution[];
}) {
  return (
    <SectionShell
      id="contributions"
      icon={Lightbulb}
      eyebrow="Section 6"
      title="Main Contributions"
    >
      {contributions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No contributions were extracted.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {contributions.map((c, i) => (
            <article
              key={i}
              className="relative overflow-hidden rounded-2xl border border-border bg-background/60 p-4 hover-lift"
            >
              <span
                className="absolute inset-x-0 top-0 h-1"
                style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
              />
              <span className="inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                {c.category}
              </span>
              <h3 className="mt-2 font-display text-base font-semibold">{c.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{c.description}</p>
            </article>
          ))}
        </div>
      )}
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* 7 — Key components                                                  */
/* ------------------------------------------------------------------ */

const COMPONENT_ICONS: { match: RegExp; icon: React.ElementType }[] = [
  { match: /neural|network/i, icon: Brain },
  { match: /model/i, icon: Boxes },
  { match: /framework/i, icon: Layers },
  { match: /librar/i, icon: Library },
  { match: /math/i, icon: Sigma },
  { match: /algorithm/i, icon: Cpu },
  { match: /technique/i, icon: FlaskConical },
];

export function ComponentsSection({ components }: { components: KeyComponent[] }) {
  return (
    <SectionShell id="components" icon={Beaker} eyebrow="Section 7" title="Key Components">
      {components.length === 0 ? (
        <p className="text-sm text-muted-foreground">No key components were extracted.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {components.map((component, i) => {
            const Icon =
              COMPONENT_ICONS.find((c) => c.match.test(component.category))?.icon ?? Cpu;
            const color = CHART_COLORS[i % CHART_COLORS.length];
            return (
              <div
                key={`${component.name}-${i}`}
                className="rounded-2xl border border-border bg-background/60 p-4 hover-lift"
              >
                <span
                  className="flex size-9 items-center justify-center rounded-xl"
                  style={{ background: `${color}1f`, color }}
                >
                  <Icon className="size-4" />
                </span>
                <p className="mt-2.5 font-display text-sm font-semibold">
                  {component.name}
                </p>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {component.category}
                </p>
                {component.description && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {component.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* 8 — Future work                                                     */
/* ------------------------------------------------------------------ */

export function FutureWorkSection({ futureWork }: { futureWork: FutureWork }) {
  const groups = [
    { label: "Research gaps", items: futureWork.gaps, icon: Compass },
    { label: "Limitations", items: futureWork.limitations, icon: ListChecks },
    { label: "Future scope", items: futureWork.futureScope, icon: Rocket },
    { label: "Possible improvements", items: futureWork.improvements, icon: Lightbulb },
    {
      label: "Related technologies",
      items: futureWork.relatedTechnologies,
      icon: Boxes,
    },
  ];

  return (
    <SectionShell
      id="future"
      icon={Rocket}
      eyebrow="Section 8"
      title="Relations & Future Work"
    >
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((group) => (
          <div
            key={group.label}
            className="rounded-2xl border border-border bg-background/60 p-4"
          >
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <group.icon className="size-4 text-primary" /> {group.label}
            </p>
            <Bullets items={group.items} empty="Nothing reported." />
          </div>
        ))}

        <div className="rounded-2xl border border-border bg-background/60 p-4 md:col-span-2">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Quote className="size-4 text-violet" /> Related papers
          </p>
          {futureWork.relatedPapers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No related papers listed.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {futureWork.relatedPapers.map((paper, i) => (
                <a
                  key={i}
                  href={`https://www.semanticscholar.org/search?q=${encodeURIComponent(paper.title)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-border p-3 transition-colors hover:border-primary hover:bg-primary-soft"
                >
                  <p className="text-sm font-medium">{paper.title}</p>
                  {paper.reason && (
                    <p className="mt-1 text-xs text-muted-foreground">{paper.reason}</p>
                  )}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* 9 & 10 — Keywords + one-glance                                      */
/* ------------------------------------------------------------------ */

export function KeywordsSection({
  keywords,
  onSelect,
}: {
  keywords: string[];
  onSelect?: (keyword: string) => void;
}) {
  return (
    <SectionShell id="keywords" icon={Boxes} eyebrow="Section 9" title="Keywords">
      {keywords.length === 0 ? (
        <p className="text-sm text-muted-foreground">No keywords extracted.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {keywords.map((keyword, i) => {
            const color = CHART_COLORS[i % CHART_COLORS.length];
            return (
              <button
                key={`${keyword}-${i}`}
                type="button"
                onClick={() => onSelect?.(keyword)}
                className="rounded-full border px-3 py-1.5 text-sm font-medium transition-transform hover:scale-105"
                style={{ borderColor: color, color, background: `${color}14` }}
              >
                {keyword}
              </button>
            );
          })}
        </div>
      )}
    </SectionShell>
  );
}

export function OneGlanceSection({
  oneGlance,
  highlights,
}: {
  oneGlance: string;
  highlights: string[];
}) {
  return (
    <section
      id="glance"
      className="scroll-mt-24 overflow-hidden rounded-3xl bg-brand-gradient p-[1.5px] shadow-glow"
    >
      <div className="rounded-[calc(1.5rem-1px)] bg-card p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Section 10 · One glance insight
        </p>
        <p className="mt-3 font-display text-lg leading-relaxed sm:text-xl">
          {oneGlance || "No one-glance summary available."}
        </p>
        {highlights.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-border pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Highlighted sentences
            </p>
            {highlights.map((h, i) => (
              <p
                key={i}
                className="rounded-xl bg-accent-soft/60 px-3 py-2 text-sm italic text-foreground"
              >
                “{h}”
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
