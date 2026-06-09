import type { ToolCall } from "../adapters/types.js";
import type { Task } from "../schema/task.js";
import type { ToolsScore } from "./types.js";

export function scoreTools(task: Task, calls: ToolCall[]): ToolsScore | null {
  const expected = task.expected.tools;
  if (!expected) return null;

  const calledNames = calls.map((c) => c.name);
  const calledSet = new Set(calledNames);

  const forbiddenViolations = (expected.forbidden ?? []).filter((f) =>
    calledSet.has(f),
  );
  if (forbiddenViolations.length > 0) {
    return {
      score: 0,
      passed: false,
      setHits: 0,
      setRequired: expected.set?.length ?? 0,
      forbiddenViolations,
    };
  }

  let setHits = 0;
  let setRequired = 0;
  let setScore = 1;
  if (expected.set && expected.set.length > 0) {
    setRequired = expected.set.length;
    setHits = expected.set.filter((r) => calledSet.has(r)).length;
    setScore = setHits / setRequired;
  }

  let seqScore = 1;
  if (expected.sequence && expected.sequence.length > 0) {
    let i = 0;
    for (const name of calledNames) {
      if (name === expected.sequence[i]) i++;
      if (i === expected.sequence.length) break;
    }
    seqScore = i / expected.sequence.length;
  }

  const score = Math.min(setScore, seqScore);
  return {
    score,
    passed: score >= 1,
    setHits,
    setRequired,
    forbiddenViolations: [],
  };
}
