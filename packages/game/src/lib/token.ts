/**
 * The shape of a token in the Flow band (docs/12-ecran-de-jeu.md, section 4):
 * a tile reading carries its tile (terrain tint, pollution bar); a CSV row is
 * a card ("fiche"); a tuple is segments hooked together; any other file is a
 * document; anything else a value pill. Widths are in SVG units.
 */
import type { Terrain, Tile } from "@zeroemit/levels";
import type { TraceData } from "@zeroemit/sim";
import { tileOf } from "./flow.js";

export const TOKEN_H = 24;
/** Width of one character of the token text (JetBrains Mono at 10.5px). */
const CHAR = 6.4;
const TERRAINS = new Set<string>(["sand", "clay", "rock", "marsh", "urban"]);

export interface Segment {
  text: string;
  w: number;
  /** The tile when the segment is a tile reading. */
  tile: Tile | null;
  /** Terrain tint, for a tile or a terrain name. */
  terrain: Terrain | null;
  /** A card (meta map): drawn with its punched hole. */
  card: boolean;
}

export interface TokenShape {
  kind: "tile" | "record" | "tuple" | "doc" | "value";
  w: number;
  segments: Segment[];
}

function short(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function textOf(data: TraceData): string {
  if (data === null) return "null";
  if (Array.isArray(data)) return `[${data.map(textOf).join(", ")}]`;
  if (typeof data === "object") return "path" in data ? (data.path.split("/").at(-1) ?? data.path) : `[${data.map.map(([k, v]) => `${String(k)}:${textOf(v)}`).join(", ")}]`;
  return String(data);
}

/** The part of a file name that tells files of a group apart: `A01_after.json` → `after`. */
function variant(path: string): string {
  const stem = (path.split("/").at(-1) ?? path).replace(/\.[^.]*$/, "");
  return stem.split(/[_.-]/).at(-1) || stem;
}

/** The terrain of the tile a card names by its first value, if it is one of the plot. */
function cardTerrain(data: { map: [string | number | boolean, TraceData][] }, tiles: ReadonlyMap<string, Tile>): Terrain | null {
  const first = data.map[0]?.[1];
  return typeof first === "string" ? (tiles.get(first)?.terrain ?? null) : null;
}

function segment(data: TraceData, tiles: ReadonlyMap<string, Tile>, max: number): Segment {
  const id = tileOf(data);
  const tile = id === null ? null : (tiles.get(id) ?? null);
  if (id !== null) return { text: id, w: Math.max(40, id.length * CHAR + 14), tile, terrain: tile?.terrain ?? null, card: false };
  // A group, as fromFilePairs or groupTuple makes: its members in order, a file by what tells it apart (after·before, A01·A03).
  if (Array.isArray(data) && data.length > 1 && data.every((d) => d === null || typeof d !== "object" || "path" in d)) {
    const files = data.every((d) => d !== null && typeof d === "object");
    const text = short(data.map((d) => (files ? variant((d as { path: string }).path) : textOf(d))).join("·"), 14);
    return { text, w: text.length * CHAR + 12, tile: null, terrain: null, card: false };
  }
  // A card (meta map): its first value, tinted when it names a tile of the plot.
  if (data !== null && typeof data === "object" && !Array.isArray(data) && "map" in data && data.map.length > 0) {
    const text = short(textOf(data.map[0]![1]), 6);
    return { text, w: Math.max(40, text.length * CHAR + 22), tile: null, terrain: cardTerrain(data, tiles), card: true };
  }
  const text = short(textOf(data), max);
  const terrain = typeof data === "string" && TERRAINS.has(data) ? (data as Terrain) : null;
  return { text, w: text.length * CHAR + 12, tile: null, terrain, card: false };
}

export function shapeOf(data: TraceData, tiles: ReadonlyMap<string, Tile>): TokenShape {
  if (tileOf(data) !== null) {
    const s = segment(data, tiles, 8);
    return { kind: "tile", w: s.w + 6, segments: [s] };
  }
  if (Array.isArray(data) && data.length > 0) {
    const parts = data.slice(0, 3).map((d) => segment(d, tiles, 5));
    if (data.length > 3) parts.push({ text: "…", w: 16, tile: null, terrain: null, card: false });
    return { kind: "tuple", w: parts.reduce((a, s) => a + s.w, 0) + 3 * (parts.length - 1), segments: parts };
  }
  if (data !== null && typeof data === "object" && !Array.isArray(data) && "map" in data) {
    const first = data.map[0];
    const text = short(first === undefined ? "[:]" : textOf(first[1]), 6);
    return { kind: "record", w: text.length * CHAR + 24, segments: [{ text, w: text.length * CHAR + 24, tile: null, terrain: cardTerrain(data, tiles), card: true }] };
  }
  if (data !== null && typeof data === "object" && "path" in data) {
    const text = short(textOf(data), 12);
    return { kind: "doc", w: text.length * CHAR + 20, segments: [{ text, w: text.length * CHAR + 20, tile: null, terrain: null, card: false }] };
  }
  const s = segment(data, tiles, 8);
  return { kind: "value", w: s.w + 4, segments: [{ ...s, w: s.w + 4 }] };
}
