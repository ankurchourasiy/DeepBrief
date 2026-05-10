import { useResearch } from "./hooks/useResearch";
import { ResearchInput } from "./components/ResearchInput";
import { ProgressFeed } from "./components/ProgressFeed";
import { BriefingView } from "./components/BriefingView";

export default function App() {
  const { state, startResearch, reset } = useResearch();
  const isRunning = state.status === "running";
  const isDone = state.status === "done";
  const hasActivity = isRunning || isDone || state.status === "error";

  return (
    <div className="min-h-screen bg-surface text-slate-100">
      <div className="max-w-4xl mx-auto px-4 py-16 space-y-12">
        {/* Hero */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border text-xs text-slate-500 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            AI Research Agent
          </div>
          <h1 className="text-4xl font-bold tracking-tight">
            Deep<span className="text-accent">Brief</span>
          </h1>
          <p className="text-slate-400 max-w-lg mx-auto text-sm leading-relaxed">
            Decomposes your query into sub-questions, searches the web in parallel,
            and synthesizes a grounded briefing through a multi-pass LLM pipeline.
          </p>
        </div>

        {/* Input — always visible unless done */}
        {!isDone && (
          <ResearchInput onSubmit={startResearch} disabled={isRunning} />
        )}

        {/* Progress stream */}
        {hasActivity && !isDone && <ProgressFeed state={state} />}

        {/* Final briefing */}
        {isDone && state.briefing && (
          <BriefingView briefing={state.briefing} graph={state.graph} onReset={reset} />
        )}

        {/* Architecture note — shown only on idle */}
        {state.status === "idle" && (
          <div className="max-w-3xl mx-auto">
            <div className="border border-border rounded-xl p-6 font-mono text-xs text-slate-500 leading-relaxed">
              <p className="text-slate-400 mb-3">// Pipeline</p>
              <p>User Query</p>
              <p className="pl-4 text-violet-400">→ Query Planner (Claude)      // decomposes into 3-5 sub-questions</p>
              <p className="pl-4 text-blue-400">→ Parallel Search Workers      // async Tavily calls, all at once</p>
              <p className="pl-4 text-amber-400">→ Multi-pass Synthesizer       // Draft → Self-critique → Refine</p>
              <p className="pl-4 text-emerald-400">→ Structured Briefing          // citations, confidence, gaps</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
