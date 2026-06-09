import type { RunResult } from "../adapters/types.js";
import type { Task } from "../schema/task.js";
import type { CostScore } from "./types.js";

export interface PricingManifest {
  version: string;
  models: Record<
    string,
    { inputPerMillion: number; outputPerMillion: number }
  >;
}

export function scoreCost(
  task: Task,
  result: RunResult,
  pricing: PricingManifest,
): CostScore {
  const entry = pricing.models[result.modelId];
  if (!entry) {
    throw new Error(
      `No pricing entry for model "${result.modelId}" in pricing.yml (version ${pricing.version})`,
    );
  }
  const usd =
    (result.tokens.input / 1_000_000) * entry.inputPerMillion +
    (result.tokens.output / 1_000_000) * entry.outputPerMillion;
  const budget = task.budget?.maxUsdPerTask;
  return {
    usd,
    passed: budget === undefined ? true : usd <= budget,
  };
}
