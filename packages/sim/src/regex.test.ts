import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const play = (body: string) => run(`workflow {\n${body}\n}\n`, { files: {}, seed: 1 });

describe("regular expressions", () => {
  it("matches the whole text with ==~ and matches", () => {
    expect(play("println('A01' ==~ /A\\d+/)\nprintln('A01' ==~ /A/)").stdout).toEqual(["true", "false"]);
  });

  it("finds a part with =~, in a condition", () => {
    expect(play("if ('B02' =~ /B/) println('yes')\nif ('B02' =~ /Z/) println('no')").stdout).toEqual(["yes"]);
  });

  it("gives the groups of a match", () => {
    expect(play("def m = 'A01' =~ /([A-Z])(\\d+)/\nprintln(m[0])\nprintln(m[0][2])").stdout).toEqual(["[A01, A, 01]", "01"]);
  });

  it("filters with a pattern on text only", () => {
    expect(play("channel.of('A1', 'B2').filter(~/A.*/).view()").stdout).toEqual(["A1"]);
    expect(play("channel.of(1).filter(~/1/).view()").error?.kind).toBe("unsupported");
  });

  it("refuses a pattern Java and JavaScript read differently", () => {
    expect(play("println('a' ==~ /(?i)A/)").error?.kind).toBe("unsupported");
  });
});
