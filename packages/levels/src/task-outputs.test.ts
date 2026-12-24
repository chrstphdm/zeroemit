import { expect, it } from "vitest";
import { compareTaskOutputs, equalMeta } from "./task-outputs.js";

it("matches required metadata on the right file regardless of completion order", () => {
  const spec = { name: "out", contents: ["x", "x"], metadata: [{ id: "A" }, { id: "A", zone: "N" }] };
  const file = (zone: string) => ({ path: "out", content: "x", metadata: { id: "A", zone } });
  for (const files of [[file("N"), file("S")], [file("S"), file("N")]]) {
    expect(compareTaskOutputs(spec, files).ok).toBe(true);
  }
  expect(compareTaskOutputs(spec, [file("S"), file("S")]).ok).toBe(false);
  expect(compareTaskOutputs(spec, [file("N")]).matched).toBe(1);
  expect(equalMeta({ id: "A" }, file("N").metadata)).toBe(false);
});
