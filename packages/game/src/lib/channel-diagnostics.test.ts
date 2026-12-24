import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { run } from "@zeroemit/sim";
import { expect, it } from "vitest";
import { channelHint } from "./channel-diagnostics.js";
import { emptyOutputHint } from "./empty-output.js";
import { t } from "./i18n.js";
import { levelSource } from "./level-source.js";
import { browserResult } from "./run-guidance.js";
import { runLevel } from "./run-level.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));
const languages = ["fr", "en"] as const;
const workflow = (code: string) => "workflow {\n    " + code + "\n}";

function mission(id: string) {
  const { level } = levels.find(item => item.level.id === id)!;
  const { solution, files } = levelSource(level);
  const play = (code: string) => runLevel({ code, files, checks: level.checks, seed: 1 });
  return { solution, play };
}

it.each([
  ["channel.fromPth('map/tiles/*.tsv').view()", "channel.fromPath"],
  ["channel.fromPth", "channel.fromPath"],
  ["channel.of('a').spltiCsv(header: true)", "splitCsv"],
  ["channel.of('a').splitCSV()", "splitCsv"],
  ["channel.of('a').maP()", "map"],
  ["channel.of('a').splitCsvv()", "splitCsv"],
  ["channel.of('a').splitXsv()", "splitCsv"],
])("suggests a single close spelling for %s without changing the original error", (code, name) => {
  const result = run(workflow(code));
  expect(result.diagnostics).toEqual([]);
  const adapted = browserResult(result);
  expect(result.error?.message).toContain("not supported");
  expect(adapted.error).toMatchObject({ line: 2, column: 5, message: expect.stringMatching(/^Unrecognized name/) });
  expect(adapted.trace.events.at(-1)).toMatchObject({ type: "error", message: adapted.error!.message });
  for (const lang of languages) expect(channelHint(adapted.error!, lang)).toBe(t(lang, "channelSpelling", { name }));
});

it.each(["channel.neverHeardOf()", "channel.of(1).zap()"])("avoids guessing absent or ambiguous names in %s", code => {
  const error = browserResult(run(workflow(code))).error!;
  for (const lang of languages) expect(channelHint(error, lang)).toBe(t(lang, "channelUnknown"));
});

it.each(["channel.watchPath('*')", "channel.of(1).dump()", "channel.fromPath(1)", "channel.value(1).join()"])(
  "retains simulator limits for %s", code => {
    const error = browserResult(run(workflow(code))).error!;
    expect(error.message).toContain("not supported by the simulator");
    for (const lang of languages) expect(channelHint(error, lang)).toBeNull();
  });

it.each(["one-then-fifty", "first-treatment"])("finds the silent source in %s without revealing a pattern", id => {
  const { solution, play } = mission(id);
  const task = id === "first-treatment";
  const { result, checks } = play(task ? solution.replace("*.json", "*.tsv")
    : workflow("channel.fromPath('map/tiles/*.tsv').view()"));
  expect(result.status).toBe("success");
  expect(checks.every(c => c.ok)).toBe(false);
  expect(result.taskDiagnostics).toHaveLength(0);
  expect(result.trace.events.every(e => e.type === "close")).toBe(true);
  for (const lang of languages) {
    const text = emptyOutputHint(result, lang);
    expect(text).toContain("fromPath");
    expect(text).not.toContain("json");
    expect(/tâches|tasks/.test(text!)).toBe(task);
  }
});

it("3.2 points to the four discarded rows and still requires the tuple", () => {
  const { solution, play } = mission("the-mission-sheet");
  const source = "channel.fromPath('map/mission.csv').splitCsv(header: true)\n    .map { row -> row.title }.view()";
  const { result, checks } = play(workflow(source));
  expect(result.stdout).toEqual([]);
  expect(checks.every(c => c.ok)).toBe(false);
  for (const lang of languages) {
    const text = emptyOutputHint(result, lang);
    expect(text).toMatch(/map.*null.*3, 4 → 0.*CSV/);
    expect(text).not.toContain("tile");
  }
  const text = play(workflow(source.replace("row.title", '"value: ${row.title}"'))).result;
  expect(text.stdout).toEqual(Array(4).fill("value: null"));
  for (const lang of languages) expect(emptyOutputHint(text, lang)).toBeNull();
  const ids = play(workflow(source.replace("title", "tile")));
  expect(ids.result.stdout).toHaveLength(4);
  expect(ids.checks.every(c => c.ok)).toBe(false);
  expect(play(solution).checks.every(c => c.ok)).toBe(true);
});

it.each([
  ["channel.of(0).map { x -> x }.view()", "0"],
  ['channel.of(1).map { _x -> null }.view()', undefined],
])("uses real discards, not the displayed text of %s", (code, output) => {
  const result = run(workflow(code));
  expect(result.stdout).toEqual(output === undefined ? [] : [output]);
  for (const lang of languages) expect(emptyOutputHint(result, lang)).toBe(output === undefined
    ? t(lang, "emptyMap", { line: 2, n: 1 }) : null);
});

it("traces only empty links to view, ignoring unrelated or recovered empty sources", () => {
  const result = run(workflow("channel.fromPath('x/*.tsv').map { x -> x }\n" +
    "    channel.fromPath('y/*.tsv').ifEmpty(2)\n    .filter { n -> n == 1 }.view()"));
  for (const lang of languages) expect(emptyOutputHint(result, lang)).toBe(t(lang, "emptyFilter", { line: 4, n: 1 }));
});

it("distinguishes unprinted values from a deliberate empty channel and incomplete evidence", () => {
  const result = run(workflow("channel.of(1,2)"));
  const empty = run(workflow("channel.empty().view()"));
  const sibling = run(workflow("channel.fromPath('map/*.tsv').map { x -> x }\n    channel.empty().view()"));
  for (const lang of languages) {
    expect(emptyOutputHint(result, lang)).toBe(t(lang, "channelNoView"));
    expect(emptyOutputHint(empty, lang)).toBeNull();
    expect(emptyOutputHint(sibling, lang)).toBeNull();
    expect(emptyOutputHint({ ...result, trace: { ...result.trace, truncated: true } }, lang)).toBeNull();
  }
});
