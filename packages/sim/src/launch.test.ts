import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const TYPED = "params {\n  x: Integer = 1\n  flag: Boolean = false\n}\nworkflow { println \"x=${params.x}\" }\n";
const LEGACY = "params.x = 1\nworkflow { println \"x=${params.x}\" }\n";

function failure(script: string, files: Record<string, string>, launch?: Parameters<typeof run>[1] extends infer O ? (O extends { launch?: infer L } ? L : never) : never): string {
  const result = run(script, { files, ...(launch === undefined ? {} : { launch }) });
  expect(result.status).toBe("error");
  return result.error!.message;
}

describe("launch parameters and profiles (messages probed with Nextflow 26.10.7)", () => {
  it("rejects a configuration value of the wrong type", () => {
    expect(failure(TYPED, { "nextflow.config": "params.x = 'text'" })).toBe("Parameter `x` with type Integer cannot be assigned to text [String]");
    expect(failure(TYPED, { "nextflow.config": "params.x = 2.5" })).toBe("Parameter `x` with type Integer cannot be assigned to 2.5 [Float]");
    expect(failure(TYPED, { "nextflow.config": "params.flag = 'true'" })).toBe("Parameter `flag` with type Boolean cannot be assigned to true [String]");
  });

  it("rejects a launch value of the wrong type", () => {
    expect(failure(TYPED, {}, { params: { x: "text" } })).toBe("Parameter `x` with type Integer cannot be assigned to text [String]");
    expect(failure(TYPED, {}, { params: { flag: "no" } })).toBe("Parameter `flag` with type Boolean cannot be assigned to no [String]");
  });

  it("rejects a launch parameter that the script does not declare, but not a configuration one", () => {
    expect(failure(TYPED, {}, { params: { zzz: 2 } })).toBe("Parameter `zzz` was specified on the command line or params file but is not declared in the script or config");
    expect(run(TYPED, { files: { "nextflow.config": "params.zzz = 2" } }).stdout).toEqual(["x=1"]);
  });

  it("fails on a profile that the configuration does not define", () => {
    expect(failure(LEGACY, { "nextflow.config": "params.x = 2" }, { profile: ["nope"] })).toBe("Unknown configuration profile: 'nope'");
  });

  it("runs the script as before when there is no configuration", () => {
    expect(run(LEGACY).stdout).toEqual(["x=1"]);
  });
});
