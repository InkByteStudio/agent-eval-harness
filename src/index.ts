#!/usr/bin/env node
import { Command } from "commander";
import { diffCommand } from "./cli/diff.js";
import { runCommand } from "./cli/run.js";
import { validateCommand } from "./cli/validate.js";
import { viewCommand } from "./cli/view.js";

const program = new Command();
program
  .name("agent-eval")
  .description("AI agent evaluation harness")
  .version("0.1.0");

program.addCommand(runCommand);
program.addCommand(validateCommand);
program.addCommand(diffCommand);
program.addCommand(viewCommand);

program.parseAsync(process.argv).catch((err: Error) => {
  console.error(err.message);
  process.exit(1);
});
