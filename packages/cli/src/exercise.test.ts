import { readFile } from "node:fs/promises";
import { parseLevel, type Level } from "@zeroemit/levels";
import { describe, expect, it } from "vitest";
import { readme } from "./exercise.js";

const parsed = parseLevel(await readFile(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8"));
if (!parsed.ok) throw new Error("example level is invalid");
const level: Level = parsed.level;

describe("readme", () => {
  it("names main.nf for a one-file starter, with French punctuation", () => {
    const text = readme({ ...level, goal: { fr: "Relie les tuiles.\n", en: "Join the tiles.\n" } }, "fr");
    expect(text).toContain("**Objectif** : Relie les tuiles.\n\nModifie `main.nf`, puis :\n");
    expect(text).toContain("- `zeroemit hint` : affiche l'indice suivant ;\n");
  });

  it("names every file of a multi-file starter", () => {
    const starter = { "main.nf": "workflow {}\n", "nextflow.config": "process {}\n" };
    expect(readme({ ...level, starter }, "fr")).toContain("Modifie `main.nf` et `nextflow.config`, puis :");
    expect(readme({ ...level, starter: { ...starter, "lib/a.nf": "" } }, "en")).toContain(
      "Edit `main.nf`, `nextflow.config` and `lib/a.nf`, then:",
    );
  });
});
