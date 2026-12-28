import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, FileText, Loader2, Network, Upload } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getOwnerKey } from "@/lib/owner-key";
import { savePaper } from "@/lib/paper-store.functions";
import { analyzePaper } from "@/lib/paper.functions";
import { extractPdfText } from "@/lib/pdf";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Knowledge Graph & Research Paper Analysis" },
      {
        name: "description",
        content:
          "Upload a research paper PDF for evidence-grounded AI analysis, verified citation data, and an interactive knowledge graph.",
      },
      { property: "og:title", content: "AI Knowledge Graph & Research Paper Analysis" },
      {
        property: "og:description",
        content:
          "Upload a research paper PDF for evidence-grounded AI analysis, verified citation data, and an interactive knowledge graph.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const INSTRUCTIONS = [
  "Research papers in PDF format only",
  "Maximum file size: 30 MB",
  "Use a text-based PDF for the most accurate analysis",
  "Tables and multi-column research papers are supported",
];

function Landing() {
  const navigate = useNavigate();
  const analyze = useServerFn(analyzePaper);
  const save = useServerFn(savePaper);
  const inputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<"idle" | "reading" | "analyzing" | "saving">("idle");
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const busy = stage !== "idle";

  const pickFile = useCallback(() => {
    if (!busy) inputRef.current?.click();
  }, [busy]);

  const handleFile = useCallback(
    async (file: File) => {
      if (busy) return;
      setError(null);

      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        setError("Please choose a research paper in PDF format.");
        return;
      }
      if (file.size > 30 * 1024 * 1024) {
        setError("That PDF is larger than 30 MB. Please choose a smaller file.");
        return;
      }

      setFileName(file.name);
      setStage("reading");
      setProgress(0);

      try {
        const extracted = await extractPdfText(file, (ratio) =>
          setProgress(Math.round(ratio * 100)),
        );
        setStage("analyzing");
        const analysis = await analyze({
          data: { text: extracted.text, fileName: file.name, pageCount: extracted.pageCount },
        });

        setStage("saving");
        const saved = await save({
          data: {
            ownerKey: getOwnerKey(),
            title: analysis.details.title,
            fileName: file.name,
            pageCount: extracted.pageCount,
            paperText: extracted.text,
            analysis,
          },
        });
        await navigate({ to: "/paper/$id", params: { id: saved.id } });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong analysing this paper.");
        setStage("idle");
      }
    },
    [analyze, busy, navigate, save],
  );

  return (
    <main className="flex min-h-screen items-center justify-center overflow-hidden bg-aurora px-6 py-8">
      <div className="w-full max-w-4xl animate-rise text-center">
        <div className="mb-5 flex items-center justify-center gap-2.5 text-primary">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-brand-gradient text-primary-foreground shadow-glow">
            <Network className="size-5" />
          </span>
          <span className="font-display text-sm font-semibold text-foreground">KnowledgeGraph AI</span>
        </div>

        <h1 className="mx-auto max-w-4xl font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
          AI Driven Knowledge Graph Construction &amp; Complete Analysis of Research Papers
        </h1>

        <section
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={`mx-auto mt-8 max-w-3xl rounded-[1.75rem] border-2 border-dashed bg-card/90 px-7 py-8 shadow-lift backdrop-blur-xl transition-colors sm:px-12 ${
            dragging ? "border-primary bg-primary-soft" : "border-primary/35"
          }`}
        >
          {busy ? (
            <div className="space-y-4 py-4">
              <Loader2 className="mx-auto size-10 animate-spin text-primary" />
              <h2 className="font-display text-xl font-semibold">
                {stage === "reading"
                  ? `Reading your PDF… ${progress}%`
                  : stage === "analyzing"
                    ? "Creating your real-time paper analysis…"
                    : "Opening your analysis dashboard…"}
              </h2>
              <p className="truncate text-sm text-muted-foreground">{fileName}</p>
              <div className="mx-auto h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-brand-gradient transition-all duration-300"
                  style={{
                    width:
                      stage === "reading"
                        ? `${Math.max(8, progress * 0.55)}%`
                        : stage === "analyzing"
                          ? "78%"
                          : "96%",
                  }}
                />
              </div>
            </div>
          ) : (
            <>
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Upload className="size-6" />
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold">Upload your research paper</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Drag and drop the document here, or choose it from your computer.
              </p>

              <Button size="lg" className="mt-5" onClick={pickFile}>
                <FileText className="size-4" />
                Choose PDF
              </Button>

              <div className="mx-auto mt-6 grid max-w-2xl gap-2 text-left sm:grid-cols-2">
                {INSTRUCTIONS.map((instruction) => (
                  <p key={instruction} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" />
                    {instruction}
                  </p>
                ))}
              </div>
            </>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
              event.target.value = "";
            }}
          />

          {error && (
            <p className="mx-auto mt-5 max-w-xl rounded-2xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
              {error}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}