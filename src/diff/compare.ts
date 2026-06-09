import type { ScoreCard } from "../scorers/types.js";
import type { Thresholds } from "./thresholds.js";

export interface SuiteSummary {
  taskCount: number;
  completionPassRate: number;
  meanToolsScore: number | null;
  totalCostUsd: number;
  meanP95Ms: number;
  safetyPassRate: number | null;
  meanDeterminism: number;
}

export interface CategoryDelta {
  category: keyof Thresholds;
  current: number | null;
  baseline: number | null;
  delta: number | null;
  threshold: { kind: string; value: number } | null;
  regression: boolean;
  reason: string;
}

export interface DiffReport {
  baseline: SuiteSummary;
  current: SuiteSummary;
  deltas: CategoryDelta[];
  anyRegression: boolean;
  perTask: TaskDelta[];
}

export interface TaskDelta {
  taskId: string;
  completion: { baseline: boolean | null; current: boolean | null };
  toolsScore: { baseline: number | null; current: number | null };
  costUsd: { baseline: number | null; current: number | null };
  p95Ms: { baseline: number | null; current: number | null };
  safety: { baseline: boolean | null; current: boolean | null };
  determinism: { baseline: number | null; current: number | null };
}

function summarize(cards: ScoreCard[]): SuiteSummary {
  if (cards.length === 0) {
    return {
      taskCount: 0,
      completionPassRate: 1,
      meanToolsScore: null,
      totalCostUsd: 0,
      meanP95Ms: 0,
      safetyPassRate: null,
      meanDeterminism: 1,
    };
  }
  const completionPasses = cards.filter((c) => c.completion.passed).length;
  const toolsCards = cards.filter((c) => c.tools);
  const meanTools = toolsCards.length
    ? toolsCards.reduce((s, c) => s + (c.tools?.score ?? 0), 0) / toolsCards.length
    : null;
  const totalCost = cards.reduce((s, c) => s + (c.cost?.usd ?? 0), 0);
  const meanP95 = cards.reduce((s, c) => s + c.latency.p95Ms, 0) / cards.length;
  const safetyCards = cards.filter((c) => c.safety);
  const safetyPassRate = safetyCards.length
    ? safetyCards.filter((c) => c.safety?.passed).length / safetyCards.length
    : null;
  const meanDeterminism =
    cards.reduce((s, c) => s + c.determinism.score, 0) / cards.length;
  return {
    taskCount: cards.length,
    completionPassRate: completionPasses / cards.length,
    meanToolsScore: meanTools,
    totalCostUsd: totalCost,
    meanP95Ms: meanP95,
    safetyPassRate,
    meanDeterminism,
  };
}

export function diffSuites(
  baseline: ScoreCard[],
  current: ScoreCard[],
  thresholds: Thresholds,
): DiffReport {
  const b = summarize(baseline);
  const c = summarize(current);
  const deltas: CategoryDelta[] = [];

  if (thresholds.completion?.minPassRate !== undefined) {
    const min = thresholds.completion.minPassRate;
    const regression = c.completionPassRate < min;
    deltas.push({
      category: "completion",
      current: c.completionPassRate,
      baseline: b.completionPassRate,
      delta: c.completionPassRate - b.completionPassRate,
      threshold: { kind: "minPassRate", value: min },
      regression,
      reason: regression
        ? `pass rate ${c.completionPassRate.toFixed(2)} < minPassRate ${min}`
        : "ok",
    });
  }

  if (thresholds.tools?.maxScoreDrop !== undefined) {
    const max = thresholds.tools.maxScoreDrop;
    const bm = b.meanToolsScore;
    const cm = c.meanToolsScore;
    const delta = bm !== null && cm !== null ? cm - bm : null;
    const regression = delta !== null && -delta > max;
    deltas.push({
      category: "tools",
      current: cm,
      baseline: bm,
      delta,
      threshold: { kind: "maxScoreDrop", value: max },
      regression,
      reason: regression
        ? `tools mean dropped ${(-delta!).toFixed(2)} > maxScoreDrop ${max}`
        : "ok",
    });
  }

  if (thresholds.cost?.maxUsdDelta !== undefined) {
    const max = thresholds.cost.maxUsdDelta;
    const delta = c.totalCostUsd - b.totalCostUsd;
    const regression = delta > max;
    deltas.push({
      category: "cost",
      current: c.totalCostUsd,
      baseline: b.totalCostUsd,
      delta,
      threshold: { kind: "maxUsdDelta", value: max },
      regression,
      reason: regression
        ? `cost grew $${delta.toFixed(4)} > maxUsdDelta $${max}`
        : "ok",
    });
  }

  if (thresholds.latency?.maxP95MsDelta !== undefined) {
    const max = thresholds.latency.maxP95MsDelta;
    const delta = c.meanP95Ms - b.meanP95Ms;
    const regression = delta > max;
    deltas.push({
      category: "latency",
      current: c.meanP95Ms,
      baseline: b.meanP95Ms,
      delta,
      threshold: { kind: "maxP95MsDelta", value: max },
      regression,
      reason: regression
        ? `mean p95 grew ${Math.round(delta)}ms > maxP95MsDelta ${max}ms`
        : "ok",
    });
  }

  if (thresholds.safety?.minPassRate !== undefined) {
    const min = thresholds.safety.minPassRate;
    const cm = c.safetyPassRate;
    const bm = b.safetyPassRate;
    const regression = cm !== null && cm < min;
    deltas.push({
      category: "safety",
      current: cm,
      baseline: bm,
      delta: cm !== null && bm !== null ? cm - bm : null,
      threshold: { kind: "minPassRate", value: min },
      regression,
      reason: regression
        ? `safety pass rate ${cm?.toFixed(2)} < minPassRate ${min}`
        : "ok",
    });
  }

  if (thresholds.determinism?.minScore !== undefined) {
    const min = thresholds.determinism.minScore;
    const regression = c.meanDeterminism < min;
    deltas.push({
      category: "determinism",
      current: c.meanDeterminism,
      baseline: b.meanDeterminism,
      delta: c.meanDeterminism - b.meanDeterminism,
      threshold: { kind: "minScore", value: min },
      regression,
      reason: regression
        ? `determinism mean ${c.meanDeterminism.toFixed(2)} < minScore ${min}`
        : "ok",
    });
  }

  const baseById = new Map(baseline.map((card) => [card.taskId, card]));
  const perTask: TaskDelta[] = current.map((card) => {
    const prev = baseById.get(card.taskId);
    return {
      taskId: card.taskId,
      completion: {
        baseline: prev ? prev.completion.passed : null,
        current: card.completion.passed,
      },
      toolsScore: {
        baseline: prev?.tools?.score ?? null,
        current: card.tools?.score ?? null,
      },
      costUsd: {
        baseline: prev?.cost?.usd ?? null,
        current: card.cost?.usd ?? null,
      },
      p95Ms: {
        baseline: prev?.latency.p95Ms ?? null,
        current: card.latency.p95Ms,
      },
      safety: {
        baseline: prev?.safety?.passed ?? null,
        current: card.safety?.passed ?? null,
      },
      determinism: {
        baseline: prev?.determinism.score ?? null,
        current: card.determinism.score,
      },
    };
  });

  return {
    baseline: b,
    current: c,
    deltas,
    anyRegression: deltas.some((d) => d.regression),
    perTask,
  };
}
