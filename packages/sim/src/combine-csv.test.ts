import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const play = (body: string, files: Record<string, string> = {}) => run(`workflow {\n${body}\n}\n`, { files, seed: 1 });

describe("combine and splitCsv options", () => {
  it("combines with a list and with a value channel", () => {
    expect([...play("channel.of(1, 2).combine(['a']).view()").stdout].sort()).toEqual(["[1, a]", "[2, a]"]);
    expect(play("channel.value(1).combine(channel.value(2)).view()").stdout).toEqual(["[1, 2]"]);
  });

  it("skips lines, names the columns, limits the rows of a CSV", () => {
    const files = { "m.csv": "tile,zone\nA01,A\nA02,B\nA03,C\n" };
    expect(play("channel.fromPath('m.csv').splitCsv(skip: 1, header: ['t', 'z'], limit: 2).view()", files).stdout).toEqual(["[t:A01, z:A]", "[t:A02, z:B]"]);
  });
});
