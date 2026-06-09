import { ClaudeAdapter } from "./claude.js";
import { HttpAdapter } from "./http.js";
import { McpAdapter } from "./mcp.js";
import { OpenAIAdapter } from "./openai.js";
import type { AgentAdapter } from "./types.js";

export type AdapterName = "http" | "claude" | "openai" | "mcp";

export function createAdapter(name: AdapterName): AgentAdapter {
  switch (name) {
    case "http":
      return new HttpAdapter();
    case "claude":
      return new ClaudeAdapter();
    case "openai":
      return new OpenAIAdapter();
    case "mcp":
      return new McpAdapter();
    default: {
      const _exhaustive: never = name;
      throw new Error(`Unknown adapter: ${String(_exhaustive)}`);
    }
  }
}
