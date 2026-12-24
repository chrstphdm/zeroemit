import type { Ast, RunResult } from "@zeroemit/sim";

// These lessons predate input files. Replay the student's program with new
// values in its input literals, never rewriting the student's saved document.
interface Edit { at: Ast.Position; before: string; after: string }

function field(node: Ast.Expr | undefined, key: string): Ast.Expr | undefined {
  return node?.kind === "map"
    ? node.entries.find(e => e.key.kind === "constant" && e.key.value === key)?.value
    : undefined;
}

// Allow renaming variables, changing quotes or calling an operator directly
// on a list. Never treat a literal in println/view as an input.
function initialValues(statements: Ast.Stmt[]): Ast.Expr[] {
  const values: Ast.Expr[] = [];
  for (const statement of statements) {
    let source: Ast.Expr | null;
    if (statement.kind === "declaration") source = statement.init;
    else if (statement.kind === "assignment" && statement.op === "=") source = statement.source;
    else if (statement.kind === "expr") source = statement.expr;
    else continue;
    while (source?.kind === "call") {
      if (source.method.kind === "constant" && source.method.value === "fromList") {
        values.push(...source.args.positional);
      }
      source = source.object;
    }
    if (source) values.push(source);
  }
  return values;
}

function patch(id: string, inputs: Ast.Expr[], edits: Edit[], withSolvents: boolean): string[] | null {
  const change = (node: Ast.Expr | undefined, value: string | number) => {
    if (node?.kind !== "constant" || !node.verbatim) return false;
    edits.push({ at: node.pos, before: node.verbatim, after: JSON.stringify(value) });
    return true;
  };

  if (id === "a-tile-reading") {
    const input = (v: string | number) => inputs.find(x => x.kind === "constant" && x.value === v);
    if (!change(input("A01"), "B02") || !change(input("A"), "B") || !change(input(42), 7)) return null;
    return ["Tile B02, zone B: 7 units of oil"];
  }
  if (id === "the-mission-list") {
    const mission = inputs.find(x => x.kind === "list" && x.items.length === 3 &&
      x.items.every((v, i) => v.kind === "constant" && v.value === ["A01", "A03", "B02"][i]));
    const other = ["A03", "A02", "B01"];
    if (mission?.kind !== "list" || !other.every((tile, i) => change(mission.items[i], tile))) return null;
    edits.push({ at: mission.pos, before: "[", after: "['B02', " });
    return ["B02", ...other].map(tile => `Mission: ${tile}`);
  }
  const rows = new Map<string, Ast.Expr>();
  for (const input of inputs) {
    for (const row of input.kind === "list" ? input.items : [input]) {
      const tile = field(row, "tile");
      if (tile?.kind === "constant" && typeof tile.value === "string") rows.set(tile.value, row);
    }
  }
  const pollutants = (tile: string) => field(rows.get(tile), "pollutants");
  const oil = (tile: string, value: number) => change(field(pollutants(tile), "oil"), value);
  const plastics = (tile: string, value: number) => change(field(pollutants(tile), "plastics"), value);
  switch (id) {
    case "pollutants-map": {
      const row = rows.get("A01");
      const data = pollutants("A01");
      if (!data || data.kind !== "map" || field(data, "solvents") ||
          !change(field(row, "tile"), "D04") || !change(field(row, "zone"), "D") ||
          !oil("A01", 7) || !change(field(data, "metals"), 12)) return null;
      // Keep the same number of keys for a missing measurement and a measured zero.
      edits.push({ at: data.pos, before: "[", after: withSolvents ? "[solvents: 0, " : "[plastics: 0, " });
      return ["tile: D04", "zone: D", "pollutants:", "  oil: 7", "  metals: 12", `  solvents? ${withSolvents}`];
    }
    case "is-it-polluted":
      if (!oil("A01", 10) || !oil("A03", 11) || !oil("B02", 50) || !oil("B03", 4)) return null;
      return ["A03", "B02"];
    case "total-pollution":
    case "sort-the-plot":
      if (!plastics("C01", 12) || !plastics("C02", 24) || !oil("C03", 21) ||
          !plastics("D01", 22) || !oil("D02", 1) || !plastics("D03", id === "total-pollution" ? 6 : 21)) return null;
      return id === "total-pollution"
        ? ["C01: 18", "C02: 24", "C03: 21", "D01: 22", "D02: 20", "D03: 6", "111"]
        : ["C02, C03, D01, D03", "Zone C: 2", "Zone D: 2"];
    case "the-old-notebook":
      if (!change(field(rows.get("A01"), "oil"), 0) || !change(field(rows.get("A02"), "oil"), 1) ||
          !change(field(rows.get("B01"), "oil"), 0)) return null;
      return ["A01: clean", "A02: 1", "B01: clean", "1"];
    default:
      return null;
  }
}

export function checkInputs(id: string, code: string, script: Ast.ScriptNode | null, execute: (source: string) => RunResult): boolean {
  const main = script?.entry?.main;
  if (main?.kind !== "block") return false;
  const inputs = initialValues(main.statements);
  return replayInputs(id, code, inputs, execute, true) &&
    (id !== "pollutants-map" || replayInputs(id, code, inputs, execute, false));
}

function replayInputs(id: string, code: string, inputs: Ast.Expr[], execute: (source: string) => RunResult, withSolvents: boolean) {
  const edits: Edit[] = [];
  const expected = patch(id, inputs, edits, withSolvents);
  if (!expected) return false;
  const lines = code.split("\n");
  // Parser columns count Unicode code points, not UTF-16 code units. Apply
  // edits right-to-left so the other source positions remain valid.
  edits.sort((a, b) => b.at.line - a.at.line || b.at.column - a.at.column);
  for (const { at, before, after } of edits) {
    const line = lines[at.line - 1];
    if (line === undefined) return false;
    const start = [...line].slice(0, at.column - 1).join("").length;
    if (!line.startsWith(before, start)) return false;
    lines[at.line - 1] = line.slice(0, start) + after + line.slice(start + before.length);
  }
  const run = execute(lines.join("\n"));
  const actual = id === "the-mission-list" ? run.viewLines : run.stdout;
  return run.status === "success" && actual.length === expected.length && actual.every((line, i) => line === expected[i]);
}
