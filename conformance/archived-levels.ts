import { readdirSync } from "node:fs";
import { join, sep } from "node:path";

// A retired lesson is still a conformance fixture. Preserve its historical
// levels/... key in both recordings, without adding it back to the game pack.
const archive = join(import.meta.dirname, "archive");
export const archivedLevels = new Map(
  readdirSync(join(archive, "levels"), { recursive: true, encoding: "utf8" })
    .filter(file => file.endsWith(".yaml"))
    .map(file => [`levels/${file.split(sep).join("/")}`, join(archive, "levels", file)]),
);

export function levelPath(key: string): string {
  return archivedLevels.get(key) ?? join(import.meta.dirname, "..", key);
}
