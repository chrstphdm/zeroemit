/** Exercise independent alternatives with the pinned native Nextflow.
 * The simulator checks trace provenance separately. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseLevel, type Level } from "../packages/levels/dist/index.js";
import { writeLevelFiles } from "../packages/levels/dist/node.js";
import { nativeTreatmentBudget } from "./native-treatment-budget.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
function readLevel(file: string) {
  const parsed = parseLevel(readFileSync(join(root, "levels", file), "utf8"));
  assert(parsed.ok);
  return parsed.level;
}

async function exercise(
  level: Level,
  kind: "starter" | "solution",
  adapt: (source: string) => string,
  expected: { cost: number; remaining: number; residues: number; ok: boolean },
) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-budget-")));
  try {
    await writeLevelFiles(level, kind, dir);
    const path = join(dir, "main.nf");
    writeFileSync(path, adapt(readFileSync(path, "utf8")));
    mkdirSync(join(dir, "bin"));
    const quote = (s: string) => "'" + s.replaceAll("'", "'\\''") + "'";
    writeFileSync(
      join(dir, "bin/station"),
      "#!/bin/sh\nexec " +
        quote(process.execPath) +
        " " +
        quote(join(root, "packages/stations/dist/main.js")) +
        ' "$@"\n',
      { mode: 0o755 },
    );
    const run = spawnSync(process.env["NEXTFLOW"] ?? "nextflow", ["-q", "run", "main.nf"], {
      cwd: dir,
      env: { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false", ZEROEMIT_FAULTY_STATION: "" },
      encoding: "utf8",
      timeout: 180000,
    });
    if (run.error) throw run.error;
    assert.equal(run.status, 0, run.stdout + "\n" + run.stderr);
    const check = level.checks.find((c) => "treatment_budget" in c);
    assert(check && "treatment_budget" in check);
    const score = nativeTreatmentBudget(dir, check.treatment_budget);
    assert.equal(score.valid, true);
    assert.equal(score.covered, level.map.tiles.length);
    const { cost, remaining, residues, ok } = score;
    assert.deepEqual({ cost, remaining, residues, ok }, expected);
    console.log("Native strategy", level.id, expected);
    return run.stdout.trim().split(/\r?\n/).sort();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function renameSieve(source: string) {
  return source.replace("treated.json", "sieved.json").replace("treated.json", "sieved.json");
}
const choose = readLevel("act-04-the-stations/08-choose-treatment.yaml");
const line = "DIGEST(oil).view { meta, _f -> meta.id }";
for (const [kind, cost, remaining, residues, ok] of [
  ["starter", 45, 16, 146, false],
  ["separator", 7, 77, 143, true],
  ["boom", 7, 81, 139, true],
] as const) {
  const stdout = await exercise(
    choose,
    kind === "starter" ? "starter" : "solution",
    (source) => {
      if (kind === "starter") return source;
      assert.equal(source.split(line).length, 2, "Expected exactly one canonical treatment line");
      const replacement =
        kind === "separator"
          ? "separated = SEPARATE(oil)\n    separated.treated.view { meta, _f -> meta.id }"
          : "booms = BRAID(channel.of('hair_boom')).map { f -> new groovy.json.JsonSlurper().parseText(f.text) }.flatten()\n    absorbed = ABSORB(oil, booms)\n    absorbed.treated.view { meta, _f -> meta.id }";
      return renameSieve(source.replace(line, replacement));
    },
    { cost, remaining, residues, ok },
  );
  assert.deepEqual(stdout, ["A01", "A02", "A03"]);
}

const valley = readLevel("act-05-the-treatment-chain/05-zero-emit-valley.yaml");
await exercise(valley, "starter", (source) => source, { cost: 12, remaining: 113, residues: 156, ok: false });
await exercise(
  valley,
  "starter",
  (source) => renameSieve(source).replace(/separated = SEPARATE\(oil\)\n\s*separated\.treated/, "DIGEST(oil)"),
  { cost: 6, remaining: 125, residues: 0, ok: true },
);
await exercise(
  valley,
  "solution",
  (source) =>
    source.replace("--count 3", "--count 2").replace(
      "absorbed = ABSORB(oil, booms)",
      `DIGEST(oil.filter { meta, _f -> meta.id == 'A03' }).view { meta, _f -> meta.id }
    absorbed = ABSORB(oil.filter { meta, _f -> meta.id != 'A03' }, booms)`,
    ),
  { cost: 12, remaining: 125, residues: 0, ok: true },
);
