import type { Ast, ProducedFile, RunResult, TraceData } from "@zeroemit/sim";
import { lineage } from "./lesson-flow.js";

// The existing task checks validate contents, resources, links and cardinality.
// Identify which of those outputs must actually reach the console.
const displayed = new Map<string, string[]>([
  ["first-treatment", ["treated.json"]],
  ["metadata-travels", ["treated.json"]],
  ["two-station-slots", ["treated.json"]],
  ["separate-residue", ["treated.json", "residue.json"]],
  ["braid-enough", ["treated.json"]],
  ["share-the-culture", ["treated.json"]],
  ["inspect-task-work", ["treated.json"]],
  ["close-the-chain", ["separated.json", "residual.json"]],
  ["gather-the-booms", ["residue.json", "compost.json"]],
  ["sieve-on-demand", ["treated.json"]],
  ["share-the-sieve", ["treated.json"]],
  ["mill-dispatch", ["receipt.csv"]],
  ["willow-sample", ["treated.json"]],
]);

type Flow = ReturnType<typeof lineage>;

function gathered(flow: Flow, batch: ProducedFile, files: ProducedFile[]): boolean {
  const sources = files.filter(f => f.output === "residue");
  const paths = new Set(batch.inputPaths);
  if (!sources.length || batch.item === undefined || paths.size !== sources.length ||
      !sources.every(f => paths.has(f.path))) return false;
  return flow.ancestors(batch.item).some(event => {
    if (flow.kind(event.node) !== "collect" || event.parents.length !== sources.length) return false;
    const items = new Set(flow.ancestors(event.item).map(e => e.item));
    return sources.every(f => f.item !== undefined && items.has(f.item));
  });
}

function tagged(data: TraceData, file: ProducedFile): boolean {
  if (!Array.isArray(data) || data.length !== 2) return false;
  const [meta, input] = data;
  return !!meta && typeof meta === "object" && !Array.isArray(meta) && "map" in meta &&
    meta.map.some(([key, value]) => key === "id" && value === file.metadata?.id) &&
    !!input && typeof input === "object" && "path" in input && file.input.endsWith("/" + input.path);
}

// Named workflows have no trace node. Match the executed operator's source
// position to the workflow, including an operator written directly in emit.
function callPositions(workflow: Ast.WorkflowNode | undefined): Set<string> {
  const found = new Set<string>();
  const pending: unknown[] = [workflow];
  while (pending.length) {
    const node = pending.pop();
    if (!node || typeof node !== "object") continue;
    if ("kind" in node && node.kind === "call" && "method" in node) {
      const { line, column } = (node.method as Ast.Expr).pos;
      found.add(line + ":" + column);
    }
    for (const child of Object.values(node)) pending.push(child);
  }
  return found;
}

function outputLabel(id: string, file: ProducedFile): string {
  if (file.path.endsWith("/compost.json")) return "compost:";
  if (!file.metadata?.id || ["first-treatment", "inspect-task-work", "willow-sample", "mill-dispatch"].includes(id)) return "";
  const prefix = id === "separate-residue" ? file.output + " " :
    file.path.endsWith("/residual.json") ? "sludge " : "";
  return prefix + file.metadata.id + ":";
}

export function checkStations(id: string, script: Ast.ScriptNode | null, result: RunResult): boolean {
  const names = displayed.get(id);
  if (!names || result.status !== "success" || result.trace.truncated) return false;
  const files = (result.producedFiles ?? []).filter(file => names.some(name => file.path.endsWith("/" + name)));
  if (!names.every(name => files.some(f => f.path.endsWith("/" + name)))) return false;
  if (id === "sieve-on-demand") {
    // Different cutoffs may admit exactly the same tiles, even on a second launch.
    const defaults = new Map(script?.params?.params.map(p => [p.name, p.defaultValue]));
    const threshold = defaults.get("threshold"), budget = defaults.get("budget");
    if (threshold?.kind !== "constant" || threshold.value !== 60 ||
        budget?.kind !== "constant" || budget.value !== 1) return false;
  }
  const flow = lineage(result.trace);
  if (files.length !== flow.views.length) return false;

  const sources = flow.views.map(view => ({
    text: result.viewLines[view.index] ?? "",
    inputs: new Set(flow.ancestors(view.item).map(e => e.item)),
  }));
  const prepare = script?.workflows.find(w => w.name === "prepare");
  const locations = callPositions(prepare);
  if (id === "share-the-sieve" && !script?.includes.some(i =>
    i.source === "./modules/sieve" && i.entries.some(e => e.name === "SIEVE"))) return false;

  return files.every(file => {
    const item = file.item;
    if (item === undefined) return false;
    // Keep distinct named outputs tied to their own label, even if a player
    // produces the right lines by printing the same output twice.
    const label = outputLabel(id, file);
    const at = sources.findIndex(s => s.inputs.has(item) && s.text.startsWith(label));
    if (at < 0) return false;
    sources.splice(at, 1);

    if (id === "gather-the-booms" && file.path.endsWith("/compost.json")) return gathered(flow, file, files);
    if (id === "sieve-on-demand") {
      const kinds = new Set(flow.ancestors(item).map(e => flow.kind(e.node)));
      return kinds.has("filter") && kinds.has("take");
    }
    if (id === "metadata-travels" || id === "share-the-sieve") {
      if (!file.metadata?.id || !file.input.endsWith("/" + file.metadata.id + ".json")) return false;
      return flow.ancestors(item).some(e => {
        if (!tagged(e.value.data, file)) return false;
        if (id === "metadata-travels") return true;
        const node = result.trace.graph.nodes.find(n => n.id === e.node);
        return node !== undefined && locations.has(node.line + ":" + node.column);
      });
    }
    return true;
  });
}
