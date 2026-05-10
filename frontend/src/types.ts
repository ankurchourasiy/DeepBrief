export interface SubQuestion {
  question: string;
  search_query: string;
  rationale: string;
}

export interface KeyFinding {
  topic: string;
  finding: string;
  sources: string[];
  confidence: "high" | "medium" | "low";
}

export interface ResearchGap {
  gap: string;
  reason: string;
}

export interface ResearchBriefing {
  title: string;
  executive_summary: string;
  key_findings: KeyFinding[];
  synthesis: string;
  gaps_and_caveats: ResearchGap[];
  sources: string[];
  overall_confidence: "high" | "medium" | "low";
}

export type Step = "planning" | "searching" | "synthesizing" | "complete";

export interface GraphNode {
  id: string;
  label: string;
  type: "root" | "question" | "finding";
  confidence?: "high" | "medium" | "low";
  val?: number;
}

export interface GraphLink {
  source: string;
  target: string;
  label?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface StreamEvent {
  type: "status" | "plan" | "complete" | "error";
  step?: Step;
  message?: string;
  sub_questions?: SubQuestion[];
  briefing?: ResearchBriefing;
  graph?: GraphData;
}

export interface ResearchState {
  status: "idle" | "running" | "done" | "error";
  events: { message: string; step: Step }[];
  subQuestions: SubQuestion[];
  briefing: ResearchBriefing | null;
  graph: GraphData | null;
  error: string | null;
}
