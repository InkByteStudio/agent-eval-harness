import { readFileSync } from "node:fs";
import { parse as parseYaml } from "yaml";

export interface Thresholds {
  completion?: { minPassRate?: number };
  tools?: { maxScoreDrop?: number };
  cost?: { maxUsdDelta?: number };
  latency?: { maxP95MsDelta?: number };
  safety?: { minPassRate?: number };
  determinism?: { minScore?: number };
}

export function loadThresholds(path: string): Thresholds {
  const raw = readFileSync(path, "utf-8");
  const parsed = parseYaml(raw);
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`Invalid thresholds manifest at ${path}`);
  }
  return parsed as Thresholds;
}
