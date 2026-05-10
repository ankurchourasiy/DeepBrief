import { useState, FormEvent } from "react";
import { Search, Loader2 } from "lucide-react";

interface Props {
  onSubmit: (query: string) => void;
  disabled: boolean;
}

const EXAMPLES = [
  "How does transformer attention actually work under the hood?",
  "What are the tradeoffs between RAG and fine-tuning for LLM customization?",
  "How do vector databases like Pinecone and Weaviate work internally?",
];

export function ResearchInput({ onSubmit, disabled }: Props) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim() && !disabled) onSubmit(query.trim());
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e as unknown as FormEvent);
            }
          }}
          placeholder="What do you want to understand deeply?"
          rows={3}
          disabled={disabled}
          className="w-full bg-card border border-border rounded-xl px-5 py-4 pr-16 text-slate-200 placeholder-slate-500 resize-none focus:outline-none focus:border-accent transition-colors text-base"
        />
        <button
          type="submit"
          disabled={disabled || !query.trim()}
          className="absolute right-4 bottom-4 p-2 rounded-lg bg-accent hover:bg-accent-dim disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {disabled ? (
            <Loader2 className="w-5 h-5 text-white animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-white" />
          )}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => setQuery(ex)}
            disabled={disabled}
            className="text-xs text-slate-500 hover:text-slate-300 border border-border hover:border-slate-600 rounded-full px-3 py-1 transition-colors disabled:opacity-40 text-left"
          >
            {ex.length > 60 ? ex.slice(0, 60) + "…" : ex}
          </button>
        ))}
      </div>
    </div>
  );
}
