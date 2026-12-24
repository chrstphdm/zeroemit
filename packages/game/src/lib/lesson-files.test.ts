import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { levelSource, program } from "./level-source.js";
import { lessonFiles, tableFor } from "./lesson-files.js";
import { runLevel } from "./run-level.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

it("only lists the input examples chosen for the current exercise", () => {
  const visible = levels.flatMap(({ level }) => {
    if (level.mode !== "browser") return [];
    const docs = lessonFiles(level.id, levelSource(level).files, null);
    return docs.map(doc => [level.id, doc.name]);
  });
  expect(visible.sort()).toEqual([
    ["beach-readings", "map/beaches.csv"],
    ["before-and-after", "map/pairs/A02_after.json"],
    ["before-and-after", "map/pairs/A02_before.json"],
    ["bridge-evidence", "map/bottles.csv"],
    ["bridge-evidence", "map/lab.csv"],
    ["drone-transect", "map/drone.csv"],
    ["first-treatment", "map/tiles/A01.json"],
    ["fork-survey", "map/branches.csv"],
    ["fork-survey", "map/samples.csv"],
    ["one-then-fifty", "map/tiles/A01.json"],
    ["skip-clean-tiles", "map/tiles/A01.json"],
    ["the-land-register", "map/cadastre.csv"],
    ["the-land-register", "map/mission.csv"],
    ["the-mission-sheet", "map/mission.csv"],
    ["the-workshop-catalogue", "map/agents.csv"],
    ["willow-sample", "map/tiles/M01.json"],
  ]);
});

it.each([
  ["first-treatment", ["map/tiles/A01.json", "A01 · treated.json", "A02 · treated.json"]],
  ["separate-residue", ["A01 · treated.json", "A01 · residue.json"]],
  ["willow-sample", ["map/tiles/M01.json", "M01 · treated.json"]],
  ["mill-dispatch", ["sample.csv", "order.csv", "receipt.csv"]],
] as const)("shows only observed outputs for %s", (id, names) => {
  const level = levels.find(item => item.level.id === id)!.level;
  const source = levelSource(level);
  const { result } = runLevel({ ...program(source, source.solution), seed: 2, checks: level.checks });
  const docs = lessonFiles(level.id, source.files, result);
  expect(docs.map(doc => doc.name)).toEqual(names);
  for (const doc of docs) {
    if (doc.name.startsWith("map/")) continue;
    for (const part of doc.parts) expect(result.producedFiles).toContain(part);
    if (id === "mill-dispatch") {
      expect(new Set(doc.parts.map(p => p.path)).size).toBe(3);
      expect(tableFor(doc)?.rows.map(row => row[0])).toEqual(["A01", "A02", "A03"]);
    } else {
      expect(doc.parts).toHaveLength(1);
      expect(JSON.parse(doc.parts[0]!.content).tile).toBe(doc.name.split(" · ")[0]);
    }
  }
});

it("keeps missing values and zeros distinct and falls back to raw text on unsupported input", () => {
  const read = (content: string) => tableFor({ name: "test.tsv", parts: [{ path: "test.tsv", content }] });
  expect(read("id\ta\tb\r\nA01\t0\t\r\n")?.rows).toEqual([["A01","0",""]]);
  expect(read('id\ta\nA01\t"two words"')).toBeNull();
  expect(read("id\ta\nA01")).toBeNull();
});

it("keeps the river investigation in main.nf and matches readings by ID, even in a different order", () => {
  const surveys = levels.filter(({ level }) => level.act === 8);
  expect(surveys).toHaveLength(5);
  for (const { level } of surveys) {
    const source = levelSource(level);
    expect(source.editable).toBe("main.nf");
    expect(level.infrastructure).toBeUndefined();
    expect(level.launch).toBeUndefined();
    expect(JSON.stringify(level)).not.toMatch(/slurm|nextflow\.config|queueSize|task\.attempt/i);
    const files = { ...source.files };
    for (const path of Object.keys(files).filter(name => name.endsWith(".csv"))) {
      const [header, ...rows] = files[path]!.trim().split("\n");
      files[path] = [header, ...rows.reverse(), ""].join("\n");
      const { result, checks } = runLevel({ files, code: source.solution, seed: 11, checks: level.checks });
      expect(result.error).toBeNull();
      expect(checks.every(c => c.ok), path).toBe(true);
    }
  }
});
