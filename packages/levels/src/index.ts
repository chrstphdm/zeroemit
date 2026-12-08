/**
 * Zero Emit level format: types, JSON schema, YAML parsing and the files a
 * level provides. Browser-safe: Node helpers live in `@zeroemit/levels/node`.
 */
export { POLLUTANTS, TERRAINS, type Pollutant, type Terrain } from "./glossary.js";
export {
  Level,
  RESERVED_CHECKS,
  RESERVED_FIELDS,
  levelJsonSchema,
  type Check,
  type Code,
  type I18nText,
  type LevelMap,
  type Tile,
} from "./schema.js";
export { parseLevel, type LevelIssue, type ParseResult } from "./parse.js";
export { TILES_DIR, isSafeRelativePath, levelFiles, tileJson } from "./files.js";
