import asyncio
import os
from dotenv import load_dotenv
from tavily import TavilyClient
from .models import SubQuestion, SearchResult

load_dotenv()


def _sync_search(query: str, api_key: str) -> list[dict]:
    client = TavilyClient(api_key=api_key)
    response = client.search(
        query=query,
        search_depth="advanced",
        max_results=5,
        include_answer=False,
    )
    return response.get("results", [])


async def _search_sub_question(sq: SubQuestion, api_key: str) -> list[SearchResult]:
    try:
        raw = await asyncio.to_thread(_sync_search, sq.search_query, api_key)
    except Exception:
        return []

    return [
        SearchResult(
            url=r.get("url", ""),
            title=r.get("title", ""),
            content=r.get("content", ""),
            score=float(r.get("score", 0.0)),
            sub_question=sq.question,
        )
        for r in raw
        if r.get("content")
    ]


async def search_all(sub_questions: list[SubQuestion]) -> list[SearchResult]:
    api_key = os.environ["TAVILY_API_KEY"]
    tasks = [_search_sub_question(sq, api_key) for sq in sub_questions]
    results = await asyncio.gather(*tasks)
    return [r for batch in results for r in batch]
