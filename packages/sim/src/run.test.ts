import { describe, expect, it } from "vitest";
import { run } from "./run.js";
import { VirtualFs } from "./runtime/vfs.js";

const workflow = (body: string) => `workflow {\n${body}\n}\n`;

describe("run", () => {
  it("does not run a script with lint errors", () => {
    const result = run(workflow("    println(missing)"));
    expect(result.status).toBe("error");
    expect(result.error).toBeNull();
    expect(result.diagnostics[0]?.message).toBe("`missing` is not defined");
    expect(result.stdout).toEqual([]);
  });

  it("keeps println and view apart", () => {
    const result = run(workflow("    println('start')\n    channel.of(1, 2).view()"));
    expect(result.stdout).toEqual(["start", "1", "2"]);
    expect(result.viewLines).toEqual(["1", "2"]);
  });

  it("prints paths relative to the launch directory", () => {
    const result = run(workflow("    channel.fromPath('map/*.json').view()"), { files: { "map/A01.json": "{}", "map/B01.json": "{}" } });
    expect(result.viewLines).toEqual(["map/A01.json", "map/B01.json"]);
  });

  it("gives the same order for the same seed, and other orders for other seeds", () => {
    const script = workflow("    numbers = channel.of(1, 2, 3, 4)\n    numbers.map { n -> \"a${n}\" }.view()\n    numbers.map { n -> \"b${n}\" }.view()");
    const orders = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const first = run(script, { seed }).stdout.join(" ");
      expect(run(script, { seed }).stdout.join(" ")).toBe(first);
      orders.add(first);
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it("flattens nested list items without losing values", () => {
    const result = run(workflow("    channel.of([1, [2, 3]], 4, []).flatten().view()"));
    expect(result.status).toBe("success");
    expect(result.stdout).toEqual(["1", "2", "3", "4"]);
  });

  it("refuses what it does not implement, with the position", () => {
    const result = run(workflow("    channel.of(1, 2).unique().view()"));
    expect(result.status).toBe("error");
    expect(result.error).toEqual({
      kind: "unsupported",
      message: "Operator `unique` is not supported by the simulator: play this level in local mode",
      line: 2,
      column: 5,
    });
  });

  it.each([
    ["a process", "process A {\n    script:\n    'true'\n}\n" + workflow("")],
    ["a decimal number", workflow("    println(1.5)")],
    ["a division with a decimal result", workflow("    println(1 / 2)")],
    ["a regex separator", workflow("    println('a.b'.split('.'))")],
    ["a splitCsv option", workflow("    channel.fromPath('a.csv').splitCsv(quote: '\"').view()")],
    ["a glob with a character class", workflow("    channel.fromPath('[ab].csv').view()")],
    ["a glob with nested braces", workflow("    channel.fromPath('{a,{b,c}}.csv').view()")],
    ["`fromFilePairs` with options", workflow("    channel.fromFilePairs('*_{1,2}.csv', size: 3).view()")],
    ["`fromFilePairs` with three files for a key", workflow("    channel.fromFilePairs('*_{1,2,3}.csv').view()")],
    ["`fromList` on a string", workflow("    channel.fromList('abc').view()")],
    ["a function with a default value", "def f(x = 1) {\n    x\n}\n" + workflow("    println(f())")],
    ["`in` on a string", workflow("    println('a' in 'abc')")],
    ["`sum` of strings", workflow("    println(['a', 'b'].sum())")],
    ["`each` on a map with one parameter", workflow("    [a: 1].each { e -> println(e) }")],
    ["`new` on another class", workflow("    println(new java.util.Random())")],
    ["a decimal number in JSON", workflow("    println(new groovy.json.JsonSlurper().parseText('{\"oil\": 4.5}'))")],
    ["a numeric JSON key", workflow("    println(new groovy.json.JsonSlurper().parseText('{\"10\": 1}'))")],
    ["`file` with a glob", workflow("    println(file('*.csv'))")],
    ["`return` in a branch criteria", workflow("    channel.of(1).branch { n ->\n        a: n > 0\n            return n\n    }.a.view()")],
    ["`groupTuple` on a value that is not a list", workflow("    channel.of(1, 2).groupTuple().view()")],
    ["`groupTuple` with options", workflow("    channel.of([1, 2]).groupTuple(by: 1).view()")],
    ["`combine` with a list", workflow("    channel.of(1).combine([2, 3]).view()")],
    ["`collect` with a closure", workflow("    channel.of(1).collect { n -> n * 2 }.view()")],
  ])("refuses %s", (_name, script) => {
    expect(run(script, { files: { "a.csv": "x\n", "s_1.csv": "x\n", "s_2.csv": "x\n", "s_3.csv": "x\n" } }).error?.kind).toBe("unsupported");
  });

  const WF = "workflow w {\n    take:\n    xs\n\n    main:\n    ys = xs.map { x -> x * 2 }\n\n    emit:\n    ys\n}\n\n";

  it("fails like Nextflow on a parameter without a value", () => {
    const error = run("params {\n    req: String\n}\n\nworkflow {\n    println(params.req)\n}\n").error;
    expect(error?.kind).toBe("script");
    expect(error?.message).toBe("Parameter `req` is required but no value was provided");
  });

  it.each([
    ["a workflow output read before the call", "workflow {\n    w.out.ys.view()\n}\n", "Access to 'w.out' is undefined since the workflow 'w' has not been invoked before accessing the output attribute"],
    ["a workflow output read where the workflow was only called by another workflow", "workflow a2 {\n    take:\n    x\n\n    emit:\n    x\n}\n\nworkflow b2 {\n    take:\n    x\n\n    main:\n    r = a2(x).map { v -> v + 1 }\n\n    emit:\n    r\n}\n\nworkflow {\n    b2(channel.of(10)).view()\n    a2.out.view()\n}\n", "Access to 'a2.out' is undefined since the workflow 'a2' has not been invoked before accessing the output attribute"],
    ["an output that does not exist", "workflow {\n    w(channel.of(1))\n    w.out.nope.view()\n}\n", "No such property: nope"],
  ])("fails like Nextflow on %s", (_name, entry, message) => {
    const error = run(WF + entry).error;
    expect(error?.kind).toBe("script");
    expect(error?.message).toContain(message);
  });

  it.each([
    ["a parameter of another type", "params {\n    ratio: Float = 1.5\n}\n\nworkflow {\n    println(params.ratio)\n}\n"],
    ["a default that is not of the declared type", "params {\n    n: Integer = 'a'\n}\n\nworkflow {\n    println(params.n)\n}\n"],
    ["a `params` assignment inside the workflow", "workflow {\n    params.n = 1\n    println(params.n)\n}\n"],
    ["an `include`", "include { w } from './w.nf'\n\nworkflow {\n    w(channel.of(1))\n}\n"],
    ["a workflow called with a value", "WFworkflow {\n    w(7)\n}\n"],
    ["a workflow with two outputs used as a channel", "workflow two {\n    take:\n    xs\n\n    emit:\n    a = xs\n    b = xs\n}\n\nworkflow {\n    two(channel.of(1)).view()\n}\n"],
    ["a workflow printed", "WFworkflow {\n    println(w)\n}\n"],
  ])("refuses %s", (_name, script) => {
    expect(run(script.replace(/^WF/, "workflow w {\n    take:\n    xs\n\n    main:\n    ys = xs.map { x -> x * 2 }\n\n    emit:\n    ys\n}\n\n")).error?.kind).toBe("unsupported");
  });

  it("guides the player when a level includes a module", () => {
    const error = run("include { w } from './w.nf'\n\nworkflow {\n    w(channel.of(1))\n}\n").error;
    expect(error?.message).toContain("a level is a single file");
  });

  it("calls top-level functions, which do not see the workflow's variables", () => {
    const script = "def shout(s) {\n    return s.toUpperCase()\n}\n\ndef both(s) {\n    shout(s) + s\n}\n" + workflow("    println(both('a'))");
    expect(run(script).stdout).toEqual(["Aa"]);
  });

  it("evaluates `in` as Groovy's isCase: list membership, truth of a map value", () => {
    const result = run(workflow("    println([1, 2].contains(2) == (2 in [1, 2]))\n    println('k' in [k: 0])\n    println('k' in [k: 3])"));
    expect(result.stdout).toEqual(["true", "false", "true"]);
  });

  it("sums integers, and an empty list to null", () => {
    expect(run(workflow("    println([1, 2, 3].sum())\n    println([].sum())")).stdout).toEqual(["6", "null"]);
  });

  it("groups by key in order of first appearance, and walks a map with key and value", () => {
    const result = run(workflow("    [3, 1, 2].groupBy { n -> n % 2 }.each { k, v -> println(\"${k}:${v}\") }"));
    expect(result.stdout).toEqual(["1:[3, 1]", "0:[2]"]);
  });

  it("applies += and -= to variables, also from a closure, and refuses them elsewhere", () => {
    const fn = "def total(reading) {\n    def sum = 0\n    reading.pollutants.each { _name, amount -> sum += amount }\n    return sum\n}\n";
    const body = "    def x = 10\n    x -= 3\n    x += 2\n    def s = 'A'\n    s += 1\n    println(x)\n    println(s)\n    println(total([pollutants: [oil: 42, metals: 8]]))\n    println(total([pollutants: [:]]))";
    expect(run(fn + workflow(body)).stdout).toEqual(["9", "A1", "50", "0"]);
    const product = run(workflow("    def x = 2\n    x *= 3"));
    expect(product.error?.kind).toBe("unsupported");
    expect(product.error?.message).toContain("`*=`");
    const indexed = run(workflow("    def m = [a: 1]\n    m.a += 1"));
    expect(indexed.error?.kind).toBe("unsupported");
  });

  it("appends with << to a list in place, adds map entries, and keeps null values", () => {
    const body = "    def kept = []\n    [[tile: 'A01'], [tile: 'A02']].each { r -> kept << r.tile }\n    def typo = []\n    [[tile: 'A01']].each { r -> typo << r.title }\n    def chained = []\n    chained << 'a' << 'b'\n    def totals = [A01: 50]\n    totals << [A02: 15]\n    println(kept.join(', '))\n    println(typo.join(', '))\n    println(chained)\n    println(totals)";
    expect(run(workflow(body)).stdout).toEqual(["A01, A02", "null", "[a, b]", "[A01:50, A02:15]"]);
    expect(run(workflow("    def n = 1\n    n << 2")).error?.kind).toBe("unsupported");
  });

  it("reports a missing file read by an operator", () => {
    const result = run(workflow("    channel.fromPath('none.csv').splitCsv().view()"));
    expect(result.error).toMatchObject({ kind: "script", message: "No such file or directory: /launch/none.csv" });
  });

  it("reports a branch output that does not exist, with the real message", () => {
    const result = run(workflow("    sorted = channel.of(1).branch { n ->\n        small: n < 2\n    }\n    sorted.huge.view()"));
    expect(result.error).toMatchObject({ kind: "script", line: 5 });
    expect(result.error?.message).toContain("No such property: huge for class: groovyx.gpars.dataflow.DataflowBroadcast");
  });

  it("reports a property read on null", () => {
    const result = run(workflow("    def tile = null\n    println(tile.id)"));
    expect(result.error).toMatchObject({ kind: "script", message: "Cannot get property 'id' on null object", line: 3 });
  });

  it("emits join results for items without values as the bare key", () => {
    const result = run(workflow("    channel.of('A01', 'A02').join(channel.of('A02')).view()"));
    expect(result.stdout).toEqual(["A02"]);
  });
});

describe("VirtualFs.match", () => {
  const fs = new VirtualFs("/launch", { "d/a.txt": "", "d/.h.txt": "", "d/s/b.txt": "", "d/c.csv": "", "e.txt": "" });

  it("matches one level, sorted, without hidden files", () => {
    expect(fs.match("d/*.txt").map((p) => p.path)).toEqual(["/launch/d/a.txt"]);
    expect(fs.match("d/?.csv").map((p) => p.path)).toEqual(["/launch/d/c.csv"]);
    expect(fs.match("*/*.txt").map((p) => p.path)).toEqual(["/launch/d/a.txt"]);
  });

  it("returns a path without glob as is, even when missing", () => {
    expect(fs.match("./d/../missing.txt").map((p) => p.path)).toEqual(["/launch/missing.txt"]);
  });
});
