/** Runs the version command of each tool, never waiting for input, 30 s at most. */
import { spawnSync } from "node:child_process";
import { STATIONS_IMAGE } from "@zeroemit/stations";
import type { ToolOutput, ToolOutputs } from "./doctor.js";

function output(command: string, args: string[]): ToolOutput {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
    // Agent mode changes Nextflow's output (docs/07-format-niveau.md).
    env: { ...process.env, NXF_AGENT_MODE: "false" },
  });
  if (result.error !== undefined || result.status !== 0) return null;
  return `${result.stdout}${result.stderr}`;
}

export function readToolOutputs(): ToolOutputs {
  return {
    java: output("java", ["-version"]),
    nextflow: output("nextflow", ["-v"]),
    nfTest: output("nf-test", ["version"]),
    node: process.version,
    docker: output("docker", ["version", "--format", "{{.Server.Version}}"]),
    stationsImage: output("docker", ["image", "inspect", "--format", "{{.Id}}", STATIONS_IMAGE]),
  };
}
