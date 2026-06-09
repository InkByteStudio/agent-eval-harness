import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Command } from "commander";
import { diffSuites } from "../diff/compare.js";
import { renderDiffMarkdown } from "../diff/render.js";
import { loadThresholds } from "../diff/thresholds.js";
import type { ScoreCard } from "../scorers/types.js";

interface DiffOpts {
  thresholds: string;
  failOnRegression?: boolean;
  out?: string;
}

function loadScoreCards(runPath: string): ScoreCard[] {
  const resolved = resolve(runPath);
  if (!existsSync(resolved)) {
    throw new Error(`Run path not found: ${runPath}`);
  }
  const stat = statSync(resolved);
  // If it's a directory containing scores.json, read it. Otherwise pick the
  // most recent subdirectory with a scores.json — supports the common case of
  // pointing diff at the parent eval-results/<name> dir.
  const direct = join(resolved, "scores.json");
  if (stat.isFile() && resolved.endsWith(".json")) {
    return JSON.parse(readFileSync(resolved, "utf-8")) as ScoreCard[];
  }
  if (existsSync(direct)) {
    return JSON.parse(readFileSync(direct, "utf-8")) as ScoreCard[];
  }
  const subdirs = readdirSync(resolved)
    .map((name) => ({ name, path: join(resolved, name) }))
    .filter((e) => statSync(e.path).isDirectory())
    .sort((a, b) => b.name.localeCompare(a.name));
  for (const sub of subdirs) {
    const candidate = join(sub.path, "scores.json");
    if (existsSync(candidate)) {
      return JSON.parse(readFileSync(candidate, "utf-8")) as ScoreCard[];
    }
  }
  throw new Error(`No scores.json found under ${runPath}`);
}

export const diffCommand = new Command("diff")
  .description("Compare two eval runs and gate on threshold regressions")
  .argument("<baseline>", "Baseline run directory (or path to scores.json)")
  .argument("<current>", "Current run directory (or path to scores.json)")
  .option(
    "--thresholds <path>",
    "Path to thresholds manifest",
    "config/thresholds.yml",
  )
  .option(
    "--fail-on-regression",
    "Exit non-zero if any category regresses beyond thresholds",
  )
  .option("--out <path>", "Write diff.md alongside the current run directory")
  .action((baselinePath: string, currentPath: string, opts: DiffOpts) => {
    const thresholds = loadThresholds(opts.thresholds);
    const baseline = loadScoreCards(baselinePath);
    const current = loadScoreCards(currentPath);
    const report = diffSuites(baseline, current, thresholds);
    const md = renderDiffMarkdown(report);

    const outPath = opts.out
      ? resolve(opts.out)
      : join(resolve(currentPath), "diff.md");
    writeFileSync(outPath, md);
    console.log(md);
    console.log(`\nDiff written to ${outPath}`);

    if (opts.failOnRegression && report.anyRegression) {
      console.error("Regression detected. Failing build.");
      process.exit(1);
    }
  });
