/**
 * Parses and validates a level from YAML text. No Node or DOM APIs: runs in
 * the browser, the CLI and the tests.
 */
import type Type from "typebox";
import { Settings } from "typebox/system";
import Value from "typebox/value";
import { LineCounter, isMap, isSeq, parseDocument, type Document, type Node } from "yaml";
import { RESERVED_CHECKS, RESERVED_FIELDS, Level } from "./schema.js";
import { isSafeRelativePath, TILES_DIR } from "./files.js";

/** A problem in a level file. `path` is a JSON pointer into the level. */
export interface LevelIssue {
  message: string;
  path: string;
  line?: number;
  column?: number;
}

export type ParseResult =
  | { ok: true; level: Level }
  | { ok: false; issues: LevelIssue[] };

export type Segment = string | number;

export function parseLevel(text: string): ParseResult {
  const result = parseYaml(text, Level, {
    before: (value, issue) => reservedIssues(value, issue),
    schemaMessages: {
      "/infrastructure/memory": "use a positive whole number of KB, MB, GB or TB, for example '8 GB'",
    },
    after: (value, issue) => semanticIssues(value, issue),
  });
  return result.ok ? { ok: true, level: result.value } : result;
}

export type Issuer = (path: Segment[], message: string) => LevelIssue;

/**
 * Parses YAML text and validates it against a TypeBox schema. Issues carry
 * the line, column and JSON pointer of the offending node. `before` runs
 * before the schema (on any value), `after` once the schema passes.
 */
export function parseYaml<S extends Type.TSchema>(
  text: string,
  schema: S,
  hooks: {
    before?: (value: unknown, issue: Issuer) => LevelIssue[];
    /** Replace a generic schema error at a JSON pointer without hiding other errors. */
    schemaMessages?: Readonly<Record<string, string>>;
    after?: (value: Type.Static<S>, issue: Issuer) => LevelIssue[];
  } = {},
): { ok: true; value: Type.Static<S> } | { ok: false; issues: LevelIssue[] } {
  const lineCounter = new LineCounter();
  const doc = parseDocument(text, { lineCounter, uniqueKeys: true, prettyErrors: false });

  const yamlIssues = [...doc.errors, ...doc.warnings].map((e): LevelIssue => {
    const pos = lineCounter.linePos(e.pos[0]);
    return { message: e.message.split("\n")[0] ?? e.message, path: "", line: pos.line, column: pos.col };
  });
  if (yamlIssues.length > 0) return { ok: false, issues: yamlIssues };

  const value: unknown = doc.toJS();
  const issue: Issuer = (path, message) => ({ ...locateIn(doc, lineCounter, path), message });

  const issues: LevelIssue[] = [...(hooks.before?.(value, issue) ?? [])];
  if (issues.length === 0) {
    for (const e of simplifyErrors(allErrors(schema, value))) {
      const path = fromPointer(e.instancePath);
      const message = hooks.schemaMessages?.[e.instancePath] ?? e.message;
      issues.push(issue(e.extraKey === undefined ? path : [...path, e.extraKey], message));
    }
  }
  if (issues.length === 0) issues.push(...(hooks.after?.(value as Type.Static<S>, issue) ?? []));

  return issues.length === 0 ? { ok: true, value: value as Type.Static<S> } : { ok: false, issues };
}

/**
 * TypeBox buffers at most `maxErrors` errors (8 by default), which cuts union
 * diagnostics short. Raise it for this call only: the setting is global.
 */
function allErrors(schema: Type.TSchema, value: unknown) {
  const previous = Settings.Get().maxErrors;
  Settings.Set({ maxErrors: 1000 });
  try {
    return Value.Errors(schema, value);
  } finally {
    Settings.Set({ maxErrors: previous });
  }
}

/** Reserved fields get a clear message instead of "additional property". */
function reservedIssues(value: unknown, issue: Issuer): LevelIssue[] {
  const out: LevelIssue[] = [];
  if (!isRecord(value)) return out;
  for (const key of RESERVED_FIELDS) {
    if (key in value) out.push(issue([key], `field '${key}' is reserved: its format is not specified yet (docs/07-format-niveau.md)`));
  }
  const infrastructure = value["infrastructure"];
  if (isRecord(infrastructure) && typeof infrastructure["model"] === "string" && !["local", "slurm"].includes(infrastructure["model"])) {
    out.push(issue(["infrastructure", "model"], `infrastructure model '${infrastructure["model"]}' is reserved: only 'local' and 'slurm' are specified (ADR 0028)`));
  }
  if (isRecord(value["map"]) && "generator" in value["map"]) {
    out.push(issue(["map", "generator"], "field 'map.generator' is reserved: its format is not specified yet (docs/07-format-niveau.md)"));
  }
  const checks = value["checks"];
  if (Array.isArray(checks)) {
    checks.forEach((check, i) => {
      if (!isRecord(check)) return;
      for (const key of RESERVED_CHECKS) {
        if (key in check) out.push(issue(["checks", i, key], `check '${key}' is reserved: its format is not specified yet (docs/07-format-niveau.md)`));
      }
    });
  }
  return out;
}

const BYTES_PER_UNIT: Readonly<Record<string, number>> = { KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 };

/** Rules a JSON schema cannot express. */
function semanticIssues(level: Level, issue: Issuer): LevelIssue[] {
  const out: LevelIssue[] = [];

  const seen = new Map<string, number>();
  level.map.tiles.forEach((t, i) => {
    const first = seen.get(t.tile);
    if (first !== undefined) out.push(issue(["map", "tiles", i, "tile"], `duplicate tile '${t.tile}' (first at map.tiles[${first}])`));
    else seen.set(t.tile, i);
    if (t.zone !== t.tile[0]) out.push(issue(["map", "tiles", i, "zone"], `zone '${t.zone}' does not match tile '${t.tile}' (expected '${t.tile[0]}')`));
  });

  const variants = [level.starter, level.solution];
  const hasConfig = level.config !== undefined ||
    variants.every(code => typeof code !== "string" && Object.hasOwn(code, "nextflow.config"));
  const generated = new Set<string>();
  if (level.config !== undefined) generated.add("nextflow.config");
  for (const key of ["starter", "solution"] as const) {
    const code = level[key];
    if (typeof code === "string") {
      generated.add("main.nf");
      continue;
    }
    if (level.mode === "browser" && level.config !== undefined && Object.hasOwn(code, "nextflow.config")) {
      out.push(issue([key, "nextflow.config"], "use either a shared 'config' or a nextflow.config file in each code variant"));
    }
    for (const path of Object.keys(code)) {
      if (!isSafeRelativePath(path)) out.push(issue([key, path], `'${path}' must be a relative path inside the level, without '..'`));
      generated.add(path);
    }
  }

  if (level.mode === "local" && level.tests === undefined) {
    out.push(issue(["tests"], "a local level needs nf-test files in 'tests' (docs/07-format-niveau.md)"));
  }
  if (level.mode === "browser" && level.tests !== undefined) {
    out.push(issue(["tests"], "'tests' is for local levels only: a browser level is checked by its 'checks'"));
  }
  level.checks.forEach((check, i) => {
    if ("practice" in check) {
      const path = ["checks", i, "practice"];
      if (level.mode !== "browser") out.push(issue(path, "'practice' is for browser levels only"));
      if (check.practice.id !== level.id) out.push(issue([...path, "id"], "practice must match the lesson"));
      if (level.checks.findIndex(c => "practice" in c) !== i) out.push(issue(path, "duplicate practice check"));
      if (!level.checks.some(c => "stdout" in c || "view" in c)) out.push(issue(path, "practice requires observable output"));
    }
    if ("launch_view" in check) {
      if (level.mode !== "browser") out.push(issue(["checks", i, "launch_view"], "'launch_view' is for browser levels only"));
      const extra = check.launch_view.extra_tile;
      if (extra) {
        const path = ["checks", i, "launch_view", "extra_tile"];
        if (extra.zone !== extra.tile[0]) out.push(issue([...path, "zone"], "zone does not match the extra tile"));
        if (seen.has(extra.tile) || generated.has(`${TILES_DIR}/${extra.tile}.json`)) {
          out.push(issue([...path, "tile"], "the extra tile must be new"));
        }
      }
      if (check.launch_view.launch?.profile !== undefined && !hasConfig) {
        out.push(issue(["checks", i, "launch_view", "launch", "profile"], "'launch.profile' needs a 'config' or a nextflow.config file in both starter and solution"));
      }
    }
    if ("task_outputs" in check && check.task_outputs.metadata !== undefined && check.task_outputs.metadata.length !== check.task_outputs.contents.length) {
      out.push(issue(["checks", i, "task_outputs", "metadata"], "metadata must have one map per expected file content"));
    }
    if ("task_link" in check && level.mode !== "browser") out.push(issue(["checks",i,"task_link"],"task_link is for browser levels only"));
    if ("treatment_budget" in check && (level.mode !== "browser" || level.kind !== "optimize")) out.push(issue(["checks",i,"treatment_budget"],"treatment_budget requires a browser optimize level"));
    if ("shared_resource" in check && level.mode !== "browser") out.push(issue(["checks",i,"shared_resource"],"shared_resource is for browser levels only"));
    if ("task_resources" in check && level.mode !== "browser") out.push(issue(["checks",i,"task_resources"],"task_resources is for browser levels only"));
    if ("queue_window" in check && (level.mode !== "browser" || level.infrastructure?.model !== "slurm" || !level.launch?.profile?.length)) {
      out.push(issue(["checks", i, "queue_window"], "queue_window requires a selected profile and a simulated SLURM queue"));
    }
    if ("task_retry" in check) {
      const rule = check.task_retry;
      const minimum = level.infrastructure?.minimumTaskMemory;
      const bytes = minimum ? Number.parseInt(minimum, 10) * BYTES_PER_UNIT[minimum.slice(-2)]! : 0;
      if (level.infrastructure?.model !== "slurm" || rule.initial_memory_bytes >= bytes ||
          rule.final_memory_bytes < bytes || rule.final_memory_bytes >
            Number.parseInt(level.infrastructure.memory, 10) * BYTES_PER_UNIT[level.infrastructure.memory.slice(-2)]!) {
        out.push(issue(["checks", i, "task_retry"], "the first request must fall short and the second must fit the simulated queue"));
      }
    }
    if ("task_request" in check && (level.mode !== "browser" || level.infrastructure?.model !== "slurm")) {
      out.push(issue(["checks", i, "task_request"], "task_request requires a simulated SLURM queue"));
    }
    if ("task_concurrency" in check && level.mode !== "browser") out.push(issue(["checks", i, "task_concurrency"], "task_concurrency is for browser levels only"));
    if ("task_outputs" in check && level.mode !== "browser") {
      out.push(issue(["checks", i, "task_outputs"], "'task_outputs' is for browser levels only"));
    }
    if (!("catches_fault" in check)) return;
    if (level.mode === "browser") {
      out.push(issue(["checks", i, "catches_fault"], "'catches_fault' is for local levels only: it reruns the nf-test tests with a faulty station"));
    } else if (level.environment?.station === "container") {
      out.push(issue(["checks", i, "catches_fault"], "'catches_fault' needs the stations of bin/: fault injection is restricted to local commands (ADR 0014)"));
    }
  });
  if (level.infrastructure !== undefined) {
    if (level.mode !== "browser") {
      out.push(issue(["infrastructure"], "'infrastructure' is for browser levels only: a local level runs on the player's own machine"));
    }
    // The schema guarantees a positive integer and unit. The simulator stores bytes as safe integers.
    const { memory, minimumTaskMemory, model } = level.infrastructure;
    if (minimumTaskMemory !== undefined && (model !== "slurm" ||
        Number.parseInt(minimumTaskMemory, 10) * BYTES_PER_UNIT[minimumTaskMemory.slice(-2)]! >
        Number.parseInt(memory, 10) * BYTES_PER_UNIT[memory.slice(-2)]!)) {
      out.push(issue(["infrastructure", "minimumTaskMemory"], "the minimum must fit the simulated SLURM queue"));
    }
    const unit = memory.slice(-2);
    const max = Math.floor(Number.MAX_SAFE_INTEGER / BYTES_PER_UNIT[unit]!);
    if (Number.parseInt(memory, 10) > max) {
      out.push(issue(["infrastructure", "memory"], `this capacity exceeds the simulator's safe integer range in bytes. Use at most ${max} ${unit}.`));
    }
  }
  if (level.launch !== undefined) {
    if (level.mode !== "browser") out.push(issue(["launch"], "'launch' is for browser levels only: a local level passes its options to nf-test (ADR 0028)"));
    if (level.mode === "browser" && level.launch.profile !== undefined && !hasConfig) {
      out.push(issue(["launch", "profile"], "'launch.profile' needs a 'config' or a nextflow.config file in both starter and solution"));
    }
  }
  if (level.mode === "browser" && level.environment !== undefined) {
    out.push(issue(["environment"], "'environment' is for local levels only: the browser simulates the stations"));
  }
  for (const path of Object.keys(level.tests ?? {})) {
    if (!isSafeRelativePath(path)) {
      out.push(issue(["tests", path], `'${path}' must be a relative path inside the level, without '..'`));
    } else if (path === TILES_DIR || path.startsWith(`${TILES_DIR}/`) || generated.has(path) || path in (level.files ?? {})) {
      out.push(issue(["tests", path], `'${path}' is already a file of the level: give it only once`));
    }
  }

  for (const path of Object.keys(level.files ?? {})) {
    if (!isSafeRelativePath(path)) {
      out.push(issue(["files", path], `'${path}' must be a relative path inside the level, without '..'`));
    } else if (path === TILES_DIR || path.startsWith(`${TILES_DIR}/`)) {
      out.push(issue(["files", path], `'${path}' is generated from map.tiles: do not list it in files`));
    } else if (generated.has(path)) {
      out.push(issue(["files", path], `'${path}' is generated from starter, solution or config: do not list it in files`));
    }
  }
  return out;
}

interface SimpleError {
  instancePath: string;
  message: string;
  extraKey?: string;
}

interface RawError {
  keyword: string;
  schemaPath: string;
  instancePath: string;
  params: object;
  message: string;
}

/**
 * TypeBox reports every failing branch of a union. Keep, for each union, the
 * errors of the one branch whose shape matches (for example the `view` check
 * when the object has a `view` key), or a single summary when none does.
 */
export function simplifyErrors(errors: readonly RawError[]): SimpleError[] {
  let pending = errors.filter((e) => e.keyword !== "boolean");
  const unions = pending
    .filter((e) => e.keyword === "anyOf")
    .sort((a, b) => a.schemaPath.length - b.schemaPath.length);

  for (const union of unions) {
    if (!pending.includes(union)) continue;
    const prefix = union.schemaPath === "#" ? "#/anyOf/" : `${union.schemaPath}/anyOf/`;
    const branches = new Map<string, RawError[]>();
    for (const e of pending) {
      if (!e.schemaPath.startsWith(prefix)) continue;
      const index = e.schemaPath.slice(prefix.length).split("/")[0] ?? "";
      branches.set(index, [...(branches.get(index) ?? []), e]);
    }
    const shapeMismatch = (e: RawError) =>
      e.instancePath === union.instancePath && ["type", "required", "additionalProperties"].includes(e.keyword);
    const matching = [...branches.values()].filter((errs) => !errs.some(shapeMismatch));
    const keep = matching.length === 1 ? new Set(matching[0]) : new Set<RawError>();
    pending = pending.filter((e) => {
      if (e === union) return matching.length !== 1;
      return !e.schemaPath.startsWith(prefix) || keep.has(e);
    });
  }

  return pending.map((e): SimpleError => {
    const params = e.params as Record<string, unknown>;
    if (e.keyword === "additionalProperties") {
      const keys = (params["additionalProperties"] as string[] | undefined) ?? [];
      return { instancePath: e.instancePath, message: `unknown field '${keys.join("', '")}'`, ...(keys[0] === undefined ? {} : { extraKey: keys[0] }) };
    }
    if (e.keyword === "required") {
      const keys = (params["requiredProperties"] as string[] | undefined) ?? [];
      return { instancePath: e.instancePath, message: keys.length > 0 ? `missing field '${keys.join("', '")}'` : e.message };
    }
    if (e.keyword === "enum") {
      const allowed = (params["allowedValues"] as unknown[] | undefined) ?? [];
      return { instancePath: e.instancePath, message: `must be one of: ${allowed.join(", ")}` };
    }
    if (e.keyword === "anyOf") {
      return { instancePath: e.instancePath, message: "does not match any allowed form (see docs/07-format-niveau.md)" };
    }
    return { instancePath: e.instancePath, message: e.message };
  });
}

function fromPointer(pointer: string): Segment[] {
  if (pointer === "") return [];
  return pointer
    .slice(1)
    .split("/")
    .map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~"))
    .map((s) => (/^(0|[1-9][0-9]*)$/.test(s) ? Number(s) : s));
}

function toPointer(path: Segment[]): string {
  return path.map((s) => `/${String(s).replace(/~/g, "~0").replace(/\//g, "~1")}`).join("");
}

/** Position of the deepest YAML node on the path (a key when it is the last segment). */
function locateIn(doc: Document, lineCounter: LineCounter, path: Segment[]): LevelIssue {
  let node: unknown = doc.contents;
  let found: Node | null = isNode(node) ? node : null;
  for (const [i, segment] of path.entries()) {
    if (isMap(node)) {
      const pair = node.items.find((p) => isNode(p.key) && "value" in p.key && String(p.key.value) === String(segment));
      if (pair === undefined) break;
      const target = i === path.length - 1 ? pair.key : pair.value;
      if (isNode(target)) found = target;
      else if (isNode(pair.key)) found = pair.key;
      node = pair.value;
    } else if (isSeq(node) && typeof segment === "number") {
      const item = node.items[segment];
      if (!isNode(item)) break;
      found = item;
      node = item;
    } else {
      break;
    }
  }
  const out: LevelIssue = { message: "", path: toPointer(path) };
  const offset = found?.range?.[0];
  if (offset !== undefined) {
    const pos = lineCounter.linePos(offset);
    out.line = pos.line;
    out.column = pos.col;
  }
  return out;
}

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && "range" in value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
