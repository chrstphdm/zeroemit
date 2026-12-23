import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { POLLUTANTS } from "./glossary.js";
import { loadPack } from "./node.js";
import { PACK_MANIFEST } from "./pack.js";
import { parseLevel } from "./parse.js";
import { Level, levelJsonSchema } from "./schema.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const committedSchema = JSON.parse(readFileSync(join(root, "schemas/level.schema.json"), "utf8"));

function yamlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return yamlFiles(path);
    return name.endsWith(".yaml") ? [path] : [];
  });
}

describe("schemas/level.schema.json", () => {
  it("is up to date (run `pnpm schema:write`)", () => {
    expect(committedSchema).toEqual(levelJsonSchema());
  });

  it("is a valid JSON Schema 2020-12 that a standard validator accepts", () => {
    const ajv = new Ajv2020({ strict: true, allErrors: true });
    const validate = ajv.compile(committedSchema);
    const example = parse(readFileSync(join(root, "levels/examples/04-join-terrain.yaml"), "utf8"));
    expect(validate.errors ?? []).toEqual([]);
    expect(validate(example)).toBe(true);
    expect(validate({ ...example, stations: [] })).toBe(false);
  });

  it("lists exactly the pollutants of the glossary", () => {
    expect(Object.keys(Level.properties.map.properties.tiles.items.properties.pollutants.properties)).toEqual([
      ...POLLUTANTS,
    ]);
  });
});

describe("levels/", () => {
  const levelFiles = yamlFiles(join(root, "levels")).filter((f) => !f.endsWith(`/${PACK_MANIFEST}`));
  it.each(levelFiles.map((f) => [f.slice(root.length)]))("%s is a valid level", (file) => {
    const result = parseLevel(readFileSync(join(root, file), "utf8"));
    expect(result.ok ? [] : result.issues).toEqual([]);
  });

  it("is a valid pack (pack.yaml, unique ids and places)", async () => {
    const loaded = await loadPack(join(root, "levels"));
    expect(loaded.issues).toEqual([]);
    expect(loaded.pack?.id).toBe("zeroemit");
    expect(loaded.levels).toHaveLength(levelFiles.length);
  });

  it("tells the story of the written acts: act screens and a debrief for every level (ADR 0031)", async () => {
    const written = [1, 2, 3, 4, 5, 8];
    const loaded = await loadPack(join(root, "levels"));
    expect(loaded.pack?.acts?.map((a) => a.act)).toEqual(written);
    // The development example (examples/) is not part of the campaign.
    const campaign = loaded.levels.filter(({ file }) => !file.startsWith("examples/"));
    const missing = campaign.filter(({ level }) => written.includes(level.act) && level.debrief === undefined).map(({ file }) => file);
    expect(missing).toEqual([]);
  });
});

describe("browser safety", () => {
  it.each(["index.ts", "schema.ts", "parse.ts", "files.ts", "glossary.ts", "pack.ts"])("%s imports no Node module", (file) => {
    const source = readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8");
    expect(source).not.toMatch(/from\s+["']node:/);
    expect(source).not.toMatch(/from\s+["']\.\/node\.js["']/);
  });
});
