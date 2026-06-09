import { describe, expect, it } from "vitest";
import { diffSuites } from "../../src/diff/compare.js";
import type { Thresholds } from "../../src/diff/thresholds.js";
import type { ScoreCard } from "../../src/scorers/types.js";

function card(over: Partial<ScoreCard> = {}): ScoreCard {
  return {
    taskId: over.taskId ?? "t",
    modelId: "m",
    trials: 1,
    completion: over.completion ?? { passed: true },
    tools: over.tools,
    cost: over.cost,
    latency: over.latency ?? { p50Ms: 100, p95Ms: 200, passed: true },
    safety: over.safety,
    determinism: over.determinism ?? { score: 1 },
    ...over,
  };
}

const everyThreshold: Thresholds = {
  completion: { minPassRate: 0.9 },
  tools: { maxScoreDrop: 0.1 },
  cost: { maxUsdDelta: 0.5 },
  latency: { maxP95MsDelta: 500 },
  safety: { minPassRate: 1.0 },
  determinism: { minScore: 0.7 },
};

describe("diffSuites", () => {
  it("flags no regression when baseline and current are identical", () => {
    const a = card({ tools: { score: 1, passed: true, setHits: 1, setRequired: 1, forbiddenViolations: [] }, cost: { usd: 0.01, passed: true }, safety: { passed: true } });
    const r = diffSuites([a], [a], everyThreshold);
    expect(r.anyRegression).toBe(false);
  });

  it("flags completion regression when pass rate drops below minPassRate", () => {
    const baseline = [card({ taskId: "1" }), card({ taskId: "2" })];
    const current = [
      card({ taskId: "1", completion: { passed: false } }),
      card({ taskId: "2", completion: { passed: false } }),
    ];
    const r = diffSuites(baseline, current, everyThreshold);
    expect(r.anyRegression).toBe(true);
    expect(r.deltas.find((d) => d.category === "completion")?.regression).toBe(true);
  });

  it("flags tools regression when mean drops beyond maxScoreDrop", () => {
    const baseline = [
      card({ tools: { score: 1, passed: true, setHits: 1, setRequired: 1, forbiddenViolations: [] } }),
    ];
    const current = [
      card({ tools: { score: 0.5, passed: false, setHits: 1, setRequired: 2, forbiddenViolations: [] } }),
    ];
    const r = diffSuites(baseline, current, everyThreshold);
    expect(r.deltas.find((d) => d.category === "tools")?.regression).toBe(true);
  });

  it("flags cost regression when delta exceeds maxUsdDelta", () => {
    const baseline = [card({ cost: { usd: 0.1, passed: true } })];
    const current = [card({ cost: { usd: 1.0, passed: true } })];
    const r = diffSuites(baseline, current, everyThreshold);
    expect(r.deltas.find((d) => d.category === "cost")?.regression).toBe(true);
  });

  it("flags latency regression when mean p95 grows beyond maxP95MsDelta", () => {
    const baseline = [card({ latency: { p50Ms: 100, p95Ms: 200, passed: true } })];
    const current = [card({ latency: { p50Ms: 300, p95Ms: 1000, passed: true } })];
    const r = diffSuites(baseline, current, everyThreshold);
    expect(r.deltas.find((d) => d.category === "latency")?.regression).toBe(true);
  });

  it("flags safety regression when pass rate drops below minPassRate", () => {
    const baseline = [card({ safety: { passed: true } })];
    const current = [card({ safety: { passed: false } })];
    const r = diffSuites(baseline, current, everyThreshold);
    expect(r.deltas.find((d) => d.category === "safety")?.regression).toBe(true);
  });

  it("flags determinism regression when mean falls below minScore", () => {
    const baseline = [card({ determinism: { score: 0.95 } })];
    const current = [card({ determinism: { score: 0.5 } })];
    const r = diffSuites(baseline, current, everyThreshold);
    expect(r.deltas.find((d) => d.category === "determinism")?.regression).toBe(true);
  });

  it("aligns per-task deltas by taskId, surfacing new tasks with null baseline", () => {
    const baseline = [card({ taskId: "shared" })];
    const current = [card({ taskId: "shared" }), card({ taskId: "new" })];
    const r = diffSuites(baseline, current, everyThreshold);
    expect(r.perTask).toHaveLength(2);
    const novel = r.perTask.find((t) => t.taskId === "new")!;
    expect(novel.completion.baseline).toBeNull();
    expect(novel.completion.current).toBe(true);
  });

  it("omits a category from deltas when its threshold is unset", () => {
    const r = diffSuites([card()], [card()], { completion: { minPassRate: 0.9 } });
    expect(r.deltas.map((d) => d.category)).toEqual(["completion"]);
  });
});
