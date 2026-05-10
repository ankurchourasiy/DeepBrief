import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from agents.planner import plan_research
from agents.searcher import search_all
from agents.synthesizer import synthesize
from agents.models import ResearchBriefing, SubQuestion

app = FastAPI(title="DeepBrief API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ResearchRequest(BaseModel):
    query: str


def _build_graph(query: str, sub_questions: list[SubQuestion], briefing: ResearchBriefing) -> dict:
    nodes = []
    links = []

    # Root node
    root_label = query if len(query) <= 50 else query[:50] + "…"
    nodes.append({"id": "root", "label": root_label, "type": "root", "val": 28})

    # Sub-question nodes
    for i, sq in enumerate(sub_questions):
        sq_id = f"sq_{i}"
        label = sq.question if len(sq.question) <= 55 else sq.question[:55] + "…"
        nodes.append({"id": sq_id, "label": label, "type": "question", "val": 14})
        links.append({"source": "root", "target": sq_id, "label": "explores"})

    # Finding nodes — link to the most word-similar sub-question
    for i, finding in enumerate(briefing.key_findings):
        f_id = f"finding_{i}"
        nodes.append({
            "id": f_id,
            "label": finding.topic,
            "type": "finding",
            "confidence": finding.confidence,
            "val": 9,
        })

        f_words = set(finding.topic.lower().split())
        best_sq, best_score = 0, -1
        for j, sq in enumerate(sub_questions):
            sq_words = set(sq.question.lower().split())
            score = len(f_words & sq_words)
            if score > best_score:
                best_score, best_sq = score, j

        source = f"sq_{best_sq}" if best_score > 0 else "root"
        links.append({"source": source, "target": f_id, "label": "reveals"})

    return {"nodes": nodes, "links": links}


def _sse(type: str, payload: dict) -> str:
    return f"data: {json.dumps({'type': type, **payload})}\n\n"


async def _stream(query: str):
    try:
        yield _sse("status", {"step": "planning", "message": "Planning research strategy..."})

        plan = await plan_research(query)
        yield _sse(
            "plan",
            {
                "step": "searching",
                "sub_questions": [sq.model_dump() for sq in plan.sub_questions],
                "message": f"Identified {len(plan.sub_questions)} sub-questions. Searching in parallel...",
            },
        )

        for sq in plan.sub_questions:
            yield _sse("status", {"step": "searching", "message": f"Searching: {sq.question}"})

        results = await search_all(plan.sub_questions)
        yield _sse(
            "status",
            {
                "step": "synthesizing",
                "message": f"Retrieved {len(results)} sources. Drafting briefing...",
            },
        )

        yield _sse("status", {"step": "synthesizing", "message": "Self-critiquing draft..."})
        yield _sse("status", {"step": "synthesizing", "message": "Refining final briefing..."})

        briefing = await synthesize(query, plan.sub_questions, results)
        graph = _build_graph(query, plan.sub_questions, briefing)

        yield _sse("complete", {"briefing": briefing.model_dump(), "graph": graph})

    except Exception as exc:
        yield _sse("error", {"message": str(exc)})


@app.post("/research")
async def research(request: ResearchRequest):
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    return StreamingResponse(
        _stream(request.query),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/health")
async def health():
    return {"status": "ok"}
