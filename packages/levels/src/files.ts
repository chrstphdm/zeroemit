/**
 * The files a level puts in the player's launch directory. No Node or DOM
 * APIs: the simulator uses this map as its virtual file system, and the CLI
 * and the conformance harness write it to disk (see node.ts).
 */
import type { Code, Launch, Level, Tile } from "./schema.js";

/** Shared by campaign levels, launch cases and task cases (ADR 0028). */
export function launchArgs(launch?: Launch): string[] {
  return [
    ...(launch?.profile === undefined ? [] : ["-profile", launch.profile.join(",")]),
    ...Object.entries(launch?.params ?? {}).flatMap(([name, value]) => [`--${name}`, String(value)]),
  ];
}

export const TILES_DIR = "map/tiles";

/** Relative POSIX path that stays inside the launch directory. */
export function isSafeRelativePath(path: string): boolean {
  if (path === "" || path.startsWith("/") || path.includes("\\")) return false;
  return path.split("/").every((part) => part !== "" && part !== "." && part !== "..");
}

/**
 * One tile reading, as written to map/tiles/<tile>.json: fixed key order,
 * two-space indentation, final newline. Stations and players read this file,
 * so its exact bytes are part of the format.
 */
export function tileJson(tile: Tile): string {
  const { tile: id, zone, terrain, pollutants } = tile;
  return `${JSON.stringify({ tile: id, zone, terrain, pollutants }, null, 2)}\n`;
}

/**
 * Every file of the level, keyed by relative path, with `code` set to the
 * starter or the solution: map/tiles/*.json, `files`, nextflow.config, the
 * nf-test files of `tests`, and main.nf (or each file of a multi-file
 * starter or solution).
 */
export function levelFiles(level: Level, code: "starter" | "solution"): Map<string, string> {
  const out = new Map<string, string>();
  for (const tile of level.map.tiles) out.set(`${TILES_DIR}/${tile.tile}.json`, tileJson(tile));
  for (const [path, content] of Object.entries(level.files ?? {})) out.set(path, content);
  if (level.config !== undefined) out.set("nextflow.config", level.config);
  for (const [path, content] of Object.entries(level.tests ?? {})) out.set(path, content);
  for (const [path, content] of codeFiles(level[code])) out.set(path, content);
  return out;
}

function codeFiles(code: Code): [string, string][] {
  return typeof code === "string" ? [["main.nf", code]] : Object.entries(code);
}
