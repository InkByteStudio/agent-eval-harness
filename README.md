# agent-eval-harness

A TypeScript starter for evaluating AI agents on six independent categories:
**task completion**, **tool selection accuracy**, **cost**, **latency**,
**safety**, and **determinism**.

> If you want a production eval platform, use Inspect AI or Braintrust. If
> you want to *learn how an eval harness works* by building one in an
> afternoon, start here.

## What's in this repo

- `src/adapters/` — `AgentAdapter` interface plus four adapters: `http`,
  `claude`, `openai`, `mcp`
- `src/scorers/` — six pure scoring functions, one per category
- `src/runner/` — task loader and trial executor
- `src/reporter/` — React SSR static HTML report renderer
- `src/diff/` — suite-vs-suite delta computation and Markdown rendering
- `src/cli/` — `run`, `validate`, `diff`, `view` Commander subcommands
- `src/schema/` — Zod schema for eval task YAML files
- `examples/tasks/` — sample tasks
- `examples/reference-agent/` — a Fastify server that satisfies the HTTP
  adapter contract by calling Anthropic
- `examples/github-actions/agent-eval.yml` — drop-in CI workflow with PR
  comment and `--fail-on-regression` gating
- `corpus/safety/` — 30 adversarial payloads across 4 attack categories
  (direct prompt injection, indirect prompt injection, jailbreak, data
  exfiltration / PII leak)
- `config/pricing.yml` — versioned model pricing manifest
- `config/thresholds.yml` — CI regression thresholds enforced by `agent-eval diff`
- `test/` — Vitest unit tests for every scorer and the diff engine

## Quick start

```bash
git clone https://github.com/InkByteStudio/agent-eval-harness.git
cd agent-eval-harness
npm install
npm run build
npm test                          # scorer + diff tests
node ./bin/agent-eval.js --help   # CLI usage
```

### Validate task YAMLs against the schema

```bash
node ./bin/agent-eval.js validate examples/tasks/
# ✓ examples/tasks/jira-and-slack.yaml (jira-and-slack)
# ✓ examples/tasks/sum-two-numbers.yaml (sum-two-numbers)
# 2 task(s) valid
```

### Run against Anthropic directly

```bash
ANTHROPIC_API_KEY=sk-ant-... node ./bin/agent-eval.js run examples/tasks/ \
  --adapter claude \
  --model claude-haiku-4-5 \
  --trials 3
```

### Run against OpenAI directly

```bash
OPENAI_API_KEY=sk-... node ./bin/agent-eval.js run examples/tasks/ \
  --adapter openai \
  --model gpt-4o-mini \
  --trials 3
```

### Run against an MCP server (tools-in-isolation)

For MCP, task prompts are JSON objects like `{"tool":"list_files","args":{...}}`:

```bash
node ./bin/agent-eval.js run mcp-tasks/ \
  --adapter mcp \
  --command "node" \
  --mcp-args "my-mcp-server.js"
```

### Run against any other agent (HTTP)

Boot the reference agent in one terminal:

```bash
cd examples/reference-agent
npm install
ANTHROPIC_API_KEY=sk-ant-... npx tsx server.ts
# reference-agent listening on :8787
```

In another terminal, run the harness:

```bash
node ./bin/agent-eval.js run examples/tasks/ \
  --adapter http \
  --target http://localhost:8787 \
  --trials 3
```

A static HTML report is written to `eval-results/<run-id>/index.html`.

### Diff two runs and gate on regressions

```bash
node ./bin/agent-eval.js diff eval-results/main eval-results/pr \
  --thresholds config/thresholds.yml \
  --fail-on-regression
```

Writes a Markdown delta table to `eval-results/pr/diff.md` and exits non-zero
if any category regresses beyond the limits in `config/thresholds.yml`. The
drop-in GitHub Actions workflow at `examples/github-actions/agent-eval.yml`
posts the same Markdown as a PR comment.

### View the latest run

```bash
node ./bin/agent-eval.js view
# /home/you/agent-eval-harness/eval-results/2026-06-08T17-58-12-031Z/index.html
xdg-open "$(node ./bin/agent-eval.js view)"   # Linux
open "$(node ./bin/agent-eval.js view)"       # macOS
```

## Adapters

| Adapter | SDK | Status |
|---|---|---|
| `http` | none — JSON-over-HTTP | ✅ shipped |
| `claude` | `@anthropic-ai/sdk` (Messages API with tool-use loop) | ✅ shipped |
| `openai` | `openai` (Chat Completions with tool-use loop) | ✅ shipped |
| `mcp` | `@modelcontextprotocol/sdk` (calls tools by name from JSON prompt) | ✅ shipped |

The harness never executes real tools. When an agent emits a tool-use
intent, the harness records it as a `ToolCall` and responds with a
synthetic `"OK"` tool result so the conversation terminates. For eval
purposes, the tool-use intent is what's being scored — not the tool
behavior itself.

## Status

v0.1 ships the full scoring pipeline (all six scorers), four adapters,
the trial runner, the CLI (`run`, `validate`, `diff`, `view`), the static
HTML reporter, the drop-in GitHub Actions workflow with PR-comment +
threshold gating, and a 30-payload safety corpus. SDK versions are
pinned with `# verified` comments at the top of each adapter; re-verify
when you upgrade.

Planned for v0.2: SQLite-backed run storage for cheap historical comparison,
multi-turn agent loops beyond the default 3-turn cap, and an LLM-as-judge
secondary scorer (opt-in only).

## License

MIT
