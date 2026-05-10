# DeepBrief — AI-Powered Deep Research Agent

> **Problem**: Every time I need to understand a new topic deeply — a technology, a system, a concept — I spend 2–3 hours in search rabbit holes. I open 20 tabs, read and cross-reference manually, take fragmented notes, and still feel like I've missed something crucial. This shouldn't be this hard.

## What It Does

DeepBrief acts like a senior research analyst. Give it a question; it returns a structured, citation-grounded briefing in ~60 seconds.

**Demo query**: *"What are the tradeoffs between RAG and fine-tuning for LLM customization?"*

---

## Architecture

```
User Query
    │
    ▼
┌─────────────────────────────────────────┐
│  Query Planner (Claude claude-sonnet-4-6)          │
│  Decomposes topic into 3–5 sub-questions│
│  using constrained tool_use output      │
└────────────────┬────────────────────────┘
                 │ sub-questions[]
                 ▼
┌─────────────────────────────────────────┐
│  Parallel Search Workers                │
│  asyncio.gather() → Tavily API          │
│  One async task per sub-question        │
└────────────────┬────────────────────────┘
                 │ SearchResult[]
                 ▼
┌─────────────────────────────────────────┐
│  Multi-pass Synthesizer (Claude)        │
│                                         │
│  Pass 1: Draft briefing with citations  │
│  Pass 2: Self-critique (fact-checker)   │  ← same sources, prompt-cached
│  Pass 3: Structured final output        │
│          via tool_use (Pydantic schema) │
└────────────────┬────────────────────────┘
                 │ ResearchBriefing
                 ▼
┌─────────────────────────────────────────┐
│  SSE Streaming → React Frontend         │
│  Agent log shown in real-time           │
│  Briefing rendered with expandable      │
│  findings, confidence badges, sources   │
└─────────────────────────────────────────┘
```

---

## Key Design Decisions

### 1. Multi-pass synthesis over single-pass
A single LLM call produces confident-sounding output regardless of evidence quality. Three passes force the model to surface its own gaps before producing the final output. The critique pass uses a different system prompt ("fact-checker" persona) to break the anchoring effect.

**Tradeoff**: ~3× latency on the synthesis step. Acceptable for a research tool where quality > speed.

### 2. Parallel async search
All sub-questions are searched concurrently via `asyncio.gather()`. This cuts wall-clock time from O(n) to O(1) on the search step — for 5 sub-questions, ~5× faster than sequential.

**Tradeoff**: Tavily rate limits could cause partial failures. Handled with per-task exception catching that drops failed results rather than crashing the pipeline.

### 3. Structured output via tool_use
The planner and synthesizer both use Claude's `tool_use` with explicit JSON schemas. This gives type-safe, parseable output without prompt engineering fragility.

**Alternative considered**: Asking Claude to return JSON in the text. Rejected because it fails silently on edge cases and requires regex extraction.

### 4. Prompt caching on source content
The large sources block (up to ~15k tokens) is marked with `cache_control: ephemeral` and reused across all three synthesis passes. This reduces cost and latency on passes 2 and 3 significantly.

### 5. SSE over WebSockets
Server-Sent Events are unidirectional and HTTP-native — no upgrade handshake, no connection state. Perfect for a streaming response where the client only needs to receive.

---

## Failure Modes

| Failure | Behavior |
|---|---|
| Tavily returns 0 results for a sub-question | That sub-question contributes no sources; synthesis continues with remaining results |
| Tavily API down entirely | All searches return empty; synthesizer notes lack of sources in gaps/caveats |
| Claude tool_use returns no tool block | `RuntimeError` raised; SSE stream emits `error` event to frontend |
| Network drop mid-stream | React reader loop catches `done=true`; error state shown |
| Query too vague | Planner still generates sub-questions; briefing will have low confidence rating |

---

## Stack

| Layer | Tech | Why |
|---|---|---|
| LLM | Anthropic Claude claude-sonnet-4-6 | Best reasoning quality; native tool_use; prompt caching |
| Search | Tavily API | Designed for LLM pipelines; returns clean text, not HTML |
| Backend | FastAPI + Python | Async-native; `asyncio.gather` for parallel search; SSE via `StreamingResponse` |
| Frontend | React + TypeScript + Tailwind | Type-safe; readable SSE parsing with `ReadableStream` API |

---

## Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- [Anthropic API key](https://console.anthropic.com)
- [Tavily API key](https://tavily.com) (free tier: 1000 searches/month)

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt

# Create .env from example
copy .env.example .env
# Edit .env and add your API keys

uvicorn main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## What I'd Add With More Time

- **Streaming synthesis tokens** — stream Claude's output token-by-token rather than waiting for the full response
- **Source quality scoring** — rank retrieved chunks by embedding similarity before passing to the synthesizer
- **Conversation memory** — let users ask follow-up questions about the same briefing
- **Export** — save briefings as Markdown or PDF
- **Caching** — cache briefings by query hash so identical queries don't re-run the full pipeline

---

*Built for the Damco Builder Challenge — Track A (AI Engineer)*
