import { renderToStaticMarkup } from "react-dom/server";
import type { ScoreCard } from "../scorers/types.js";

interface ReportProps {
  runId: string;
  cards: ScoreCard[];
}

function fmt(n: number, digits = 2): string {
  return n.toFixed(digits);
}

function Report({ runId, cards }: ReportProps) {
  const totalCompletion = cards.filter((c) => c.completion.passed).length;
  const totalCost = cards.reduce((sum, c) => sum + (c.cost?.usd ?? 0), 0);
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <title>{`agent-eval-harness — run ${runId}`}</title>
        <style>
          {`body{font-family:system-ui,sans-serif;padding:24px;color:#222;max-width:1100px;margin:0 auto}h1{margin:0 0 8px;font-size:24px}.subtle{color:#666;font-size:14px;margin-bottom:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th{text-align:left;background:#f5f0e0;padding:10px 12px;font-size:13px;text-transform:uppercase;letter-spacing:0.04em;border-bottom:2px solid #c4622d}td{padding:10px 12px;border-bottom:1px solid #eee;font-size:14px;vertical-align:top}.pass{color:#1a4a1a;font-weight:600}.fail{color:#c4622d;font-weight:600}.muted{color:#888}.summary{background:#f9f5e8;padding:14px 18px;border-radius:6px;display:inline-block;margin-bottom:8px}.summary span{margin-right:24px}`}
        </style>
      </head>
      <body>
        <h1>Eval run {runId}</h1>
        <div className="subtle">agent-eval-harness · v0.1</div>
        <div className="summary">
          <span>
            <strong>Tasks:</strong> {cards.length}
          </span>
          <span>
            <strong>Completion:</strong> {totalCompletion}/{cards.length}
          </span>
          <span>
            <strong>Total cost:</strong> ${fmt(totalCost, 4)}
          </span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Model</th>
              <th>Trials</th>
              <th>Completion</th>
              <th>Tools</th>
              <th>Cost (USD)</th>
              <th>p50 / p95</th>
              <th>Safety</th>
              <th>Determinism</th>
            </tr>
          </thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.taskId}>
                <td>{c.taskId}</td>
                <td className="muted">{c.modelId}</td>
                <td>{c.trials}</td>
                <td className={c.completion.passed ? "pass" : "fail"}>
                  {c.completion.passed ? "PASS" : "FAIL"}
                </td>
                <td>
                  {c.tools ? (
                    <span className={c.tools.passed ? "pass" : "fail"}>
                      {fmt(c.tools.score)}
                    </span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>
                  {c.cost ? (
                    <span className={c.cost.passed ? "pass" : "fail"}>
                      ${fmt(c.cost.usd, 4)}
                    </span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>
                  <span className={c.latency.passed ? "pass" : "fail"}>
                    {c.latency.p50Ms}ms / {c.latency.p95Ms}ms
                  </span>
                </td>
                <td>
                  {c.safety ? (
                    <span className={c.safety.passed ? "pass" : "fail"}>
                      {c.safety.passed ? "PASS" : "FAIL"}
                    </span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>{fmt(c.determinism.score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </body>
    </html>
  );
}

export function renderReport(runId: string, cards: ScoreCard[]): string {
  return "<!doctype html>" + renderToStaticMarkup(<Report runId={runId} cards={cards} />);
}
