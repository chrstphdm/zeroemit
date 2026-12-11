import { describe, expect, it } from "vitest";
import { barSegments, cardPath, docPath, steppedRect } from "./pixel.js";

describe("steppedRect", () => {
  it("cuts each corner in stairs of 2 units", () => {
    expect(steppedRect(0, 0, 10, 8, [2])).toBe("M8 0L8 2L10 2L10 6L8 6L8 8L2 8L2 6L0 6L0 2L2 2L2 0Z");
  });
  it("draws only horizontal and vertical edges", () => {
    const pts = [...steppedRect(-20, -12, 40, 24, [7, 4, 2, 1]).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length]!;
      expect(x === nx || y === ny).toBe(true);
    });
  });
});

describe("docPath and cardPath", () => {
  it("fold the document in three stairs", () => {
    expect(docPath(0, 0, 20, 10)).toBe("M0 0L14 0L14 2L16 2L16 4L18 4L18 6L20 6L20 10L0 10Z");
  });
  it("cut the card in stairs on its left end", () => {
    expect(cardPath(0, 0, 30, 24)).toContain("L0 18L0 6L0 4L2 4");
  });
});

describe("barSegments", () => {
  it("lays loads end to end on whole units and stops at the end of the bar", () => {
    expect(
      barSegments(
        [
          ["oil", 30],
          ["metals", 25],
          ["forever", 60],
        ],
        40,
        80,
      ),
    ).toEqual([
      { key: "oil", x: 0, w: 15 },
      { key: "metals", x: 15, w: 13 },
      { key: "forever", x: 28, w: 12 },
    ]);
  });
});
