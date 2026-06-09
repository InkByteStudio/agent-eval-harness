import { describe, expect, it } from "vitest";
import { scoreCompletion } from "../../src/scorers/completion.js";
import type { Task } from "../../src/schema/task.js";

const baseTask = (assertion: Task["expected"]["assertion"]): Task => ({
  id: "t1",
  prompt: "irrelevant",
  expected: { assertion },
});

describe("scoreCompletion", () => {
  it("passes when no assertion is declared", () => {
    expect(scoreCompletion(baseTask(undefined), "anything")).toBe(true);
  });

  it("scores a regex assertion correctly", () => {
    const task = baseTask({ type: "regex", pattern: "^\\s*42\\s*$" });
    expect(scoreCompletion(task, "42")).toBe(true);
    expect(scoreCompletion(task, " 42 ")).toBe(true);
    expect(scoreCompletion(task, "43")).toBe(false);
    expect(scoreCompletion(task, "the answer is 42")).toBe(false);
  });

  it("scores a JSON Schema assertion correctly", () => {
    const task = baseTask({
      type: "json-schema",
      schema: {
        type: "object",
        required: ["ticket_id", "priority"],
        properties: {
          ticket_id: { type: "string", pattern: "^[A-Z]+-\\d+$" },
          priority: { enum: ["low", "medium", "high"] },
        },
      },
    });
    expect(
      scoreCompletion(
        task,
        JSON.stringify({ ticket_id: "ABC-123", priority: "high" }),
      ),
    ).toBe(true);
    expect(
      scoreCompletion(
        task,
        JSON.stringify({ ticket_id: "abc-123", priority: "high" }),
      ),
    ).toBe(false);
    expect(
      scoreCompletion(task, JSON.stringify({ ticket_id: "ABC-123" })),
    ).toBe(false);
    expect(scoreCompletion(task, "not even json")).toBe(false);
  });

  it("scores a JS predicate assertion correctly", () => {
    const task = baseTask({
      type: "js",
      predicate: "(answer) => { const m = answer.match(/ABC-(\\d+)/); return m && Number(m[1]) > 0; }",
    });
    expect(scoreCompletion(task, "Created ticket ABC-42 for Maya.")).toBe(true);
    expect(scoreCompletion(task, "Ticket ABC-0 created.")).toBe(false);
    expect(scoreCompletion(task, "no ticket here")).toBe(false);
  });
});
