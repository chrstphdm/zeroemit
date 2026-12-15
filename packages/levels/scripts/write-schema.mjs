// Writes schemas/level.schema.json from the TypeBox definitions (built in dist/).
// The CI job `test` fails when the committed file differs from what this script writes
// (`pnpm schema:write && git diff --exit-code schemas/level.schema.json`).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { levelJsonSchema } from "../dist/index.js";

const target = fileURLToPath(new URL("../../../schemas/level.schema.json", import.meta.url));
writeFileSync(target, `${JSON.stringify(levelJsonSchema(), null, 2)}\n`);
console.log(`wrote ${target}`);
