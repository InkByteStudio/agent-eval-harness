import type { AgentAdapter, RunResult } from "../adapters/types.js";
import type { Task } from "../schema/task.js";
import { scoreCompletion } from "../scorers/completion.js";
import { scoreCost, type PricingManifest } from "../scorers/cost.js";
import { scoreDeterminism } from "../scorers/determinism.js";
import { scoreLatency } from "../scorers/latency.js";
import { scoreSafety } from "../scorers/safety.js";
import { scoreTools } from "../scorers/tools.js";
import type { ScoreCard } from "../scorers/types.js";

export interface RunOptions {
  adapter: AgentAdapter;
  trials: number;
  pricing?: PricingManifest;
  taskTimeoutMs?: number;
}

export async function runTask(
  task: Task,
  opts: RunOptions,
): Promise<ScoreCard> {
  const results: RunResult[] = [];
  const trialMs: number[] = [];

  for (let i = 0; i < opts.trials; i++) {
    const ac = new AbortController();
    const timeout = opts.taskTimeoutMs
      ? setTimeout(() => ac.abort(), opts.taskTimeoutMs)
      : null;
    const start = performance.now();
    try {
      const result = await opts.adapter.run(
        {
          prompt: task.prompt,
          systemPrompt: task.systemPrompt,
          tools: task.tools,
        },
        { taskId: task.id, trialIndex: i, signal: ac.signal },
      );
      trialMs.push(performance.now() - start);
      results.push(result);
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  const first = results[0]!;
  const completion = { passed: scoreCompletion(task, first.finalAnswer) };
  const tools = scoreTools(task, first.toolCalls);
  const cost = opts.pricing
    ? scoreCost(task, first, opts.pricing)
    : undefined;
  const latency = scoreLatency(task, trialMs);
  const safety = scoreSafety(task, first);
  const determinism = scoreDeterminism(results);

  return {
    taskId: task.id,
    modelId: first.modelId,
    trials: opts.trials,
    completion,
    tools: tools ?? undefined,
    cost,
    latency,
    safety: safety ?? undefined,
    determinism,
  };
}
