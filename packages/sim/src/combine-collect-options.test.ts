import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const lines = (body: string) => run(`workflow {\n    ${body}\n}\n`, { files: {}, seed: 1 });

describe("combine by (conformance case combine-by)", () => {
  it("pairs only the items with the same key, the key first", () => {
    const out = lines("channel.of(['a', 1], ['b', 2], ['a', 3]).combine(channel.of(['a', 'x'], ['c', 'z']), by: 0).view()");
    expect([...out.stdout].sort()).toEqual(["[a, 1, x]", "[a, 3, x]"]);
  });

  it("fails as Nextflow does on a bad option, and refuses what it did not probe", () => {
    const right = "channel.of(['a', 'x'])";
    expect(lines(`channel.of(['a', 1]).combine(${right}, foo: 1).view()`).error?.message).toContain("Unknown argument 'foo' for operator 'combine'");
    expect(lines(`channel.of(['a', 1]).combine(${right}, by: 'x').view()`).error?.message).toContain("cannot be used in in parameter 'by'");
    for (const by of ["-1", "5"]) expect(lines(`channel.of(['a', 1]).combine(${right}, by: ${by}).view()`).error?.kind, by).toBe("unsupported");
    expect(lines(`channel.of(['a', 1]).combine(${right}, flat: false).view()`).error?.kind).toBe("unsupported");
  });
});

describe("collect options (conformance case collect-options)", () => {
  it("maps with a closure, then spreads one level unless flat is false", () => {
    expect(lines("channel.of(1, 2, 3).collect { x -> [x, x] }.view()").stdout).toEqual(["[1, 1, 2, 2, 3, 3]"]);
    expect(lines("channel.of(3, 1).collect(flat: false) { x -> [x, x * 10] }.view()").stdout).toEqual(["[[3, 30], [1, 10]]"]);
    expect(lines("channel.of(1, 2, 3).collect { x -> x > 1 ? x : null }.view()").stdout).toEqual(["[null, 2, 3]"]);
  });

  it("sorts after mapping and spreading", () => {
    expect(lines("channel.of(3, 1, 2).collect(sort: true) { x -> [x, x * 10] }.view()").stdout).toEqual(["[1, 2, 3, 10, 20, 30]"]);
    expect(lines("channel.of(3, 1, 2).collect(sort: { a, b -> b <=> a }).view()").stdout).toEqual(["[3, 2, 1]"]);
    expect(lines("channel.of(3, 1, 2).collect(sort: false).view()").stdout).toEqual(["[3, 1, 2]"]);
  });

  it("fails as Nextflow does on a bad option, and refuses what it did not probe", () => {
    expect(lines("channel.of(1).collect(foo: 1).view()").error?.message).toContain("Unknown argument 'foo' for operator 'collect' -- Possible arguments: flat, sort");
    expect(lines("channel.of(1).collect(sort: 'hash').view()").error?.message).toContain("cannot be used in in parameter 'sort' for operator 'collect'");
    expect(lines("channel.of(1).collect(flat: 'x').view()").error?.message).toContain("Value don't match: class java.lang.Boolean");
    expect(lines("channel.of([1], [2]).collect(sort: true, flat: false).view()").error?.kind).toBe("unsupported");
    expect(lines("channel.of(1).collect { x, y -> x }.view()").error?.kind).toBe("unsupported");
  });
});
