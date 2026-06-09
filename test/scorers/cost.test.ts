import { describe, expect, it } from "vitest";
import { scoreCost, type PricingManifest } from "../../src/scorers/cost.js";
import type { Task } from "../../src/schema/task.js";
import type { RunResult } from "../../src/adapters/types.js";

const pricing: PricingManifest = {
  version: "test",
  models: {
    "test-model": { inputPerMillion: 1.0, outputPerMillion: 4.0 },
  },
};

const task: Task = {
  id: "t",
  prompt: "p",
  expected: {},
  budget: { maxUsdPerTask: 0.01 },
};

const baseResult = (input: number, output: number): RunResult => ({
  finalAnswer: "ok",
  toolCalls: [],
  tokens: { input, output },
  modelId: "test-model",
});

describe("scoreCost", () => {
  it("computes cost from token counts and pricing", () => {
    const s = scoreCost(task, baseResult(1000, 1000), pricing);
    // 1000/1M * $1.00 + 1000/1M * $4.00 = $0.005
    expect(s.usd).toBeCloseTo(0.005, 6);
    expect(s.passed).toBe(true);
  });

  it("marks over-budget runs as failed", () => {
    const s = scoreCost(task, baseResult(100_000, 100_000), pricing);
    // 100k/1M * $1 + 100k/1M * $4 = $0.50, over $0.01 budget
    expect(s.passed).toBe(false);
  });

  it("throws on unknown model", () => {
    expect(() =>
      scoreCost(task, { ...baseResult(1, 1), modelId: "missing" }, pricing),
    ).toThrow(/No pricing entry/);
  });
});
