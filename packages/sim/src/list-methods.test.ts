import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const workflow = (body: string): string => `workflow {\n${body}\n}\n`;
const lines = (body: string) => run(workflow(body));

describe("list methods (family 2, #137)", () => {
  it("refuses what it cannot represent faithfully and says why", () => {
    expect(lines("    println([1].getIndices())").error?.kind).toBe("unsupported");
    expect(lines("    println([1.5, 2.5].toSet())").error?.message).toContain("hashing");
  });

  it("sorts and removes duplicates in place, and returns the same list", () => {
    const body = "    def a = [3, 1, 2, 1]\n    def r = a.sort()\n    r << 9\n    println(a)\n    def b = [3, 1, 3]\n    println(b.unique(false))\n    println(b)\n    println(b.unique())\n    println(b)";
    expect(lines(body).stdout).toEqual(["[1, 1, 2, 3, 9]", "[3, 1]", "[3, 1, 3]", "[3, 1]", "[3, 1]"]);
    expect(lines("    println([1, 'a'].sort())").error?.kind).toBe("unsupported");
    expect(lines("    println([1, 2].sort(1))").error?.kind).toBe("unsupported");
  });

  it("leaves the list untouched when sorting or reversing", () => {
    expect(lines("    def l = [3, 1, 2]\n    def s = l.toSorted()\n    def r = l.reverse()\n    println(l)\n    println(s)\n    println(r)").stdout).toEqual(["[3, 1, 2]", "[1, 2, 3]", "[2, 1, 3]"]);
  });

  it("refuses values Java cannot compare, instead of guessing", () => {
    for (const call of ["[1, 'a'].toSorted()", "[null, 1].max()", "[[1], [2]].toUnique()", "[1, 'a'].min()"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
    expect(lines("    println(1 <=> 'a')").error?.kind).toBe("unsupported");
    expect(lines("    println([1, 2].toSorted { a, b -> true })").error?.kind).toBe("unsupported");
  });

  it("refuses a closure with the wrong number of parameters", () => {
    for (const call of ["[1].any { a, b -> true }", "[1].any { -> true }", "[1].inject(0) { a -> a }", "[1].toSorted { a, b, c -> 0 }"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });

  it("reports the errors the real Nextflow reports", () => {
    expect(lines("    println([].inject { a, b -> a })").error).toMatchObject({
      kind: "script",
      message: "Cannot call inject() on an empty collection without passing an initial value.",
    });
    expect(lines("    println([].tail())").error?.message).toBe("Cannot access tail() for an empty iterable");
    expect(lines("    println([].init())").error?.message).toBe("Cannot access init() for an empty Iterable");
    expect(lines("    println([].head())").error?.message).toBe("Cannot access first() element from an empty List");
  });

  it("refuses what the probe could not settle", () => {
    for (const call of ["[1, 2].subList(1, 9)", "[1, 2].collate(0)", "[1, 2].take('a')", "[1, 2].collectMany { x -> x }", "[1, null].sum()", "[1, 2].intersect(3)"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });

  it("works on a list from a variable, in a closure and on a chained call", () => {
    const body = "    def tiles = [[id: 'B', v: 5], [id: 'A', v: 9]]\n    println(tiles.toSorted { t -> t.id }.collect { t -> t.id }.join(','))\n    println(tiles.collect { t -> t.v }.max())\n    println(tiles.inject(0) { acc, t -> acc + t.v })";
    expect(lines(body).stdout).toEqual(["A,B", "9", "14"]);
  });

  it("prints a HashSet in the order of its table, as Java does (conformance case sets)", () => {
    const body = [
      "println([100, 17, 33, 16, 1].toSet())",
      "println(['zeta', 'alpha', 'mike', 'bravo', 'x', 'yy'].toSet())",
      "println([true, false].toSet())",
      "println(([3, 1, 2] as Set) + [1, 5, 4])",
      "println([1, 2, 3].toSet() - [2])",
      "println([3, 1, 2].toSet().intersect([2, 3, 9]))",
      "println(2 in [1, 2, 3].toSet())",
      "println([1, 2, 3].toSet() == [3, 2, 1].toSet())",
      "println([1, 2, 3].toSet() == [1, 2, 3])",
      "println([1, 2, 3].toSet().findAll { x -> x > 1 })",
    ].map((l) => `    ${l}`).join("\n");
    expect(lines(body).stdout).toEqual([
      "[16, 17, 33, 1, 100]",
      "[zeta, bravo, x, yy, mike, alpha]",
      "[false, true]",
      "[3, 1, 2, 5, 4]",
      "[1, 3]",
      "[2, 3]",
      "true",
      "true",
      "false",
      "[2, 3]",
    ]);
  });

  it("refuses sets it cannot print like Java", () => {
    for (const call of ["[[1], [2]].toSet()", "[1.5].toSet()", "[1, 2].toSet().take(1)", "[1, 2].toSet().reverse()", "'ab' as Set"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });
});
