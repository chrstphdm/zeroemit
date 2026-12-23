import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { examples } from "./fixtures/issues.mjs";
import { fromSnapshot } from "./snapshot.mjs";

const week = "2026-12-14";
const issues = await examples();
const first = issues[0];

test("only the weekly organizer projection can supply the author and timestamp", () => {
  assert.deepEqual(fromSnapshot([first], week), [{ login: "Saule", body: first.body }]);
  assert.throws(() => fromSnapshot([first, first], week));
  for (const patch of [
    { login: "Other" }, { score: 100 }, { pull_request: {} }, { number: 0 },
    { user: null }, { title: "[5.5] River" }, { created_at: "2026-12-13T23:59:59Z" },
    { updated_at: "2026-12-21T00:00:00Z" }, { updated_at: "2026-12-15T09:00:00Z" },
    { updated_at: "2026-12-15T24:00:00Z" }, { created_at: "0000-01-01T00:00:00Z" },
  ]) assert.deepEqual(fromSnapshot([{ ...first, ...patch }], week), [null]);
});

test("rebuild the local game podium from synthetic issues, discarding the literal answer", () => {
  const form = readFileSync(new URL("./submission.yml", import.meta.url), "utf8");
  assert.match(form, /ton code et ton pseudonyme seraient publics/);
  assert.match(form, /your code and username would be public/);
  const expected = readFileSync(new URL("../../packages/game/browser/fixtures/weekly.json", import.meta.url), "utf8");
  const result = spawnSync(process.execPath, ["scripts/leaderboard/replay.mjs", "--issues", "--weekly", "--date", week],
    { input: JSON.stringify(issues), encoding: "utf8", timeout: 30_000, cwd: new URL("../../", import.meta.url) });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(), "Rejected submissions: 1");
  assert.equal(result.stdout, expected);
  assert.doesNotMatch(result.stdout, /seeds|pipeline|workflow|orme|created_at|updated_at/i);
});
