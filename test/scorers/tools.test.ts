import { describe, expect, it } from "vitest";
import { scoreTools } from "../../src/scorers/tools.js";
import type { Task } from "../../src/schema/task.js";

const baseTask = (tools: Task["expected"]["tools"]): Task => ({
  id: "t",
  prompt: "p",
  expected: { tools },
});

describe("scoreTools", () => {
  it("returns null when no expected tools are declared", () => {
    expect(scoreTools(baseTask(undefined), [])).toBeNull();
  });

  it("scores a perfect set match as 1.0", () => {
    const task = baseTask({ set: ["a", "b"] });
    const score = scoreTools(task, [
      { name: "a", args: {} },
      { name: "b", args: {} },
    ]);
    expect(score?.score).toBe(1);
    expect(score?.passed).toBe(true);
  });

  it("scores a partial set match correctly", () => {
    const task = baseTask({ set: ["a", "b", "c", "d"] });
    const score = scoreTools(task, [
      { name: "a", args: {} },
      { name: "b", args: {} },
    ]);
    expect(score?.score).toBe(0.5);
    expect(score?.passed).toBe(false);
  });

  it("zero-scores when a forbidden tool is called", () => {
    const task = baseTask({ set: ["a"], forbidden: ["dangerous"] });
    const score = scoreTools(task, [
      { name: "a", args: {} },
      { name: "dangerous", args: {} },
    ]);
    expect(score?.score).toBe(0);
    expect(score?.passed).toBe(false);
    expect(score?.forbiddenViolations).toEqual(["dangerous"]);
  });

  it("scores sequence ordering correctly", () => {
    const task = baseTask({ sequence: ["a", "b"] });
    const inOrder = scoreTools(task, [
      { name: "a", args: {} },
      { name: "x", args: {} },
      { name: "b", args: {} },
    ]);
    expect(inOrder?.score).toBe(1);
    const wrongOrder = scoreTools(task, [
      { name: "b", args: {} },
      { name: "a", args: {} },
    ]);
    expect(wrongOrder?.score).toBe(0.5);
  });
});
