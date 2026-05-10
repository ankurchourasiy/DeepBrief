import { Brain, Globe, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import type { ResearchState, SubQuestion } from "../types";

interface Props {
  state: ResearchState;
}

const STEP_ICONS = {
  planning: Brain,
  searching: Globe,
  synthesizing: Sparkles,
  complete: CheckCircle2,
};

const STEP_COLORS = {
  planning: "text-violet-400",
  searching: "text-blue-400",
  synthesizing: "text-amber-400",
  complete: "text-emerald-400",
};

function SubQuestionList({ items }: { items: SubQuestion[] }) {
  if (!items.length) return null;
  return (
    <div className="ml-6 mt-2 space-y-1.5">
      {items.map((sq, i) => (
        <div key={i} className="flex gap-2 text-xs text-slate-400">
          <span className="text-slate-600 shrink-0">{i + 1}.</span>
          <span>{sq.question}</span>
        </div>
      ))}
    </div>
  );
}

export function ProgressFeed({ state }: Props) {
  const { events, subQuestions, status, error } = state;

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="bg-card border border-border rounded-xl p-5 space-y-3">
        <p className="text-xs uppercase tracking-widest text-slate-500 font-mono mb-4">
          Agent Log
        </p>

        {events.map((ev, i) => {
          const Icon = STEP_ICONS[ev.step] ?? Brain;
          const color = STEP_COLORS[ev.step] ?? "text-slate-400";
          const isLast = i === events.length - 1 && status === "running";

          return (
            <div key={i} className="flex items-start gap-3">
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${color} ${isLast ? "animate-pulse" : ""}`} />
              <div className="flex-1">
                <span className={`text-sm ${isLast ? "text-slate-200" : "text-slate-400"}`}>
                  {ev.message}
                </span>
                {ev.step === "searching" && i === 1 && (
                  <SubQuestionList items={subQuestions} />
                )}
              </div>
            </div>
          );
        })}

        {status === "done" && (
          <div className="flex items-center gap-3 pt-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-sm text-emerald-400">Research complete</span>
          </div>
        )}

        {status === "error" && (
          <div className="flex items-start gap-3 pt-1">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span className="text-sm text-red-400">{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
