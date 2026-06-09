import { Command } from "commander";
import { loadTasks } from "../runner/loader.js";

export const validateCommand = new Command("validate")
  .description("Validate task YAML files against the schema")
  .argument("<tasksPath>", "Path to a tasks directory or single YAML file")
  .action((tasksPath: string) => {
    try {
      const loaded = loadTasks(tasksPath);
      for (const { task, sourcePath } of loaded) {
        console.log(`✓ ${sourcePath} (${task.id})`);
      }
      console.log(`\n${loaded.length} task(s) valid`);
    } catch (e) {
      console.error((e as Error).message);
      process.exit(1);
    }
  });
