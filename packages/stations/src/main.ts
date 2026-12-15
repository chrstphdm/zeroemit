#!/usr/bin/env node
/** Node entry point of the `station` command (see command.ts). */
import { readFileSync, writeFileSync } from "node:fs";
import { runAgent } from "./agents.js";
import { FAULTY_STATION_ENV, runStation, type StationIo } from "./command.js";

const io:StationIo = {
  readFile: (path) => {
    try {
      return readFileSync(path, "utf8");
    } catch {
      return null;
    }
  },
  writeFile: (path, content) => writeFileSync(path, content),
  stderr: (line) => process.stderr.write(`${line}\n`),
  faultyStation: process.env[FAULTY_STATION_ENV],
};
const args=process.argv.slice(2);
process.exitCode=runAgent(args,io)??runStation(args,io);
