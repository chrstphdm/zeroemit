/**
 * Level format, version 1 (frozen at milestone 0, see docs/07-format-niveau.md
 * and ADR 0009). The JSON schema in schemas/level.schema.json is generated
 * from these definitions: edit them here, then run `pnpm schema:write`.
 */
import Type from "typebox";
import { STATIONS, TERRAINS } from "./glossary.js";

const closed = { additionalProperties: false } as const;

const Text = Type.String({ minLength: 1 });

export const I18nText = Type.Object({ fr: Text, en: Text }, closed);

// Integers: stations compute with integer arithmetic (ADR 0011).
const Concentration = Type.Integer({ minimum: 0 });

/** Tile ids are one zone letter and two digits: A01, B07. */
export const Tile = Type.Object(
  {
    tile: Type.String({ pattern: "^[A-Z][0-9]{2}$" }),
    zone: Type.String({ pattern: "^[A-Z]$" }),
    terrain: Type.Enum(TERRAINS),
    // Keys must match POLLUTANTS in glossary.ts (checked by a test).
    pollutants: Type.Object(
      {
        oil: Type.Optional(Concentration),
        metals: Type.Optional(Concentration),
        plastics: Type.Optional(Concentration),
        solvents: Type.Optional(Concentration),
        forever: Type.Optional(Concentration),
      },
      { ...closed, minProperties: 1 },
    ),
  },
  closed,
);

export const LevelMap = Type.Object(
  {
    threshold: Type.Number({ exclusiveMinimum: 0 }),
    tiles: Type.Array(Tile, { minItems: 1 }),
  },
  closed,
);

/** Nextflow code: one script (main.nf) or a map of relative path to content. */
export const Code = Type.Union([
  Type.String({ minLength: 1 }),
  Type.Record(Type.String(), Type.String(), { minProperties: 1 }),
]);

export const ViewCheck = Type.Object(
  {
    view: Type.Object(
      {
        lines: Type.Array(Type.String(), { minItems: 1 }),
        unordered: Type.Optional(Type.Boolean()),
      },
      closed,
    ),
  },
  closed,
);

/** Every line of the standard output (`println` and `view`), for levels without channels (act 1). */
export const StdoutCheck = Type.Object(
  {
    stdout: Type.Object(
      {
        lines: Type.Array(Type.String(), { minItems: 1 }),
        unordered: Type.Optional(Type.Boolean()),
      },
      closed,
    ),
  },
  closed,
);

const Identifier = Type.String({ pattern: "^[A-Za-z_][A-Za-z0-9_]*$" });

const LevelId = Type.String({ pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" });

/** A browser lesson's additional evidence, with the criterion shown to the learner. */
export const PracticeCheck = Type.Object({
  practice: Type.Object({ id: LevelId, fr: Text, en: Text }, closed),
}, closed);

export const UsesOperatorCheck = Type.Object({ uses_operator: Identifier }, closed);
export const NotUsesCheck = Type.Object({ not_uses: Identifier }, closed);
export const ExitCheck = Type.Object(
  { exit: Type.Enum(["success", "error"]) },
  closed,
);

/** Local levels only (ADR 0014): the nf-test tests fail when this station is out of order. */
export const CatchesFaultCheck = Type.Object({ catches_fault: Type.Enum([...STATIONS]) }, closed);

/** Browser task results, compared byte-for-byte as an unordered multiset. */
export const TaskOutputsCheck = Type.Object({
  task_outputs: Type.Object({
    name: Type.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_.-]*$" }),
    contents: Type.Array(Type.String(), { minItems: 1 }),
    metadata: Type.Optional(Type.Array(Type.Record(Type.String(), Type.String()), { minItems: 1 })),
    emit: Type.Optional(Type.String({pattern:"^[A-Za-z_][A-Za-z0-9_]*$"})),
  }, closed),
}, closed);
export const QueueWindowCheck = Type.Object({
  queue_window: Type.Object({
    max_in_flight: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    completed: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    deadline_ms: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    max_cpu_ms: Type.Optional(Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER })),
  }, closed),
}, closed);
export const TaskRetryCheck = Type.Object({
  task_retry: Type.Object({
    process: Identifier,
    attempts: Type.Literal(2),
    initial_memory_bytes: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    final_memory_bytes: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
  }, closed),
}, closed);
export const TaskRequestCheck = Type.Object({
  task_request: Type.Object({
    process: Identifier,
    cpus: Type.Integer({ minimum: 1, maximum: 1024 }),
    memory_bytes: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    time_ms: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    queue: Type.String({ minLength: 1 }),
  }, closed),
}, closed);
export const TaskConcurrencyCheck = Type.Object({
  task_concurrency: Type.Object({
    process: Type.String({minLength:1}),
    max_forks: Type.Integer({minimum:1}),
    completed: Type.Integer({minimum:1}),
  }, closed),
}, closed);
export const TaskResourcesCheck = Type.Object({
  task_resources: Type.Object({producer:Type.String({minLength:1}),process:Type.String({minLength:1}),count:Type.Integer({minimum:1})},closed),
},closed);
export const SharedResourceCheck = Type.Object({
  shared_resource: Type.Object({producer:Type.String({minLength:1}),process:Type.String({minLength:1}),count:Type.Integer({minimum:1}),threshold:Type.Integer({minimum:0})},closed),
},closed);
export const TreatmentBudgetCheck = Type.Object({
  treatment_budget: Type.Object({max_cost:Type.Integer({minimum:1}),max_remaining:Type.Integer({minimum:0}),zero_emit:Type.Optional(Type.Literal(true))},closed),
},closed);

export const TaskLinkCheck = Type.Object(
  {
    task_link: Type.Object(
      {
        from: Identifier,
        output: Type.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_.-]*$" }),
        to: Identifier,
        count: Type.Integer({ minimum: 1 }),
      },
      closed,
    ),
  },
  closed,
);
/** `-profile a,b` and `--name value`: profile names and parameter values of the launch. */
export const Launch = Type.Object(
  {
    profile: Type.Optional(Type.Array(Type.String({ pattern: "^[A-Za-z_][A-Za-z0-9_]*$" }), { minItems: 1, uniqueItems: true })),
    params: Type.Optional(
      Type.Record(Type.String({ pattern: "^[A-Za-z_][A-Za-z0-9_]*$" }), Type.Union([Type.String(), Type.Number(), Type.Boolean()]), { minProperties: 1, additionalProperties: false }),
    ),
  },
  { ...closed, minProperties: 1 },
);

/** Browser-only. Omitting launch uses no command-line options. */
export const LaunchViewCheck = Type.Object({
  launch_view: Type.Object({
    launch: Type.Optional(Launch),
    extra_tile: Type.Optional(Tile),
    lines: Type.Array(Type.String(), { minItems: 1 }),
    unordered: Type.Optional(Type.Boolean()),
  }, closed),
}, closed);

export const Check = Type.Union([ViewCheck, PracticeCheck, LaunchViewCheck, StdoutCheck, UsesOperatorCheck, NotUsesCheck, ExitCheck, CatchesFaultCheck, TaskOutputsCheck, QueueWindowCheck, TaskRetryCheck, TaskRequestCheck, TaskConcurrencyCheck, TaskResourcesCheck, SharedResourceCheck, TreatmentBudgetCheck, TaskLinkCheck]);

/** Aggregate resources of the workstation or simulated queue (ADR 0028/0029). */
export const Infrastructure = Type.Object(
  {
    model: Type.Enum(["local", "slurm"] as const),
    cpus: Type.Integer({ minimum: 1, maximum: 1024 }),
    minimumTaskMemory: Type.Optional(Type.String({ pattern: "^[1-9][0-9]* ?(KB|MB|GB|TB)$" })),
    memory: Type.String({ pattern: "^[1-9][0-9]* ?(KB|MB|GB|TB)$" }),
  },
  closed,
);

export const Level = Type.Object(
  {
    id: LevelId,
    act: Type.Integer({ minimum: 1, maximum: 10 }),
    order: Type.Integer({ minimum: 1 }),
    kind: Type.Enum(["learn", "fix", "optimize"]),
    mode: Type.Enum(["browser", "local"]),
    title: I18nText,
    story: I18nText,
    goal: I18nText,
    // Shown once the level is certified (ADR 0031): what changed on the map, and what the output hints next.
    debrief: Type.Optional(I18nText),
    concepts: Type.Array(Type.String({ pattern: "^[A-Za-z][A-Za-z0-9-]*$" }), { minItems: 1 }),
    nextflow: Type.Optional(Type.String({ pattern: "^[0-9]{2}\\.[0-9]{2}\\.[0-9]+$" })),
    map: LevelMap,
    files: Type.Optional(Type.Record(Type.String(), Type.String())),
    starter: Code,
    config: Type.Optional(Type.String()),
    // Browser levels only (ADR 0028): what the command line would give, fixed by the level, never by the player.
    launch: Type.Optional(Launch),
    // Browser levels only (ADR 0028): the simulated world; without it, tasks have no resource limit.
    infrastructure: Type.Optional(Infrastructure),
    checks: Type.Array(Check, { minItems: 1 }),
    hints: Type.Array(I18nText, { minItems: 3, maxItems: 3 }),
    solution: Code,
    // Local levels only: nf-test files (and their config), relative path -> content.
    tests: Type.Optional(Type.Record(Type.String(), Type.String(), { minProperties: 1 })),
    // Local levels only (ADR 0013): where the tasks find the station command.
    environment: Type.Optional(Type.Object({ station: Type.Optional(Type.Enum(["bin", "container"])) }, closed)),
    docs: Type.Array(Type.String({ pattern: "^https://" }), { minItems: 1 }),
  },
  {
    ...closed,
    $id: "https://github.com/chrstphdm/zeroemit/schemas/level.schema.json",
    title: "Zero Emit level",
    description: "One level of Zero Emit, format version 1. See docs/07-format-niveau.md.",
  },
);

export type I18nText = Type.Static<typeof I18nText>;
export type Tile = Type.Static<typeof Tile>;
export type LevelMap = Type.Static<typeof LevelMap>;
export type Code = Type.Static<typeof Code>;
export type Check = Type.Static<typeof Check>;
export type Level = Type.Static<typeof Level>;
export type Launch = Type.Static<typeof Launch>;
export type Infrastructure = Type.Static<typeof Infrastructure>;

/**
 * Fields described in docs/07-format-niveau.md whose shape is not specified
 * yet. They are refused until a level needs them and the format grows.
 */
export const RESERVED_FIELDS = [
  "variants",
  "leaderboard",
  "stations",
  "scores",
] as const;

/** Check types described in the docs but not specified yet. */
export const RESERVED_CHECKS = ["published", "map", "score", "tasks", "budget"] as const;

/** The JSON schema document written to schemas/level.schema.json. */
export function levelJsonSchema(): Record<string, unknown> {
  return { $schema: "https://json-schema.org/draft/2020-12/schema", ...Level };
}
