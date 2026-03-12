export interface Message {
  role: "user" | "bot";
  content: string;
  meta?: MessageMetadata;
  evidence?: Evidence[];
}

export interface Evidence {
  section: string;
  text: string;
  score: number;
}

export interface MessageMetadata {
  model: string;
  chunks_retrieved?: number;
  duration_sec: number;
  tokens_sec: number;
}

export interface AnalysisData {
  analysis: string;
  summary_tldr: string;
  sentiment: string;
  risk_level: string;
  price_direction: string;
  confidence_score: number;
  key_catalysts: string[];
}