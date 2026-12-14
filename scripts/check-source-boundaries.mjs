// Production imports, including type-only and re-export declarations.
// Package-name imports are checked against the manifest; cross-package
// relative paths and aliases must use an explicitly exported public entry point.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = fileURLToPath(new URL("../", import.meta.url));
const requireGame = createRequire(join(root, "packages/game/package.json"));
// TypeScript 7 at the workspace root is the native compiler, not the JS AST API.
// The game already pins the classic TypeScript 6 compiler for Svelte tooling.
const ts = requireGame("typescript");
const { parse: parseSvelte } = requireGame("svelte/compiler");

function imports(source, file) {
  const found = [];
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  function visit(node) {
    let literal;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) literal = node.moduleSpecifier;
    else if (ts.isExternalModuleReference(node)) literal = node.expression;
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) literal = node.argument.literal;
    else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))) literal = node.arguments[0];
    if (literal && ts.isStringLiteralLike(literal)) found.push(literal.text);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return found;
}

function sourceImports(source, file) {
  if (!file.endsWith(".svelte")) return imports(source, file);
  const ast = parseSvelte(source);
  return [ast.instance, ast.module].filter(Boolean).flatMap((script) =>
    imports(source.slice(script.content.start, script.content.end), file + ".ts"));
}

function belongs(file, folder) {
  const rel = relative(folder, file);
  return rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + sep));
}

function packageName(spec) {
  const parts = spec.split("/");
  return spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function importViolation(spec, from, packages, resolved) {
  const clean = spec.replace(/\?.*$/, "");
  const targetName = packageName(clean);
  const named = packages.find((p) => p.manifest.name === targetName);
  if (named && named !== from) {
    const m = from.manifest;
    const deps = { ...m.dependencies, ...m.optionalDependencies, ...m.peerDependencies };
    if (!Object.hasOwn(deps, targetName)) return "undeclared production dependency " + clean;
    const subpath = clean === targetName ? "." : "." + clean.slice(targetName.length);
    const exports = named.manifest.exports;
    if (subpath !== "." && (!exports || !Object.hasOwn(exports, subpath))) return "non-public package import " + clean;
    return null;
  }
  if (resolved) {
    const target = packages.find((p) => belongs(resolved, p.folder));
    if (target && target !== from) return "cross-package relative/alias import " + spec;
  }
  return null;
}

function* sources(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const file = join(folder, entry.name);
    if (entry.isDirectory()) yield* sources(file);
    else if (/\.(?:[cm]?[jt]sx?|svelte)$/.test(file) &&
      !/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file) && !file.endsWith(".d.ts")) yield file;
  }
}

// Test the actual parser and the boundary decision, independently of the repo.
assert.deepEqual(imports('import type {X} from "a"; export {Y} from "b"; type Z = import("c").T; import("d"); require("e"); // import "fake"', "self.ts"), ["a","b","c","d","e"]);
assert.deepEqual(sourceImports('<script lang="ts">import type { X } from "a";</script><div>hi</div>', "self.svelte"), ["a"]);
const a = { folder: resolve(root, "packages/a"), manifest: { name: "@zeroemit/a" } };
const b = { folder: resolve(root, "packages/b"), manifest: { name: "@zeroemit/b", exports: { ".": "./dist/index.js", "./public": "./dist/public.js" } } };
assert.ok(importViolation("@zeroemit/b", a, [a,b]));
assert.ok(importViolation("../b/src/index.js", a, [a,b], join(b.folder,"src/index.ts")));
assert.ok(importViolation("alias", a, [a,b], join(b.folder,"src/index.ts")));
a.manifest.dependencies = { "@zeroemit/b": "workspace:*" };
assert.equal(importViolation("@zeroemit/b/public", a, [a,b]), null);
assert.ok(importViolation("@zeroemit/b/private", a, [a,b]));

const packages = readdirSync(join(root, "packages"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => {
  const folder = join(root, "packages", e.name);
  const manifest = JSON.parse(readFileSync(join(folder,"package.json"),"utf8"));
  const config = ts.readConfigFile(join(folder,"tsconfig.json"),ts.sys.readFile);
  if (config.error) throw new Error("Cannot read TypeScript config: " + folder);
  const options = ts.parseJsonConfigFileContent(config.config,ts.sys,folder).options;
  return { folder, manifest, options };
});

let count = 0;
const errors = [];
for (const from of packages) {
  for (const file of sources(join(from.folder,"src"))) {
    count++;
    for (const spec of sourceImports(readFileSync(file,"utf8"),file)) {
      const clean = spec.replace(/\?.*$/, "");
      const target = clean.startsWith(".") || isAbsolute(clean)
        ? resolve(dirname(file),clean)
        : ts.resolveModuleName(clean,file,from.options,ts.sys).resolvedModule?.resolvedFileName;
      const problem = importViolation(spec,from,packages,target);
      if (problem) errors.push(relative(root,file) + ": " + problem);
    }
  }
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Architecture: " + count + " production source files checked; seven parser/boundary self-checks passed.");
}
