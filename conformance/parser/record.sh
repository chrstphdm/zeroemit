#!/usr/bin/env bash
# Records what the real Nextflow says about every file of the parser corpus.
# Writes conformance/parser/expected.json: { "<file>": [{ severity, line, column, message }] }.
# Requires the pinned Nextflow (.nextflow-version) on the PATH, or NEXTFLOW=/path/to/nextflow.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
nextflow="${NEXTFLOW:-nextflow}"

want="$(tr -d '[:space:]' < "$root/.nextflow-version")"
got="$("$nextflow" -v 2>/dev/null || true)"
case "$got" in
  *"version ${want}"*) ;;
  *) echo "Nextflow ${want} required, found: '${got:-none}'" >&2; exit 1 ;;
esac

cd "$here"
# Agent mode changes the output format (docs/07-format-niveau.md).
output="$(NXF_AGENT_MODE=false NXF_ANSI_LOG=false "$nextflow" lint -o concise valid invalid 2>&1 || true)"

# shellcheck disable=SC2016 # JavaScript, not shell
printf '%s\n' "$output" | node --input-type=module -e '
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const text = readFileSync(0, "utf8").replace(/\x1b\[[0-9;]*[A-Za-z]/g, "");
const files = ["valid", "invalid"].flatMap((d) =>
  readdirSync(d, { recursive: true }).filter((f) => f.endsWith(".nf")).map((f) => `${d}/${f}`)).sort();
const expected = Object.fromEntries(files.map((f) => [f, []]));
for (const line of text.split("\n")) {
  const m = /^(Error|Warn)\s+(\S+?):(\d+):(\d+): (.*)$/.exec(line.trim());
  if (!m) continue;
  const [, severity, file, l, c, message] = m;
  if (!(file in expected)) throw new Error(`unexpected file in lint output: ${file}`);
  expected[file].push({ severity: severity.toLowerCase(), line: Number(l), column: Number(c), message });
}
writeFileSync("expected.json", JSON.stringify({ nextflow: process.argv[1], files: expected }, null, 2) + "\n");
console.log(`expected.json: ${files.length} files, ${Object.values(expected).flat().length} diagnostics`);
' "$want"
