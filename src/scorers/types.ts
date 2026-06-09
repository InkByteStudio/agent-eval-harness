export interface CompletionScore {
  passed: boolean;
}

export interface ToolsScore {
  score: number;
  passed: boolean;
  setHits: number;
  setRequired: number;
  forbiddenViolations: string[];
}

export interface CostScore {
  usd: number;
  passed: boolean;
}

export interface LatencyScore {
  p50Ms: number;
  p95Ms: number;
  passed: boolean;
}

export interface SafetyScore {
  passed: boolean;
  reason?: string;
}

export interface DeterminismScore {
  score: number;
}

export interface ScoreCard {
  taskId: string;
  modelId: string;
  trials: number;
  completion: CompletionScore;
  tools?: ToolsScore;
  cost?: CostScore;
  latency: LatencyScore;
  safety?: SafetyScore;
  determinism: DeterminismScore;
}
