import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isSafeRelativePath, levelFiles, tileJson } from "./files.js";
import { writeLevelFiles } from "./node.js";
import { parseLevel } from "./parse.js";
import type { Level } from "./schema.js";

function example(): Level {
  const text = readFileSync(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8");
  const result = parseLevel(text);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.level;
}

describe("tileJson", () => {
  it("writes a fixed key order, two-space indentation and a final newline", () => {
    expect(tileJson({ pollutants: { oil: 18, metals: 6 }, terrain: "clay", zone: "A", tile: "A02" })).toBe(
      '{\n  "tile": "A02",\n  "zone": "A",\n  "terrain": "clay",\n  "pollutants": {\n    "oil": 18,\n    "metals": 6\n  }\n}\n',
    );
  });
});

describe("levelFiles", () => {
  it("lists the tiles, the extra files and the chosen code", () => {
    const level = example();
    const starter = levelFiles(level, "starter");
    expect([...starter.keys()]).toEqual([
      "map/tiles/A01.json",
      "map/tiles/A02.json",
      "map/tiles/B01.json",
      "map/terrain.csv",
      "main.nf",
    ]);
    expect(starter.get("main.nf")).toBe(level.starter);
    expect(levelFiles(level, "solution").get("main.nf")).toBe(level.solution);
    expect(starter.get("map/terrain.csv")).toBe("tile,terrain\nA01,sand\nA02,clay\nB01,sand\n");
  });

  it("writes the files to disk", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zeroemit-levels-"));
    try {
      const written = await writeLevelFiles(example(), "solution", dir);
      expect(written).toContain("map/tiles/B01.json");
      expect(JSON.parse(await readFile(join(dir, "map", "tiles", "B01.json"), "utf8"))).toEqual({
        tile: "B01",
        zone: "B",
        terrain: "sand",
        pollutants: { solvents: 12 },
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("isSafeRelativePath", () => {
  it.each([
    ["map/terrain.csv", true],
    ["main.nf", true],
    ["", false],
    ["/etc/passwd", false],
    ["../x", false],
    ["a/../b", false],
    ["a//b", false],
    ["./a", false],
    ["a\\b", false],
  ])("%j -> %s", (path, expected) => {
    expect(isSafeRelativePath(path)).toBe(expected);
  });
});
