export interface TaskInput {
  prompt: string;
  systemPrompt?: string;
  tools?: { name: string; description: string; schema?: unknown }[];
}

export interface ToolCall {
  name: string;
  args: unknown;
  result?: unknown;
}

export interface RunResult {
  finalAnswer: string;
  toolCalls: ToolCall[];
  tokens: { input: number; output: number; cached?: number };
  modelId: string;
  rawTrace?: unknown;
}

export interface RunContext {
  taskId: string;
  trialIndex: number;
  signal: AbortSignal;
}

export interface AgentAdapter {
  readonly name: string;
  readonly version: string;
  init(config: Record<string, unknown>): Promise<void>;
  run(input: TaskInput, ctx: RunContext): Promise<RunResult>;
  dispose(): Promise<void>;
}
