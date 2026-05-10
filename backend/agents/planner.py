import json
import os
from groq import AsyncGroq
from dotenv import load_dotenv
from .models import ResearchPlan, SubQuestion

load_dotenv()
_client = AsyncGroq(api_key=os.environ["GROQ_API_KEY"])

MODEL = "llama-3.3-70b-versatile"

PLANNER_TOOL = {
    "type": "function",
    "function": {
        "name": "create_research_plan",
        "description": "Decompose a research topic into focused sub-questions for comprehensive coverage.",
        "parameters": {
            "type": "object",
            "properties": {
                "sub_questions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "question": {"type": "string", "description": "A specific, answerable sub-question"},
                            "search_query": {"type": "string", "description": "Optimized web search query"},
                            "rationale": {"type": "string", "description": "Why this sub-question matters"},
                        },
                        "required": ["question", "search_query", "rationale"],
                    },
                    "minItems": 3,
                    "maxItems": 5,
                }
            },
            "required": ["sub_questions"],
        },
    },
}


async def plan_research(query: str) -> ResearchPlan:
    response = await _client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a research strategist. Given a topic, decompose it into 3-5 focused sub-questions "
                    "that together provide comprehensive, non-overlapping coverage. Each sub-question must be "
                    "specific enough to find concrete answers via web search."
                ),
            },
            {"role": "user", "content": f"Research topic: {query}"},
        ],
        tools=[PLANNER_TOOL],
        tool_choice={"type": "function", "function": {"name": "create_research_plan"}},
    )

    tool_call = response.choices[0].message.tool_calls[0]
    data = json.loads(tool_call.function.arguments)
    return ResearchPlan(
        sub_questions=[SubQuestion(**sq) for sq in data["sub_questions"]]
    )
