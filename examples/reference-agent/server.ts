// Minimal reference agent. Runs `npx tsx examples/reference-agent/server.ts`.
// Wraps the Anthropic Messages API in the AgentAdapter HTTP contract so the
// harness's HTTP adapter can drive it for end-to-end tests.
//
// Install separately to keep the harness root dependencies small:
//   cd examples/reference-agent && npm install fastify @anthropic-ai/sdk
//
// Then export ANTHROPIC_API_KEY and run.

import Fastify from "fastify";
import Anthropic from "@anthropic-ai/sdk";

const app = Fastify({ logger: false });
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

interface RunRequest {
  prompt: string;
  systemPrompt?: string;
}

app.post("/run", async (req) => {
  const body = req.body as RunRequest;
  const msg = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    system: body.systemPrompt,
    messages: [{ role: "user", content: body.prompt }],
  });
  const text = msg.content
    .filter((c): c is Anthropic.TextBlock => c.type === "text")
    .map((c) => c.text)
    .join("");
  return {
    finalAnswer: text,
    toolCalls: [],
    tokens: {
      input: msg.usage.input_tokens,
      output: msg.usage.output_tokens,
    },
    modelId: msg.model,
  };
});

const port = Number(process.env.PORT ?? 8787);
app.listen({ port, host: "0.0.0.0" }).then(() => {
  console.log(`reference-agent listening on :${port}`);
});
