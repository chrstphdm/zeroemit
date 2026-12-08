/**
 * The packs the CLI plays: the game's own levels, then each `--pack <dir>`
 * (ADR 0012). Only `mode: local` levels are exercises.
 */
import { fileURLToPath } from "node:url";
import { formatIssue, loadPack, type LoadedPack } from "@zeroemit/levels/node";

/**
 * The game's levels. In the repository (and in Codespaces) they are in
 * levels/; how the npm package ships them is decided with `init` (step 4).
 */
export const BUILTIN_PACK_DIR = fileURLToPath(new URL("../../../levels/", import.meta.url));

export interface Packs {
  packs: LoadedPack[];
  /** One line per problem, `file:line:column: message`, file relative to the current directory when possible. */
  errors: string[];
}

export async function loadPacks(extra: string[]): Promise<Packs> {
  const packs = [await loadPack(BUILTIN_PACK_DIR), ...(await Promise.all(extra.map((dir) => loadPack(dir))))];
  const errors: string[] = [];
  const seen = new Map<string, string>();
  for (const loaded of packs) {
    for (const { file, issue } of loaded.issues) errors.push(formatIssue(`${loaded.dir.replace(/\/$/, "")}/${file}`, issue));
    if (loaded.pack === null) continue;
    const first = seen.get(loaded.pack.id);
    if (first !== undefined) errors.push(`${loaded.dir}: pack id '${loaded.pack.id}' is already used by ${first}`);
    else seen.set(loaded.pack.id, loaded.dir);
  }
  return { packs, errors };
}
