import type {
  AgentAdapter,
  RunContext,
  RunResult,
  TaskInput,
} from "./types.js";

export class HttpAdapter implements AgentAdapter {
  readonly name = "http";
  readonly version = "0.1.0";
  private target = "";

  async init(config: Record<string, unknown>): Promise<void> {
    this.target = String(config.target ?? "http://localhost:8787");
  }

  async run(input: TaskInput, ctx: RunContext): Promise<RunResult> {
    const res = await fetch(this.target + "/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: ctx.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${this.target}/run`);
    }
    return (await res.json()) as RunResult;
  }

  async dispose(): Promise<void> {}
}
