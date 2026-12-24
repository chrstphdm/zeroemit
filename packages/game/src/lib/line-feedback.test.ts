import { expect, it } from "vitest";
import { compareLines } from "./checks.js";
import { lineFeedback } from "./line-feedback.js";

function feedback(want: string[], got: string[], unordered = true) {
  return lineFeedback({ kind: "lines", source: "view", unordered, ...compareLines(want, got, unordered) }, got);
}

it("aligns a wrong value with a unique key without certifying it", () => {
  const result = feedback(["K01: 2", "K02: 3", "K03: 5"], ["K02: 3", "K04: 8", "K01: 20"]);
  expect(result.ok).toBe(false);
  expect(result.lines.map(line => line.got)).toEqual(["K01: 20", "K02: 3", null]);
  expect(result.extra).toBe(1);
});

it("leaves ambiguous rows, unlabelled lines and ordered output alone", () => {
  expect(feedback(["K01: 2"], ["K01: 20", "K01: 30"]).extra).toBe(2);
  expect(feedback(["K01: 2", "K01: 3"], ["K01: 20"]).extra).toBe(1);
  expect(feedback(["K01"], ["K02"]).extra).toBe(1);
  expect(feedback(["K01: 2"], ["K02: 3", "K01: 20"], false).lines[0]?.got).toBe("K02: 3");
});
