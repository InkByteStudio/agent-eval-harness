import { describe, expect, it } from "vitest";
import { scoreLatency } from "../../src/scorers/latency.js";
import type { Task } from "../../src/schema/task.js";

const task = (p95?: number): Task => ({
  id: "t",
  prompt: "p",
  expected: {},
  slo: p95 !== undefined ? { p95Ms: p95 } : undefined,
});

describe("scoreLatency", () => {
  it("computes p50 and p95 from trial timings", () => {
    const s = scoreLatency(task(), [100, 200, 300, 400, 500]);
    expect(s.p95Ms).toBe(500);
    expect(s.passed).toBe(true);
  });

  it("passes when p95 is at or under the SLO ceiling", () => {
    const s = scoreLatency(task(500), [100, 200, 300, 400, 500]);
    expect(s.passed).toBe(true);
  });

  it("fails when p95 exceeds the SLO ceiling", () => {
    const s = scoreLatency(task(200), [100, 200, 300, 400, 500]);
    expect(s.passed).toBe(false);
  });

  it("handles a single trial", () => {
    const s = scoreLatency(task(), [120]);
    expect(s.p50Ms).toBe(120);
    expect(s.p95Ms).toBe(120);
  });
});
