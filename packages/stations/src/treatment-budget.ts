import { STATIONS } from "./table.js";
import { isStationId, parseReading, readingJson, treat } from "./treat.js";
import { assessRecovery } from "./zero-emit.js";
import { runAgent } from "./agents.js";

/** Per-boom game costs used in 4.8 and 5.5 (ADR 0026). */
export const BOOM_PREPARATION_COST = 1,
  BOOM_APPLICATION_COST = 2;
export interface TreatmentBudgetSpec {
  readonly max_cost: number;
  readonly max_remaining: number;
  readonly zero_emit?: true;
}
export interface BudgetTask {
  readonly process: string;
  readonly directory: string;
  readonly input: string;
  readonly inputPaths?: readonly string[];
  readonly staged?: readonly string[];
  readonly command: string;
  readonly state: string;
  readonly exitCode: number | null;
}
export interface BudgetFile {
  readonly path: string;
  readonly content: string;
}
export interface BudgetResult {
  ok: boolean;
  valid: boolean;
  cost: number;
  remaining: number;
  removed: number;
  residues: number;
  covered: number;
  total: number;
  withinTarget: number;
  boom?: { producer: string; process: string; count: number };
}
/** One original reading per treatment task. Only verified residue recovery can reduce the waste total.
 * Inputs are the level's trusted initial files, never text printed by the player.
 * The native adapter supplies equivalent observed work evidence, not virtual trace ids.
 */
export function assessTreatmentBudget(
  spec: TreatmentBudgetSpec,
  initialFiles: Readonly<Record<string, string>>,
  tasks: readonly BudgetTask[],
  files: readonly BudgetFile[],
): BudgetResult {
  const originals = new Map(Object.entries(initialFiles).filter(([p]) => /^map\/tiles\/[A-Z][0-9]{2}\.json$/.test(p)));
  const result: BudgetResult = {
    ok: false,
    valid: true,
    cost: 0,
    remaining: 0,
    removed: 0,
    residues: 0,
    covered: 0,
    total: originals.size,
    withinTarget: 0,
  };
  const used = new Set<string>(),
    accounted = new Set<string>(),
    dirs = new Set<string>();
  let prep: string | undefined, application: string | undefined;
  const booms = new Set<string>(),
    consumed = new Set<string>();
  const recovery: BudgetTask[] = [],
    soaked = new Map<string, string>();
  const fail = () => ({ ...result, valid: false, ok: false });
  const get = (dir: string, name: string) => {
    const path = dir + "/" + name;
    const found = files.filter((f) => f.path === path || f.path === "/launch/" + path);
    if (found.length !== 1 || accounted.has(found[0]!.path)) throw Error("Missing or repeated output");
    accounted.add(found[0]!.path);
    return found[0]!.content;
  };
  try {
    for (const raw of originals.values())
      result.remaining += Object.values(parseReading(raw).pollutants).reduce((a, v) => a + v, 0);
    for (const task of tasks) {
      if (task.state !== "success" || task.exitCode !== 0 || dirs.has(task.directory)) return fail();
      dirs.add(task.directory);
      const command = task.command.trim();
      if (spec.zero_emit && /^station (cultivate|oyster_mushroom) /.test(command)) {
        recovery.push(task);
        continue;
      }
      const braid = /^station braid --agent hair_boom --out booms\.json --count ([1-9][0-9]*)$/.exec(command);
      if (braid && (spec.zero_emit || braid[1] === "1")) {
        if (prep !== undefined || task.input !== "val:hair_boom") return fail();
        let batch = "";
        if (
          runAgent(command.split(" ").slice(1), {
            readFile: () => null,
            writeFile: (_, c) => {
              batch = c;
            },
            stderr: () => {},
          }) !== 0 ||
          get(task.directory, "booms.json") !== batch
        )
          return fail();
        for (const token of JSON.parse(batch)) booms.add(token);
        result.cost += booms.size * BOOM_PREPARATION_COST;
        prep = task.process;
        continue;
      }
      const input = task.input.replace(/^\/launch\//, ""),
        raw = originals.get(input);
      if (raw === undefined || used.has(input)) return fail();
      const reading = parseReading(raw),
        name = input.split("/").at(-1)!;
      const station =
        /^station ([a-z_]+) --in ([A-Za-z0-9_.-]+) --out ([A-Za-z0-9_][A-Za-z0-9_.-]*\.json)(?: --residue residue\.json)?$/.exec(command);
      const boom =
        /^station hair_boom --in ([A-Z][0-9]{2}\.json) --boom (boom-[1-9][0-9]*) --out ([A-Za-z0-9_][A-Za-z0-9_.-]*\.json) --residue residue\.json$/.exec(
          command,
        );
      const output = (station ?? boom)?.[3];
      if (!output || output === name || output === "residue.json") return fail();
      let expected: string,
        residue: string | null = null;
      if (station && isStationId(station[1]!) && station[2] === name) {
        const t = treat(station[1]!, reading);
        result.cost += STATIONS[station[1]!].cost;
        if ((t.residue !== null) !== command.endsWith(" --residue residue.json")) return fail();
        expected = readingJson(t.treated);
        residue = t.residue === null ? null : readingJson(t.residue);
      } else if (boom && boom[1] === name) {
        result.cost += BOOM_APPLICATION_COST;
        if ((application !== undefined && task.process !== application) || consumed.has(boom[2]!)) return fail();
        consumed.add(boom[2]!);
        const out: Record<string, string> = {};
        const status = runAgent(command.split(" ").slice(1), {
          readFile: (p) => (p === name ? raw : null),
          writeFile: (p, c) => {
            out[p] = c;
          },
          stderr: () => {},
        });
        if (status !== 0) return fail();
        expected = out[output]!;
        residue = out["residue.json"]!;
        application = task.process;
      } else return fail();
      const actual = get(task.directory, output);
      if (actual !== expected) return fail();
      if (residue !== null) {
        const waste = get(task.directory, "residue.json");
        if (waste !== residue) return fail();
        if (boom) soaked.set(task.directory + "/residue.json", waste);
        result.residues += Object.values(parseReading(waste).pollutants).reduce((a, v) => a + v, 0);
      }
      const values = Object.values(parseReading(actual).pollutants),
        after = values.reduce((a, v) => a + v, 0);
      const before = Object.values(reading.pollutants).reduce((a, v) => a + v, 0);
      result.removed += before - after;
      result.remaining -= before - after;
      result.covered++;
      if (values.every((v) => v <= spec.max_remaining)) result.withinTarget++;
      used.add(input);
    }
    if (application !== undefined) {
      if (prep === undefined || consumed.size !== booms.size || [...consumed].some((id) => !booms.has(id)))
        return fail();
      result.boom = { producer: prep, process: application, count: booms.size };
    }
    if (recovery.length) {
      const batch = assessRecovery(recovery, soaked, get);
      result.cost += batch.cost;
      result.residues -= batch.recovered;
    }
    if (accounted.size !== files.length) return fail();
    result.ok =
      result.total > 0 &&
      result.covered === result.total &&
      result.withinTarget === result.total &&
      result.cost <= spec.max_cost &&
      (!spec.zero_emit || result.residues === 0);
    return result;
  } catch {
    return fail();
  }
}
