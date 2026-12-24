import { globSync, readFileSync } from "node:fs";
import { levelFiles, parseLevel } from "@zeroemit/levels";
import { lintScript, run } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { describe, expect, it } from "vitest";
import { checkStations } from "./lesson-stations.js";

const dir = new URL("../../../../levels/", import.meta.url);

function exercise(id: string, edit: (code: string, starter: string, files: Record<string, string>) => string = code => code, seed = 0) {
  const name = globSync("act-*/??-" + id + ".yaml", { cwd: dir })[0];
  if (!name) throw Error(id);
  const parsed = parseLevel(readFileSync(new URL(name, dir), "utf8"));
  if (!parsed.ok) throw Error(id);
  const level = parsed.level;
  const files = Object.fromEntries(levelFiles(level, "solution"));
  const code = edit(files["main.nf"]!, levelFiles(level, "starter").get("main.nf")!, files);
  const result = run(code, { files, seed, taskExecutor: executeStationTask, ...(level.launch && { launch: level.launch }) });
  expect(result.error).toBeNull();
  const expected = level.checks.find(c => "view" in c)?.view.lines;
  expect(result.viewLines.toSorted()).toEqual(expected?.toSorted());
  const script = lintScript(code).script;
  return { result, script, ok: checkStations(id, script, result) };
}

describe("station evidence beyond matching console lines", () => {
  it.each([
    "first-treatment", "metadata-travels", "two-station-slots", "separate-residue",
    "braid-enough", "share-the-culture", "inspect-task-work", "close-the-chain",
    "gather-the-booms", "sieve-on-demand", "share-the-sieve", "mill-dispatch", "willow-sample",
  ])("traces the reference outputs in %s independently of task order", id => {
    for (const seed of [0, 7, 19]) expect(exercise(id, undefined, seed).ok).toBe(true);
  });

  it("rejects a disconnected display even when the station wrote the correct files", () => {
    const attempt = exercise("first-treatment", code =>
      code.replace(/SIEVE\(readings\)\.view.*/, "SIEVE(readings)\n    channel.of(10, 28).view()"));
    expect(attempt.result.producedFiles).toHaveLength(2);
    expect(attempt.ok).toBe(false);
    expect(exercise("first-treatment", code =>
      code.replace(/SIEVE\(readings\)\.view.*/, "SIEVE(readings).collect().view { files -> 10 }\n    channel.of(28).view()")).ok).toBe(false);
  });

  it("rejects reading the input and merely replacing the plastics number in 8.3", () => {
    expect(exercise("willow-sample", (_, starter) =>
      starter.replace("plastics=${t.pollutants.plastics}", "plastics=9")).ok).toBe(false);
  });

  it("checks the metadata carried by the task, even if view gets the ID from the JSON", () => {
    expect(exercise("metadata-travels", code =>
      code.replace("id: f.baseName", "id: 'unknown'")
        .replace("meta.id}", "new groovy.json.JsonSlurper().parseText(f.text).tile}")).ok).toBe(false);
  });

  it("requires both separator outputs to be used", () => {
    expect(exercise("separate-residue", code => code.replace("outputs.residue.view", "outputs.treated.view")
      .replace("new groovy.json.JsonSlurper().parseText(f.text).pollutants.sludge", "meta.id == 'A01' ? 110 : 77")).ok).toBe(false);
  });

  it("links collect to the batch instead of counting an unrelated call", () => {
    expect(exercise("gather-the-booms", code =>
      code.replace(".collect()", ".toList()\n    channel.of(1).collect()")).ok).toBe(false);
    expect(exercise("gather-the-booms", code =>
      code.replace(".collect()", ".collect().map { files -> files }")).ok).toBe(true);
  });

  it.each([40, 59, 61, 90])("rejects a changed default threshold of %i even with the right visible output", threshold => {
    expect(exercise("sieve-on-demand", code =>
      code.replace("threshold: Integer = 60", "threshold: Integer = " + threshold)).ok).toBe(false);
  });

  it("requires the selected tasks to consume the filtered and limited stream", () => {
    expect(exercise("sieve-on-demand", code => code.replace("SIEVE(readings).view",
      "SIEVE(channel.of('A02','A03').map { id -> [[id:id], file('map/tiles/' + id + '.json')] }).view")).ok).toBe(false);
    expect(exercise("sieve-on-demand", code =>
      code.replace(".take(params.budget)", ".take(params.budget).map { pair -> pair }")).ok).toBe(true);
  });

  it("requires the supplied module even if an inline copy behaves identically", () => {
    expect(exercise("share-the-sieve", (code, _, files) =>
      code.replace("include { SIEVE } from './modules/sieve'", files["modules/sieve.nf"]!)).ok).toBe(false);
  });

  it("tracks the workflow that prepared the tuples, including expressions in emit", () => {
    expect(exercise("share-the-sieve", code => code.replace("SIEVE(batch.readings)",
      "SIEVE(channel.fromPath('map/tiles/*.json').map { f -> [[id: f.baseName],f] })")).ok).toBe(false);
    expect(exercise("share-the-sieve", code => code.replace(/labelled = files.map.*/, "labelled = files")
      .replace("readings = labelled", "readings = labelled.map { f -> [[id: f.baseName],f] }")).ok).toBe(true);
  });

  it.each(["braid-enough", "share-the-culture"])("allows forwarding a processed tuple in %s", id => {
    expect(exercise(id, code => code.replace(".view", ".map { m,f -> [m,f] }.view")).ok).toBe(true);
  });

  it("allows additional transformations and refuses incomplete evidence", () => {
    const id = "metadata-travels";
    const { ok, result, script } = exercise(id, code =>
      code.replace("SIEVE(tagged).view", "SIEVE(tagged).map { m,f -> [m,f] }.view"));
    expect(ok).toBe(true);
    expect(checkStations(id, script, { ...result, trace: { ...result.trace, truncated: true } })).toBe(false);
  });
});
