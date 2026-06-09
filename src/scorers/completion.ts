import Ajv from "ajv";
import type { Task } from "../schema/task.js";
import { compilePattern } from "../util/regex.js";

const ajv = new Ajv();

export function scoreCompletion(task: Task, finalAnswer: string): boolean {
  const a = task.expected.assertion;
  if (!a) return true;

  if (a.type === "regex") {
    return compilePattern(a.pattern).test(finalAnswer);
  }

  if (a.type === "json-schema") {
    try {
      const parsed = JSON.parse(finalAnswer);
      return ajv.validate(a.schema as object, parsed) === true;
    } catch {
      return false;
    }
  }

  if (a.type === "js") {
    const fn = new Function("answer", `return (${a.predicate})(answer);`);
    return Boolean(fn(finalAnswer));
  }

  return false;
}
