import { describe, expect, it } from "vitest";
import { definitionAt, definitions, lineStart, occurrences, readOnlyState } from "./editor-navigation.js";

describe("navigation within the active file", () => {
  it("finds literal text including metacharacters, with original offsets", () => {
    expect(occurrences("İ [a]. [A].", "[a].")).toEqual([{ from: 2, to: 6 }, { from: 7, to: 11 }]);
    expect(occurrences("x", "")).toEqual([]);
    expect(occurrences("SIEVE()", "absent")).toEqual([]);
  });

  it("navigates by logical line and rejects invalid addresses", () => {
    const { doc } = readOnlyState("abc\ndef\n");
    expect(lineStart(doc, "2")).toEqual({ from: 4, to: 4 });
    for (const bad of ["0", "-1", "1.5", "4", "1e0", ""]) expect(lineStart(doc, bad)).toBeUndefined();
  });

  it("resolves calls using actual declarations, including explicit imports", () => {
    const files = { "modules/sieve.nf": "// process SIEVE { }\nprocess SIEVE { }\nprocess X { }" };
    const source = [
      "/* process NOT_A_PROCESS {} */",
      "include { SIEVE } from './modules/sieve'",
      "def total(x) { x }",
      "process CHECK {",
      '    script: """',
      "    process HIDDEN {}",
      '    """',
      "}",
      "workflow prepare { }",
      "workflow { SIEVE(prepare(total(x))) }",
    ].join("\n");
    const state = readOnlyState(source);
    expect(definitions(state, files).map(d => [d.name, d.line])).toEqual([
      ["SIEVE", 2], ["total", 3], ["CHECK", 4], ["prepare", 9],
    ]);
    const at = (name: string, offset = 0) => state.update({ selection: { anchor: source.lastIndexOf(name) + offset } }).state;
    expect(definitionAt(at("SIEVE"), files)?.file).toBe("modules/sieve.nf");
    expect(definitionAt(at("total", 5), files)?.line).toBe(3);
    expect(definitionAt(at("x"), files)).toBeUndefined();
    expect(definitionAt(at("SIEVE"), {})).toBeUndefined();
    expect(definitions(readOnlyState("// include { SIEVE } from './modules/sieve'"), files)).toEqual([]);
  });
});
