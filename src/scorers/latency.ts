import type { Task } from "../schema/task.js";
import type { LatencyScore } from "./types.js";

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    Math.floor(sorted.length * p),
    sorted.length - 1,
  );
  return sorted[idx]!;
}

export function scoreLatency(task: Task, trialMs: number[]): LatencyScore {
  const sorted = [...trialMs].sort((a, b) => a - b);
  const p50 = percentile(sorted, 0.5);
  const p95 = percentile(sorted, 0.95);
  const ceiling = task.slo?.p95Ms;
  return {
    p50Ms: Math.round(p50),
    p95Ms: Math.round(p95),
    passed: ceiling === undefined ? true : p95 <= ceiling,
  };
}
