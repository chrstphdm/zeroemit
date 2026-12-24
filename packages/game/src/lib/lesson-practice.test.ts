import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { levelSource } from "./level-source.js";
import { runLevel } from "./run-level.js";
import { checkChannels } from "./lesson-channels.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));
const lessons = levels.filter(({ file, level }) => file.startsWith("act-") && level.mode === "browser")
  .map(({ level }) => ({ id: level.id, checks: level.checks, ...levelSource(level) }));

it("covers every browser lesson with evidence or the open treatment challenge", () => {
  expect(lessons).toHaveLength(37);
  for (const { id, checks } of lessons) {
    const open = ["choose-treatment", "zero-emit-valley"].includes(id);
    expect(checks.filter(c => "practice" in c), id).toHaveLength(open ? 0 : 1);
    expect(checks.some(c => "treatment_budget" in c), id).toBe(open);
  }
});

const channels = lessons.filter(l => l.checks.some(c => "uses_operator" in c) &&
  !l.checks.some(c => "task_outputs" in c));

it.each(channels)("$id rejects printed answers with unused operators, for every arrival order tested", lesson => {
  const { id, solution, files, checks } = lesson;
  const before = structuredClone(files);
  for (const seed of [0, 3, 10, 19]) {
    const { result, checks: marks } = runLevel({ code: solution, files, checks, seed });
    expect(marks.every(c => c.ok)).toBe(true);
    expect(result).toEqual(runLevel({ code: solution, files, checks: [], seed }).result);
    // Keep every real operator and every displayed line, but sever all the view inputs.
    const detached = structuredClone(result);
    for (const event of detached.trace.events) if (event.type === "view") event.item = -1;
    expect(checkChannels(id, detached)).toBe(false);
  }
  expect(files).toEqual(before);
});

function attempt(id: string, code: string, valid: boolean) {
  const { files, checks } = lessons.find(l => l.id === id)!;
  const play = runLevel({ code, files, checks, seed: 1 });
  expect(play.result.status, play.result.error?.message).toBe("success");
  expect(play.checks.filter(r => r.kind !== "practice").every(r => r.ok), code).toBe(true);
  expect(play.checks.find(r => r.kind === "practice")?.ok, code).toBe(valid);
}

const mission = "the-mission-sheet";
const reference = lessons.find(l => l.id === mission)!.solution;

it("3.2 rejects string formatting alone, even with a real pair in an unused branch", () => {
  const display = `.view { line -> "\${line.tile} (zone \${line.zone}, \${line.priority}): \${line.tile}.json" }`;
  const direct = reference.slice(0, reference.indexOf(".map {")) + display + "\n}";
  attempt(mission, direct, false);
  attempt(mission, reference.slice(0, reference.indexOf(".view {")) + direct.slice(direct.indexOf("channel")), false);
});

it("3.2 requires the right file object and the three keys, without imposing variable names or key order", () => {
  const file = 'file("map/tiles/${row.tile}.json")';
  attempt(mission, reference.replace(file, '"${row.tile}.json"').replace("reading.name", "reading"), false);
  attempt(mission, reference.replace("map/tiles/", "map/"), false);
  attempt(mission, reference.replace("priority: row.priority", "p: row.priority").replace("meta.priority", "meta.p"), false);
  attempt(mission, reference.replace("id: row.tile, zone: row.zone", "zone: row.zone, id: row.tile")
    .replaceAll("meta", "slip").replaceAll("row", "entry"), true);
});

it("2.3 requires the message to come from map before view", () => {
  attempt("id-and-zone", `workflow {
    channel.fromPath('map/tiles/*.json').map { f -> f }.view { f -> "\${f.baseName} in zone \${f.baseName[0]}" }
  }`, false);
});

it("2.5 requires both teams to feed mix", () => {
  attempt("two-teams", `workflow {
    channel.fromPath('map/tiles/*.json').mix(channel.empty()).view { f -> "\${f.baseName} (zone \${f.baseName[0]})" }
  }`, false);
});

it("2.5 accepts two real branches of one file source in either order", () => {
  attempt("two-teams", `workflow {
    teams = channel.fromPath('map/tiles/*.json').branch { f ->
        a: f.baseName[0] == 'A'
        b: true
    }
    teams.b.mix(teams.a).view { f -> "\${f.baseName} (zone \${f.baseName[0]})" }
  }`, true);
});

it.each([
  ["one-then-fifty", "*.json", "*"],
  ["the-land-register", "terrain: terrain", "terrain: new groovy.json.JsonSlurper().parseText(reading.text).terrain"],
  ["the-plot-report", 'readTile(file("map/tiles/${row.tile}.json")).pollutants.values().sum()', "[A01:50,A02:4,A03:15,B01:25,B02:6,B03:24][row.tile]"],
] as const)("%s rejects shortcuts when the survey changes", (id, before, after) => {
  const { solution } = lessons.find(l => l.id === id)!;
  attempt(id, solution.replace(before, after), false);
});

it("5.4 needs both a reusable label and the whole channel from prepare", () => {
  const { id, starter, solution, files, checks } = lessons.find(l => l.id === "share-the-sieve")!;
  const labelOnly = starter.replace("'A01'", "f.baseName");
  for (const seed of [0, 3, 10, 19]) {
    const play = (code: string) => runLevel({ code, files, checks, seed });
    const first = play(starter);
    expect(first.result.status).toBe("success");
    expect(first.result.taskDiagnostics).toMatchObject([{ process: "SIEVE", state: "success" }]);
    expect(first.result.viewLines).toEqual([expect.stringMatching(/^A01: [69]$/)]);
    expect(play(labelOnly).result.viewLines).toHaveLength(1);
    expect(play(starter.replace(".take(1)", "")).result.viewLines.toSorted()).toEqual(["A01: 6", "A01: 9"]);
    expect(play(solution).checks.every(check => check.ok)).toBe(true);
  }
  attempt(id, labelOnly.replace(".take(1)", ".take(2)"), false);
  attempt(id, solution.replace("id: f.baseName", "id: f.baseName == 'B01' ? 'B01' : 'B02'"), false);
  // A correct extra line without a third task must not count as reusing the module.
  attempt(id, solution.replace("SIEVE(batch.readings)", "SIEVE(batch.readings.filter { m, _f -> m.id != 'B03' })")
    .replace("    batch = prepare(", "    channel.fromPath('map/tiles/B03*.json').view { _f -> 'B03: 8' }\n    batch = prepare("), false);
  attempt(id, solution.replace(/labelled = files.map.*/, "labelled = files")
    .replace("readings = labelled", "readings = labelled.map { f -> [[id: f.baseName],f] }"), true);
});

it("3.1 checks the exact boundary rather than a condition giving the same stops today", () => {
  const lesson = lessons.find(l => l.id === "skip-clean-tiles")!;
  attempt(lesson.id, lesson.solution.replace("> 10", ">= 10"), false);
});

it("8.1 needs a real transformation between splitCsv and view", () => {
  attempt("beach-readings", `workflow {
    channel.fromPath('map/beaches.csv').splitCsv(header: true)
      .map { row -> row }
      .view { row -> "\${row.tile}: \${row.forever}" }
  }`, false);
});

it.each([
  ["one-pipe-per-pollutant", "pollutants.containsKey('oil')", "pollutants.oil"],
  ["one-pipe-per-pollutant", "readTile(reading).pollutants.containsKey('oil')", "_meta.id in ['A01','B02','B03']"],
  ["the-workshop-catalogue", "filter { row -> row.target == 'oil' }", "take(2)"],
  ["the-workshop-catalogue", "readTile(reading).pollutants.containsKey('oil')", "_meta.id in ['A01','B02','B03']"],
])("%s rejects a shortcut (%s) even when today's printout is right", (id, before, after) => {
  const { solution } = lessons.find(l => l.id === id)!;
  expect(solution).toContain(before);
  attempt(id, solution.replace(before, after), false);
});

it("recognises flat file pairs and a reversed internal row formatted correctly", () => {
  const pair = lessons.find(l => l.id === "before-and-after")!;
  attempt(pair.id, pair.solution.replace("after}.json')", "after}.json', flat: true)")
    .replace("tile, readings", "tile, after, before")
    .replace("readings[1]", "before").replace("readings[0]", "after"), true);
  const beach = lessons.find(l => l.id === "beach-readings")!;
  attempt(beach.id, beach.solution.replace("row.tile, row.forever", "row.forever, row.tile")
    .replace("id, amount", "amount, id"), true);
});

it.each([
  ["metadata-travels", "[id: f.baseName]", "[id: f.baseName, zone: f.baseName[0]]"],
  ["share-the-sieve", "[id: f.baseName]", "[zone: f.baseName[0], id: f.baseName]"],
  ["braid-enough", ".flatten()", ".flatten().take(3)"],
])("accepts a faithful transformation in %s", (id, before, after) => {
  const { solution } = lessons.find(l => l.id === id)!;
  expect(solution).toContain(before);
  attempt(id, solution.replace(before, after), true);
});

it("accepts selecting the culture file before reading its ID", () => {
  const lesson = lessons.find(l => l.id === "share-the-culture")!;
  attempt(lesson.id, lesson.solution.replace("}.first()", "}")
    .replace("CULTIVATE(agents).map", "CULTIVATE(agents).first().map"), true);
});

it.each(["choose-treatment", "zero-emit-valley"])("%s follows the actual sieve output name", id => {
  const { solution, files, checks } = lessons.find(l => l.id === id)!;
  const code = solution.replace("treated.json", "sieved.json").replace("treated.json", "sieved.json");
  const play = runLevel({ code, files, checks, seed: 1 });
  expect(play.checks.every(c => c.ok)).toBe(true);
  expect(play.checks).toEqual(runLevel({ code: solution, files, checks, seed: 1 }).checks);
});
