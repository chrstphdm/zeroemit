import { levelFiles, parseLevel } from "@zeroemit/levels";
import { run } from "@zeroemit/sim";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { callDetail, compactLayout, tokenGroups, layout, placeTokens, pointAt, Replay, route, seedMatters, tileOf, visibleSteps, waits } from "./flow.js";

const CASES = join(import.meta.dirname, "../../../../conformance/cases");
const EXAMPLE = join(import.meta.dirname, "../../../../levels/examples/04-join-terrain.yaml");

function caseFiles(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    const path = join(dir, file);
    if (statSync(path).isFile()) files[relative(dir, path).split("\\").join("/")] = readFileSync(path, "utf8");
  }
  return files;
}

function example() {
  const parsed = parseLevel(readFileSync(EXAMPLE, "utf8"));
  if (!parsed.ok) throw new Error("example level does not parse");
  const files = Object.fromEntries(levelFiles(parsed.level, "solution"));
  const code = files["main.nf"]!;
  return { code, result: run(code, { files, seed: 0 }) };
}

describe("layout", () => {
  it("keeps the original branches and every token in the overview at each cursor", () => {
    const { code, result } = example();
    const plan = layout(result.trace, code);
    const small = compactLayout(plan, 411);
    expect(small.width).toBeLessThanOrEqual(411);
    expect(small.nodes.map(n => n.id)).toEqual(plan.nodes.map(n => n.id));
    for (const edge of small.edges) {
      const from = small.nodes.find(n => n.id === edge.from)!;
      const to = small.nodes.find(n => n.id === edge.to)!;
      expect(edge.points[0]).toEqual([from.x, from.y]);
      expect(edge.points.at(-1)).toEqual([to.x, to.y]);
    }
    const replay = new Replay(result.trace);
    let grouped = false;
    for (const step of visibleSteps(result.trace)) {
      replay.advanceTo(step);
      const tokens = replay.tokens();
      const groups = tokenGroups(small, tokens);
      grouped ||= groups.some(g => g.count > 1);
      expect(groups.reduce((sum, g) => sum + g.count, 0)).toEqual(tokens.length);
      for (const { x, y } of groups) {
        expect(x).toBeGreaterThanOrEqual(10);
        expect(x).toBeLessThanOrEqual(small.width - 10);
        expect(y).toBeLessThanOrEqual(small.height - 10);
      }
    }
    expect(grouped).toBe(true);
  });

  it("places each station right of its inputs, one per position, with named links", () => {
    const { code, result } = example();
    const plan = layout(result.trace, code);
    const at = new Map(plan.nodes.map((n) => [n.id, n]));
    for (const e of plan.edges) expect(at.get(e.to)!.x).toBeGreaterThan(at.get(e.from)!.x);
    expect(new Set(plan.nodes.map((n) => `${n.x},${n.y}`)).size).toBe(plan.nodes.length);
    expect(plan.nodes.map((n) => n.kind)).toEqual(["fromPath", "splitCsv", "map", "fromPath", "map", "join", "view"]);
    expect(plan.edges.filter((e) => e.name !== null).map((e) => e.name).sort()).toEqual(["terrain", "tiles"]);
    for (const n of plan.nodes) {
      expect(n.x).toBeLessThan(plan.width);
      expect(n.y).toBeLessThan(plan.height);
    }
  });

  it("keeps a chain on one lane and gives a second reader of a channel its own", () => {
    const code = "workflow {\n    ch = channel.of(1, 2)\n    ch.view()\n    ch.map { n -> n * 2 }.view()\n}\n";
    const plan = layout(run(code, { seed: 0 }).trace, code);
    const [of, view1, map, view2] = plan.nodes;
    expect(view1!.y).toBe(of!.y);
    expect(map!.y).toBeGreaterThan(of!.y);
    expect(view2!.y).toBe(map!.y);
  });

  it("reads the arguments or the closure of each call from the code", () => {
    const { code, result } = example();
    const details = layout(result.trace, code).nodes.map((n) => n.detail);
    expect(details).toEqual(["'map/terrain.csv'", "header: true", "{ row -> [row.tile, …", "'map/tiles/*.json'", "{ f -> [f.baseName, …", "tiles", ""]);
    expect(callDetail("x.map { a ->\n", { id: 1, kind: "map", line: 1, column: 3 })).toBe("{ … }");
  });

  it("routes level links straight and others with one 45° run", () => {
    expect(route([0, 0], [200, 0])).toEqual([[0, 0], [200, 0]]);
    const bent = route([0, 0], [300, 100]);
    expect(bent).toHaveLength(4);
    const [, b1, b2] = bent;
    expect(b2![0] - b1![0]).toBe(b2![1] - b1![1]);
    expect(pointAt([[0, 0], [10, 0], [10, 10]], 15)).toEqual([10, 5]);
  });
});

describe("replay", () => {
  for (const name of readdirSync(CASES)) {
    it(`${name}: ends with nothing in transit, every view line accounted for`, () => {
      const files = caseFiles(join(CASES, name));
      const result = run(files["main.nf"]!, { files, seed: 3 });
      const replay = new Replay(result.trace);
      replay.advanceTo(result.trace.events.length - 1);
      expect(replay.done).toBe(true);
      if (result.status !== "success") return;
      const left = replay.tokens().filter((t) => t.place.kind === "edge" || t.place.kind === "node");
      expect(left).toEqual([]);
      expect([...replay.views().values()].reduce((a, b) => a + b, 0)).toBe(result.viewLines.length);
      const bins = replay.tokens().filter((t) => t.place.kind === "bin").length;
      expect(bins).toBe(result.trace.events.filter((e) => e.type === "discard").length);
    });
  }

  it("shows tokens waiting before join, then the unmatched ones in its bin", () => {
    const code =
      "workflow {\n    left = channel.of(['A01', 'sand'], ['C09', 'rock'])\n    right = channel.of(['A01', 42], ['B01', 12])\n    left.join(right).view()\n}\n";
    const { trace } = run(code, { seed: 0 });
    const join = trace.graph.nodes.find((n) => n.kind === "join")!.id;
    const replay = new Replay(trace);
    let waited = false;
    for (const step of visibleSteps(trace)) {
      replay.advanceTo(step);
      if (replay.tokens().some((t) => t.place.kind === "node" && t.place.node === join)) waited = true;
    }
    expect(waited).toBe(true);
    const binned = replay.tokens().filter((t) => t.place.kind === "bin");
    expect(binned.map((t) => [t.value.text, t.place.kind === "bin" && t.place.reason]).sort()).toEqual([
      ["[B01, 12]", "join-unmatched"],
      ["[C09, rock]", "join-unmatched"],
    ]);
  });

  it("gives an item read twice one token per link", () => {
    const { trace } = run("workflow {\n    ch = channel.of(7)\n    ch.view()\n    ch.view()\n}\n", { seed: 0 });
    const replay = new Replay(trace);
    replay.advanceTo(0);
    expect(replay.tokens().map((t) => t.key)).toEqual(["1:1", "1:2"]);
  });

  it("includes close events so the replay reaches the observed end", () => {
    const { trace } = run("workflow {\n    channel.of(1).view()\n}\n", { seed: 0 });
    const steps = visibleSteps(trace);
    expect(steps.some((i) => trace.events[i]!.type === "close")).toBe(true);
    expect(steps.length).toBe(trace.events.length);
  });

  it("lets mix pass its items on at once, unlike join", () => {
    const code = "workflow {\n    channel.of(1, 2).mix(channel.of(3)).view()\n}\n";
    const { trace } = run(code, { seed: 0 });
    const plan = layout(trace, code);
    const mix = trace.graph.nodes.find((n) => n.kind === "mix")!.id;
    expect(waits(plan, mix)).toBe(false);
  });

  it("never stacks the tokens of two inputs of mix on each other", () => {
    const code = "workflow {\n    a = channel.of('A01', 'A02', 'A03')\n    b = channel.of('B01', 'B02', 'B03')\n    a.mix(b).view()\n}\n";
    const { trace } = run(code, { seed: 0 });
    const plan = layout(trace, code);
    const replay = new Replay(trace);
    const W = 48;
    for (const step of visibleSteps(trace)) {
      replay.advanceTo(step);
      const onLinks = placeTokens(plan, replay.tokens(), () => W).placed.filter((p) => p.token.place.kind === "edge");
      for (let i = 0; i < onLinks.length; i++)
        for (let j = i + 1; j < onLinks.length; j++) {
          const [p, q] = [onLinks[i]!, onLinks[j]!];
          expect(Math.abs(p.x - q.x) < W && Math.abs(p.y - q.y) < 24, `${p.token.value.text} on ${q.token.value.text} at step ${step}`).toBe(false);
        }
    }
  });

  it("keeps a combine item to pair with every later item of the other side, until both inputs close", () => {
    const code = "workflow {\n    channel.of('A01').combine(channel.of('x', 'y')).view()\n}\n";
    const { trace } = run(code, { seed: 0 });
    const combine = trace.graph.nodes.find((n) => n.kind === "combine")!.id;
    const a01 = trace.events.find((e) => e.type === "emit" && e.value.text === "A01")!;
    const firstPair = trace.events.findIndex((e) => e.type === "emit" && e.node === combine && "parents" in e && e.parents.includes(a01.type === "emit" ? a01.item : -1));
    const replay = new Replay(trace);
    replay.advanceTo(firstPair);
    expect(replay.tokens().some((t) => t.place.kind === "node" && t.place.node === combine && t.value.text === "A01")).toBe(true);
    replay.advanceTo(trace.events.length - 1);
    expect(replay.tokens().filter((t) => t.place.kind === "node")).toEqual([]);
  });

  it("offers another seed only where the scheduler has a choice", () => {
    const graph = (code: string) => run(code, { seed: 0 }).trace.graph;
    expect(seedMatters(graph("workflow {\n    channel.of(1, 2).map { n -> n * 2 }.view()\n}\n"))).toBe(false);
    expect(seedMatters(graph("workflow {\n    channel.of(1).mix(channel.of(2)).view()\n}\n"))).toBe(true);
    expect(seedMatters(graph("workflow {\n    ch = channel.of(7)\n    ch.view()\n    ch.view()\n}\n"))).toBe(true);
  });

  it("recognises tile readings by their path", () => {
    expect(tileOf({ path: "map/tiles/A07.json" })).toBe("A07");
    expect(tileOf({ path: "map/terrain.csv" })).toBeNull();
    expect(tileOf("map/tiles/A07.json")).toBeNull();
  });
});
