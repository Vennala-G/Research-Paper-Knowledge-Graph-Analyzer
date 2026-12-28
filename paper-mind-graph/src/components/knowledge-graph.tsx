import { Download, Focus, Maximize2, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  GROUP_COLORS,
  buildGraph,
  type GraphNode,
  type PaperAnalysis,
} from "@/lib/analysis";
import { Button } from "@/components/ui/button";

interface Positioned extends GraphNode {
  x: number;
  y: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Radial layout: root in the middle, branches on a ring, leaves fanned outward. */
function layout(nodes: GraphNode[]): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = { root: { x: 0, y: 0 } };
  const branches = nodes.filter((n) => n.depth === 1);
  const ring = Math.max(250, branches.length * 42);

  branches.forEach((branch, i) => {
    const angle = (i / branches.length) * Math.PI * 2 - Math.PI / 2;
    pos[branch.id] = { x: Math.cos(angle) * ring, y: Math.sin(angle) * ring };

    const children = nodes.filter((n) => n.parent === branch.id);
    const spread = Math.min(1.15, 0.34 * children.length);
    children.forEach((child, j) => {
      const offset =
        children.length === 1 ? 0 : (j / (children.length - 1) - 0.5) * spread * 2;
      const childAngle = angle + offset;
      const radius = ring + 165 + (j % 2) * 34;
      pos[child.id] = {
        x: Math.cos(childAngle) * radius,
        y: Math.sin(childAngle) * radius,
      };
    });
  });

  return pos;
}

export function KnowledgeGraph({ analysis }: { analysis: PaperAnalysis }) {
  const graph = useMemo(() => buildGraph(analysis), [analysis]);
  const basePositions = useMemo(() => layout(graph.nodes), [graph.nodes]);

  const [positions, setPositions] = useState(basePositions);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["root"]));
  const [selected, setSelected] = useState<string | null>("root");
  const [hovered, setHovered] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 0.72 });

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ id: string | null; startX: number; startY: number } | null>(
    null,
  );
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    setPositions(basePositions);
    setExpanded(new Set(["root"]));
    setSelected("root");
  }, [basePositions]);

  const visibleNodes = useMemo<Positioned[]>(
    () =>
      graph.nodes
        .filter((n) => n.depth === 0 || n.depth === 1 || expanded.has(n.parent ?? ""))
        .map((n) => ({ ...n, ...(positions[n.id] ?? { x: 0, y: 0 }) })),
    [graph.nodes, positions, expanded],
  );

  const visibleIds = useMemo(
    () => new Set(visibleNodes.map((n) => n.id)),
    [visibleNodes],
  );

  const nodeById = useMemo(() => {
    const map: Record<string, Positioned> = {};
    visibleNodes.forEach((n) => (map[n.id] = n));
    return map;
  }, [visibleNodes]);

  /* -------------------- zoom (non-passive wheel) -------------------- */
  const handleWheelRef = useRef((_e: WheelEvent) => {});
  handleWheelRef.current = (e: WheelEvent) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
    const current = viewRef.current;
    const next = clamp(current.k * Math.exp(-dy * 0.0015), 0.25, 2.5);
    const ratio = next / current.k;
    setView({
      k: next,
      x: px - (px - current.x) * ratio,
      y: py - (py - current.y) * ratio,
    });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      handleWheelRef.current(e);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  /* -------------------- drag (nodes + canvas pan) -------------------- */
  const onPointerDown = (e: React.PointerEvent, id: string | null) => {
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = { id, startX: e.clientX, startY: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    dragRef.current = { ...drag, startX: e.clientX, startY: e.clientY };

    if (drag.id) {
      const k = viewRef.current.k;
      setPositions((prev) => ({
        ...prev,
        [drag.id as string]: {
          x: (prev[drag.id as string]?.x ?? 0) + dx / k,
          y: (prev[drag.id as string]?.y ?? 0) + dy / k,
        },
      }));
    } else {
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const toggleNode = useCallback((node: Positioned) => {
    setSelected(node.id);
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      return next;
    });
  }, []);

  const reset = () => {
    setPositions(basePositions);
    setView({ x: 0, y: 0, k: 0.72 });
  };

  /* -------------------- export -------------------- */
  const exportGraph = async (format: "svg" | "png") => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("width", "1600");
    clone.setAttribute("height", "1100");
    clone.setAttribute("viewBox", "-800 -550 1600 1100");
    const source = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });

    if (format === "svg") {
      triggerDownload(URL.createObjectURL(blob), "knowledge-graph.svg");
      return;
    }

    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 1100;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      triggerDownload(canvas.toDataURL("image/png"), "knowledge-graph.png");
    };
    img.src = url;
  };

  const selectedNode = selected ? graph.nodes.find((n) => n.id === selected) : null;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Knowledge Graph</h2>
          <p className="text-xs text-muted-foreground">
            Click a node to expand · drag to move · scroll to zoom
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label="Zoom out"
            onClick={() => setView((v) => ({ ...v, k: clamp(v.k / 1.25, 0.25, 2.5) }))}
          >
            <Minus className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Zoom in"
            onClick={() => setView((v) => ({ ...v, k: clamp(v.k * 1.25, 0.25, 2.5) }))}
          >
            <Plus className="size-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Reset view" onClick={reset}>
            <Focus className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded(new Set(graph.nodes.map((n) => n.id)))}
          >
            <Maximize2 className="size-3.5" /> Expand all
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportGraph("png")}>
            <Download className="size-3.5" /> PNG
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportGraph("svg")}>
            <Download className="size-3.5" /> SVG
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative h-[560px] w-full cursor-grab touch-none bg-aurora active:cursor-grabbing"
        onPointerDown={(e) => onPointerDown(e, null)}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        <svg ref={svgRef} className="size-full" viewBox="-500 -320 1000 640">
          <defs>
            <linearGradient id="kg-edge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.7" />
              <stop offset="100%" stopColor="var(--color-violet)" stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <g
            transform={`translate(${view.x} ${view.y}) scale(${view.k})`}
            style={{ transition: dragRef.current ? "none" : "transform 0.18s ease-out" }}
          >
            {graph.edges
              .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
              .map((edge) => {
                const a = nodeById[edge.source];
                const b = nodeById[edge.target];
                if (!a || !b) return null;
                const active = hovered === edge.target || selected === edge.target;
                return (
                  <path
                    key={edge.id}
                    d={`M ${a.x} ${a.y} Q ${(a.x + b.x) / 2 + (b.y - a.y) * 0.12} ${(a.y + b.y) / 2 - (b.x - a.x) * 0.12} ${b.x} ${b.y}`}
                    fill="none"
                    stroke="url(#kg-edge)"
                    strokeWidth={active ? 2.4 : 1.3}
                    strokeDasharray="6 6"
                    opacity={active ? 1 : 0.5}
                    className="animate-dash"
                  />
                );
              })}

            {visibleNodes.map((node) => {
              const color = GROUP_COLORS[node.group];
              const radius = node.depth === 0 ? 62 : node.depth === 1 ? 40 : 26;
              const isActive = selected === node.id || hovered === node.id;
              const hasChildren = graph.nodes.some((n) => n.parent === node.id);
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x} ${node.y})`}
                  className="cursor-pointer"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onPointerDown(e, node.id);
                  }}
                  onPointerMove={onPointerMove}
                  onPointerUp={endDrag}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleNode(node);
                  }}
                  onMouseEnter={() => setHovered(node.id)}
                  onMouseLeave={() => setHovered(null)}
                >
                  {isActive && (
                    <circle r={radius} fill={color} opacity={0.22}>
                      <animate
                        attributeName="r"
                        values={`${radius};${radius * 1.5};${radius}`}
                        dur="2.4s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                  <circle
                    r={radius}
                    fill={color}
                    fillOpacity={node.depth === 0 ? 1 : node.depth === 1 ? 0.16 : 0.1}
                    stroke={color}
                    strokeWidth={isActive ? 3 : 1.8}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={node.depth === 0 ? 13 : node.depth === 1 ? 11 : 9.5}
                    fontWeight={node.depth <= 1 ? 600 : 500}
                    fill={
                      node.depth === 0 ? "var(--color-primary-foreground)" : "currentColor"
                    }
                    className="pointer-events-none select-none fill-foreground"
                    style={
                      node.depth === 0
                        ? { fill: "var(--color-primary-foreground)" }
                        : undefined
                    }
                  >
                    {wrap(node.label, node.depth === 0 ? 14 : 16).map((line, i, all) => (
                      <tspan
                        key={i}
                        x="0"
                        dy={i === 0 ? -((all.length - 1) * 6) : 12}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                  {hasChildren && node.depth > 0 && (
                    <circle
                      cx={0}
                      cy={radius + 7}
                      r={4}
                      fill={expanded.has(node.id) ? color : "var(--color-background)"}
                      stroke={color}
                      strokeWidth={1.5}
                    />
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {selectedNode && (
          <div className="pointer-events-none absolute bottom-4 left-4 right-4 mx-auto max-w-md rounded-2xl border border-glass-border p-4 glass-panel">
            <p
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: GROUP_COLORS[selectedNode.group] }}
            >
              {selectedNode.group}
            </p>
            <p className="font-display text-sm font-semibold">{selectedNode.label}</p>
            {selectedNode.detail && (
              <p className="mt-1 line-clamp-4 text-xs text-muted-foreground">
                {selectedNode.detail}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > maxChars && line) {
      lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`;
    }
    if (lines.length === 3) break;
  }
  if (line.trim() && lines.length < 3) lines.push(line.trim());
  return lines.slice(0, 3);
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}
