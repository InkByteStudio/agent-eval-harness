import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { Command } from "commander";

interface ViewOpts {
  out: string;
}

export const viewCommand = new Command("view")
  .description("Print the path to the latest run's index.html for browser viewing")
  .option("-o, --out <dir>", "Output directory used by `run`", "eval-results")
  .action((opts: ViewOpts) => {
    const dir = resolve(opts.out);
    if (!existsSync(dir)) {
      console.error(`No runs directory at ${dir}. Run \`agent-eval run\` first.`);
      process.exit(1);
    }
    const runs = readdirSync(dir)
      .map((name) => ({ name, path: join(dir, name) }))
      .filter((e) => statSync(e.path).isDirectory())
      .sort((a, b) => b.name.localeCompare(a.name));
    for (const run of runs) {
      const html = join(run.path, "index.html");
      if (existsSync(html)) {
        console.log(html);
        return;
      }
    }
    console.error(`No index.html found under any run in ${dir}`);
    process.exit(1);
  });
