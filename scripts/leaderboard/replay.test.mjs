import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { issueBody, leaderboard, maxBatchBytes, maxEntries, parseIssue, validScore } from "./board.mjs";
import { restrictedNode } from "./isolation.mjs";
import { replay } from "./replay.mjs";

const probe = resolve(import.meta.dirname, "fixtures/probe.mjs");
const cli = resolve(import.meta.dirname, "replay.mjs");
const issue = { login: "River-Crew", body: issueBody("workflow { println 'A01' }") };
const score = { depollution: 70, wallTime: 9, cost: 5, residue: 45 };
const run = (input, ...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", input, timeout: 15_000 });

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
      secret: false, repository: false, challenge: true, otherLevels: false, write: false, child: false, worker: false, addons: false, network: false,
    });
  } finally {
    delete process.env.ZEROEMIT_TEST_SECRET;
  }
});

test("terminate late or excessively verbose children", () => {
  assert.equal(restrictedNode(probe, "slow", 250), null);
  assert.equal(restrictedNode(probe, "verbose"), null);
});

test("replay the real 4.8 solution, reject a literal answer, omit scripts, variants and claimed scores", async () => {
  const { loadLevelFile } = await import("../../packages/levels/dist/node.js");
  const parsed = await loadLevelFile(resolve(import.meta.dirname, "../../levels/act-04-the-stations/08-choose-treatment.yaml"));
  assert.equal(parsed.ok, true);
  const sample = run(parsed.level.solution, "--example", "River-Crew");
  assert.equal(sample.status, 0);
  const entries = JSON.parse(sample.stdout);
  const fixedId = parsed.level.solution.replace(/oil = readings.filter .*/, "oil = readings.filter { meta, _f -> meta.id == 'A02' }");
  assert.notEqual(fixedId, parsed.level.solution);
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
