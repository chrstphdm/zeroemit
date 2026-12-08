/**
 * Level packs, format version 1 (ADR 0012, docs/07-format-niveau.md): a
 * directory with a `pack.yaml` manifest and level YAML files below it. The
 * game's own levels (levels/) are a pack; `zeroemit --pack <dir>` loads others.
 * No Node or DOM APIs: reading the directory is in node.ts.
 */
import Type from "typebox";
import { parseYaml, type LevelIssue } from "./parse.js";
import { I18nText, type Level } from "./schema.js";

export const PACK_MANIFEST = "pack.yaml";

export const PackManifest = Type.Object(
  {
    format: Type.Literal(1),
    id: Type.String({ pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" }),
    title: I18nText,
    description: Type.Optional(I18nText),
  },
  { additionalProperties: false },
);
export type PackManifest = Type.Static<typeof PackManifest>;

export type PackParseResult = { ok: true; pack: PackManifest } | { ok: false; issues: LevelIssue[] };

export function parsePack(text: string): PackParseResult {
  const result = parseYaml(text, PackManifest);
  return result.ok ? { ok: true, pack: result.value } : result;
}

export interface PackLevel {
  /** Path of the level file, relative to the pack directory, with `/`. */
  file: string;
  level: Level;
}

/** Rules across the levels of a pack: unique ids, unique (act, order). */
export function packIssues(levels: readonly PackLevel[]): { file: string; issue: LevelIssue }[] {
  const out: { file: string; issue: LevelIssue }[] = [];
  const ids = new Map<string, string>();
  const places = new Map<string, string>();
  for (const { file, level } of levels) {
    const sameId = ids.get(level.id);
    if (sameId !== undefined) out.push({ file, issue: { path: "/id", message: `duplicate level id '${level.id}' (also in ${sameId})` } });
    else ids.set(level.id, file);
    const place = `${level.act}.${level.order}`;
    const samePlace = places.get(place);
    if (samePlace !== undefined) out.push({ file, issue: { path: "/order", message: `act ${level.act} already has a level at order ${level.order} (${samePlace})` } });
    else places.set(place, file);
  }
  return out;
}
