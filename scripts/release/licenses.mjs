import { copyFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// pnpm's production inventory excludes Svelte (the compiler is a dev dependency).
// The compiled game still runs its client runtime, including clsx and esm-env.
const clientPackages = ["svelte", "clsx", "esm-env"];

export function gameLicenses(run) {
  const list = (filter, ...flags) => JSON.parse(run("pnpm", ["--filter", filter, "licenses", "list", "--json", ...flags]));
  // Include production dependencies of workspace packages, notably the parser runtime.
  const licenses = list("@zeroemit/game...", "--prod");
  const all = Object.values(list("@zeroemit/game")).flat();
  for (const name of clientPackages) {
    if (Object.values(licenses).flat().some((entry) => entry.name === name)) continue;
    const matches = all.filter((entry) => entry.name === name);
    if (!matches.length) throw new Error(`Missing license metadata for ${name}`);
    for (const entry of matches) (licenses[entry.license] ??= []).push(entry);
  }
  return licenses;
}

export function stageLicenses(root, stage, licenses) {
  for (const file of ["LICENSE", "LICENSE-CONTENT", "NOTICE", "CREDITS.md"]) {
    copyFileSync(join(root, file), join(stage, file));
  }
  // Ship the original grammars with their complete upstream headers (see NOTICE).
  const dest = join(stage, "licenses");
  mkdirSync(join(dest, "nextflow"), { recursive: true });
  for (const file of ["ScriptLexer.g4", "ScriptParser.g4"]) {
    copyFileSync(join(root, "packages/sim/grammar", file), join(dest, "nextflow", file));
  }

  for (const { name, paths, versions } of Object.values(licenses).flat()) {
    const missing = new Set(versions);
    for (const dir of paths) {
      const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      if (pkg.name !== name || !versions.includes(pkg.version)) throw new Error(`Unexpected package in license inventory: ${name}`);
      const notices = readdirSync(dir).filter((file) => /^(?:licen[sc]e|copying|ofl|notice)(?:$|[.-])/i.test(file));
      if (!notices.some((file) => !/^notice/i.test(file) && readFileSync(join(dir, file), "utf8").trim())) throw new Error(`Missing license text for ${name}@${pkg.version}`);
      const target = join(dest, `${name}@${pkg.version}`);
      mkdirSync(target, { recursive: true });
      for (const file of notices) copyFileSync(join(dir, file), join(target, file));
      missing.delete(pkg.version);
    }
    if (missing.size) throw new Error(`Missing installed versions of ${name}: ${[...missing].join(", ")}`);
  }
}
