/** Adapt observed native work files to the same game-unit budget calculation.
 * Native work evidence is not a simulator trace or proof of channel provenance. */
import assert from "node:assert/strict";
import { join, relative as relativePath } from "node:path";
import { readFileSync, readdirSync, lstatSync, realpathSync } from "node:fs";
import {
  assessTreatmentBudget,
  type BudgetTask,
  type BudgetFile,
  type TreatmentBudgetSpec,
} from "../packages/stations/dist/index.js";
export function nativeTreatmentBudget(dir: string, spec: TreatmentBudgetSpec) {
  const initial = Object.fromEntries(
    readdirSync(join(dir, "map/tiles"))
      .filter((n) => /^[A-Z][0-9]{2}\.json$/.test(n))
      .map((n) => ["map/tiles/" + n, readFileSync(join(dir, "map/tiles", n), "utf8")]),
  );
  const work = join(dir, "work"),
    paths = readdirSync(work, { recursive: true, encoding: "utf8" });
  const tasks: BudgetTask[] = [],
    files: BudgetFile[] = [];
  for (const p of paths.filter((p) => /^[^/]+\/[^/]+\/\.command\.sh$/.test(p))) {
    const relative = p.slice(0, -"/.command.sh".length),
      directory = "work/" + relative,
      taskDir = join(dir, directory);
    const commands = readFileSync(join(taskDir, ".command.sh"), "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith("station "));
    assert.equal(commands.length, 1, "Expected one actual station command");
    const command = commands[0]!,
      code = Number(readFileSync(join(taskDir, ".exitcode"), "utf8").trim());
    assert.equal(code, 0);
    const m = / --in ([A-Z][0-9]{2}\.json) /.exec(command);
    const input = m
      ? "map/tiles/" + m[1]
      : command.startsWith("station cultivate ")
        ? "val:oyster_mushroom"
        : "val:hair_boom";
    const staged = command.startsWith("station oyster_mushroom ") ? command.split(" --in ")[1]!.split(" ") : [];
    const inputPaths = staged.map((name) => {
      assert(/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name));
      const source = relativePath(realpathSync(dir), realpathSync(join(taskDir, name)));
      assert(/^work\/[^/]+\/[^/]+\/residue\.json$/.test(source));
      return source;
    });
    if (m) assert.equal(readFileSync(join(taskDir, m[1]!), "utf8"), initial[input]);
    tasks.push({
      process: command.split(" ")[1]!,
      directory,
      input,
      ...(staged.length ? { inputPaths, staged } : {}),
      command,
      state: "success",
      exitCode: code,
    });
    for (const name of ["treated.json", "residue.json", "booms.json", "culture.json", "compost.json"]) {
      const path = directory + "/" + name;
      if (paths.includes(relative + "/" + name)) {
        assert(lstatSync(join(dir, path)).isFile());
        files.push({ path, content: readFileSync(join(dir, path), "utf8") });
      }
    }
  }
  return assessTreatmentBudget(spec, initial, tasks, files);
}
