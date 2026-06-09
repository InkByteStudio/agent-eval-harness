import { describe, expect, it } from "vitest";
import { scoreDeterminism } from "../../src/scorers/determinism.js";
import type { RunResult } from "../../src/adapters/types.js";

const r = (
  finalAnswer: string,
  toolNames: string[] = [],
): RunResult => ({
  finalAnswer,
  toolCalls: toolNames.map((n) => ({ name: n, args: {} })),
  tokens: { input: 0, output: 0 },
  modelId: "m",
});

describe("scoreDeterminism", () => {
  it("returns 1 for a single trial", () => {
    expect(scoreDeterminism([r("42")]).score).toBe(1);
  });

  it("returns 1 when all trials produce identical answers and tool sets", () => {
    const results = [
      r("42", ["calc"]),
      r("42", ["calc"]),
      r("42", ["calc"]),
    ];
    expect(scoreDeterminism(results).score).toBe(1);
  });

  it("scores lower when answers diverge", () => {
    const results = [r("42"), r("43"), r("44")];
    expect(scoreDeterminism(results).score).toBeLessThan(1);
  });

  it("scores lower when tool sets diverge", () => {
    const results = [r("42", ["a"]), r("42", ["b"]), r("42", ["a", "b"])];
    expect(scoreDeterminism(results).score).toBeLessThan(1);
  });
});
