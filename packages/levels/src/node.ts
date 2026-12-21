/**
 * Node-only helpers: read a level file, write a level's files to a directory.
 * Imported as `@zeroemit/levels/node`, never from the browser.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { levelFiles } from "./files.js";
import { PACK_MANIFEST, packIssues, parsePack, type PackLevel, type PackManifest } from "./pack.js";
import { parseLevel, type LevelIssue, type ParseResult } from "./parse.js";

export async function loadLevelFile(file: string): Promise<ParseResult> {
  return parseLevel(await readFile(file, "utf8"));
}

/** Writes the level's files (see levelFiles) under `dir`, creating folders. */
export async function writeLevelFiles(
  level: Parameters<typeof levelFiles>[0],
  code: "starter" | "solution",
  dir: string,
): Promise<string[]> {
  const written: string[] = [];
  for (const [path, content] of levelFiles(level, code)) {
    const target = join(dir, ...path.split("/"));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
    written.push(path);
  }
  return written;
}

/** `file:line:column: message (at /json/pointer)`, the usual compiler format. */
export function formatIssue(file: string, issue: LevelIssue): string {
  const where = issue.line === undefined ? file : `${file}:${issue.line}:${issue.column ?? 1}`;
  const at = issue.path === "" ? "" : ` (at ${issue.path})`;
  return `${where}: ${issue.message}${at}`;
}

export interface LoadedPack {
  dir: string;
  /** Null when pack.yaml is missing or invalid. */
  pack: PackManifest | null;
  /** The valid levels, sorted by act, then order. */
  levels: PackLevel[];
  /** Problems, each with its file relative to `dir`. Empty for a valid pack. */
  issues: { file: string; issue: LevelIssue }[];
}

/** Reads a pack directory: pack.yaml and every other *.yaml file below it. */
export async function loadPack(dir: string): Promise<LoadedPack> {
  const issues: LoadedPack["issues"] = [];
  let pack: PackManifest | null = null;
  let manifest: string | null = null;
  try {
    manifest = await readFile(join(dir, PACK_MANIFEST), "utf8");
  } catch {
    issues.push({ file: PACK_MANIFEST, issue: { path: "", message: `missing ${PACK_MANIFEST}: not a level pack` } });
  }
  if (manifest !== null) {
    const parsed = parsePack(manifest);
    if (parsed.ok) pack = parsed.pack;
    else issues.push(...parsed.issues.map((issue) => ({ file: PACK_MANIFEST, issue })));
  }

  const levels: PackLevel[] = [];
  const entries = manifest === null ? [] : await readdir(dir, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((e) => e.isFile() && e.name.endsWith(".yaml"))
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join("/"))
    .filter((f) => f !== PACK_MANIFEST)
    .sort();
  for (const file of files) {
    const parsed = parseLevel(await readFile(join(dir, file), "utf8"));
    if (parsed.ok) levels.push({ file, level: parsed.level });
    else issues.push(...parsed.issues.map((issue) => ({ file, issue })));
  }
  issues.push(...packIssues(levels, pack));
  levels.sort((a, b) => a.level.act - b.level.act || a.level.order - b.level.order);
  return { dir, pack, levels, issues };
}
