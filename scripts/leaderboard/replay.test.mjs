import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { issueBody, leaderboard, maxBatchBytes, maxEntries, parseIssue, validScore } from "./board.mjs";
import { restrictedNode } from "./isolation.mjs";
import { replay } from "./replay.mjs";
import { weeklyRound } from "./week.mjs";

const probe = resolve(import.meta.dirname, "fixtures/probe.mjs");
const cli = resolve(import.meta.dirname, "replay.mjs");
const issue = { login: "River-Crew", body: issueBody("workflow { println 'A01' }") };
const score = { depollution: 70, wallTime: 9, cost: 5, residue: 45 };
const run = (input, ...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", input, timeout: 15_000 });

async function loadChallenge() {
  const { loadLevelFile } = await import("../../packages/levels/dist/node.js");
  const parsed = await loadLevelFile(resolve(import.meta.dirname, "../../levels/act-04-the-stations/08-choose-treatment.yaml"));
  assert.equal(parsed.ok, true);
  return parsed.level;
}

test("the inactive issue form and exported sample round-trip a pipeline", () => {
  const template = readFileSync(resolve(import.meta.dirname, "submission.yml"), "utf8");
  assert.match(template, /label: Pipeline Nextflow/);
  assert.match(template, /render: nextflow/);
  const example = run("workflow { println 'A01' }", "--example", issue.login);
  assert.equal(example.status, 0);
  assert.deepEqual(JSON.parse(example.stdout), [issue]);
  assert.deepEqual(parseIssue({ ...issue, body: issue.body.replaceAll("\n", "\r\n") + "\r\n" }),
    { login: "river-crew", code: "workflow { println 'A01' }" });
});

test("reject ambiguous identity, extra fields, oversized code, malformed sections and invalid encodings", () => {
  for (const login of [null, "", "@alice", "-alice", "alice-", "a--b", "a".repeat(40), "../alice"]) {
    assert.equal(parseIssue({ ...issue, login }), null);
  }
  for (const body of [null, issue.body + " text", issue.body + issue.body, issueBody(" "), issueBody("\0x"),
    issueBody("\ud800"), issueBody("é".repeat(16_385)), issueBody("x\n```\n### Login\nAlice")]) {
    assert.equal(parseIssue({ ...issue, body }), null);
  }
  for (const extra of [{ score }, { seeds: [1] }, { level: "elsewhere" }, { loginOverride: "alice" }]) {
    assert.equal(parseIssue({ ...issue, ...extra }), null);
  }
  for (const input of ["[]", "{}", "{", Buffer.from([255]), "x".repeat(maxBatchBytes + 1)]) {
    const invalid = run(input);
    assert.equal(invalid.status, 1);
    assert.equal(invalid.stdout, "");
  }
  assert.throws(() => replay(Array(maxEntries + 1).fill(issue)));
});

test("admit exactly 32 KiB of code, 32 entries and 512 KiB per batch", () => {
  const code = "é".repeat(16_384);
  assert.equal(parseIssue({ ...issue, body: issueBody(code) }).code, code);
  assert.equal(parseIssue({ ...issue, body: issueBody(code + "x") }), null);
  // Invalid entries count towards the batch limits without starting any workers.
  const batch = JSON.stringify(Array(maxEntries).fill(null)).padEnd(maxBatchBytes);
  const result = run(batch);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(), "Rejected submissions: 32");
  assert.deepEqual(JSON.parse(result.stdout), leaderboard([]));
  for (const invalid of [batch + " ", JSON.stringify(Array(maxEntries + 1).fill(null))]) {
    const rejected = run(invalid);
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, "");
  }
});

test("only finite non-negative four-axis scores are accepted", () => {
  assert.ok(validScore(score));
  for (const bad of [null, [], {}, { ...score, seeds: [2] }, { ...score, cost: -1 },
    { ...score, wallTime: "8" }, { ...score, residue: Infinity }, { ...score, depollution: NaN }]) {
    assert.equal(validScore(bad), false);
  }
});

test("rank all four axes independently with a single best value per player and stable ties", () => {
  const entries = [
    { login: "zoe", score },
    { login: "ana", score: { depollution: 70, wallTime: 8, cost: 6, residue: 44 } },
    { login: "zoe", score: { depollution: 74, wallTime: 11, cost: 7, residue: 44 } },
  ];
  const board = leaderboard(entries);
  assert.deepEqual(board, leaderboard(entries.toReversed()));
  assert.deepEqual(board.rankings, {
    depollution: [{ login: "zoe", value: 74 }, { login: "ana", value: 70 }],
    wallTime: [{ login: "ana", value: 8 }, { login: "zoe", value: 9 }],
    cost: [{ login: "zoe", value: 5 }, { login: "ana", value: 6 }],
    residue: [{ login: "ana", value: 44 }, { login: "zoe", value: 44 }],
  });
});

test("child sees the challenge but no parent secret, repository metadata, writes, network or subprocesses", () => {
  process.env.ZEROEMIT_TEST_SECRET = "test-marker";
  try {
    assert.deepEqual(JSON.parse(restrictedNode(probe, "permissions")), {
      heapLimit: true, inspector: false, secret: false, repository: false, challenge: true, otherLevels: false, write: false, child: false, worker: false, addons: false, network: false,
    });
  } finally {
    delete process.env.ZEROEMIT_TEST_SECRET;
  }
});

test("terminate late or excessively verbose children", () => {
  assert.equal(restrictedNode(probe, "slow", 250), null);
  assert.equal(restrictedNode(probe, "limit"), "x".repeat(1024));
  assert.equal(restrictedNode(probe, "verbose"), null);
});

test("replay the real 4.8 solution, reject a literal answer, omit scripts, variants and claimed scores", async () => {
  const level = await loadChallenge();
  const sample = run(level.solution, "--example", "River-Crew");
  assert.equal(sample.status, 0);
  const entries = JSON.parse(sample.stdout);
  const fixedId = level.solution.replace(/oil = readings.filter .*/, "oil = readings.filter { meta, _f -> meta.id == 'A02' }");
  assert.notEqual(fixedId, level.solution);
  const result = run(JSON.stringify([
    ...entries,
    { ...issue, login: "literal" },
    { login: "fixed", body: issueBody(fixedId) },
    { ...issue, login: "fake", score },
  ]));
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(), "Rejected submissions: 3");
  const board = JSON.parse(result.stdout);
  assert.equal(board.level, "choose-treatment");
  assert.equal(board.format, 1);
  assert.equal(Object.keys(board.rankings).length, 4);
  for (const axis of Object.keys(score)) {
    const rows = board.rankings[axis];
    assert.equal(rows.length, 1);
    assert.equal(rows[0].login, "river-crew");
    assert.ok(Number.isFinite(rows[0].value));
  }
  assert.equal(board.rankings.cost[0].value, 5);
  assert.equal(board.rankings.wallTime[0].value, 1);
  assert.equal(board.rankings.residue[0].value, 66);
  assert.ok(Math.abs(board.rankings.depollution[0].value - 77.40832788957013) < 1e-10);
  assert.doesNotMatch(result.stdout + result.stderr, /workflow|seeds|pipeline|literal|fake|fixed|A01/);
});

test("weekly rounds start on UTC Monday across years and leap days and reject ambiguous dates", () => {
  assert.equal(weeklyRound("2027-01-03").week, "2026-12-28");
  assert.equal(weeklyRound("2027-01-04").week, "2027-01-04");
  assert.equal(weeklyRound("2028-02-29").week, "2028-02-28");
  for (const date of ["2026-02-29", "2026-13-01", "2026-1-2", "2026-12-22T00:00:00Z", "0000-01-01"]) {
    assert.throws(() => weeklyRound(date));
  }
  for (const options of [["--map", "--date"], ["--date", "2026-12-23"], ["--map", "--date", "2026-02-30"],
    ["--map", "--seeds", "42"], ["--weekly", "--date", "today"]]) {
    const result = run("[]", ...options);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
  }
});

test("export only the public weekly map, deterministic through Sunday, with four distinct surveys", async () => {
  const { variation } = await import("../../packages/game/src/lib/competition.ts");
  const level = await loadChallenge();
  const monday = run("", "--map", "--date", "2026-12-21");
  assert.equal(monday.status, 0, monday.stderr);
  assert.equal(monday.stdout, run("", "--map", "--date", "2026-12-27").stdout);
  const round = weeklyRound("2026-12-23");
  const publicMap = JSON.parse(monday.stdout);
  const surveys = [round.publicSeed, ...round.seeds].map((seed) => variation(level, seed).map);
  assert.equal(new Set(surveys.map((map) => JSON.stringify(map))).size, 4);
  assert.deepEqual(publicMap, {
    format: 1, level: "choose-treatment", week: "2026-12-21", publicSeed: 20261221, map: surveys[0],
  });
  assert.notDeepEqual(publicMap.map, JSON.parse(run("", "--map", "--date", "2026-12-28").stdout).map);
  assert.notDeepEqual(publicMap.map, level.map);
  assert.doesNotMatch(monday.stdout, /starter|solution|checks|seeds/);
});

test("weekly replay checks the announced map and every other survey without revealing their seeds", async () => {
  const { variation } = await import("../../packages/game/src/lib/competition.ts");
  const level = await loadChallenge();
  const date = "2026-12-23";
  const round = weeklyRound(date);
  const allSeeds = [round.publicSeed, ...round.seeds];
  // Exclude one oil reading at a time. Skipping A02 passes only on the weekly maps.
  const omit = (tile) => issueBody(level.solution.replace(/oil = readings.filter .*/,
    `$&.filter { meta, _f -> meta.id != '${tile}' }`));
  const attempts = [
    { login: "weekly", body: omit("A02") },
    ...allSeeds.map((seed, index) => {
      const survey = variation(level, seed).map;
      const oil = survey.tiles.find((tile) => tile.pollutants.oil > 0);
      return { login: `skip-${index}`, body: omit(oil.tile) };
    }),
    { login: "forged", body: issueBody(level.solution), week: round.week },
    { login: "forged", body: issueBody(level.solution), publicSeed: round.publicSeed },
  ];
  const result = run(JSON.stringify(attempts), "--weekly", "--date", date);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(), "Rejected submissions: 6");
  const board = JSON.parse(result.stdout);
  assert.deepEqual(Object.keys(board).sort(), ["format", "level", "rankings", "week"]);
  assert.equal(board.week, round.week);
  assert.deepEqual(board.rankings.cost, [{ login: "weekly", value: 5 }]);
  assert.deepEqual(board.rankings.residue, [{ login: "weekly", value: 212 / 3 }]);
  assert.equal(replay([attempts[0]]).rejected, 1);
  assert.doesNotMatch(result.stdout + result.stderr, /seed|tiles|workflow|skip-|A02/i);
  for (const seed of allSeeds) assert.ok(!(result.stdout + result.stderr).includes(String(seed)));
});
