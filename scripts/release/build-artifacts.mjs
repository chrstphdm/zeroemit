#!/usr/bin/env node
// Release artifacts of the browser game (docs/RELEASING.md, ADR 0030).
//
// Expects `pnpm build` to have run. Writes into release-out/:
//   zeroemit-<version>.zip              the static game and license notices, reproducible
//   zeroemit-<version>.cdx.json         CycloneDX SBOM of the game and its dependencies
//   zeroemit-<version>.licenses.json    licenses of the production dependencies (pnpm licenses)
//   zeroemit-<version>.manifest.json    build manifest: version, commits, components, toolchain, checksums
//   SHA256SUMS                          checksums of every file above
//
// Reproducible: no wall-clock time is recorded; file times in the ZIP are the commit time
// (SOURCE_DATE_EPOCH), entries are sorted, modes are normalised. Rebuilding the same commit
// with the same lockfile and toolchain gives the same ZIP bytes.
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { gameLicenses, stageLicenses } from "./licenses.mjs";

const root = new URL("../..", import.meta.url).pathname;
const out = join(root, "release-out");
const dist = join(root, "packages/game/dist");

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: "utf8", ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed (${r.status}):\n${r.stderr}${r.stdout}`);
  return r.stdout.trim();
}
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version;
const commit = run("git", ["rev-parse", "HEAD"]);
if (run("git", ["status", "--porcelain", "--untracked-files=no"]) !== "") {
  throw new Error("The working tree has uncommitted changes: a release is built from a commit, nothing else.");
}
if (!existsSync(join(dist, "build-info.json"))) throw new Error("packages/game/dist is missing or stale: run `pnpm build` first.");
const built = JSON.parse(readFileSync(join(dist, "build-info.json"), "utf8"));
if (built.commit !== commit || built.version !== version) {
  throw new Error(`packages/game/dist was built from ${built.version} ${built.commit}, not ${version} ${commit}: run \`pnpm build\` again.`);
}
const epoch = Number(process.env.SOURCE_DATE_EPOCH ?? run("git", ["log", "-1", "--format=%ct", commit]));
const components = JSON.parse(readFileSync(join(root, "release/components.json"), "utf8"));
delete components.$comment;

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const base = `zeroemit-${version}`;

// 1. Reproducible ZIP: copy, normalise times and modes, add sorted entries without extra fields.
const stage = join(out, ".stage", base);
cpSync(dist, stage, { recursive: true });
const licenses = gameLicenses(run);
stageLicenses(root, stage, licenses);
const files = walk(stage).map((p) => relative(join(out, ".stage"), p)).sort();
for (const f of files) {
  chmodSync(join(out, ".stage", f), 0o644);
  utimesSync(join(out, ".stage", f), epoch, epoch);
}
const zip = join(out, `${base}.zip`);
run("zip", ["-X", "-D", "-q", zip, "-@"], { cwd: join(out, ".stage"), input: files.join("\n") + "\n", env: { ...process.env, TZ: "UTC" } });
rmSync(join(out, ".stage"), { recursive: true, force: true });

// 2. SBOM (CycloneDX) and licenses of the game's production dependencies, from the lockfile.
writeFileSync(join(out, `${base}.cdx.json`), run("pnpm", ["--filter", "@zeroemit/game", "sbom", "--sbom-format", "cyclonedx", "--sbom-type", "application", "--lockfile-only"]) + "\n");
// pnpm lists the store paths of each package: machine-specific, so they are dropped.
for (const entries of Object.values(licenses)) for (const entry of entries) delete entry.paths;
writeFileSync(join(out, `${base}.licenses.json`), JSON.stringify(licenses, null, 2) + "\n");

// 3. Build manifest.
const ciRun = process.env.GITHUB_RUN_ID
  ? { url: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`, attempt: Number(process.env.GITHUB_RUN_ATTEMPT ?? 1) }
  : null;
const artifacts = readdirSync(out).sort().map((name) => ({ name, bytes: statSync(join(out, name)).size, sha256: sha256(join(out, name)) }));
const manifest = {
  schema: "zeroemit.build-manifest/1",
  product: "zeroemit",
  version,
  game: { commit, commitShort: commit.slice(0, 12), sourceDateEpoch: epoch },
  components,
  toolchain: { node: process.version, pnpm: run("pnpm", ["--version"]), packageManager: pkg.packageManager, platform: `${process.platform}-${process.arch}` },
  dependencies: { lockfile: "pnpm-lock.yaml", lockfileSha256: sha256(join(root, "pnpm-lock.yaml")), sbom: `${base}.cdx.json`, licenses: `${base}.licenses.json` },
  verification: { ciRun, gates: (process.env.ZEROEMIT_GATES ?? "").split(",").filter(Boolean) },
  artifacts,
};
writeFileSync(join(out, `${base}.manifest.json`), JSON.stringify(manifest, null, 2) + "\n");

// 4. Checksums of everything, manifest included.
const sums = readdirSync(out).filter((n) => n !== "SHA256SUMS").sort().map((n) => `${sha256(join(out, n))}  ${n}`);
writeFileSync(join(out, "SHA256SUMS"), sums.join("\n") + "\n");
console.log(`release-out/: ${readdirSync(out).sort().join(", ")}`);
