// MCP adapter evaluates an MCP server's tools in isolation. The task's
// prompt is parsed as JSON with shape { tool: string, args: object }; the
// adapter connects to the configured MCP server (stdio or HTTP transport),
// invokes the named tool with the given args, and returns the tool result
// as the final answer plus a single ToolCall record.
//
// This is a different evaluation model from the Claude/OpenAI adapters —
// it tests tool behavior rather than agent reasoning. The prompt is
// machine-readable, not natural language.
//
// Pinned against @modelcontextprotocol/sdk ^1.0 — verified 2026-06-08.

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type {
  AgentAdapter,
  RunContext,
  RunResult,
  TaskInput,
} from "./types.js";

interface McpInvocation {
  tool: string;
  args?: Record<string, unknown>;
}

export class McpAdapter implements AgentAdapter {
  readonly name = "mcp";
  readonly version = "0.1.0";
  private client?: Client;
  private transport?: StdioClientTransport;

  async init(config: Record<string, unknown>): Promise<void> {
    const command = String(config.command ?? "");
    if (!command) {
      throw new Error(
        "McpAdapter requires --command <executable> [--args ...] to spawn the MCP server",
      );
    }
    const args = Array.isArray(config.args)
      ? (config.args as string[])
      : typeof config.args === "string"
        ? String(config.args).split(/\s+/).filter(Boolean)
        : [];

    this.transport = new StdioClientTransport({ command, args });
    this.client = new Client(
      { name: "agent-eval-harness", version: "0.1.0" },
      { capabilities: {} },
    );
    await this.client.connect(this.transport);
  }

  async run(input: TaskInput, _ctx: RunContext): Promise<RunResult> {
    if (!this.client) throw new Error("McpAdapter not initialized");

    let invocation: McpInvocation;
    try {
      invocation = JSON.parse(input.prompt) as McpInvocation;
    } catch (e) {
      throw new Error(
        `MCP adapter expects prompt to be JSON of shape { "tool": "name", "args": {...} }. Got: ${input.prompt.slice(0, 80)}`,
      );
    }
    if (!invocation.tool) {
      throw new Error("MCP prompt must include a non-empty `tool` field");
    }

    const result = await this.client.callTool({
      name: invocation.tool,
      arguments: invocation.args ?? {},
    });

    const finalAnswer = JSON.stringify(result.content ?? result);
    return {
      finalAnswer,
      toolCalls: [
        {
          name: invocation.tool,
          args: invocation.args ?? {},
          result: result.content,
        },
      ],
      tokens: { input: 0, output: 0 },
      modelId: "mcp-server",
    };
  }

  async dispose(): Promise<void> {
    await this.client?.close();
    await this.transport?.close();
  }
}
