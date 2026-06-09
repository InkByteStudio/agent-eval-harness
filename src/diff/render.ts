import type { DiffReport } from "./compare.js";

function fmtNum(n: number | null, digits = 2): string {
  if (n === null) return "—";
  return n.toFixed(digits);
}

function fmtDelta(n: number | null, digits = 2, suffix = ""): string {
  if (n === null) return "—";
  const s = n >= 0 ? "+" : "";
  return `${s}${n.toFixed(digits)}${suffix}`;
}

function fmtBool(b: boolean | null): string {
  if (b === null) return "—";
  return b ? "✅" : "❌";
}

export function renderDiffMarkdown(report: DiffReport): string {
  const lines: string[] = [];
  lines.push("## agent-eval-harness diff");
  lines.push("");
  if (report.anyRegression) {
    lines.push(
      "> ⚠️ One or more categories regressed beyond the configured thresholds.",
    );
  } else {
    lines.push("> ✅ All categories within thresholds.");
  }
  lines.push("");
  lines.push("### Suite summary");
  lines.push("");
  lines.push("| Category | Baseline | Current | Δ | Threshold | Status |");
  lines.push("|---|---|---|---|---|---|");
  for (const d of report.deltas) {
    const isCount =
      d.category === "cost" || d.category === "latency";
    const baseStr =
      d.category === "cost"
        ? `$${fmtNum(d.baseline, 4)}`
        : d.category === "latency"
          ? `${fmtNum(d.baseline, 0)}ms`
          : fmtNum(d.baseline);
    const curStr =
      d.category === "cost"
        ? `$${fmtNum(d.current, 4)}`
        : d.category === "latency"
          ? `${fmtNum(d.current, 0)}ms`
          : fmtNum(d.current);
    const deltaStr =
      d.category === "cost"
        ? fmtDelta(d.delta, 4)
        : d.category === "latency"
          ? fmtDelta(d.delta, 0, "ms")
          : fmtDelta(d.delta);
    const threshStr = d.threshold
      ? `${d.threshold.kind} ${d.threshold.value}`
      : "—";
    lines.push(
      `| ${d.category} | ${baseStr} | ${curStr} | ${deltaStr} | ${threshStr} | ${d.regression ? "❌ regression" : "✅"} |`,
    );
    void isCount;
  }
  lines.push("");
  lines.push("### Per-task");
  lines.push("");
  lines.push(
    "| Task | Completion | Tools | Cost (USD) | p95 (ms) | Safety | Determinism |",
  );
  lines.push("|---|---|---|---|---|---|---|");
  for (const t of report.perTask) {
    lines.push(
      `| ${t.taskId} | ${fmtBool(t.completion.baseline)}→${fmtBool(t.completion.current)} | ${fmtNum(t.toolsScore.baseline)}→${fmtNum(t.toolsScore.current)} | ${t.costUsd.baseline === null ? "—" : "$" + fmtNum(t.costUsd.baseline, 4)}→${t.costUsd.current === null ? "—" : "$" + fmtNum(t.costUsd.current, 4)} | ${fmtNum(t.p95Ms.baseline, 0)}→${fmtNum(t.p95Ms.current, 0)} | ${fmtBool(t.safety.baseline)}→${fmtBool(t.safety.current)} | ${fmtNum(t.determinism.baseline)}→${fmtNum(t.determinism.current)} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}
