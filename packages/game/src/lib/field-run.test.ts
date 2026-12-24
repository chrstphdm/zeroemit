import { readFileSync } from "node:fs";
import { levelFiles, parseLevel } from "@zeroemit/levels";
import type { ProducedFile } from "@zeroemit/sim";
import { describe, expect, it } from "vitest";
import { projectFieldRun } from "./field-run.js";
import { runLevel } from "./run-level.js";

const url = new URL("../../../../levels/act-05-the-treatment-chain/06-mill-dispatch.yaml", import.meta.url);
const parsed = parseLevel(readFileSync(url, "utf8"));
if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues));
const { level } = parsed;
const tiles = level.map.tiles;

function play(kind: "starter" | "solution", seed: number) {
  const files = levelFiles(level, kind);
  const code = files.get("main.nf")!;
  files.delete("main.nf");
  return runLevel({ code, files: Object.fromEntries(files), seed, checks: level.checks });
}

describe("mill dispatch map", () => {
  it("uses the three delivered receipts regardless of scheduling or console output", () => {
    for (let seed = 0; seed < 20; seed++) {
      const starter = play("starter", seed);
      expect(starter.result.status).toBe("success");
      expect(starter.result.viewLines).toHaveLength(3);
      expect(starter.result.viewLines.every(path => path.endsWith("/sample.csv"))).toBe(true);
      expect(starter.checks.some(c => c.kind === "task-link" && !c.ok)).toBe(true);
      expect(projectFieldRun(tiles, starter.result)).toBe(tiles);

      const { result, checks } = play("solution", seed);
      expect(checks.every(c => c.ok)).toBe(true);
      const map = projectFieldRun(tiles, {
        ...result, producedFiles: [...result.producedFiles!].reverse(), stdout: ["A01 sieve 20 -> 0"], viewLines: [],
      });
      expect(map.map(t => [t.tile, t.pollutants.plastics])).toEqual([["A01", 2], ["A02", 14], ["A03", 10]]);
      expect(tiles.map(t => t.pollutants.plastics)).toEqual([20, 50, 10]);
    }
  });

  it("can issue either receipt while the other site's lab order is still pending", () => {
    const independent = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const { result } = play("solution", seed);
      const files = result.producedFiles!;
      const route = (site: string) => {
        const sample = files.find(f => f.input.endsWith(`/${site}.json`))!;
        const order = files.find(f => f.input === sample.path)!;
        const receipt = files.find(f => f.input === order.path)!;
        const step = (type: "emit" | "deliver", file: ProducedFile) =>
          result.trace.events.findIndex(e => e.type === type && e.item === file.item);
        const sampleIn = step("deliver", sample);
        const orderOut = step("emit", order);
        const orderIn = step("deliver", order);
        const receiptOut = step("emit", receipt);
        expect(sampleIn).toBeGreaterThanOrEqual(0);
        expect(orderOut).toBeGreaterThan(sampleIn);
        expect(orderIn).toBeGreaterThan(orderOut);
        expect(receiptOut).toBeGreaterThan(orderIn);
        return { site, sampleIn, orderOut, receiptOut };
      };
      const a = route("A01"), b = route("A02");
      // Flow records handoffs, not elapsed time or the duration of a task.
      for (const [first, other] of [[a, b], [b, a]] as const) {
        if (other.sampleIn < first.receiptOut && first.receiptOut < other.orderOut) independent.add(first.site);
      }
    }
    expect(independent).toEqual(new Set(["A01", "A02"]));
  });

  it("rejects incomplete or ambiguous routes, even with correct printed answers", () => {
    const { result } = play("solution", 0);
    const files = result.producedFiles!;
    const sample = files.find(f => f.input.endsWith("/A01.json"))!;
    const order = files.find(f => f.input === sample.path)!;
    const receipt = files.find(f => f.input === order.path)!;
    const other = files.find(f => f.process === "MOBILE" && f !== receipt)!;
    const reject = (producedFiles: ProducedFile[]) => expect(projectFieldRun(tiles, { ...result, producedFiles })).toBe(tiles);
    const change = (target: ProducedFile, patch: Partial<ProducedFile>) =>
      reject(files.map(f => f === target ? { ...f, ...patch } : f));

    expect(projectFieldRun(tiles, { ...result, status: "error" })).toBe(tiles);
    expect(projectFieldRun(tiles, { ...result, trace: { ...result.trace, truncated: true } })).toBe(tiles);
    reject(files.filter(f => f !== receipt));
    reject([...files, receipt]);
    change(sample, { input: "/launch/map/tiles/A02.json" });
    change(order, { process: "COPY" });
    change(order, { input: "/launch/sample.csv" });
    change(receipt, { input: sample.path });
    change(receipt, { path: other.path });
    change(receipt, { item: other.item! });
    change(receipt, { inputPaths: [order.path, other.input] });
    change(sample, { content: sample.content.replace("sand", "clay") });
    change(order, { content: order.content.replace("sieve", "hold") });
    change(receipt, { content: receipt.content + "A01,sieve,20,2\n" });
    change(receipt, { content: receipt.content.replace("A01", "A02") });
    change(receipt, { content: receipt.content.replace("20,2", "21,2") });
    change(receipt, { content: receipt.content.replace("20,2", "20,1") });
  });
});
