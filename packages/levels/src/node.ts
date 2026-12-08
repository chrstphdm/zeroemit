/**
 * Node-only helpers: read a level file, write a level's files to a directory.
 * Imported as `@zeroemit/levels/node`, never from the browser.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { levelFiles } from "./files.js";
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
