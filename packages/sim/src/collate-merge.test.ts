import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const play = (body: string, files: Record<string, string> = {}) => run(`workflow {\n${body}\n}\n`, { files, seed: 1 });

describe("collate, transpose, merge, splitText", () => {
  it("collates with a step, keeping the short windows at the end", () => {
    expect([...play("channel.of(1, 2, 3, 4).collate(3, 1).view()").stdout].sort()).toEqual(["[1, 2, 3]", "[2, 3, 4]", "[3, 4]", "[4]"]);
  });

  it("refuses a step larger than the size, which Nextflow itself fails on", () => {
    expect(play("channel.of(1, 2, 3).collate(2, 3).view()").error?.kind).toBe("unsupported");
  });

  it("transposes the lists of a tuple, repeating the rest", () => {
    expect([...play("channel.of(['k', [1, 2], 5]).transpose().view()").stdout].sort()).toEqual(["[k, 1, 5]", "[k, 2, 5]"]);
  });

  it("merges two channels pairwise, stopping at the shorter one", () => {
    expect([...play("channel.of(1, 2, 3).merge(channel.of('a', 'b')).view()").stdout].sort()).toEqual(["[1, a]", "[2, b]"]);
  });

  it("splits a text file into lines that keep their end of line", () => {
    const result = play("channel.fromPath('x.txt').splitText().view { l -> l.size() }", { "x.txt": "ab\ncd" });
    expect(result.stdout).toEqual(["3", "3"]);
  });
});
