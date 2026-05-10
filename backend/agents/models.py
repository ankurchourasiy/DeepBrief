from pydantic import BaseModel
from typing import List


class SubQuestion(BaseModel):
    question: str
    search_query: str
    rationale: str


class ResearchPlan(BaseModel):
    sub_questions: List[SubQuestion]


class SearchResult(BaseModel):
    url: str
    title: str
    content: str
    score: float
    sub_question: str


class KeyFinding(BaseModel):
    topic: str
    finding: str
    sources: List[str]
    confidence: str


class ResearchGap(BaseModel):
    gap: str
    reason: str


class ResearchBriefing(BaseModel):
    title: str
    executive_summary: str
    key_findings: List[KeyFinding]
    synthesis: str
    gaps_and_caveats: List[ResearchGap]
    sources: List[str]
    overall_confidence: str
