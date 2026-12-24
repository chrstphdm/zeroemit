import type { RunResult, TraceData, TraceEvent } from "@zeroemit/sim";
import { lineage } from "./lesson-flow.js";

type Emit = Extract<TraceEvent, { type: "emit" }>;

function field(data: TraceData | undefined, key: string) {
  if (data && typeof data === "object" && !Array.isArray(data) && "map" in data) {
    return data.map.find(([name]) => name === key)?.[1];
  }
}

function path(data: TraceData | undefined) {
  return data && typeof data === "object" && "path" in data ? data.path : undefined;
}

/** Check the value carried by the channel, before view formats it. */
function missionPair(data: TraceData, row: TraceData, line: string): boolean {
  const tile = field(row, "tile");
  const zone = field(row, "zone");
  const priority = field(row, "priority");
  if (typeof tile !== "string" || typeof zone !== "string" || typeof priority !== "string" ||
      !Array.isArray(data) || data.length !== 2) return false;
  const [meta, reading] = data;
  return field(meta, "id") === tile && field(meta, "zone") === zone && field(meta, "priority") === priority &&
    path(reading) === `map/tiles/${tile}.json` && line === `${tile} (zone ${zone}, ${priority}): ${tile}.json`;
}

export function checkChannels(id: string, result: RunResult): boolean {
  if (result.status !== "success" || result.trace.truncated) return false;
  const { views, ancestors, kind } = lineage(result.trace);
  if (!views.length || views.length !== result.viewLines.length) return false;

  // A file read by an unused branch is not evidence for the displayed result.
  const source = (items: Emit[], file: string) => items.some(e => path(e.value.data) === file);
  const mergedInputs = new Map<number, Set<number>>();
  const incoming = new Map(result.trace.graph.edges.map(edge => [edge.id, edge]));
  const branchOutputs = new Set<number>();
  const ok = views.every(view => {
    const line = result.viewLines[view.index];
    if (line === undefined) return false;
    const items = ancestors(view.item);
    const from = (op: string) => items.filter(e => kind(e.node) === op);
    const paired = (op: string, left: string, right: string) => from(op).some(e => {
      if (e.parents.length !== 2) return false;
      const a = ancestors(e.parents[0]!);
      const b = ancestors(e.parents[1]!);
      return (source(a, left) && source(b, right)) || (source(a, right) && source(b, left));
    });
    switch (id) {
      case "one-then-fifty":
        return from("fromPath").some(e => path(e.value.data) === line);
      case "the-mission-list":
        return from("fromList").some(e => typeof e.value.data === "string" && line === "Mission: " + e.value.data);
      case "id-and-zone":
        return from("map").some(e => e.value.data === line &&
          source(ancestors(e.item), `map/tiles/${line.split(" ")[0]}.json`));
      case "before-and-after":
        return from("fromFilePairs").some(({ value: { data } }) => {
          if (!Array.isArray(data) || typeof data[0] !== "string" || !line.startsWith(data[0] + ":")) return false;
          const pair = data.length === 2 && Array.isArray(data[1]) ? data[1] : data.slice(1);
          const names = pair.map(path);
          return names.length === 2 && ["before", "after"].every(suffix =>
            names.includes(`map/pairs/${data[0]}_${suffix}.json`));
        });
      case "two-teams":
        return from("mix").some(mix => {
          if (!source(ancestors(mix.item), `map/tiles/${line.split(" ")[0]}.json`)) return false;
          const ports = mergedInputs.get(mix.node) ?? new Set<number>();
          for (const event of result.trace.events) {
            if (event.type !== "deliver" || !mix.parents.includes(event.item)) continue;
            const edge = incoming.get(event.edge);
            if (edge?.to === mix.node) ports.add(edge.port);
          }
          mergedInputs.set(mix.node, ports);
          return ports.size > 0;
        });
      case "skip-clean-tiles":
      case "drone-transect":
        return from("filter").some(e => result.trace.events.some(event =>
          event.type === "discard" && event.reason === "filter" && event.node === e.node)) &&
          (id === "skip-clean-tiles" ? source(items, `map/tiles/${line.split(":")[0]}.json`) : source(items, "map/drone.csv"));
      case "the-mission-sheet":
        return items.some(e => Array.isArray(e.value.data) &&
          ancestors(e.item).some(row => kind(row.node) === "splitCsv" &&
            source(ancestors(row.item), "map/mission.csv") && missionPair(e.value.data, row.value.data, line)));
      case "one-pipe-per-pollutant":
        for (const e of from("branch")) branchOutputs.add(e.output);
        return from("branch").length > 0 && source(items, "map/mission.csv");
      case "the-land-register":
        return paired("join", "map/mission.csv", "map/cadastre.csv");
      case "one-barrier-per-zone":
        return source(items, "map/mission.csv") && from("groupTuple").some(e => e.parents.length > 1);
      case "the-workshop-catalogue":
        return paired("combine", "map/mission.csv", "map/agents.csv");
      case "the-plot-report":
        return source(items, "map/mission.csv") && from("toList").some(({ value: { data } }) =>
          Array.isArray(data) && data.length === 4 && data.every(pair => Array.isArray(pair) && pair.length === 2));
      case "beach-readings":
        return source(items, "map/beaches.csv") && from("map").some(({ value: { data } }) => {
          if (Array.isArray(data)) return data.length === 2 &&
            (data.join(": ") === line || [data[1], data[0]].join(": ") === line);
          if (!data || typeof data !== "object" || !("map" in data)) return data === line;
          const values = data.map.map(([, v]) => String(v));
          return values.length === 2 && line.split(": ").every(part => values.includes(part));
        });
      case "fork-survey":
        return paired("join", "map/branches.csv", "map/samples.csv");
      case "bridge-evidence":
        return paired("join", "map/bottles.csv", "map/lab.csv") && from("groupTuple").some(e => e.parents.length > 1);
      default:
        return false;
    }
  });
  return ok && (id !== "two-teams" || [...mergedInputs.values()].some(ports => ports.size >= 2)) &&
    (id !== "one-pipe-per-pollutant" || branchOutputs.size >= 2);
}
