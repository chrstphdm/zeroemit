/** The real tools of a watch cycle, run without blocking the event loop. */
import { spawn } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { join } from "node:path";
import { FAULTY_STATION_ENV } from "@zeroemit/stations";
import type { CycleTools, LintMessage } from "./cycle.js";
import { ensureImage } from "./image.js";

/** Agent mode changes Nextflow's output (docs/07-format-niveau.md); no ANSI log in captured output. */
const env = { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false" };

function exec(command: string, args: string[], cwd: string, extraEnv: Record<string, string> = {}): Promise<{ exit: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: { ...env, ...extraEnv }, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    child.on("error", (error) => resolve({ exit: 127, stdout, stderr: `${command}: ${error.message}` }));
    child.on("close", (code) => resolve({ exit: code ?? 1, stdout, stderr }));
  });
}

export const realTools: CycleTools = {
  async lint(dir) {
    const result = await exec("nextflow", ["lint", "-o", "json", "."], dir);
    try {
      const report = JSON.parse(result.stdout) as { errors: LintMessage[]; warnings: LintMessage[] };
      return { errors: report.errors, warnings: report.warnings };
    } catch {
      return { errors: [{ filename: ".", startLine: 0, startColumn: 0, message: `nextflow lint did not run: ${result.stderr.trim() || result.stdout.trim()}` }], warnings: [] };
    }
  },
  async run(dir) {
    // Nextflow prints real paths (on macOS /tmp is /private/tmp).
    const prefix = `${await realpath(dir)}/`;
    const result = await exec("nextflow", ["-q", "run", "main.nf"], dir);
    const stdout = result.stdout.split(prefix).join("").replace(/\n$/, "");
    return { exit: result.exit, stdout: stdout === "" ? [] : stdout.split("\n"), stderr: result.stderr || result.stdout };
  },
  async test(dir, faultyStation) {
    const result = await exec("nf-test", ["test"], dir, faultyStation === undefined ? {} : { [FAULTY_STATION_ENV]: faultyStation });
    return { exit: result.exit, output: `${result.stdout}${result.stderr}` };
  },
  readScript: (dir) => readFile(join(dir, "main.nf"), "utf8"),
  ensureImage,
};
