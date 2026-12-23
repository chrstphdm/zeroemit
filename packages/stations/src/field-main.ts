#!/usr/bin/env node
/** Local command for the native reference workflow, independent of station. */
import { readFileSync, writeFileSync } from "node:fs";
import { EXIT_USAGE } from "./command.js";
import { parseFieldCommand, runField } from "./field.js";

const command = parseFieldCommand(process.argv.slice(2));
if (!command) {
  console.error("usage: field <drone|lab|mobile> --in <file> --out <sample.csv|order.csv|receipt.csv>");
  process.exitCode = EXIT_USAGE;
} else {
  process.exitCode = runField(command, {
    readFile(path) {
      try {
        return readFileSync(path, "utf8");
      } catch {
        return null;
      }
    },
    writeFile: (path, data) => writeFileSync(path, data, { flag: "wx" }),
    stderr: line => console.error(line),
  });
}
