import { useState, useCallback } from "react";
import type { ResearchState, StreamEvent, Step } from "../types";

const INITIAL: ResearchState = {
  status: "idle",
  events: [],
  subQuestions: [],
  briefing: null,
  graph: null,
  error: null,
};

export function useResearch() {
  const [state, setState] = useState<ResearchState>(INITIAL);

  const startResearch = useCallback(async (query: string) => {
    setState({ ...INITIAL, status: "running" });

    const push = (message: string, step: Step) =>
      setState((s: ResearchState) => ({ ...s, events: [...s.events, { message, step }] }));

    try {
      const resp = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!resp.ok || !resp.body) {
        throw new Error(`Server error: ${resp.status}`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const event: StreamEvent = JSON.parse(line.slice(6));

          if (event.type === "status" && event.message && event.step) {
            push(event.message, event.step);
          } else if (event.type === "plan" && event.sub_questions && event.message && event.step) {
            setState((s: ResearchState) => ({
              ...s,
              subQuestions: event.sub_questions!,
              events: [...s.events, { message: event.message!, step: event.step! }],
            }));
          } else if (event.type === "complete" && event.briefing) {
            setState((s: ResearchState) => ({
              ...s,
              status: "done",
              briefing: event.briefing!,
              graph: event.graph ?? null,
            }));
          } else if (event.type === "error" && event.message) {
            setState((s: ResearchState) => ({ ...s, status: "error", error: event.message! }));
          }
        }
      }
    } catch (err) {
      setState((s: ResearchState) => ({ ...s, status: "error", error: String(err) }));
    }
  }, []);

  const reset = useCallback(() => setState(INITIAL), []);

  return { state, startResearch, reset };
}
