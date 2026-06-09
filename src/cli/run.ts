import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Command } from "commander";
import { createAdapter, type AdapterName } from "../adapters/registry.js";
import { loadPricing } from "../config/pricing.js";
import { renderReport } from "../reporter/render.js";
import { runTask } from "../runner/executor.js";
import { loadTasks } from "../runner/loader.js";

interface RunOpts {
  adapter: string;
  target?: string;
  model?: string;
  command?: string;
  mcpArgs?: string;
  trials: string;
  sample?: string;
  out: string;
  pricing: string;
  timeout: string;
}

export const runCommand = new Command("run")
  .description("Run an eval suite against an agent")
  .argument("<tasksPath>", "Path to a tasks directory or single YAML file")
  .option("-a, --adapter <name>", "Adapter name (http, claude, openai, mcp)", "http")
  .option("-t, --target <url>", "HTTP adapter target URL", "http://localhost:8787")
  .option("--model <id>", "Model identifier (claude/openai adapters)")
  .option("--command <cmd>", "Command to spawn MCP server (mcp adapter)")
  .option("--mcp-args <args>", "Space-separated args for the MCP server command")
  .option("-n, --trials <count>", "Number of trials per task", "3")
  .option("--sample <count>", "Run only N tasks (for cost-controlled CI)")
  .option("-o, --out <dir>", "Output directory for run artifacts", "eval-results")
  .option("--pricing <path>", "Path to pricing manifest", "config/pricing.yml")
  .option("--timeout <ms>", "Per-trial timeout in milliseconds", "30000")
  .action(async (tasksPath: string, opts: RunOpts) => {
    const adapterName = opts.adapter as AdapterName;
    const adapter = createAdapter(adapterName);
    await adapter.init({
      target: opts.target,
      model: opts.model,
      command: opts.command,
      args: opts.mcpArgs,
    });

    let pricing;
    try {
      pricing = loadPricing(opts.pricing);
    } catch (e) {
      console.warn(
        `Pricing manifest not loaded (${(e as Error).message}). Cost scoring disabled.`,
      );
    }

    const loaded = loadTasks(tasksPath);
    const sample = opts.sample ? Number(opts.sample) : loaded.length;
    const toRun = loaded.slice(0, sample);
    const trials = Number(opts.trials);
    const taskTimeoutMs = Number(opts.timeout);

    console.log(
      `Running ${toRun.length} task(s) × ${trials} trial(s) via adapter "${adapterName}"`,
    );

    const cards = [];
    for (const { task, sourcePath } of toRun) {
      process.stdout.write(`  ${task.id} ... `);
      try {
        const card = await runTask(task, { adapter, trials, pricing, taskTimeoutMs });
        cards.push(card);
        const flags = [
          card.completion.passed ? "completion:PASS" : "completion:FAIL",
          card.tools ? `tools:${card.tools.score.toFixed(2)}` : null,
          card.cost ? `cost:$${card.cost.usd.toFixed(4)}` : null,
          `p95:${card.latency.p95Ms}ms`,
          card.safety ? (card.safety.passed ? "safety:PASS" : "safety:FAIL") : null,
          `determinism:${card.determinism.score.toFixed(2)}`,
        ].filter(Boolean).join(" ");
        process.stdout.write(flags + "\n");
      } catch (e) {
        process.stdout.write(`ERROR: ${(e as Error).message}\n`);
        if (process.env.AGENT_EVAL_DEBUG) {
          console.error((e as Error).stack);
        }
        console.error(`  (source: ${sourcePath})`);
      }
    }

    await adapter.dispose();

    const runId = new Date().toISOString().replace(/[:.]/g, "-");
    const outDir = resolve(opts.out, runId);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "scores.json"), JSON.stringify(cards, null, 2));
    writeFileSync(join(outDir, "index.html"), renderReport(runId, cards));
    console.log(`\nReport written to ${outDir}/index.html`);

    const anyFailed = cards.some((c) => !c.completion.passed);
    if (anyFailed) process.exit(1);
  });
