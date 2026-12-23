import { describe, expect, it } from "vitest";
import { run } from "./run.js";
import { VirtualFs } from "./runtime/vfs.js";

const workflow = (body: string) => `workflow {\n${body}\n}\n`;

describe("run", () => {
  it("returns the original text from each and the last closure result from eachLine", () => {
    const result = run(workflow(`    println('abc'.each { c -> c.toUpperCase() })
    println('a\\nb'.eachLine { line -> line.toUpperCase() })
    println(''.eachLine { line -> line })
    println('a\\r\\n\\nb\\n'.eachLine { line, n -> "\${n}:\${line}" })`));
    expect(result.status).toBe("success");
    expect(result.stdout).toEqual(["abc", "B", "null", "2:b"]);
  });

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

  it("stops like Nextflow on `sum` over a map, and says what to write", () => {
    const result = run(workflow("    [a: 1].sum { k, v -> v }"));
    expect(result.error?.kind).toBe("script");
    expect(result.error?.message).toContain("Missing process or function sum(");
    expect(result.error?.message).toContain("values().sum()");
  });

  it("refuses what it does not implement, with the position", () => {
    const result = run(workflow("    channel.of(1, 2).cross(channel.of(1)).view()"));
    expect(result.status).toBe("error");
    expect(result.error).toEqual({
      kind: "unsupported",
      message: "Operator `cross` is not supported by the simulator: play this level in local mode",
      line: 2,
      column: 5,
    });
  });

  it.each([
    ["a process", "process A {\n    script:\n    'true'\n}\n" + workflow("")],
    ["a decimal number with an exponent", workflow("    println(1.5e3)")],
    ["a decimal number with a suffix", workflow("    println(1.5f)")],
    ["a power that gives a Double", workflow("    println(2 ** -1)")],
    ["a regex separator", workflow("    println('a.b'.split('.'))")],
    ["a splitCsv option", workflow("    channel.fromPath('a.csv').splitCsv(quote: '\"').view()")],
    ["a glob with a character class", workflow("    channel.fromPath('[ab].csv').view()")],
    ["a glob with nested braces", workflow("    channel.fromPath('{a,{b,c}}.csv').view()")],
    ["`fromFilePairs` with options", workflow("    channel.fromFilePairs('*_{1,2}.csv', size: 3).view()")],
    ["`fromFilePairs` with three files for a key", workflow("    channel.fromFilePairs('*_{1,2,3}.csv').view()")],
    ["`fromList` on a string", workflow("    channel.fromList('abc').view()")],
    ["a function whose default value is not last", "def f(x = 1, y) {\n    x\n}\n" + workflow("    println(f(0, 2))")],
    ["`in` on a string", workflow("    println('a' in 'abc')")],
    ["`sum` of mixed values", workflow("    println(['a', 1].sum())")],
    ["`collectEntries` without a closure on a map", workflow("    println([a: 1].collectEntries())")],
    ["`collectEntries` returning a scalar", workflow("    println([a: 1].collectEntries { k, v -> v })")],
    ["`inject` on a map with a four-parameter closure", workflow("    println([a: 1].inject(0) { acc, k, v, w -> acc + v })")],
    ["a map closure with three parameters", workflow("    [a: 1].each { a, b, c -> println(a) }")],
    ["`new` on another class", workflow("    println(new java.util.Random())")],
    ["a decimal number in JSON", workflow("    println(new groovy.json.JsonSlurper().parseText('{\"oil\": 4.5}'))")],
    ["a numeric JSON key", workflow("    println(new groovy.json.JsonSlurper().parseText('{\"10\": 1}'))")],
    ["`file` with a glob", workflow("    println(file('*.csv'))")],
    ["`return` before the end of a branch block", workflow("    channel.of(1).branch { n ->\n        a: n > 0\n            return n\n            n + 1\n    }.a.view()")],
    ["`groupTuple` on a value that is not a list", workflow("    channel.of(1, 2).groupTuple().view()")],
    ["`groupTuple` with a hash sort", workflow("    channel.of([1, 2]).groupTuple(sort: 'hash').view()")],
    ["`combine` with a string", workflow("    channel.of(1).combine('2').view()")],
    ["`collect` with a two-parameter closure", workflow("    channel.of(1).collect { n, m -> n }.view()")],
  ])("refuses %s", (_name, script) => {
    expect(run(script, { files: { "a.csv": "x\n", "s_1.csv": "x\n", "s_2.csv": "x\n", "s_3.csv": "x\n" } }).error?.kind).toBe("unsupported");
  });

  it("iterates over a map with an entry or a key and a value", () => {
    const script = workflow([
      "    def m = [oil: 42, plastic: 3, metal: 12]",
      "    m.each { e -> println(\"${e.key}=${e.value}\") }",
      "    m.each { k, v -> println(\"${k}:${v}\") }",
      "    println(m.collect { e -> e })",
      "    println(m.collect { k, v -> v * 2 })",
      "    println(m.findAll { e -> e.value > 5 })",
      "    println(m.find { k, v -> v < 10 })",
      "    println(m.find { e -> e.value > 99 })",
      "    println([m.find { k, v -> k == 'metal' }])",
      "    println(m.any { k, v -> v > 40 })",
      "    println(m.every { e -> e.value > 5 })",
      "    println([:].find { k, v -> true })",
    ].join("\n"));
    expect(run(script).stdout).toEqual([
      "oil=42", "plastic=3", "metal=12",
      "oil:42", "plastic:3", "metal:12",
      "[oil=42, plastic=3, metal=12]",
      "[84, 6, 24]",
      "[oil:42, metal:12]",
      "plastic=3",
      "null",
      "[metal=12]",
      "true",
      "false",
      "null",
    ]);
  });

  it("guides the player when `sum` is used with a closure on a map", () => {
    const error = run(workflow("    [a: 1].sum { k, v -> v }")).error;
    expect(error?.message).toContain("values().sum()");
  });

  it.each(["parseInt", "valueOf"])("accepts both signed Integer bounds in Integer.%s", (method) => {
    const result = run(workflow(`    println(Integer.${method}('-2147483648'))\n    println(Integer.${method}('2147483647'))`));
    expect(result.status).toBe("success");
    expect(result.stdout).toEqual(["-2147483648", "2147483647"]);
  });

  describe.each(["parseInt", "valueOf"])("Integer.%s", (method) => {
    it.each(["x", "-2147483649", "2147483648"])("reports an invalid input '%s'", (input) => {
      const result = run(workflow(`    println(Integer.${method}('${input}'))`));
      expect(result.error).toMatchObject({ kind: "script", message: `For input string: "${input}"` });
    });
  });

  it.each([
    ["substring past the end", "println('abc'.substring(1, 9))", "Range [1, 9) out of bounds for length 3"],
    ["substring with a negative start", "println('abc'.substring(-1))", "Range [-1, 3) out of bounds for length 3"],
    ["an index past the end", "println('abc'[3])", "Range [3, 4) out of bounds for length 3"],
    ["a negative index too large", "println('abc'[-5])", "Negative array index [-5] too large for array size 3"],
    ["multiply by a negative number", "println('ab' * -1)", "multiply() should be called with a number of 0 or greater not: -1"],
    ["toInteger on a word", "println(' x '.toInteger())", 'For input string: "x"'],
    ["toInteger out of range", "println('99999999999'.toInteger())", 'For input string: "99999999999"'],
    ["a missing group", "println('a'.replaceAll('(a)', '$2'))", "No group 2"],
  ])("fails like Nextflow on %s", (_name, line, message) => {
    const error = run(workflow("    " + line)).error;
    expect(error?.kind).toBe("script");
    expect(error?.message).toContain(message);
  });

  it.each([
    ["a failed assert", "assert 1 + 1 == 3", "assert 1 + 1 == 3"],
    ["an assert on an empty list", "assert []", "assert []"],
    ["an assert that no `catch (e)` takes", "try {\n        assert false\n    } catch (e) {\n        println('caught')\n    }", "assert false"],
    ["a list index before the start", "println([1, 2][-9])", "Negative array index [-9] too large for array size 2"],
    ["a list range past the end", "println([1, 2, 3, 4][1..9])", "toIndex = 10"],
    ["a list range before the start", "println([1, 2, 3, 4][-9..-1])", "fromIndex = -5"],
    ["a string range past the end", "println('abcd'[1..9])", "Range [1, 10) out of bounds for length 4"],
    ["a modulo by zero", "println(1 % 0)", "/ by zero"],
    ["an `as Integer` on a word", "println('abc' as Integer)", 'For input string: "abc"'],
  ])("fails like Nextflow on %s", (_name, body, message) => {
    const error = run(workflow("    " + body)).error;
    expect(error?.kind).toBe("script");
    expect(error?.message).toContain(message);
  });

  it.each([
    ["a lookahead", "println('a'.replaceAll('(?=a)', 'x'))"],
    ["a possessive quantifier", "println('a'.replaceAll('a++', 'x'))"],
    ["an escape that differs", "println('a'.replaceAll('\\\\p{Alpha}', 'x'))"],
    ["a backslash in the replacement", "println('a'.replaceAll('a', '\\\\n'))"],
    ["a $ in the replacement", "println('a'.replaceAll('a', '$$'))"],
    ["`.` on a text with several lines", "println('a\\nb'.replaceAll('.', 'x'))"],
    ["a `{` that is not a quantifier", "println('a{b'.replaceAll('{', '('))"],
    ["an unfinished quantifier", "println('a'.replaceAll('a{1', 'x'))"],
    ["a `]` right after `[`", "println('a]b'.replaceAll('[]]', '.'))"],
    ["`\\\\S` in a class", "println('a b'.replaceAll('[\\\\S]', '.'))"],
    ["a regular expression on an emoji", "println('\\ud83d\\ude00'.replaceAll('.', 'x'))"],
    ["a null argument whose real message was not checked", "println('abc'.indexOf(null))"],
    ["`toDouble`", "println('1'.toDouble())"],
    ["`md5`", "println('a'.md5())"],
    ["`execute`", "println('ls'.execute())"],
    ["`padLeft` with a padding of several characters", "println('7'.padLeft(3, 'ab'))"],
  ])("refuses %s", (_name, line) => {
    expect(run(workflow("    " + line)).error?.kind).toBe("unsupported");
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
    ["an `include`", "include { w } from './w.nf'\n\nworkflow {\n    w(channel.of(1))\n}\n"],
    ["a workflow called with a value", "WFworkflow {\n    w(7)\n}\n"],
    ["a workflow with two outputs used as a channel", "workflow two {\n    take:\n    xs\n\n    emit:\n    a = xs\n    b = xs\n}\n\nworkflow {\n    two(channel.of(1)).view()\n}\n"],
    ["a workflow printed", "WFworkflow {\n    println(w)\n}\n"],
  ])("refuses %s", (_name, script) => {
    expect(run(script.replace(/^WF/, "workflow w {\n    take:\n    xs\n\n    main:\n    ys = xs.map { x -> x * 2 }\n\n    emit:\n    ys\n}\n\n")).error?.kind).toBe("unsupported");
  });

  it("guides the player when a level includes a module", () => {
    const error = run("include { w } from './w.nf'\n\nworkflow {\n    w(channel.of(1))\n}\n").error;
    expect(error?.message).toContain("one process from a bundled ./modules/name");
  });

  it("calls top-level functions, which do not see the workflow's variables", () => {
    const script = "def shout(s) {\n    return s.toUpperCase()\n}\n\ndef both(s) {\n    shout(s) + s\n}\n" + workflow("    println(both('a'))");
    expect(run(script).stdout).toEqual(["Aa"]);
  });

  it("runs the first catch that takes the error, and skips the rest", () => {
    const script = workflow([
      "    try {",
      "        println('abc'.toInteger())",
      "    } catch (e: IOException) {",
      "        println('io')",
      "    } catch (e: IllegalArgumentException) {",
      "        println(e.message)",
      "    } catch (e) {",
      "        println('other')",
      "    }",
    ].join("\n"));
    expect(run(script).stdout).toEqual(['For input string: "abc"']);
  });

  it.each([
    ["a `catch` of a class the simulator does not know", "try {\n        println(1 / 0)\n    } catch (e: SomeError) {\n        println(1)\n    }"],
    ["a `catch` of a class that needs the error's class", "try {\n        println([1, 2, 3, 4][1..9])\n    } catch (e: IOException) {\n        println(1)\n    }"],
    ["`as Float`", "println('2' as Float)"],
    ["`as Set` of a string", "println('ab' as Set)"],
    ["`as` with type arguments", "println([1] as List<Integer>)"],
    ["a range of strings", "println('a'..'c')"],
    ["a range of decimals", "println(1.5..3)"],
    ["a range of a million numbers", "println((1..1000000).size())"],
    ["a range with `..<` out of the list", "println([1, 2][0..<5])"],
    ["`throw`", "throw new Exception('x')"],
    ["a failed `assert` with a message", "assert 1 + 1 == 3 : 'math broke'"],
    ["a failed `assert` over several lines", "assert 1 +\n        1 == 3"],
  ])("refuses %s", (_name, body) => {
    expect(run(workflow("    " + body)).error?.kind).toBe("unsupported");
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
    const shift = run(workflow("    def x = 2\n    x <<= 3"));
    expect(shift.error?.kind).toBe("unsupported");
    expect(shift.error?.message).toContain("`<<=`");
    // Members take the compound forms too (conformance case assign-members).
    expect(run(workflow("    def m = [a: 1]\n    m.a += 1\n    m['a'] *= 5\n    println(m)")).stdout).toEqual(["[a:10]"]);
  });

  it("appends with << to a list in place, adds map entries, and keeps null values", () => {
    const body = "    def kept = []\n    [[tile: 'A01'], [tile: 'A02']].each { r -> kept << r.tile }\n    def typo = []\n    [[tile: 'A01']].each { r -> typo << r.title }\n    def chained = []\n    chained << 'a' << 'b'\n    def totals = [A01: 50]\n    totals << [A02: 15]\n    println(kept.join(', '))\n    println(typo.join(', '))\n    println(chained)\n    println(totals)";
    expect(run(workflow(body)).stdout).toEqual(["A01, A02", "null", "[a, b]", "[A01:50, A02:15]"]);
    expect(run(workflow("    def n = 'a'\n    n << 2")).error?.kind).toBe("unsupported");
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

describe("channel.fromPath options", () => {
  const files = { "d/a.txt": "", "d/s/b.txt": "" };
  const errorOf = (line: string) => run(workflow("    " + line), { files }).error;

  it.each([
    ["a missing file", "channel.fromPath('d/x.txt', checkIfExists: true).view()", "No such file or directory: /launch/d/x.txt"],
    ["a glob without a match", "channel.fromPath('d/*.csv', checkIfExists: true).view()", "No files match pattern `*.csv` at path: d/"],
    ["an unknown option", "channel.fromPath('d/*', foo: true).view()", "Unknown argument 'foo' for operator 'path' -- Possible arguments: type, followLinks, hidden, maxDepth, checkIfExists, glob, relative"],
    ["a wrong type", "channel.fromPath('d/*', type: 'folder').view()", "Value 'folder' cannot be used in in parameter 'type' for operator 'path' -- Possible values: file, dir, any"],
    ["a hidden option that is not a boolean", "channel.fromPath('d/*', hidden: 'yes').view()", "Value 'yes' cannot be used in in parameter 'hidden' for operator 'path' -- Value don't match: class java.lang.Boolean"],
    ["a checkIfExists that is not a boolean", "channel.fromPath('d/*', checkIfExists: 'x').view()", "Value 'x' cannot be used in in parameter 'checkIfExists' for operator 'path' -- Value don't match: class java.lang.Boolean"],
    ["a maxDepth that is not a whole number", "channel.fromPath('d/*', maxDepth: 1.5).view()", "Value '1.5' cannot be used in in parameter 'maxDepth' for operator 'path' -- Value don't match: class java.lang.Integer"],
    ["an empty list of patterns", "channel.fromPath([]).view()", "Missing `fromPath` parameter"],
  ])("fails like Nextflow on %s", (_name, line, message) => {
    expect(errorOf(line)).toMatchObject({ kind: "script", message });
  });

  it.each([
    ["followLinks", "channel.fromPath('d/*', followLinks: false).view()"],
    ["maxDepth on a glob in a directory name", "channel.fromPath('*/a.txt', maxDepth: 1).view()"],
    ["a recursive glob with type any", "channel.fromPath('d/**', type: 'any').view()"],
    ["checkIfExists with an unmatched recursive glob", "channel.fromPath('d/**/*.csv', checkIfExists: true).view()"],
  ])("refuses %s", (_name, line) => {
    expect(errorOf(line)).toMatchObject({ kind: "unsupported" });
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

  it("refuses to assign into what is not a map or a list", () => {
    for (const body of ["    def s = 'abc'\n    s[0] = 'x'", "    def n = null\n    n.a = 1", "    def r = 1..3\n    r[0] = 9"]) {
      expect(run(workflow(body)).error).not.toBeNull();
    }
    expect(run(workflow("    def n = null\n    n.a = 1")).error?.kind).toBe("script");
  });
});
