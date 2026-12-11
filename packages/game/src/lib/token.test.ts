import type { Tile } from "@zeroemit/levels";
import { describe, expect, it } from "vitest";
import { shapeOf } from "./token.js";

const tiles = new Map<string, Tile>([["A01", { tile: "A01", zone: "A", terrain: "sand", pollutants: { oil: 42 } }]]);

describe("token shapes", () => {
  it("reads a group by its members, but a one-member list stays a list", () => {
    expect(shapeOf(["A", ["A01", "A03"]], tiles).segments.map((s) => s.text)).toEqual(["A", "A01·A03"]);
    expect(shapeOf(["B", ["B02"]], tiles).segments.map((s) => s.text)).toEqual(["B", "[B02]"]);
    expect(shapeOf(["A01", [{ path: "map/pairs/A01_after.json" }, { path: "map/pairs/A01_before.json" }]], tiles).segments[1]!.text).toBe("after·before");
  });

  it("draws a card as a card, on its own or in a tuple, tinted by the tile it names", () => {
    const meta = { map: [["id", "A01"], ["zone", "A"]] as [string, string][] };
    const alone = shapeOf(meta, tiles);
    expect(alone.kind).toBe("record");
    expect(alone.segments[0]).toMatchObject({ text: "A01", card: true, terrain: "sand" });
    const inTuple = shapeOf([meta, { path: "map/tiles/A01.json" }], tiles);
    expect(inTuple.segments[0]).toMatchObject({ text: "A01", card: true, terrain: "sand" });
    expect(inTuple.segments[1]).toMatchObject({ text: "A01", card: false });
    expect(inTuple.segments[1]!.tile?.tile).toBe("A01");
  });
});
