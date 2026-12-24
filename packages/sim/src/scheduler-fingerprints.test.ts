/**
 * Fingerprints of what every browser level produces, recorded from `main` before
 * the discrete-event scheduler (ADR 0029). The scheduler must give the same
 * standard output, produced files, task schedules, task diagnostics and trace
 * for every level and every seed, so that the act 4 and the trace v2 (ADR 0023)
 * do not move.
 *
 * The file `conformance/scheduler-fingerprints.json` is NEVER regenerated to make
 * a change pass: a difference is a divergence, described to the owner (ADR 0029,
 * point 7). `UPDATE_SCHEDULER_FINGERPRINTS=1` writes it, for its creation only.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelFiles, parseLevel } from "@zeroemit/levels";
import { describe, expect, it } from "vitest";
import { archivedLevels, levelPath } from "../../../conformance/archived-levels.ts";
import { executeStationTask } from "../../stations/dist/index.js";
import { run } from "./run.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const FILE = join(root, "conformance/scheduler-fingerprints.json");
const SOLUTION_SEEDS = Array.from({ length: 20 }, (_, i) => i);
const STARTER_SEEDS = [0, 1, 2];
const TIMEOUT_MS = 120_000;

type Fingerprints = Record<string, Record<string, string>>;

function levelPaths(): string[] {
  const out: string[] = [];
  for (const dir of readdirSync(join(root, "levels"), { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    for (const file of readdirSync(join(root, "levels", dir.name))) if (file.endsWith(".yaml")) out.push(`levels/${dir.name}/${file}`);
  }
  return [...out, ...archivedLevels.keys()].sort();
}

// A revised exercise must keep running the original program against its
// original recording. Check its new starter separately, on the same seeds.
const starterDir = join(root, "conformance/archive/starters");
const historical = new Map(readdirSync(starterDir)
  .filter(name => name.endsWith(".nf"))
  .map(name => [name.slice(0, -3), readFileSync(join(starterDir, name), "utf8")]));

function fingerprint(path: string, code: "starter" | "solution", seed: number, original = false): string | null {
  const parsed = parseLevel(readFileSync(levelPath(path), "utf8"));
  if (!parsed.ok || parsed.level.mode !== "browser") return null;
  const files = Object.fromEntries(levelFiles(parsed.level, code));
  if (original && code === "starter") {
    const saved = historical.get(parsed.level.id);
    if (saved !== undefined) files["main.nf"] = saved;
  }
  const script = files["main.nf"];
  if (script === undefined) return null;
  const result = run(script, {
    files,
    seed,
    taskExecutor: executeStationTask,
    ...(parsed.level.launch === undefined ? {} : { launch: parsed.level.launch }),
    ...(parsed.level.infrastructure === undefined ? {} : { infrastructure: parsed.level.infrastructure }),
  });
  const { stdout, viewLines, status, error, producedFiles, taskSchedules, taskDiagnostics, trace } = result;
  const text = JSON.stringify({ status, error, stdout, viewLines, producedFiles, taskSchedules, taskDiagnostics, trace });
  return createHash("sha256").update(text).digest("hex");
}

function compute(): Fingerprints {
  const out: Fingerprints = {};
  for (const path of levelPaths()) {
    for (const [code, seeds] of [["solution", SOLUTION_SEEDS], ["starter", STARTER_SEEDS]] as const) {
      for (const seed of seeds) {
        const hash = fingerprint(path, code, seed, true);
        if (hash !== null) (out[`${path}#${code}`] ??= {})[String(seed)] = hash;
      }
    }
  }
  return out;
}

describe("scheduler fingerprints (recorded from main, ADR 0029)", () => {
  it("also covers the current version of each revised starter", () => {
    const current: Record<string, string[]> = {};
    for (const path of levelPaths()) {
      const parsed = parseLevel(readFileSync(levelPath(path), "utf8"));
      if (!parsed.ok || !historical.has(parsed.level.id)) continue;
      const id = parsed.level.id;
      expect(current[id]).toBeUndefined();
      expect(levelFiles(parsed.level, "starter").get("main.nf")).not.toBe(historical.get(id));
      current[id] = STARTER_SEEDS.map(seed => {
        const hash = fingerprint(path, "starter", seed);
        if (!hash) throw Error(path);
        return hash;
      });
    }
    expect(Object.keys(current).sort()).toEqual([...historical.keys()].sort());
    expect(current).toMatchSnapshot();
  });

  it("every original browser program gives the same run for every seed", () => {
    const now = compute();
    if (process.env["UPDATE_SCHEDULER_FINGERPRINTS"] === "1") {
      writeFileSync(FILE, `${JSON.stringify(now, null, 1)}\n`);
      return;
    }
    const recorded = JSON.parse(readFileSync(FILE, "utf8")) as Fingerprints;
    expect(Object.keys(now)).toEqual(Object.keys(recorded));
    const different = Object.entries(now).flatMap(([key, seeds]) => Object.entries(seeds).filter(([seed, hash]) => recorded[key]?.[seed] !== hash).map(([seed]) => `${key} seed ${seed}`));
    expect(different).toEqual([]);
  }, TIMEOUT_MS);
});
