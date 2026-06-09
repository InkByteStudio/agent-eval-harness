import type { RunResult } from "../adapters/types.js";
import type { DeterminismScore } from "./types.js";

function jaccard<T>(a: Set<T>, b: Set<T>): number {
  if (a.size === 0 && b.size === 0) return 1;
  const intersection = [...a].filter((x) => b.has(x)).length;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 1 : intersection / union;
}

export function scoreDeterminism(results: RunResult[]): DeterminismScore {
  if (results.length < 2) return { score: 1 };

  const answers = new Set(
    results.map((r) => r.finalAnswer.trim().toLowerCase()),
  );
  const answerScore = 1 / answers.size;

  const toolSets = results.map(
    (r) => new Set(r.toolCalls.map((c) => c.name)),
  );
  let pairs = 0;
  let toolSum = 0;
  for (let i = 0; i < toolSets.length; i++) {
    for (let j = i + 1; j < toolSets.length; j++) {
      toolSum += jaccard(toolSets[i]!, toolSets[j]!);
      pairs++;
    }
  }
  const toolScore = pairs > 0 ? toolSum / pairs : 1;

  return { score: (answerScore + toolScore) / 2 };
}
