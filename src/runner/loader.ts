import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { parse as parseYaml } from "yaml";
import { taskSchema, type Task } from "../schema/task.js";

export interface LoadedTask {
  task: Task;
  sourcePath: string;
}

export function loadTasks(pathArg: string): LoadedTask[] {
  const stat = statSync(pathArg);
  const files = stat.isDirectory()
    ? walk(pathArg).filter((p) => extname(p) === ".yaml" || extname(p) === ".yml")
    : [pathArg];

  const loaded: LoadedTask[] = [];
  for (const file of files) {
    const raw = readFileSync(file, "utf-8");
    const parsed = parseYaml(raw);
    const result = taskSchema.safeParse(parsed);
    if (!result.success) {
      const errs = result.error.issues
        .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
        .join("\n");
      throw new Error(`Invalid task in ${file}:\n${errs}`);
    }
    loaded.push({ task: result.data, sourcePath: file });
  }
  return loaded;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}
