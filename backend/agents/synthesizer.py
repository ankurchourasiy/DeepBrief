import json
import os
from groq import AsyncGroq
from dotenv import load_dotenv
from .models import SearchResult, SubQuestion, ResearchBriefing, KeyFinding, ResearchGap

load_dotenv()
_client = AsyncGroq(api_key=os.environ["GROQ_API_KEY"])

MODEL = "llama-3.3-70b-versatile"

BRIEFING_TOOL = {
    "type": "function",
    "function": {
        "name": "create_briefing",
        "description": "Produce a structured, citation-grounded research briefing.",
        "parameters": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "executive_summary": {
                    "type": "string",
                    "description": "3-5 sentence summary that directly answers the original query",
                },
                "key_findings": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "topic": {"type": "string"},
                            "finding": {"type": "string"},
                            "sources": {
                                "type": "array",
                                "items": {"type": "string"},
                                "description": "URLs from the provided sources that support this finding",
                            },
                            "confidence": {"type": "string", "enum": ["high", "medium", "low"]},
                        },
                        "required": ["topic", "finding", "sources", "confidence"],
                    },
                },
                "synthesis": {
                    "type": "string",
                    "description": "Detailed synthesis connecting all findings (3-5 paragraphs)",
                },
                "gaps_and_caveats": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "gap": {"type": "string"},
                            "reason": {"type": "string"},
                        },
                        "required": ["gap", "reason"],
                    },
                },
                "sources": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "All unique URLs referenced in this briefing",
                },
                "overall_confidence": {"type": "string", "enum": ["high", "medium", "low"]},
            },
            "required": [
                "title",
                "executive_summary",
                "key_findings",
                "synthesis",
                "gaps_and_caveats",
                "sources",
                "overall_confidence",
            ],
        },
    },
}


def _format_sources(results: list[SearchResult]) -> str:
    seen: set[str] = set()
    parts = []
    for r in sorted(results, key=lambda x: x.score, reverse=True):
        if r.url in seen:
            continue
        seen.add(r.url)
        parts.append(
            f"### [{r.title}]({r.url})\n**Sub-question**: {r.sub_question}\n{r.content[:600]}"
        )
    return "\n\n---\n\n".join(parts)


async def synthesize(
    query: str,
    sub_questions: list[SubQuestion],
    results: list[SearchResult],
) -> ResearchBriefing:
    sources_block = _format_sources(results)
    sub_q_list = "\n".join(f"- {sq.question}" for sq in sub_questions)

    # Pass 1: draft briefing
    draft_resp = await _client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": "You are a senior research analyst. Synthesize web sources into a clear, evidence-backed briefing. Every claim must cite a source URL from the provided sources.",
            },
            {
                "role": "user",
                "content": (
                    f"Original query: {query}\n\n"
                    f"Sub-questions researched:\n{sub_q_list}\n\n"
                    f"Sources retrieved from the web:\n\n{sources_block}\n\n"
                    "Write a comprehensive draft briefing covering all sub-questions, citing source URLs inline."
                ),
            },
        ],
        max_tokens=2048,
    )
    draft = draft_resp.choices[0].message.content

    # Pass 2: self-critique
    critique_resp = await _client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": "You are a rigorous fact-checker. Identify specific weaknesses in research briefings.",
            },
            {
                "role": "user",
                "content": (
                    "Critique this research briefing. List:\n"
                    "1. Claims not backed by the provided sources\n"
                    "2. Important angles missing from the query\n"
                    "3. Overconfident conclusions\n"
                    "4. Internal contradictions\n\n"
                    f"Briefing:\n{draft}"
                ),
            },
        ],
        max_tokens=512,
    )
    critique = critique_resp.choices[0].message.content

    # Pass 3: refined structured output
    final_resp = await _client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": "You are a senior research analyst producing final structured briefings.",
            },
            {
                "role": "user",
                "content": (
                    f"Original query: {query}\n\n"
                    f"Sources:\n\n{sources_block}\n\n"
                    f"Draft briefing:\n{draft}\n\n"
                    f"Critique to address:\n{critique}\n\n"
                    "Produce the final, improved, fully structured briefing. "
                    "Fix all critique points. Every URL in 'sources' must come from the web results above."
                ),
            },
        ],
        tools=[BRIEFING_TOOL],
        tool_choice={"type": "function", "function": {"name": "create_briefing"}},
        max_tokens=3000,
    )

    tool_call = final_resp.choices[0].message.tool_calls[0]
    d = json.loads(tool_call.function.arguments)
    return ResearchBriefing(
        title=d["title"],
        executive_summary=d["executive_summary"],
        key_findings=[KeyFinding(**kf) for kf in d["key_findings"]],
        synthesis=d["synthesis"],
        gaps_and_caveats=[ResearchGap(**g) for g in d["gaps_and_caveats"]],
        sources=d["sources"],
        overall_confidence=d["overall_confidence"],
    )
