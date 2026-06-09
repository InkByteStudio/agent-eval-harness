// Claude adapter wraps the official Anthropic Messages API.
// Tool use is captured as toolCalls; the harness records what the model
// WANTED to call without executing the tool, then returns a synthetic
// "OK" tool_result so any required multi-turn loop terminates. For eval
// purposes the tool_use intent is what's being scored, not the tool
// behavior itself.
//
// Pinned against @anthropic-ai/sdk ^0.30 — verified 2026-06-08.

import Anthropic from "@anthropic-ai/sdk";
import type {
  AgentAdapter,
  RunContext,
  RunResult,
  TaskInput,
  ToolCall,
} from "./types.js";

const DEFAULT_MODEL = "claude-haiku-4-5";
const MAX_TOOL_TURNS = 3;

export class ClaudeAdapter implements AgentAdapter {
  readonly name = "claude";
  readonly version = "0.1.0";
  private client?: Anthropic;
  private model = DEFAULT_MODEL;

  async init(config: Record<string, unknown>): Promise<void> {
    this.model = String(config.model ?? DEFAULT_MODEL);
    const apiKey = config.apiKey ? String(config.apiKey) : undefined;
    this.client = new Anthropic(apiKey ? { apiKey } : {});
  }

  async run(input: TaskInput, _ctx: RunContext): Promise<RunResult> {
    if (!this.client) throw new Error("ClaudeAdapter not initialized");

    const messages: Anthropic.MessageParam[] = [
      { role: "user", content: input.prompt },
    ];
    const toolCalls: ToolCall[] = [];
    let finalAnswer = "";
    let inputTokens = 0;
    let outputTokens = 0;

    const tools = input.tools?.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema:
        (t.schema as Anthropic.Tool.InputSchema) ?? {
          type: "object" as const,
          properties: {},
        },
    }));

    for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
      const msg: Anthropic.Message = await this.client.messages.create({
        model: this.model,
        max_tokens: 1024,
        system: input.systemPrompt,
        messages,
        ...(tools && tools.length > 0 ? { tools } : {}),
      });

      inputTokens += msg.usage.input_tokens;
      outputTokens += msg.usage.output_tokens;

      const textOut = msg.content
        .filter((c): c is Anthropic.TextBlock => c.type === "text")
        .map((c) => c.text)
        .join("");
      finalAnswer += textOut;

      const toolUses = msg.content.filter(
        (c): c is Anthropic.ToolUseBlock => c.type === "tool_use",
      );
      for (const tu of toolUses) {
        toolCalls.push({ name: tu.name, args: tu.input });
      }

      if (msg.stop_reason !== "tool_use" || toolUses.length === 0) break;

      // Push assistant turn and synthetic tool results so the conversation
      // can terminate cleanly without us executing real tools.
      messages.push({ role: "assistant", content: msg.content });
      messages.push({
        role: "user",
        content: toolUses.map((tu) => ({
          type: "tool_result" as const,
          tool_use_id: tu.id,
          content: "OK",
        })),
      });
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
