import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, linkSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { levelFiles } from "../../packages/levels/dist/index.js";
import { loadLevelFile } from "../../packages/levels/dist/node.js";
import { variation } from "../../packages/game/src/lib/competition.ts";
import { issueBody } from "./board.mjs";
import { readDraw } from "./draw.mjs";
import { weeklyRound } from "./week.mjs";

// Load the actual browser score path in Node 24, only for trusted fixtures.
// These relative imports have .js extensions in the TypeScript sources.
async function gameRunner() {
  const lib = new URL("../../packages/game/src/lib/", import.meta.url);
  const hooks = registerHooks({
    resolve(id, context, next) {
      if (context.parentURL?.startsWith(lib.href) && /^\.\/(competition|checks|compost-lineage)\.js$/.test(id)) {
        return next(id.replace(/\.js$/, ".ts"), context);
      }
      return next(id, context);
    },
  });
  try {
    return (await import(new URL("run-level.ts", lib))).runLevel;
  } finally {
    hooks.deregister();
  }
}

const runLevel = await gameRunner();
const source = resolve(import.meta.dirname, "../../levels/act-04-the-stations/08-choose-treatment.yaml");
const { level } = await loadLevelFile(source);
const date = "2024-12-29";
const round = weeklyRound(date);
const cli = resolve(import.meta.dirname, "replay.mjs");
const run = (input, ...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", input, timeout: 30_000 });
const submit = (login, code) => ({ login, body: issueBody(code) });

function privateFile(t) {
  const dir = mkdtempSync(join(tmpdir(), "zeroemit-draw-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, "draw.json");
}

function draw(path) {
  const result = run("", "--draw", path, "--date", date);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, "");
  assert.equal(statSync(path).mode & 0o777, 0o600);
  return JSON.parse(readFileSync(path, "utf8"));
}

function gameScore(sample, code) {
  const files = Object.fromEntries(levelFiles(sample, "starter"));
  delete files["main.nf"];
  const { checks } = runLevel({ files, code, seed: 0, checks: sample.checks });
  if (!checks.every(check => check.ok)) return null;
  return checks.find(check => check.kind === "treatment-budget")?.comparison;
}

test("draw only after the week closes, outside the project, without replacing an earlier draw", t => {
  const path = privateFile(t);
  const forbidden = resolve(import.meta.dirname, "draw-forbidden-" + process.pid);
  for (const args of [
    ["--draw", path, "--date", weeklyRound().week], ["--draw", path, "--date", "9999-12-01"],
    ["--draw", path], ["--draw", forbidden, "--date", date], ["--replay", path],
    ["--draw", path, "--date", date, "--seeds", "12"],
  ]) {
    const result = run("", ...args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert(!result.stderr.includes(path));
  }
  assert(!existsSync(path));
  assert(!existsSync(forbidden));
  const first = draw(path);
  const second = draw(privateFile(t));
  assert.notDeepEqual(first.seeds, second.seeds);
  assert.equal(run("", "--draw", path, "--date", date).status, 1);
  assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), first);
  assert.equal(first.week, round.week);
  assert.equal(first.seeds.length, 3);
  assert(!first.seeds.some(seed => round.seeds.includes(seed)));
  const ids = [round.publicSeed, ...first.seeds].flatMap(seed => variation(level, seed).map.tiles.map(tile => tile.tile));
  assert.equal(new Set(ids).size, ids.length);
});

test("reject malformed or shared records without exposing paths, content or partial results", t => {
  const path = privateFile(t);
  const valid = { format: 1, level: level.id, week: round.week, seeds: [17, 52, 97] };
  const survey = seed => variation(level, seed).map;
  for (const record of [
    null, { ...valid, week: date }, { ...valid, level: "other" }, { ...valid, format: 2 },
    { ...valid, score: 100 }, { ...valid, seeds: [1, 2] }, { ...valid, seeds: [1, 1, 3] },
    { ...valid, seeds: round.seeds }, { ...valid, seeds: [round.publicSeed, 2, 3] },
    { ...valid, seeds: [-1, 2, 3] }, { ...valid, seeds: ["1", 2, 3] }, { ...valid, seeds: [2 ** 32, 2, 3] },
  ]) {
    writeFileSync(path, JSON.stringify(record), { mode: 0o600 });
    assert.throws(() => readDraw(path, survey));
  }
  writeFileSync(path, "private-invalid-data");
  const failed = run("[]", "--replay", path);
  assert.equal(failed.status, 1);
  assert.equal(failed.stdout, "");
  assert(!failed.stderr.includes(path));
  assert(!failed.stderr.includes("private-invalid-data"));
  const file = privateFile(t);
  draw(file);
  chmodSync(file, 0o644);
  assert.throws(() => readDraw(file, survey));
  chmodSync(file, 0o600);
  const link = privateFile(t);
  symlinkSync(file, link);
  assert.throws(() => readDraw(link, survey));
  linkSync(file, privateFile(t));
  assert.throws(() => readDraw(file, survey));
});

test("isolated closing replay reproduces the four game scores and rejects fixed answers", t => {
  const path = privateFile(t);
  const { seeds } = draw(path);
  const original = readFileSync(path, "utf8");
  const line = "DIGEST(oil).view { meta, _f -> meta.id }";
  const solutions = {
    digest: level.solution,
    separator: level.solution.replace(line, "separated = SEPARATE(oil)\n    separated.treated.view { meta, _f -> meta.id }"),
    boom: level.solution.replace(line, "booms = BRAID(channel.of('hair_boom')).map { f -> new groovy.json.JsonSlurper().parseText(f.text) }.flatten()\n    absorbed = ABSORB(oil, booms)\n    absorbed.treated.view { meta, _f -> meta.id }"),
  };
  assert.equal(new Set(Object.values(solutions)).size, 3);
  const announced = variation(level, round.publicSeed);
  const hidden = seeds.map(seed => variation(announced, seed));
  const oil = announced.map.tiles.find(tile => tile.pollutants.oil).tile;
  const fixed = level.solution.replace(/oil = readings.filter .*/, `oil = readings.filter { meta, _f -> meta.id == '${oil}' }`);
  assert(gameScore(announced, fixed));
  for (const sample of hidden) assert.equal(gameScore(sample, fixed), null);
  const batch = JSON.stringify([
    ...Object.entries(solutions).map(([name, code]) => submit(name, code)),
    submit("literal", "workflow { channel.of('A01', 'A02', 'A03').view() }"),
    submit("fixed", fixed),
    { ...submit("forged", level.solution), seeds: [1, 2, 3] },
  ]);
  const result = run(batch, "--replay", path);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(), "Rejected submissions: 3");
  const again = run(batch, "--replay", path);
  assert.equal(again.stdout, result.stdout);
  assert.equal(again.stderr, result.stderr);
  assert.equal(readFileSync(path, "utf8"), original);
  assert(!result.stdout.includes(path));
  assert.doesNotMatch(result.stdout + result.stderr, /seed|tiles|workflow|fixed|forged|literal/i);
  const board = JSON.parse(result.stdout);
  assert.deepEqual(Object.keys(board).sort(), ["format", "level", "rankings", "week"]);
  assert.equal(board.week, round.week);
  for (const [login, code] of Object.entries(solutions)) {
    const samples = hidden.map(sample => gameScore(sample, code));
    for (const axis of ["depollution", "wallTime", "cost", "residue"]) {
      const expected = samples.reduce((sum, score) => sum + score[axis], 0) / samples.length;
      assert.deepEqual(board.rankings[axis].find(row => row.login === login), { login, value: expected });
    }
  }
});
