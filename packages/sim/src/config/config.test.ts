import { describe, expect, it } from "vitest";
import { processSettings } from "./process.js";
import { resolveConfig, resolveScope } from "./resolve.js";

describe("resolveConfig", () => {
  it("applies the profiles in order, the last one winning", () => {
    const source = "params.a = 1\nprofiles {\n p { params.a = 2 }\n q { params.a = 3 }\n}\n";
    expect(resolveConfig(source)).toEqual(["params.a = 1"]);
    expect(resolveConfig(source, { profiles: ["p", "q"] })).toEqual(["params.a = 3"]);
    expect(resolveConfig(source, { profiles: ["q", "p"] })).toEqual(["params.a = 2"]);
  });

  it("fails like Nextflow on an unknown profile", () => {
    expect(() => resolveConfig("params.a = 1", { profiles: ["nope"] })).toThrow("Unknown configuration profile: 'nope'");
  });

  it("reports a syntax error with its line and column", () => {
    expect(() => resolveConfig("params.a = [1, 2\n")).toThrow(/nextflow\.config:2:1: Unexpected end of file/);
    expect(() => resolveConfig("params.a = \n}")).toThrow(/nextflow\.config:2:1: Unexpected '}'/);
  });

  it.each([
    ["includeConfig", "includeConfig 'other.config'", "includeConfig"],
    ["a variable", "def x = 3", "`def`"],
    ["a closure", "process.cpus = { 4 * task.attempt }", "closure"],
    ["an unknown unit", "process.memory = 4.XB", "unit"],
    ["a name in a value", "params.q = params.a", "`params`"],
    ["an interpolated text", 'params.a = "x${y}"', "interpolation"],
    ["a multi-line text", "params.a = '''x'''", "multi-line"],
    ["an exponent", "params.a = 1e3", "exponent"],
    ["a map in a list", "params.a = [[x: 1]]", "map inside a list"],
  ])("refuses %s with a message that guides", (_name, source, needle) => {
    expect(() => resolveConfig(source)).toThrow(needle);
    try {
      resolveConfig(source);
    } catch (error) {
      expect((error as Error).message).toContain("is not supported by the simulator");
    }
  });
});

describe("quantities", () => {
  it("reads 4.GB and 1.h as the text Nextflow prints", () => {
    expect(resolveConfig("process.memory = 4.GB\nprocess.time = 2.5.h\nparams.l = [1.GB, 2.min]")).toEqual([
      "process.memory = '4 GB'",
      "process.time = '2h 30m'",
      "params.l = ['1 GB', '2m']",
    ]);
  });
});

describe("processSettings", () => {
  const config = resolveScope("process {\n cpus = 1\n withLabel: big { cpus = 4 }\n withName: A { queue = 'q' }\n}\n");
  it("applies the generic setting, the directive, the label, then the name", () => {
    expect([...processSettings(config, { name: "B", labels: [], directives: { cpus: 2 } })]).toEqual([["cpus", 2]]);
    expect(processSettings(config, { name: "B", labels: ["big"], directives: { cpus: 2 } }).get("cpus")).toBe(4);
    expect(processSettings(config, { name: "A", labels: ["big"] }).get("queue")).toBe("q");
    expect(processSettings(config, { name: "AB", labels: [] }).get("queue")).toBeUndefined();
  });

  it("refuses a selector with an escape or a qualified name", () => {
    const odd = resolveScope("process {\n withName: 'WF:A' { cpus = 2 }\n}\n");
    expect(() => processSettings(odd, { name: "A", labels: [] })).toThrow("is not supported by the simulator");
  });
});
