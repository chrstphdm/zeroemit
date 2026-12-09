import { describe, expect, it } from "vitest";
import { EXIT_INVALID, EXIT_USAGE, runStation } from "./command.js";

const tile = '{\n  "tile": "A01",\n  "zone": "A",\n  "terrain": "sand",\n  "pollutants": {\n    "oil": 42\n  }\n}\n';

function station(argv: string, files: Record<string, string> = { "A01.json": tile }, faultyStation?: string) {
  const written: Record<string, string> = {};
  const stderr: string[] = [];
  const code = runStation(argv.split(" ").filter((a) => a !== ""), {
    readFile: (path) => files[path] ?? null,
    writeFile: (path, content) => (written[path] = content),
    stderr: (line) => stderr.push(line),
    faultyStation,
  });
  return { code, written, stderr };
}

describe("station command", () => {
  it("writes the treated reading and the residue", () => {
    const { code, written, stderr } = station("separator --in A01.json --out A01.treated.json --residue A01.sludge.json");
    expect([code, stderr]).toEqual([0, []]);
    expect(JSON.parse(written["A01.treated.json"]!)).toEqual({ tile: "A01", zone: "A", terrain: "sand", pollutants: { oil: 9 } });
    expect(JSON.parse(written["A01.sludge.json"]!).pollutants).toEqual({ sludge: 33 });
  });

  it("fails silently when ZEROEMIT_FAULTY_STATION names it (ADR 0014)", () => {
    const { code, written, stderr } = station("separator --in A01.json --out A01.treated.json --residue A01.sludge.json", undefined, "separator");
    expect([code, stderr]).toEqual([0, []]);
    expect(written["A01.treated.json"]).toBe(tile);
    expect(JSON.parse(written["A01.sludge.json"]!).pollutants).toEqual({ sludge: 0 });
    const digester = station("digester --in A01.json --out A01.final.json", undefined, "digester");
    expect(digester.written["A01.final.json"]).toBe(tile);
  });

  it("works normally when another station is out of order", () => {
    const { written } = station("separator --in A01.json --out t.json --residue s.json", undefined, "digester");
    expect(JSON.parse(written["t.json"]!).pollutants).toEqual({ oil: 9 });
  });

  it("accepts options in any order", () => {
    expect(station("sieve --out o.json --in A01.json").code).toBe(0);
  });

  it.each([
    ["", "station: missing station id"],
    ["pump --in A01.json --out o.json", "station: unknown station 'pump' (stations: sieve, separator, filter, extractor, digester, incinerator)"],
    ["sieve --in A01.json", "station: missing --out"],
    ["sieve --out o.json", "station: missing --in"],
    ["sieve --in A01.json --out", "station: missing value for --out"],
    ["sieve --in A01.json --in A01.json --out o.json", "station: --in given twice"],
    ["sieve --in A01.json --out o.json --fast x", "station: unknown option '--fast'"],
    ["separator --in A01.json --out o.json", "station: station 'separator' leaves residues: give --residue <file>"],
    ["sieve --in A01.json --out o.json --residue r.json", "station: station 'sieve' leaves no residue: remove --residue"],
  ])("usage error for '%s'", (argv, message) => {
    const { code, written, stderr } = station(argv);
    expect(code).toBe(EXIT_USAGE);
    expect(stderr[0]).toBe(message);
    expect(stderr[1]).toMatch(/^usage: station /);
    expect(written).toEqual({});
  });

  it("exits 3 on a missing or invalid reading, writing nothing", () => {
    expect(station("sieve --in none.json --out o.json")).toMatchObject({ code: EXIT_INVALID, stderr: ["station: cannot read 'none.json'"], written: {} });
    expect(station("sieve --in A01.json --out o.json", { "A01.json": "{}" })).toMatchObject({
      code: EXIT_INVALID,
      stderr: ["station: invalid reading 'A01.json': 'tile' must be a non-empty string"],
    });
  });
});
