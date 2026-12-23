// Imported only by the restricted child. Never interpret a player's code in Node.
import { readFileSync } from "node:fs";

if (!process.permission || ["fs.write", "child", "worker", "addons", "inspector"].some((scope) => process.permission.has(scope))) {
  process.exit(1);
}
const { evaluateEntry } = await import("../../packages/game/browser/entry.ts");
const { code, seeds } = JSON.parse(readFileSync(0, "utf8"));
let score = null;
try {
  score = await evaluateEntry(code, seeds);
} catch {
  // Do not leak diagnostics, code, the rejected variant or its seed.
}
process.stdout.write(JSON.stringify(score));
