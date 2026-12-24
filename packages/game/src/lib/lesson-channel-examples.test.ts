import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { run } from "@zeroemit/sim";
import { expect, it } from "vitest";
import { t } from "./i18n.js";
import { levelSource } from "./level-source.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

function briefing(id: string, lang: "fr" | "en") {
  const { level } = levels.find(item => item.level.id === id)!;
  const { files, starter, solution } = levelSource(level);
  const examples = [...level.story[lang].matchAll(/`([^`]+)`/g)].map(match => match[1]!);
  const play = (code: string) => {
    const result = run(code, { files, seed: 1 });
    expect(result.status).toBe("success");
    return result.stdout;
  };
  return { examples, goal: level.goal[lang], starter, solution, play };
}

for (const lang of ["fr", "en"] as const) {
  it(`2.3 introduces a path, a character and a list item in the ${lang} briefing`, () => {
    const { examples, starter, play } = briefing("id-and-zone", lang);
    const map = examples.find(s => s.startsWith(".map "));
    const indexes = examples.filter(s => s.endsWith("[0]"));
    expect(play(starter.replace(".view()", `${map}\n        .view()`)).toSorted())
      .toEqual(["C01", "C02", "D01", "D02", "E01"]);
    expect(play(`workflow {\n${indexes.map(s => `    println(${s})`).join("\n")}\n}`))
      .toEqual(["B", "B07"]);
  });

  it(`3.2 lets players inspect four rows and then both tuple fields in ${lang}`, () => {
    const { examples, goal, starter, solution, play } = briefing("the-mission-sheet", lang);
    expect(goal).toContain(t(lang, "seeChecks"));
    const rows = play(starter.replace("splitCsv()", "splitCsv(header: true)"));
    expect(rows).toHaveLength(4);
    expect(rows[0]).toBe("[tile:A01, zone:A, priority:high]");
    const pairs = solution.replace(/\.view .+/, ".view()");
    expect(play(pairs)[0]).toBe("[[id:A01, zone:A, priority:high], map/tiles/A01.json]");
    const view = examples.find(s => s.startsWith(".view {"));
    expect(play(pairs.replace(".view()", view!)))
      .toEqual(["A01 A01.json", "A03 A03.json", "B01 B01.json", "B03 B03.json"]);
  });
}
