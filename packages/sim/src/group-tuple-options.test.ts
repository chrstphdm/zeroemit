import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const group = (options: string, data = "[1, 'a', 10], [2, 'b', 20], [3, 'a', 30], [4, 'b', 40], [5, 'a', 50]") =>
  run(`workflow {\n    channel.of(${data}).groupTuple(${options}).view()\n}\n`, { files: {}, seed: 1 });

describe("groupTuple options (conformance case group-tuple-options)", () => {
  it("keeps key positions in place and lists elsewhere", () => {
    expect(group("by: 1").stdout.sort()).toEqual(["[[1, 3, 5], a, [10, 30, 50]]", "[[2, 4], b, [20, 40]]"]);
    expect(group("by: [1, 2]").stdout.length).toBe(5);
  });

  it("emits a group as soon as `size` items are in; what stays short is dropped unless `remainder`", () => {
    expect(group("by: 1, size: 2").stdout.sort()).toEqual(["[[1, 3], a, [10, 30]]", "[[2, 4], b, [20, 40]]"]);
    expect(group("by: 1, size: 2, remainder: true").stdout.sort()).toEqual(["[[1, 3], a, [10, 30]]", "[[2, 4], b, [20, 40]]", "[[5], a, [50]]"]);
    expect(group("by: 1, size: 0").stdout.length).toBe(2);
  });

  it("sorts each list on its own", () => {
    const rows = "['a', 3, 'z'], ['b', 2, 'y'], ['a', 1, 'x'], ['b', 9, 'w'], ['a', 2, 'v']";
    expect(group("sort: true", rows).stdout.sort()).toEqual(["[a, [1, 2, 3], [v, x, z]]", "[b, [2, 9], [w, y]]"]);
    expect(group("sort: { x, y -> y <=> x }", rows).stdout.sort()).toEqual(["[a, [3, 2, 1], [z, x, v]]", "[b, [9, 2], [y, w]]"]);
  });

  it("fails as Nextflow does on a bad option, and refuses what it did not probe", () => {
    expect(group("sort: false").error?.message).toContain("Not a valid sort argument: false");
    expect(group("foo: 1").error?.message).toContain("Unknown argument 'foo' for operator 'groupTuple'");
    expect(group("size: 2.5").error?.message).toContain("cannot be used in in parameter 'size'");
    expect(group("by: 'x'").error?.message).toContain("cannot be used in in parameter 'by'");
    for (const options of ["sort: 'hash'", "sort: 'deep'", "by: -1", "by: 5"]) expect(group(options).error?.kind, options).toBe("unsupported");
  });
});
