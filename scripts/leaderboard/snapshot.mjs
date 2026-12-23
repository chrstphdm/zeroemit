import { exactFields, maxEntries } from "./board.mjs";
import { weeklyRound } from "./week.mjs";

function during(time, week) {
  if (typeof time !== "string" || time.startsWith("0000") || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(time)) return false;
  const instant = new Date(time);
  return Number.isFinite(instant.getTime()) && instant.toISOString() === time.replace("Z", ".000Z")
    && weeklyRound(time.slice(0, 10)).week === week;
}

// Only the organizer supplies these six fields, never the player. A local
// snapshot tests the data path, it does not authenticate a GitHub account.
export function fromSnapshot(input, week) {
  if (!Array.isArray(input) || !input.length || input.length > maxEntries) throw new Error("Invalid snapshot");
  const seen = new Set();
  return input.map(issue => {
    if (!exactFields(issue, ["number", "title", "user", "created_at", "updated_at", "body"])
      || !Number.isSafeInteger(issue.number) || issue.number < 1
      || typeof issue.title !== "string" || !issue.title.startsWith("[4.8] ")
      || !exactFields(issue.user, ["login"])
      || !during(issue.created_at, week) || !during(issue.updated_at, week)
      || issue.updated_at < issue.created_at) return null;
    if (seen.has(issue.number)) throw new Error("Duplicate issue");
    seen.add(issue.number);
    return { login: issue.user.login, body: issue.body };
  });
}
