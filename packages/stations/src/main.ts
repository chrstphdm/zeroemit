#!/usr/bin/env node
/** Node entry point of the `station` command (see command.ts). */
import { readFileSync, writeFileSync } from "node:fs";
import { runStation } from "./command.js";

process.exitCode = runStation(process.argv.slice(2), {
  readFile: (path) => {
    try {
      return readFileSync(path, "utf8");
    } catch {
      return null;
    }
  },
  writeFile: (path, content) => writeFileSync(path, content),
  stderr: (line) => process.stderr.write(`${line}\n`),
});
