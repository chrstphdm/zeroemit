import { checkTaskLink, TILES_DIR, tileJson, type Tile } from "@zeroemit/levels";
import type { RunResult } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";

// Compare the instrument's exact CSV bytes using the station rules. These fixed
// virtual commands never evaluate the player's code or use the real filesystem.
function matches(stage: "drone" | "lab" | "mobile", input: string, text: string, output: string, csv: string) {
  const expected = executeStationTask({
    script: `field ${stage} --in ${input} --out ${output}`,
    files: { [input]: text },
  });
  return expected.kind === "success" && expected.files[output] === csv;
}

/** Mill run only. Show the whole round or keep the original map. */
export function projectFieldRun(initial: readonly Tile[], run: RunResult): readonly Tile[] {
  const files = run.producedFiles;
  const count = initial.length;
  if (run.status !== "success" || !files || !count || files.length !== 3 * count) return initial;
  if (new Set(initial.map(t => t.tile)).size !== count || files.some(f => f.inputPaths !== undefined)) return initial;

  // Check delivery in the trace as well as file paths. Work directories and
  // completion order can vary between runs, even for the same three sites.
  const byInput = new Map(files.map(f => [f.input, f]));
  if (byInput.size !== files.length || new Set(files.map(f => f.path)).size !== files.length) return initial;
  if (!checkTaskLink({ from: "DRONE", output: "sample.csv", to: "LAB", count }, files, run.trace).ok ||
      !checkTaskLink({ from: "LAB", output: "order.csv", to: "MOBILE", count }, files, run.trace).ok) return initial;

  const projected: Tile[] = [];
  for (const tile of initial) {
    const site = `${tile.tile}.json`;
    const sample = byInput.get(`/launch/${TILES_DIR}/${site}`);
    if (sample?.process !== "DRONE" || !matches("drone", "site.json", tileJson(tile), "sample.csv", sample.content)) return initial;
    const order = byInput.get(sample.path);
    if (order?.process !== "LAB" || !matches("lab", "sample.csv", sample.content, "order.csv", order.content)) return initial;
    const receipt = byInput.get(order.path);
    if (receipt?.process !== "MOBILE" || !receipt.path.endsWith("/receipt.csv") ||
        !matches("mobile", "order.csv", order.content, "receipt.csv", receipt.content)) return initial;
    const after = Number(receipt.content.split("\n")[1]?.split(",")[3]);
    if (!Number.isSafeInteger(after) || after < 0) return initial;
    projected.push({ ...tile, pollutants: { ...tile.pollutants, plastics: after } });
  }
  return projected;
}
