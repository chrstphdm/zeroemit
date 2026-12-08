import { describe, expect, it } from "vitest";
import { parseScript } from "./parse.js";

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

  it("parses a process with an invalid body as a statement, and reparses it on demand", () => {
    const out = parseScript("process A {\n    inputs:\n    val x\n\n    script:\n    'true'\n}\n");
    expect(out.diagnostics).toEqual([]);
    const statement = out.tree!.scriptDeclarationOrStatement(0)!.statement()!;
    expect(out.reparseAsDeclaration(statement)).toEqual([{ severity: "error", line: 2, column: 11, message: "Unexpected input: ':'" }]);
  });

  it("is usable again after an error", () => {
    parseScript("def x = [1, 2");
    expect(parseScript("def x = [1, 2]\n").diagnostics).toEqual([]);
  });
});
