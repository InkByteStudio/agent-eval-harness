// OpenAI adapter wraps the official OpenAI Chat Completions API.
// Tool use is captured as toolCalls; the harness returns a synthetic
// "OK" tool_response so any required multi-turn loop terminates.
//
// Pinned against openai ^4.65 — verified 2026-06-08.

import OpenAI from "openai";
import type {
  AgentAdapter,
  RunContext,
  RunResult,
  TaskInput,
  ToolCall,
} from "./types.js";

const DEFAULT_MODEL = "gpt-4o-mini";
const MAX_TOOL_TURNS = 3;

export class OpenAIAdapter implements AgentAdapter {
  readonly name = "openai";
  readonly version = "0.1.0";
  private client?: OpenAI;
  private model = DEFAULT_MODEL;

  async init(config: Record<string, unknown>): Promise<void> {
    this.model = String(config.model ?? DEFAULT_MODEL);
    const apiKey = config.apiKey ? String(config.apiKey) : undefined;
    this.client = new OpenAI(apiKey ? { apiKey } : {});
  }

  async run(input: TaskInput, _ctx: RunContext): Promise<RunResult> {
    if (!this.client) throw new Error("OpenAIAdapter not initialized");

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
    if (input.systemPrompt) {
      messages.push({ role: "system", content: input.systemPrompt });
    }
    messages.push({ role: "user", content: input.prompt });

    const tools: OpenAI.Chat.ChatCompletionTool[] | undefined = input.tools?.map(
      (t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters:
            (t.schema as Record<string, unknown>) ?? {
              type: "object",
              properties: {},
            },
        },
      }),
    );

    const toolCalls: ToolCall[] = [];
    let finalAnswer = "";
    let inputTokens = 0;
    let outputTokens = 0;

    for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages,
        ...(tools && tools.length > 0 ? { tools } : {}),
      });

      inputTokens += completion.usage?.prompt_tokens ?? 0;
      outputTokens += completion.usage?.completion_tokens ?? 0;

      const choice = completion.choices[0];
      if (!choice) break;
      const msg = choice.message;
      finalAnswer += msg.content ?? "";

      const calls = msg.tool_calls ?? [];
      for (const c of calls) {
        if (c.type !== "function") continue;
        let args: unknown = {};
        try {
          args = JSON.parse(c.function.arguments);
        } catch {
          args = c.function.arguments;
        }
        toolCalls.push({ name: c.function.name, args });
      }

      if (choice.finish_reason !== "tool_calls" || calls.length === 0) break;

      messages.push(msg);
      for (const c of calls) {
        messages.push({
          role: "tool",
          tool_call_id: c.id,
          content: "OK",
        });
      }
    }

    return {
      finalAnswer,
      toolCalls,
      tokens: { input: inputTokens, output: outputTokens },
      modelId: this.model,
    };
  }

  async dispose(): Promise<void> {}
}
