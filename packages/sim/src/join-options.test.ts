import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const lines = (body: string) => run(`workflow {\n${body}\n}\n`, { files: {}, seed: 1 });
const join = (options: string, left = "['a', 1], ['b', 2]", right = "['a', 'x'], ['c', 'z']") =>
  lines(`    channel.of(${left}).join(channel.of(${right}), ${options}).view()`);

describe("join options (conformance case join-options)", () => {
  it("emits what has no partner with remainder, one null for a side whose items all carry values", () => {
    expect([...join("remainder: true").stdout].sort()).toEqual(["[a, 1, x]", "[b, 2, null]", "[c, null, z]"]);
    expect([...join("remainder: true", "['a', 1], ['b', 2]", "'a', 'c'").stdout].sort()).toEqual(["[a, 1]", "[b, 2]", "[c, null]"]);
  });

  it("reads the key from the positions given by `by`", () => {
    const out = lines("    channel.of([1, 'a', 10]).join(channel.of([100, 'a']), by: [1]).view()");
    expect(out.stdout).toEqual(["[a, 1, 10, 100]"]);
  });

  it("stops the run as Nextflow does", () => {
    const mismatch = join("failOnMismatch: true");
    expect(mismatch.error?.kind).toBe("script");
    expect(mismatch.error?.message).toContain("Join mismatch for the following entries:");
    expect(mismatch.error?.message).toContain("key=b values=[2]");
    expect(join("failOnDuplicate: true", "['a', 1]", "['a', 'x'], ['a', 'y']").error?.message).toContain("duplicate emission on right channel");
    expect(join("remainder: true, failOnMismatch: true").error?.message).toContain("Conflicting join operator options");
    expect(join("foo: 1").error?.message).toContain("Unknown argument 'foo' for operator 'join'");
    expect(join("remainder: 1").error?.message).toContain("cannot be used in in parameter 'remainder'");
  });

  it("refuses a `by` it did not probe", () => {
    for (const by of ["'x'", "-1", "5", "[]"]) expect(join(`by: ${by}`).error?.kind, by).toBe("unsupported");
  });
});
