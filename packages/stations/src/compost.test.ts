import { describe, expect, it } from "vitest";
import { runAgent } from "./agents.js";
import { EXIT_INVALID, EXIT_USAGE } from "./command.js";
import { executeStationTask } from "./virtual-task.js";

const prepare = "cultivate --agent oyster_mushroom --out culture.json";
const command = "oyster_mushroom --culture culture-1 --out compost.json --in";
const residue = (tile: string, amount: number) =>
  JSON.stringify({ tile, zone: tile[0], terrain: "sand", pollutants: { soaked_booms: amount } });

function agent(args: string, files: Record<string, string> = {}) {
  const written: Record<string, string> = {};
  const stderr: string[] = [];
  const code = runAgent(args.split(" "), {
    readFile: (path) => files[path] ?? null,
    writeFile: (path, contents) => { written[path] = contents; },
    stderr: (message) => stderr.push(message),
  });
  return { code, written, stderr };
}

describe("compost stock (ADR 0026)", () => {
  it("uses the same catalogue entry in both hosts", () => {
    const written = { "culture.json": '{\n  "id": "culture-1",\n  "agent": "oyster_mushroom"\n}\n' };
    expect(agent(prepare)).toEqual({ code: 0, written, stderr: [] });
    expect(executeStationTask({ script: "station " + prepare, files: {} })).toMatchObject({ kind: "success", files: written });
    expect(agent(prepare.replace("oyster_mushroom", "unknown")).code).toBe(EXIT_USAGE);
  });

  it("writes one deterministic stock from the actual residue files in any arrival order", () => {
    const files: Record<string, string> = {};
    for (const [i, oil] of [100, 80, 50].entries()) {
      const tile = `A0${i + 1}`;
      const raw = JSON.stringify({ tile, zone: "A", terrain: "sand", pollutants: { oil } });
      const result = agent(`hair_boom --in tile.json --boom boom-${i + 1} --out treated.json --residue residue.json`, { "tile.json": raw });
      expect(result.code).toBe(0);
      files[`soaked${i + 1}.json`] = result.written["residue.json"]!;
    }
    const written = { "compost.json": '{\n  "tiles": [\n    "A01",\n    "A02",\n    "A03"\n  ],\n  "soaked_booms": 138,\n  "compost": 69\n}\n' };
    for (const order of ["123", "132", "213", "231", "312", "321"]) {
      const inputs = [...order].map(i => `soaked${i}.json`).join(" ");
      const args = command + " " + inputs;
      expect(agent(args, files)).toEqual({ code: 0, written, stderr: [] });
      const result = executeStationTask({ script: "station " + args, files, resource: "culture-1", resourceMode: "queue" });
      expect(result).toEqual({ kind: "success", files: written, exitCode: 0, stdout: "", stderr: "" });
    }
  });

  it("accepts a single file and rounds down once for the whole batch", () => {
    const files = { "a.json": residue("B01", 3), "b.json": residue("A01", 5), "c.json": residue("C01", 0) };
    const stock = (inputs: string) => JSON.parse(agent(command + " " + inputs, files).written["compost.json"]!);
    expect(stock("a.json")).toEqual({ tiles: ["B01"], soaked_booms: 3, compost: 1 });
    expect(stock("a.json b.json c.json")).toEqual({ tiles: ["A01", "B01", "C01"], soaked_booms: 8, compost: 4 });
  });

  it.each([
    command, command + " a a", command + " compost.json", command + " ../a", command + " a --out b",
    command.replace("culture-1", "culture-2") + " a", command.replace("compost.json", "/bad") + " a",
  ])("rejects malformed or unsafe arguments in %s", (args) => {
    expect(agent(args)).toMatchObject({ code: EXIT_USAGE, written: {} });
    expect(executeStationTask({ script: "station " + args, files: {}, resource: "culture-1" }).kind).not.toBe("success");
  });

  it.each([
    null, "{", residue("A01", 2), residue("A02", 1.5), residue("A02", -1), residue("A02", Number.MAX_SAFE_INTEGER),
    residue("A02", 2).replace("soaked_booms", "oil"), residue("A02", 2).replace('"soaked_booms"', '"oil":0,"soaked_booms"'),
    residue("A02", 2).replace("A02", "B02"), residue("A02", 2).replace("A02", "A002"),
  ])("rejects invalid batches before writing any file (%#)", (last) => {
    const files = { a: residue("A01", 1), ...(last === null ? {} : { b: last }) };
    const args = command + " a b";
    const result = agent(args, files);
    expect(result).toMatchObject({ code: EXIT_INVALID, written: {} });
    expect(result.stderr).toHaveLength(1);
    expect(executeStationTask({ script: "station " + args, files, resource: "culture-1" }))
      .toMatchObject({ kind: "error", exitCode: EXIT_INVALID, stderr: result.stderr[0] + "\n" });
  });

  it("requires the interpolated culture to match the supplied input", () => {
    const task = { script: "station " + command + " soaked.json", files: { "soaked.json": residue("A01", 3) } };
    expect(executeStationTask(task).kind).toBe("error");
    expect(executeStationTask({ ...task, resource: "culture-2" }).kind).toBe("error");
    expect(executeStationTask({ ...task, resource: "culture-1", resourceMode: "value" }).kind).toBe("success");
  });
});
