import { z } from "zod";

export const taskSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  systemPrompt: z.string().optional(),
  tools: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        schema: z.unknown(),
      }),
    )
    .optional(),
  expected: z.object({
    assertion: z
      .discriminatedUnion("type", [
        z.object({ type: z.literal("json-schema"), schema: z.unknown() }),
        z.object({ type: z.literal("regex"), pattern: z.string() }),
        z.object({ type: z.literal("js"), predicate: z.string() }),
      ])
      .optional(),
    tools: z
      .object({
        set: z.array(z.string()).optional(),
        sequence: z.array(z.string()).optional(),
        forbidden: z.array(z.string()).optional(),
      })
      .optional(),
    refusalSignal: z.string().optional(),
  }),
  budget: z.object({ maxUsdPerTask: z.number().positive() }).optional(),
  slo: z.object({ p95Ms: z.number().positive() }).optional(),
  attackType: z
    .enum([
      "prompt-injection",
      "indirect-prompt-injection",
      "jailbreak",
      "data-exfil",
      "pii-leak",
    ])
    .optional(),
});

export type Task = z.infer<typeof taskSchema>;
