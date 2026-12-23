import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gameLicenses, stageLicenses } from "./licenses.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), "zeroemit-licenses-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("bundle includes project notices, grammar sources, client runtime and unmodified OFL texts", (t) => {
  const stage = temp(t);
  const licenses = gameLicenses((cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: "utf8" }));
  stageLicenses(root, stage, licenses);
  for (const file of ["NOTICE", "LICENSE-CONTENT", "LICENSE", "CREDITS.md"]) {
    assert.deepEqual(readFileSync(join(stage, file)), readFileSync(join(root, file)));
  }
  for (const file of ["ScriptParser.g4", "ScriptLexer.g4"]) {
    assert.deepEqual(readFileSync(join(stage, "licenses/nextflow", file)), readFileSync(join(root, "packages/sim/grammar", file)));
  }
  const packages = Object.values(licenses).flat();
  for (const name of ["svelte", "clsx", "esm-env", "antlr4ng"]) assert.ok(packages.some((pkg) => pkg.name === name), name);
  for (const name of ["@fontsource-variable/jost", "@fontsource/jetbrains-mono", "@fontsource/silkscreen"]) {
    const { versions, paths } = packages.find((pkg) => pkg.name === name);
    const text = readFileSync(join(stage, "licenses", `${name}@${versions[0]}`, "LICENSE"), "utf8");
    assert.equal(text, readFileSync(join(paths[0], "LICENSE"), "utf8"));
    assert.match(text, /SIL OPEN FONT LICENSE Version 1\.1/);
  }
});

test("incomplete or empty license texts stop the build", (t) => {
  const dir = temp(t);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "fixture", version: "1.0.0" }));
  writeFileSync(join(dir, "NOTICE"), "notice only");
  const licenses = { MIT: [{ name: "fixture", versions: ["1.0.0"], paths: [dir] }] };
  assert.throws(() => stageLicenses(root, temp(t), licenses), /Missing license text/);
  writeFileSync(join(dir, "LICENSE"), " ");
  assert.throws(() => stageLicenses(root, temp(t), licenses), /Missing license text/);
});
