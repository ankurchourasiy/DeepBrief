import { useRef, useEffect, useState, useCallback } from "react";
import ForceGraph2D, { ForceGraphMethods } from "react-force-graph-2d";
import type { GraphData, GraphNode } from "../types";

interface Props {
  data: GraphData;
}

const NODE_COLORS: Record<string, string> = {
  root: "#6366f1",
  question: "#3b82f6",
  finding_high: "#22c55e",
  finding_medium: "#f59e0b",
  finding_low: "#ef4444",
};

const HEIGHT = 520;

function nodeColor(node: GraphNode): string {
  if (node.type === "root") return NODE_COLORS.root;
  if (node.type === "question") return NODE_COLORS.question;
  return NODE_COLORS[`finding_${node.confidence ?? "medium"}`] ?? NODE_COLORS.finding_medium;
}

function wrapLabel(text: string, maxWidth: number, ctx: CanvasRenderingContext2D): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function GraphView({ data }: Props) {
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);

  // Measure container so canvas fills it correctly
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setWidth(w);
    });
    ro.observe(containerRef.current);
    setWidth(containerRef.current.getBoundingClientRect().width || 800);
    return () => ro.disconnect();
  }, []);

  // Configure D3 forces for proper spread, then reheat
  useEffect(() => {
    const timer = setTimeout(() => {
      const fg = fgRef.current;
      if (!fg) return;
      // Strong repulsion keeps nodes from collapsing
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (fg.d3Force("charge") as any)?.strength(-600);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (fg.d3Force("link") as any)?.distance(140).iterations(4);
      fg.d3ReheatSimulation();
    }, 100);
    return () => clearTimeout(timer);
  }, [data, width]);

  const paintNode = useCallback((node: object, ctx: CanvasRenderingContext2D) => {
    const n = node as GraphNode & { x: number; y: number };
    if (n.x == null || n.y == null) return;

    const r = Math.sqrt((n.val ?? 10) * 4);
    const color = nodeColor(n);
    const fontSize = n.type === "root" ? 12 : n.type === "question" ? 10 : 9;

    // Outer glow ring
    ctx.shadowColor = color;
    ctx.shadowBlur = n.type === "root" ? 22 : 12;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color + "30";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = n.type === "root" ? 3 : 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Inner fill
    ctx.beginPath();
    ctx.arc(n.x, n.y, r * 0.6, 0, 2 * Math.PI);
    ctx.fillStyle = color + "80";
    ctx.fill();

    // Label below node
    ctx.font = `${n.type === "root" ? "bold " : ""}${fontSize}px Inter,system-ui,sans-serif`;
    ctx.fillStyle = n.type === "root" ? "#ffffff" : "#e2e8f0";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const maxW = 110;
    const lines = wrapLabel(n.label, maxW, ctx);
    const lineH = fontSize + 2;
    lines.forEach((line, i) => {
      ctx.fillText(line, n.x, n.y + r + 6 + i * lineH);
    });
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl overflow-hidden border border-border"
      style={{ height: HEIGHT, background: "#080810" }}
    >
      <ForceGraph2D
        ref={fgRef}
        width={width}
        height={HEIGHT}
        graphData={data as { nodes: object[]; links: object[] }}
        nodeCanvasObject={paintNode}
        nodeCanvasObjectMode={() => "replace"}
        linkColor={() => "#2a2a50"}
        linkWidth={2}
        linkDirectionalArrowLength={7}
        linkDirectionalArrowRelPos={1}
        linkDirectionalArrowColor={() => "#4040a0"}
        backgroundColor="#080810"
        cooldownTicks={200}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.25}
        enableNodeDrag
        enableZoomInteraction
        enablePanInteraction
        onEngineStop={() => fgRef.current?.zoomToFit(400, 80)}
      />

      {/* Legend */}
      <div className="absolute bottom-3 left-3 flex flex-wrap gap-2 text-xs text-slate-400 pointer-events-none">
        {[
          { color: NODE_COLORS.root, label: "Query" },
          { color: NODE_COLORS.question, label: "Sub-question" },
          { color: NODE_COLORS.finding_high, label: "High confidence" },
          { color: NODE_COLORS.finding_medium, label: "Medium confidence" },
          { color: NODE_COLORS.finding_low, label: "Low confidence" },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1.5 bg-black/50 px-2 py-0.5 rounded-full backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
