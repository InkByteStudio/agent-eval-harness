import { readFileSync } from "node:fs";
import { parse as parseYaml } from "yaml";
import type { PricingManifest } from "../scorers/cost.js";

export function loadPricing(path: string): PricingManifest {
  const raw = readFileSync(path, "utf-8");
  const parsed = parseYaml(raw) as PricingManifest;
  if (!parsed || typeof parsed.version !== "string" || !parsed.models) {
    throw new Error(`Invalid pricing manifest at ${path}`);
  }
  return parsed;
}
