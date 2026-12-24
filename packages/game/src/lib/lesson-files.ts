import type { RunResult } from "@zeroemit/sim";

// Each selection answers a question posed by the lesson. Never list the work
// directory, diagnostics, hidden checks or the files of a reference solution.
const inputs: Record<string, string[]> = {
  "one-then-fifty": ["map/tiles/A01.json"],
  "before-and-after": ["map/pairs/A02_before.json", "map/pairs/A02_after.json"],
  "skip-clean-tiles": ["map/tiles/A01.json"],
  "the-mission-sheet": ["map/mission.csv"],
  "the-land-register": ["map/mission.csv", "map/cadastre.csv"],
  "the-workshop-catalogue": ["map/agents.csv"],
  "beach-readings": ["map/beaches.csv"],
  "fork-survey": ["map/branches.csv", "map/samples.csv"],
  "willow-sample": ["map/tiles/M01.json"],
  "drone-transect": ["map/drone.csv"],
  "bridge-evidence": ["map/bottles.csv", "map/lab.csv"],
  "first-treatment": ["map/tiles/A01.json"],
};

export interface LessonFile {
  name: string;
  parts: { path: string; content: string }[];
}

export function lessonFiles(id: string, files: Record<string, string>, run: RunResult | null): LessonFile[] {
  const docs: LessonFile[] = [];
  for (const path of inputs[id] ?? []) {
    const content = files[path];
    if (content !== undefined) docs.push({ name: path, parts: [{ path, content }] });
  }
  if (!run?.producedFiles) return docs;
  const outputs = run.producedFiles;
  if (id === "first-treatment" || id === "separate-residue" || id === "willow-sample") {
    const sites = id === "first-treatment" ? ["A01", "A02"] : [id === "willow-sample" ? "M01" : "A01"];
    const names = id === "separate-residue" ? ["treated.json", "residue.json"] : ["treated.json"];
    for (const site of sites) {
      for (const name of names) {
        const parts = outputs.filter(f => f.input === `/launch/map/tiles/${site}.json` && f.path.endsWith("/" + name));
        if (parts.length === 1) docs.push({ name: site + " · " + name, parts });
      }
    }
  }
  // The same filename in two task directories denotes two different files.
  // Show partial outputs on failed runs too: the handoff is what needs fixing.
  if (id === "mill-dispatch") {
    for (const [process, name] of [["DRONE", "sample.csv"], ["LAB", "order.csv"], ["MOBILE", "receipt.csv"]] as const) {
      const parts = outputs.filter(f => f.process === process && f.path.endsWith("/" + name))
        .sort((a, b) => a.content.localeCompare(b.content));
      if (parts.length) docs.push({ name, parts });
    }
  }
  return docs;
}

// Only the unquoted, rectangular files in this pack use this compact view.
// Fall back to the exact source for anything outside that subset.
export function tableFor({ name, parts }: LessonFile) {
  const sep = name.endsWith(".csv") ? "," : name.endsWith(".tsv") ? "\t" : null;
  if (!sep) return null;
  let header: string | undefined;
  const rows: string[][] = [];
  for (const { content } of parts) {
    if (content.includes('"')) return null;
    const [first, ...lines] = content.replace(/\r?\n$/, "").split(/\r?\n/);
    if (!first || (header && header !== first)) return null;
    header = first;
    for (const line of lines) rows.push(line.split(sep));
  }
  const columns = header?.split(sep);
  return columns && rows.length && rows.every(row => row.length === columns.length) ? { columns, rows } : null;
}
