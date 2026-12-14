// Manifest-level architecture guard. Source imports and theme independence
// require separate checks; dev-only dependencies are not production dependencies.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const allowed = new Map([
  ["@zeroemit/sim", []],
  ["@zeroemit/levels", []],
  ["@zeroemit/stations", []],
  ["@zeroemit/cli", ["@zeroemit/levels", "@zeroemit/stations", "@zeroemit/sim"]],
  ["@zeroemit/game", ["@zeroemit/levels", "@zeroemit/sim", "@zeroemit/stations"]],
]);

function violations(manifests) {
  const internal = new Set(manifests.map((m) => m.name));
  const errors = [];
  for (const manifest of manifests) {
    const permitted = allowed.get(manifest.name);
    if (!permitted) {
      errors.push("No architecture policy for " + manifest.name);
      continue;
    }
    const deps = Object.assign({}, manifest.dependencies, manifest.optionalDependencies, manifest.peerDependencies);
    for (const name of Object.keys(deps)) {
      if ((internal.has(name) || name.startsWith("@zeroemit/")) && !permitted.includes(name)) {
        errors.push(manifest.name + " must not depend on " + name + " in production");
      }
    }
  }
  return errors;
}

// Positive and negative controls for the checker itself.
assert.deepEqual(violations([{ name: "@zeroemit/game", dependencies: { "@zeroemit/sim": "workspace:*" } }]), []);
assert.equal(violations([{ name: "@zeroemit/sim", dependencies: { "@zeroemit/game": "workspace:*" } }]).length, 1);
assert.equal(violations([{ name: "@zeroemit/sim", optionalDependencies: { "@zeroemit/levels": "workspace:*" } }]).length, 1);
assert.equal(violations([{ name: "@zeroemit/sim", peerDependencies: { "@zeroemit/game": "workspace:*" } }]).length, 1);
assert.deepEqual(violations([{ name: "@zeroemit/sim", devDependencies: { "@zeroemit/levels": "workspace:*" } }]), []);
assert.equal(violations([{ name: "@zeroemit/new-package" }]).length, 1);

const dir = fileURLToPath(new URL("../packages/", import.meta.url));
const manifests = readdirSync(dir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => JSON.parse(readFileSync(join(dir, entry.name, "package.json"), "utf8")));
const errors = violations(manifests);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Architecture: " + manifests.length + " package manifests checked; six self-checks passed.");
  await import("./check-source-boundaries.mjs");
}
