import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const play = (body: string) => run(`workflow {\n${body}\n}\n`, { files: {}, seed: 1 });

describe("multiMap", () => {
  it("sends every item through every label", () => {
    const result = play(`channel.of(1, 2).multiMap { v -> a: v; b: v * 10 }.set { r }
r.a.view { x -> "a ${"$"}{x}" }
r.b.view { x -> "b ${"$"}{x}" }`);
    expect(result.error).toBeNull();
    expect([...result.stdout].sort()).toEqual(["a 1", "a 2", "b 10", "b 20"]);
  });

  it("runs the statements before the first label, and a block after a label", () => {
    const result = play(`channel.of([2, 3]).multiMap { x, y ->
  def s = x + y
  total: s
    s * 2
  pair: [x, y]
}.set { r }
r.total.view()
r.pair.view()`);
    expect(result.error).toBeNull();
    expect([...result.stdout].sort()).toEqual(["10", "[2, 3]"]);
  });

  it("refuses a repeated label and a return", () => {
    expect(play(`channel.of(1).multiMap { v -> a: v; a: v }.set { r }`).error?.message).toContain("multiMap label already declared: a");
    expect(play(`channel.of(1).multiMap { v -> a: v; return v }.set { r }`).error?.kind).toBe("unsupported");
  });
});
