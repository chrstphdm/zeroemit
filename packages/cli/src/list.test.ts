import { readFile, rm } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { localLevel, makePack } from "./fixtures.test-support.js";
import { formatList } from "./list.js";
import { BUILTIN_PACK_DIR, loadPacks } from "./packs.js";
import type { State } from "./state.js";

const example = parse(await readFile(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8"));
const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("zeroemit list", () => {
  it("lists the local levels of each pack by act, and says when a pack has none", async () => {
    const team = await makePack("team", dirs, { "b.yaml": localLevel("modules", 2, 1, "Les modules"), "a.yaml": localLevel("layout", 1, 1, "L'arborescence") });
    const empty = await makePack("empty", dirs, { "a.yaml": stringify({ ...example, id: "web-only" }) });
    const { packs, errors } = await loadPacks([team, empty]);
    expect(errors).toEqual([]);
    const text = formatList(packs.slice(1), "fr");
    expect(text).toBe(
      [
        "Pack team (team)",
        "  Acte 1",
        "    1.1   layout                      L'arborescence",
        "  Acte 2",
        "    2.1   modules                     Les modules",
        "Pack empty (empty)",
        "  aucun exercice en mode local pour l'instant",
      ].join("\n"),
    );
    expect(formatList(packs.slice(1, 2), "en")).toContain("  Act 1\n    1.1   layout                      L'arborescence (en)");
  });

  it("marks done and current exercises inside a workspace", async () => {
    const team = await makePack("team", dirs, { "a.yaml": localLevel("one", 1, 1, "Un"), "b.yaml": localLevel("two", 1, 2, "Deux"), "c.yaml": localLevel("three", 1, 3, "Trois") });
    const { packs } = await loadPacks([team]);
    const state: State = {
      format: 1,
      lang: "fr",
      packs: [team],
      exercises: {
        "team/one": { dir: "team/01-01-one", done: true, hints: 0 },
        "team/two": { dir: "team/01-02-two", done: false, hints: 1 },
        "team/three": { dir: "team/01-03-three", done: false, hints: 0 },
      },
    };
    expect(formatList(packs.slice(1), "fr", state).split("\n").slice(2)).toEqual([
      "    ✓ 1.1   one                         Un",
      "    → 1.2   two                         Deux",
      "      1.3   three                       Trois",
    ]);
  });

  it("reports invalid packs and pack ids used twice", async () => {
    const broken = await makePack("team", dirs, { "a.yaml": "id: x\n" });
    const twice = await makePack("zeroemit", dirs, {});
    const { errors } = await loadPacks([broken, twice]);
    expect(errors.some((e) => e.startsWith(`${broken}/a.yaml:`))).toBe(true);
    expect(errors).toContain(`${twice}: pack id 'zeroemit' is already used by ${BUILTIN_PACK_DIR}`);
  });
});
