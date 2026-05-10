import { useState } from "react";
import {
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Shield,
  AlertTriangle,
  Minus,
  LayoutList,
  Network,
} from "lucide-react";
import type { ResearchBriefing, KeyFinding, GraphData } from "../types";
import { GraphView } from "./GraphView";

interface Props {
  briefing: ResearchBriefing;
  graph: GraphData | null;
  onReset: () => void;
}

function ConfidenceBadge({ level }: { level: "high" | "medium" | "low" }) {
  const styles = {
    high: "bg-emerald-900/40 text-emerald-400 border-emerald-800",
    medium: "bg-amber-900/40 text-amber-400 border-amber-800",
    low: "bg-red-900/40 text-red-400 border-red-800",
  };
  const Icon = level === "high" ? Shield : level === "medium" ? Minus : AlertTriangle;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${styles[level]}`}>
      <Icon className="w-3 h-3" />
      {level}
    </span>
  );
}

function FindingCard({ finding }: { finding: KeyFinding }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <ConfidenceBadge level={finding.confidence as "high" | "medium" | "low"} />
          <span className="text-sm font-medium text-slate-200 truncate">{finding.topic}</span>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0 ml-2" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 ml-2" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 border-t border-border pt-3 space-y-3">
          <p className="text-sm text-slate-300 leading-relaxed">{finding.finding}</p>
          {finding.sources.length > 0 && (
            <div className="space-y-1">
              {finding.sources.map((src, i) => (
                <a
                  key={i}
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-accent hover:text-indigo-300 transition-colors truncate"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  {src}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function BriefingView({ briefing, graph, onReset }: Props) {
  const [view, setView] = useState<"text" | "graph">("text");

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">

      {/* Header card — always visible */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <h2 className="text-xl font-semibold text-slate-100">{briefing.title}</h2>
          <ConfidenceBadge level={briefing.overall_confidence as "high" | "medium" | "low"} />
        </div>
        <p className="text-slate-400 text-sm leading-relaxed">{briefing.executive_summary}</p>

        {/* Text / Mind Map toggle */}
        {graph && (
          <div className="flex gap-1 mt-4 p-1 bg-surface rounded-lg border border-border w-fit">
            <button
              onClick={() => setView("text")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                view === "text"
                  ? "bg-card text-slate-200 shadow-sm"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              Text
            </button>
            <button
              onClick={() => setView("graph")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                view === "graph"
                  ? "bg-card text-slate-200 shadow-sm"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Mind Map
            </button>
          </div>
        )}
      </div>

      {/* Graph view */}
      {view === "graph" && graph && (
        <div className="relative">
          <GraphView data={graph} />
        </div>
      )}

      {/* Text view */}
      {view === "text" && (
        <>
          {/* Key Findings */}
          <div>
            <h3 className="text-xs uppercase tracking-widest text-slate-500 font-mono mb-3">
              Key Findings
            </h3>
            <div className="space-y-2">
              {briefing.key_findings.map((f, i) => (
                <FindingCard key={i} finding={f} />
              ))}
            </div>
          </div>

          {/* Full Synthesis */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-xs uppercase tracking-widest text-slate-500 font-mono mb-4">
              Synthesis
            </h3>
            <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {briefing.synthesis}
            </div>
          </div>

          {/* Gaps & Caveats */}
          {briefing.gaps_and_caveats.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-xs uppercase tracking-widest text-slate-500 font-mono mb-4">
                Gaps & Caveats
              </h3>
              <div className="space-y-3">
                {briefing.gaps_and_caveats.map((g, i) => (
                  <div key={i} className="flex gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-slate-300 font-medium">{g.gap}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{g.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sources */}
          {briefing.sources.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-xs uppercase tracking-widest text-slate-500 font-mono mb-4">
                Sources ({briefing.sources.length})
              </h3>
              <div className="space-y-1.5">
                {briefing.sources.map((src, i) => (
                  <a
                    key={i}
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-slate-400 hover:text-accent transition-colors"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{src}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <button
        onClick={onReset}
        className="w-full py-3 border border-border rounded-xl text-sm text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-colors"
      >
        New Research
      </button>
    </div>
  );
}
