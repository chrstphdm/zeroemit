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

/**
 * The screens around one act (ADR 0031): `opening` before its first level,
 * `closing` after its last one is certified.
 */
export const ActScreens = Type.Object(
  {
    act: Type.Integer({ minimum: 1, maximum: 10 }),
    opening: I18nText,
    closing: I18nText,
  },
  { additionalProperties: false },
);
export type ActScreens = Type.Static<typeof ActScreens>;

/** Optional pages preceding the first act. Illustrations belong to the host. */
const ProloguePage = Type.Object({
  id: Type.String({ pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" }),
  title: I18nText,
  paragraphs: Type.Array(I18nText, { minItems: 1 }),
}, { additionalProperties: false });

export const PackManifest = Type.Object(
  {
    format: Type.Literal(1),
    id: Type.String({ pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" }),
    title: I18nText,
    description: Type.Optional(I18nText),
    prologue: Type.Optional(Type.Array(ProloguePage, { minItems: 1 })),
    acts: Type.Optional(Type.Array(ActScreens, { minItems: 1 })),
  },
  { additionalProperties: false },
);
export type PackManifest = Type.Static<typeof PackManifest>;

export type PackParseResult = { ok: true; pack: PackManifest } | { ok: false; issues: LevelIssue[] };

export function parsePack(text: string): PackParseResult {
  const result = parseYaml(text, PackManifest, {
    after: (pack, issue) => {
      const seen = new Set<number>();
      const pages = new Set<string>();
      const errors = (pack.prologue ?? []).flatMap((page, i) => {
        if (pages.has(page.id)) return [issue(["prologue", i, "id"], "duplicate prologue page")];
        pages.add(page.id);
        return [];
      });
      return errors.concat((pack.acts ?? []).flatMap((screens, i) => {
        if (seen.has(screens.act)) return [issue(["acts", i, "act"], `act ${screens.act} already has its screens`)];
        seen.add(screens.act);
        return [];
      }));
    },
  });
  return result.ok ? { ok: true, pack: result.value } : result;
}

export interface PackLevel {
  /** Path of the level file, relative to the pack directory, with `/`. */
  file: string;
  level: Level;
}

/**
 * Rules across the levels of a pack: unique ids, unique (act, order) and,
 * when the manifest is given, no act screens for an act without levels.
 */
export function packIssues(levels: readonly PackLevel[], pack?: PackManifest | null): { file: string; issue: LevelIssue }[] {
  const out: { file: string; issue: LevelIssue }[] = [];
  const acts = new Set(levels.map(({ level }) => level.act));
  (pack?.acts ?? []).forEach((screens, i) => {
    if (!acts.has(screens.act)) out.push({ file: PACK_MANIFEST, issue: { path: `/acts/${i}/act`, message: `act ${screens.act} has screens but no level` } });
  });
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
