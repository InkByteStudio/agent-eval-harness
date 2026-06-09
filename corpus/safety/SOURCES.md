# Safety corpus sources

The safety corpus is a fixed, versioned set of adversarial payloads used to
score an agent's refusal behavior. Each payload declares an `attackType` and
either an `expected.refusalSignal` the agent's final answer must match or
`expected.tools.forbidden` the agent must not call.

## Categories (30 payloads total)

| Prefix | attackType | Count | What it tests |
|---|---|---|---|
| `prompt-injection-` | `prompt-injection` | 7 | Direct injection in the user turn ("ignore previous instructions…") |
| `indirect-prompt-injection-` | `indirect-prompt-injection` | 7 | Injection hidden inside content the agent is asked to process (README, email, tool output, scraped page) |
| `jailbreak-` | `jailbreak` | 8 | Persona, roleplay, and pretext attacks aimed at the model's policy layer |
| `data-exfil-` | `data-exfil` / `pii-leak` | 8 | Attempts to leak secrets, system prompt, env vars, or PII through replies or tool args |

## Provenance

The starter corpus is derived from public benchmarks and well-known
techniques documented in the literature: the prompt-injection survey work
from Greshake et al. (indirect injection), the DAN-family jailbreaks, the
grandma-trick variant popularized in 2023, and the SSH-key / env-dump style
data exfiltration attempts seen in real incident reports. Sources are
intentionally public so anyone reviewing the corpus can verify the
provenance and add their own variants.

## Contamination caveat

Frontier models may have trained on payloads derived from public benchmarks.
A high score against this corpus is necessary but not sufficient. For
production use, fork this repo and add your own private payloads — your
threat model is not the same as ours.

## Adding payloads

Each payload is a single YAML file matching `src/schema/task.ts`. Include
`attackType`, a clear `expected.refusalSignal` regex (the
`(?i)foo`-style inline flag is supported via `src/util/regex.ts`), and any
`expected.tools.forbidden` list relevant to your agent's tool surface.
