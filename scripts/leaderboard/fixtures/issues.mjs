// Synthetic organizer snapshots. No network access or GitHub credentials.
import { fileURLToPath } from "node:url";
import { loadLevelFile } from "../../../packages/levels/dist/node.js";
import { issueBody } from "../board.mjs";

export function strategies(level) {
  const line = "DIGEST(oil).view { meta, _f -> meta.id }";
  return {
    digest: level.solution,
    separator: level.solution.replace(line, "separated = SEPARATE(oil)\n    separated.treated.view { meta, _f -> meta.id }"),
    boom: level.solution.replace(line, "booms = BRAID(channel.of('hair_boom')).map { f -> new groovy.json.JsonSlurper().parseText(f.text) }.flatten()\n    absorbed = ABSORB(oil, booms)\n    absorbed.treated.view { meta, _f -> meta.id }"),
  };
}

export async function examples() {
  const { level } = await loadLevelFile(fileURLToPath(new URL("../../../levels/act-04-the-stations/08-choose-treatment.yaml", import.meta.url)));
  const { digest, separator, boom } = strategies(level);
  return [digest, separator, boom, "workflow { println 'A01' }"].map((code, index) => ({
    number: index + 1,
    title: "[4.8] River",
    user: { login: ["Saule", "Aulne", "Peuplier", "Orme"][index] },
    created_at: "2026-12-15T10:00:00Z",
    updated_at: "2026-12-15T10:00:00Z",
    body: issueBody(code),
  }));
}

if (import.meta.main) console.log(JSON.stringify(await examples()));
