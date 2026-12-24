import { lintScript } from "@zeroemit/sim";
import { expect, it } from "vitest";
import { columnOffset, diagnosticWidth, misplacedViewArrow } from "./editor-diagnostics.js";

it.each([".view(x -> x)", ".view( meta, reading -> reading )", ".view(\n    x -> x\n)"])(
  "locates both characters of the rejected arrow in %s", call => {
    const code = "workflow {\n    channel.of('🌱')" + call + "\n}";
    const [d] = lintScript(code).diagnostics;
    expect(d?.message).toBe("Unexpected input: '->'");
    const line = code.split("\n")[d!.line - 1]!;
    const rest = line.slice(columnOffset(line, d!.column));
    expect(rest.slice(0, diagnosticWidth(rest, d!))).toBe("->");
    expect(misplacedViewArrow(code, d!)).toBe(true);
  },
);

it.each([".view { x -> '->' }", ".view() // .view(x -> x)", ".view('.view(x -> x)')", ".map(x -> x)", ".view(x + y -> x)"])(
  "does not suggest braces for %s", call => {
    const code = "workflow {\n    channel.of(1)" + call + "\n}";
    expect(lintScript(code).diagnostics.some(d => misplacedViewArrow(code, d))).toBe(false);
  },
);
