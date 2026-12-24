import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { levelSource } from "./level-source.js";
import { runLevel } from "./run-level.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

function lesson(id: string) {
  const { level } = levels.find(item => item.level.id === id)!;
  const { files, solution } = levelSource(level);
  const play = (code: string) => runLevel({ code, files, checks: level.checks, seed: 1 });
  return { level, files, solution, play };
}

for (const lang of ["fr", "en"] as const) {
  it(`3.1 reads the ${lang} example field from A01 before filtering`, () => {
    const { level, files, solution, play } = lesson("skip-clean-tiles");
    const field = level.story[lang].match(/`(r\.pollutants\.\w+)`/)![1]!;
    expect(files["map/tiles/A01.json"]).toContain('"oil": 42');
    const code = solution.replace("r.pollutants.values().sum()}", field + "}");
    expect(play(code).result.viewLines).toContain("A01: 42");
  });

  it(`3.3 accepts the renamed ${lang} branch with its original display label`, () => {
    const { level, solution, play } = lesson("one-pipe-per-pollutant");
    const label = lang === "fr" ? "atelier" : "workshop";
    expect(level.hints[0]![lang]).toContain(`\`${label}\``);
    const renamed = solution.replace("other: true", label + ": true").replace("sorted.other", "sorted." + label);
    expect(play(renamed).checks.every(c => c.ok)).toBe(true);
  });

  it(`3.4 adapts the ${lang} map example without losing the original fields`, () => {
    const { level, solution, play } = lesson("the-land-register");
    const example = level.story[lang].match(/`(meta \+ \[[^`]+\])`/)![1]!;
    const adapted = example.replace("priority: 'high'", "terrain: terrain");
    const rebuilt = "[id: meta.id, zone: meta.zone, terrain: terrain]";
    for (const expression of [adapted, rebuilt]) {
      const code = solution.replace("meta + [terrain: terrain]", expression);
      expect(play(code).checks.every(c => c.ok)).toBe(true);
    }
  });
}

it.each(["one-barrier-per-zone", "bridge-evidence"])("%s emits two groups after the input closes", id => {
  const { solution, play } = lesson(id);
  const { graph, events } = play(solution).result.trace;
  const group = graph.nodes.find(n => n.kind === "groupTuple")!;
  const input = graph.edges.find(e => e.to === group.id)!;
  const close = events.find(e => e.type === "close" && e.edge === input.id)!;
  const groups = events.filter(e => e.type === "emit" && e.node === group.id);
  expect(groups).toHaveLength(2);
  for (const event of groups) expect(event.step).toBeGreaterThan(close.step);
});
