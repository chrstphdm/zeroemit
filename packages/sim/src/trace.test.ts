/**
 * The guarantees of the execution trace (ADR 0016), on every conformance
 * case and several seeds, plus the lineage of each operator.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run, type RunResult } from "./run.js";
import { TRACE_LIMIT, Tracer, type Trace, type TraceEvent } from "./trace.js";

const cases = fileURLToPath(new URL("../../../conformance/cases/", import.meta.url));
const SEEDS = [0, 1, 2, 3, 4];

function caseFiles(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    const path = join(dir, file);
    if (statSync(path).isFile()) files[relative(dir, path).split("\\").join("/")] = readFileSync(path, "utf8");
  }
  return files;
}

function of<T extends TraceEvent["type"]>(trace: Trace, type: T): Extract<TraceEvent, { type: T }>[] {
  return trace.events.filter((e): e is Extract<TraceEvent, { type: T }> => e.type === type);
}

/** Every emitted item is delivered on each outgoing edge, and each delivery is consumed or discarded. */
function balance(trace: Trace): string[] {
  const problems: string[] = [];
  // An item leaves on every link that reads the output it was emitted on.
  const outgoing = new Map<string, number[]>();
  for (const edge of trace.graph.edges) outgoing.set(`${edge.from}:${edge.output}`, [...(outgoing.get(`${edge.from}:${edge.output}`) ?? []), edge.id]);
  const target = new Map(trace.graph.edges.map((e) => [e.id, e.to]));
  const delivered = new Set(of(trace, "deliver").map((d) => `${d.edge}:${d.item}`));
  const consumed = new Set<string>();
  for (const e of of(trace, "emit")) for (const parent of e.parents) consumed.add(`${e.node}:${parent}`);
  for (const d of of(trace, "discard")) consumed.add(`${d.node}:${d.item}`);
  for (const e of of(trace, "emit")) {
    for (const edge of outgoing.get(`${e.node}:${e.output}`) ?? []) {
      if (!delivered.has(`${edge}:${e.item}`)) problems.push(`item ${e.item} never delivered on edge ${edge}`);
    }
  }
  for (const d of of(trace, "deliver")) {
    if (!consumed.has(`${target.get(d.edge)}:${d.item}`)) problems.push(`item ${d.item} vanished at node ${target.get(d.edge)}`);
  }
  return problems;
}

describe("trace guarantees, on every conformance case", () => {
  for (const name of readdirSync(cases)) {
    it(`${name}: same seed, same trace; consistent with the output; nothing vanishes`, () => {
      const files = caseFiles(join(cases, name));
      const script = files["main.nf"]!;
      for (const seed of SEEDS) {
        const result = run(script, { files, seed });
        expect(run(script, { files, seed }).trace).toEqual(result.trace);
        expect(result.trace.truncated).toBe(false);
        expect(result.trace.events.map((e) => e.step)).toEqual(result.trace.events.map((_, i) => i));
        expect(result.trace.schemaVersion).toBe(2);
        let printed = 0;
        for (const event of result.trace.events) {
          if (event.type !== "view" && event.type !== "println") continue;
          expect(event.stdout).toBe(printed);
          expect(event.count).toBeGreaterThan(0);
          if (event.type === "view") expect(result.stdout.slice(event.stdout, event.stdout + event.count!).join("\n")).toBe(result.viewLines[event.index]);
          printed += event.count!;
        }
        expect(printed).toBe(result.stdout.length);
        const views = of(result.trace, "view");
        expect(views.map((v) => v.index)).toEqual(result.viewLines.map((_, i) => i));
        const texts = new Map(of(result.trace, "emit").map((e) => [e.item, e.value.text]));
        views.forEach((v, i) => {
          expect(result.stdout[v.stdout]).toBe(result.viewLines[i]!.split("\n")[0]);
          // `view` without a closure prints the item it received.
          if (!script.includes(".view {") && !script.includes(".view{")) expect(texts.get(v.item)).toBe(result.viewLines[i]);
        });
        if (result.status === "success") expect(balance(result.trace)).toEqual([]);
      }
    });
  }
});

function trace(script: string, files: Record<string, string> = {}, seed = 0): { result: RunResult; trace: Trace } {
  const result = run(script, { files, seed });
  return { result, trace: result.trace };
}

describe("trace content", () => {
  it("records println even without channels (act 1)", () => {
    const { trace: t } = trace("workflow {\n    println('A01')\n}\n");
    expect(t).toEqual({ schemaVersion: 2, graph: { nodes: [], edges: [] }, events: [{ step: 0, type: "println", stdout: 0, count: 1 }], truncated: false });
  });

  it("records the plan: nodes at their call position, edges named after their variable", () => {
    const { trace: t } = trace("workflow {\n    tiles = channel.of(1, 2)\n    tiles.map { n -> n * 2 }.view()\n}\n");
    expect(t.graph.nodes).toEqual([
      { id: 1, kind: "of", line: 2, column: 21 },
      { id: 2, kind: "map", line: 3, column: 11 },
      { id: 3, kind: "view", line: 3, column: 30 },
    ]);
    expect(t.graph.edges).toEqual([
      { id: 1, from: 1, to: 2, port: 0, output: 0, name: "tiles" },
      { id: 2, from: 2, to: 3, port: 0, output: 0, name: null },
    ]);
  });

  it("gives each emitted value its parent, and records filter and map-null discards", () => {
    const { trace: t } = trace("workflow {\n    channel.of(1, 2, 3).filter { n -> n != 2 }.map { n -> n == 3 ? null : n }.view()\n}\n");
    expect(of(t, "discard").map((d) => d.reason).sort()).toEqual(["filter", "map-null"]);
    const emits = of(t, "emit");
    const byItem = new Map(emits.map((e) => [e.item, e]));
    const viewed = of(t, "view")[0]!;
    const lineage: string[] = [];
    for (let item: number | undefined = viewed.item; item !== undefined; item = byItem.get(item)?.parents[0]) {
      lineage.push(`${t.graph.nodes[byItem.get(item)!.node - 1]!.kind}:${byItem.get(item)!.value.text}`);
    }
    expect(lineage).toEqual(["map:1", "filter:1", "of:1"]);
  });

  it("join: two parents per match, unmatched items discarded at the end", () => {
    const { trace: t } = trace(
      "workflow {\n    left = channel.of(['A01', 'sand'], ['C09', 'rock'])\n    right = channel.of(['A01', 42], ['B01', 12])\n    left.join(right).view()\n}\n",
    );
    const join = t.graph.nodes.find((n) => n.kind === "join")!;
    const matched = of(t, "emit").filter((e) => e.node === join.id);
    expect(matched.map((e) => [e.value.text, e.parents.length])).toEqual([["[A01, sand, 42]", 2]]);
    const unmatched = of(t, "discard").filter((d) => d.reason === "join-unmatched");
    expect(unmatched.map((d) => of(t, "emit").find((e) => e.item === d.item)!.value.text).sort()).toEqual(["[B01, 12]", "[C09, rock]"]);
    expect(t.graph.edges.filter((e) => e.to === join.id).map((e) => [e.name, e.port])).toEqual([
      ["left", 0],
      ["right", 1],
    ]);
  });

  it("branch: one output per label, each item on the output of its label, the others discarded", () => {
    const { trace: t } = trace(
      "workflow {\n    sorted = channel.of(1, 5, -1).branch { n ->\n        small: n < 3 && n > 0\n        big: n >= 3\n    }\n    sorted.small.view()\n    sorted.big.view()\n}\n",
    );
    const branch = t.graph.nodes.find((n) => n.kind === "branch")!;
    const outs = t.graph.edges.filter((e) => e.from === branch.id).map((e) => [e.name, e.output]);
    expect(outs).toEqual([
      ["small", 0],
      ["big", 1],
    ]);
    const emitted = of(t, "emit").filter((e) => e.node === branch.id).map((e) => [e.value.text, e.output]);
    expect(emitted.sort()).toEqual([
      ["1", 0],
      ["5", 1],
    ]);
    expect(of(t, "discard").map((d) => d.reason)).toEqual(["branch-none"]);
  });

  it("groupTuple and collect: one item with every gathered item as its parents", () => {
    const { trace: t } = trace("workflow {\n    channel.of(['A', 1], ['B', 2], ['A', 3]).groupTuple().collect().view()\n}\n");
    const group = t.graph.nodes.find((n) => n.kind === "groupTuple")!;
    const collect = t.graph.nodes.find((n) => n.kind === "collect")!;
    const groups = of(t, "emit").filter((e) => e.node === group.id);
    expect(groups.map((e) => [e.value.text, e.parents.length])).toEqual([
      ["[A, [1, 3]]", 2],
      ["[B, [2]]", 1],
    ]);
    const [all] = of(t, "emit").filter((e) => e.node === collect.id);
    expect(all!.value.text).toBe("['A', [1, 3], 'B', [2]]");
    expect(all!.parents.sort()).toEqual(groups.map((e) => e.item).sort());
  });

  it("a channel read twice delivers the same item on two edges (implicit fork)", () => {
    const { trace: t } = trace("workflow {\n    ch = channel.of(7)\n    ch.view()\n    ch.view()\n}\n");
    const source = of(t, "emit").find((e) => e.node === 1)!;
    expect(of(t, "deliver").filter((d) => d.item === source.item)).toHaveLength(2);
  });

  it("splitCsv: one parent for several children, structured rows, paths marked", () => {
    const files = { "mission.csv": "tile,zone\nA01,A\nB02,B\n", "empty.csv": "tile,zone\n" };
    const { trace: t } = trace("workflow {\n    channel.fromPath('*.csv').splitCsv(header: true).view()\n}\n", files);
    const [emptyFile, missionFile] = of(t, "emit")
      .filter((e) => e.node === 1)
      .sort((a, b) => a.value.text.localeCompare(b.value.text));
    expect(missionFile!.value.data).toEqual({ path: "mission.csv" });
    const rows = of(t, "emit").filter((e) => e.node === 2);
    expect(rows.map((r) => r.parents)).toEqual([[missionFile!.item], [missionFile!.item]]);
    expect(rows[0]!.value.data).toEqual({ map: [["tile", "A01"], ["zone", "A"]] });
    expect(of(t, "discard")).toEqual([expect.objectContaining({ item: emptyFile!.item, reason: "split-empty" })]);
  });

  it("ends with the error that stopped the run, at its position", () => {
    const { result, trace: t } = trace("workflow {\n    channel.of(1).map { n -> n / 0 }.view()\n}\n");
    expect(result.status).toBe("error");
    expect(t.events.at(-1)).toMatchObject({ type: "error", line: 2, message: "Division by zero" });
  });
});

describe("trace size", () => {
  it(`stops at ${TRACE_LIMIT} events and says so`, () => {
    const tracer = new Tracer((s) => s);
    for (let i = 0; i <= TRACE_LIMIT; i++) tracer.deliver(1, i);
    const t = tracer.finish();
    expect(t.events).toHaveLength(TRACE_LIMIT);
    expect(t.truncated).toBe(true);
  });
});
