// Offline diagnostic for the 0.1.0-beta.1 campaign. Never writes to the pack.
// Report suspicious decisions instead of freezing known bugs as test assertions.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { loadPack } from "../../packages/levels/dist/node.js";

const game = new URL("../../packages/game/src/lib/", import.meta.url);
const hooks = registerHooks({
  resolve(id, context, next) {
    if (context.parentURL?.startsWith(game.href) && /^\.\/[a-z-]+\.js$/.test(id)) {
      return next(id.replace(/\.js$/, ".ts"), context);
    }
    return next(id, context);
  },
});
const { runLevel } = await import(new URL("run-level.ts", game));
const { levelSource } = await import(new URL("level-source.ts", game));
hooks.deregister();

const pack = await loadPack(fileURLToPath(new URL("../../levels/", import.meta.url)));
assert.deepEqual(pack.issues, []);
const lessons = new Map();
for (const { file, level } of pack.levels) {
  if (!file.startsWith("act-") || level.mode !== "browser") continue;
  const { files, solution, starter } = levelSource(level);
  const number = level.act + "." + level.order;
  assert(!lessons.has(number), number);
  const play = (code, seed = 1) => runLevel({
    code, seed, files, checks: level.checks, launch: level.launch, infrastructure: level.infrastructure,
  });
  lessons.set(number, { solution, play, files });
  const pass = r => r.result.status === "success" && r.checks.every(c => c.ok);
  for (let seed = 0; seed < 20; seed++) {
    assert(pass(play(solution, seed)), number + " reference " + seed);
    assert(!pass(play(starter, seed)), number + " starter " + seed);
  }
  assert(!pass(play("workflow {}")), number + " empty");
  const lines = play(solution).result.stdout;
  assert(lines.length, number);
  const copy = play("workflow {\n" + lines.map(s => "    println(" + JSON.stringify(s) + ")").join("\n") + "\n}");
  assert.equal(copy.result.status, "success", number);
  assert.deepEqual(copy.result.stdout, lines, number);
  assert(!pass(copy), number + " plain copy");
}
assert.equal(lessons.size, 37);
console.log("37 missions: 740 references accepted, 740 starters, 37 empty workflows and 37 printed copies rejected");

// Change one assumption in the reference. The report explains which variations
// break a requirement and which preserve it. Check the actual verdict and reason.
function probe(number, label, ...edits) {
  const { solution, play, files } = lessons.get(number);
  let code = solution;
  for (const [before, after] of edits) {
    assert(code.includes(before), number + " missing fragment " + before);
    code = code.replace(before, after);
  }
  const { checks, result } = play(code);
  if (result.status !== "success") {
    console.log(number, label, result.status, result.error?.message);
    return;
  }
  const failed = checks.filter(c => !c.ok).map(c => c.kind);
  console.log(number, label, failed.length ? "REJECT " + failed.join(",") : "ACCEPT");
  // For changed fixtures, compare the two programs directly. The original
  // level checks refer to the unchanged fixture and cannot be reused here.
  const inputs = { ...files };
  switch (number) {
    case "2.1": inputs["map/tiles/README.txt"] = "Notes"; break;
    case "3.3": inputs["map/tiles/A01.json"] = inputs["map/tiles/A01.json"].replace('"oil": 42', '"oil": 0'); break;
    case "3.4": inputs["map/cadastre.csv"] = inputs["map/cadastre.csv"].replace("A01,sand", "A01,clay"); break;
    case "3.6": {
      const rows = inputs["map/agents.csv"].trimEnd().split("\n");
      rows.push(rows.splice(1, 1)[0]);
      inputs["map/agents.csv"] = rows.join("\n") + "\n";
      break;
    }
    case "3.7": inputs["map/tiles/A03.json"] = inputs["map/tiles/A03.json"].replace('"forever": 3', '"forever": 4'); break;
    case "5.3": break;
    default: return;
  }
  const lines = source => {
    const launch = number === "5.3" ? { params: { budget: 3 } } : undefined;
    const run = runLevel({ code: source, files: inputs, checks: [], seed: 1, launch }).result;
    assert.equal(run.status, "success", number);
    return [...run.viewLines].sort();
  };
  const expected = lines(solution);
  const actual = lines(code);
  console.log("  changed inputs", { expected, actual });
  assert.notDeepEqual(actual, expected, number + " inconclusive probe");
}

probe("1.1", "zone from tile", ["${zone}", "${tile[0]}"]);
probe("1.2", "count keys", ["reading.pollutants.containsKey('solvents')", "reading.pollutants.size() == 3"]);
probe("1.3", "upper bound", ["oil > threshold", "oil > threshold && oil < 50"]);
probe("1.5", "assume three sites", ["rs.size()", "zone == 'C' ? rs.size() : 3 - sites.findAll { r -> r.zone == 'C' }.size()"]);
probe("1.6", "ignore small amounts", ["r.oil > 0", "r.oil > 5"]);
probe("2.1", "any extension", ["*.json", "*"]);
probe("3.3", "truth instead of presence", ["pollutants.containsKey('oil')", "pollutants.oil"]);
probe("3.4", "ignore terrain from join", ["terrain: terrain", "terrain: new groovy.json.JsonSlurper().parseText(reading.text).terrain"]);
probe("3.6", "catalogue order", ["filter { row -> row.target == 'oil' }", "take(2)"]);
probe("3.7", "fixed totals", ['readTile(file("map/tiles/${row.tile}.json")).pollutants.values().sum()', "[A01:50,A02:4,A03:15,B01:25,B02:6,B03:24][row.tile]"]);
for (const threshold of [40, 90]) {
  probe("5.3", "default " + threshold, ["threshold: Integer = 60", "threshold: Integer = " + threshold]);
}

probe("2.4", "flat pair", ["after}.json')", "after}.json', flat: true)"],
  ["tile, readings", "tile, after, before"], ["readings[1]", "before"], ["readings[0]", "after"]);
for (const number of ["4.2", "4.3", "4.4", "4.5", "4.6", "5.1", "5.2", "5.4"]) {
  probe(number, "additional metadata", ["[id: f.baseName]", "[id: f.baseName, zone: f.baseName[0]]"]);
}
probe("4.5", "take three", [".flatten()", ".flatten().take(3)"]);
probe("4.6", "select before map", ["}.first()", "}"], ["CULTIVATE(agents).map", "CULTIVATE(agents).first().map"]);
for (const number of ["4.8", "5.5"]) {
  probe(number, "reuse sieve output name", ["treated.json", "sieved.json"], ["treated.json", "sieved.json"]);
}
probe("8.1", "reverse internal pair", ["row.tile, row.forever", "row.forever, row.tile"], ["id, amount", "amount, id"]);

// Compare with the native probes separately. A simulator error is not a grading failure.
for (const number of ["4.1", "8.3"]) {
  probe(number, "process out", ["SIEVE(readings).view", "SIEVE(readings)\n    SIEVE.out.view"]);
}
probe("4.3", "expression in directive", ["maxForks 2", "maxForks 1 + 1"]);
probe("4.4", "named process out", ["outputs.residue.view", "SEPARATE.out.residue.view"]);
probe("4.6", "scalar threshold", ["threshold = channel.value(15)", "threshold = 15"]);
probe("4.7", "staged name", ["${reading}", "${reading.name}"]);
probe("5.1", "named process out", ["DIGEST(separated.residue)", "DIGEST(SEPARATE.out.residue)"]);
probe("5.2", "collect with two parameters", [".map { _meta, f -> f }.collect()", ".collect { _meta, f -> f }"]);
probe("5.4", "module extension", ["'./modules/sieve'", "'./modules/sieve.nf'"]);
probe("5.6", "process out", ["orders = LAB(samples)", "LAB(samples)"], ["MOBILE(orders)", "MOBILE(LAB.out)"]);
