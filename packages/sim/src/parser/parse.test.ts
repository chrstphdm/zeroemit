import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseScript, type Diagnostic } from "./parse.js";

const corpus = new URL("../../../../conformance/parser/", import.meta.url);
const expected = JSON.parse(readFileSync(new URL("expected.json", corpus), "utf8")) as {
  nextflow: string;
  files: Record<string, Diagnostic[]>;
};

/**
 * Files whose expected diagnostics include checks Nextflow runs after parsing
 * (loops, imports, mixed statements, undefined variables, deprecations). The
 * parser reports none of them yet. Remove a file from this list once the
 * simulator reports the same as Nextflow: the test fails until you do.
 */
const PENDING_CHECKS = new Set([
  "invalid/i02-for-loop.nf",
  "invalid/i03-implicit-it.nf",
  "invalid/i04-uppercase-channel.nf",
  "invalid/i05-import.nf",
  "invalid/i06-class.nf",
  "invalid/i11-while.nf",
  "invalid/i13-bad-process-section.nf",
  "invalid/i14-toplevel-statement.nf",
  "invalid/i15-undefined-variable.nf",
]);

const read = (file: string) => readFileSync(new URL(file, corpus), "utf8");

describe("parser corpus (conformance/parser, recorded with nextflow lint)", () => {
  it("was recorded with the pinned Nextflow version", () => {
    const pinned = readFileSync(new URL("../../../../.nextflow-version", import.meta.url), "utf8").trim();
    expect(expected.nextflow).toBe(pinned);
  });

  for (const [file, want] of Object.entries(expected.files)) {
    if (PENDING_CHECKS.has(file)) {
      it(`${file}: syntax errors match, later checks pending`, () => {
        const got = parseScript(read(file)).diagnostics;
        expect(got).toEqual(want.slice(0, got.length));
      });
      it.fails(`${file}: full diagnostics (pending)`, () => {
        expect(parseScript(read(file)).diagnostics).toEqual(want);
      });
    } else {
      it(`${file}: same diagnostics as Nextflow`, () => {
        expect(parseScript(read(file)).diagnostics).toEqual(want);
      });
    }
  }
});

describe("parseScript", () => {
  it("returns a tree for a valid script", () => {
    const out = parseScript("workflow {\n    channel.of(1, 2).view()\n}\n");
    expect(out.diagnostics).toEqual([]);
    expect(out.tree?.scriptDeclarationOrStatement()).toHaveLength(1);
  });

  it("returns no tree after a syntax error", () => {
    const out = parseScript("workflow {\n    channel.of(1, 2\n}\n");
    expect(out.tree).toBeNull();
    expect(out.diagnostics).toHaveLength(1);
  });

  it("keeps the tree when only a declaration body is invalid", () => {
    const out = parseScript("process A {\n    inputs:\n    val x\n\n    script:\n    'true'\n}\n");
    expect(out.diagnostics).toEqual([{ severity: "error", line: 2, column: 11, message: "Unexpected input: ':'" }]);
    expect(out.tree).not.toBeNull();
  });

  it("does not take a property access on `workflow` for a definition", () => {
    expect(parseScript("workflow.onComplete {\n    println 'done'\n}\n").diagnostics).toEqual([]);
  });

  it("is usable again after an error", () => {
    parseScript("def x = [1, 2");
    expect(parseScript("def x = [1, 2]\n").diagnostics).toEqual([]);
  });
});
