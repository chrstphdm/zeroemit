import { expect, it } from "vitest";
import { viaOperator } from "./resource-lineage.js";

it("requires the selection on the producer path even with an unrelated first and a cycle", () => {
  const nodes = new Map([[1, "map"], [2, "first"]]);
  const events = new Map([
    [10, { node: 1, parents: [11, 12] }],
    [11, { node: 2, parents: [13] }],
    [12, { node: 1, parents: [14, 12] }],
  ]);
  expect(viaOperator(events, nodes, 10, 14, "first")).toBe(false);
  expect(viaOperator(events, nodes, 10, 13, "first")).toBe(true);
});
