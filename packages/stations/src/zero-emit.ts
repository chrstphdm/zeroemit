import { runAgent } from "./agents.js";
import type { BudgetTask } from "./treatment-budget.js";

const CULTURE_COST = 1;
const DELIVERY_COST = 1;

/** Price one preparation and at most one delivery. Match staged inputs to
 * verified residues after all treatment tasks, regardless of work directory order.
 * An incomplete delivery leaves the undelivered units on the ledger. */
export function assessRecovery(
  tasks: readonly BudgetTask[],
  soaked: ReadonlyMap<string, string>,
  get: (directory: string, name: string) => string,
): { cost: number; recovered: number } {
  const culture = tasks.find(
    (t) => t.command.trim() === "station cultivate --agent oyster_mushroom --out culture.json",
  );
  const stock = tasks.find((t) =>
    t.command.trim().startsWith("station oyster_mushroom --culture culture-1 --out compost.json --in "),
  );
  if (!culture || culture.input !== "val:oyster_mushroom" || tasks.length !== (stock ? 2 : 1)) {
    throw Error("Expected one oyster mushroom preparation and at most one delivery");
  }

  function replay(task: BudgetTask, output: string, inputs: Map<string, string>) {
    const expected = get(task.directory, output);
    let actual: string | undefined;
    const status = runAgent(task.command.trim().split(" ").slice(1), {
      readFile: (name) => inputs.get(name) ?? null,
      writeFile: (name, content) => {
        if (name === output) actual = content;
      },
      stderr: () => {},
    });
    if (status !== 0 || expected !== actual) throw Error("Invalid recovery output");
    return expected;
  }

  replay(culture, "culture.json", new Map());
  if (!stock) return { cost: CULTURE_COST, recovered: 0 };
  const sources = stock.inputPaths ?? [stock.input];
  const names = stock.staged ?? [];
  if (sources.length !== names.length || new Set(names).size !== names.length) throw Error("Invalid staged batch");
  const inputs = new Map<string, string>();
  for (const [index, path] of sources.entries()) {
    const raw = soaked.get(path.replace(/^\/launch\//, ""));
    if (raw === undefined) throw Error("Unverified residue");
    inputs.set(names[index]!, raw);
  }
  const content = replay(stock, "compost.json", inputs);
  return { cost: CULTURE_COST + DELIVERY_COST, recovered: JSON.parse(content).soaked_booms };
}
