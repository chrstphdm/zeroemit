import { describe, expect, it } from "vitest";
import { run } from "@zeroemit/sim";
import { describeOutput } from "./console-output.js";
import { tilesNamed } from "./checks.js";

describe("theme substitution", () => {
  it("uses the same Nextflow semantics and output projection for two domains", () => {
    const execute = (id: string) => run(
      "workflow {\n    channel.of(['" + id + "', 42], ['ignored', 4]).filter { row -> row[1] > 10 }.map { row -> row[0] }.view()\n}\n",
      { seed: 0 },
    );
    const terrain = execute("A01");
    const cooking = execute("carrot");
    expect(terrain.status).toBe("success");
    expect(cooking.status).toBe("success");
    expect(terrain.stdout).toEqual(["A01"]);
    expect(cooking.stdout).toEqual(["carrot"]);
    expect(terrain.trace.graph.nodes.map((n) => n.kind)).toEqual(cooking.trace.graph.nodes.map((n) => n.kind));
    expect(terrain.trace.events.map((e) => e.type)).toEqual(cooking.trace.events.map((e) => e.type));
    expect(describeOutput(terrain.stdout, (s) => tilesNamed(s, new Set(["A01"])))).toEqual([{ text: "A01", references: ["A01"] }]);
    expect(describeOutput(cooking.stdout, (s) => s === "carrot" ? ["carrot"] : [])).toEqual([{ text: "carrot", references: ["carrot"] }]);
  });
  it("preserves text and deduplicates opaque references", () => {
    expect(describeOutput(["<x>", ""], (s) => s ? ["ingredient:1","ingredient:1"] : [])).toEqual([
      { text: "<x>", references: ["ingredient:1"] }, { text: "", references: [] },
    ]);
  });
});
