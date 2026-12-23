// Fixed challenge and GitHub issue form. Only the event supplies the login.
// Neither the score nor the variants are fields of the submitted form.
const level = "choose-treatment";
const opening = "### Pipeline Nextflow\n\n```nextflow\n";
const closing = "\n```";
const axes = ["depollution", "wallTime", "cost", "residue"];
export const maxEntries = 32;
export const maxBatchBytes = 512 * 1024;
const maxCodeBytes = 32 * 1024;

export function issueBody(code) {
  return opening + code + closing;
}

export function exactFields(obj, fields) {
  return obj !== null && typeof obj === "object" && !Array.isArray(obj)
    && Object.keys(obj).length === fields.length && fields.every((key) => Object.hasOwn(obj, key));
}

export function parseIssue(issue) {
  if (!exactFields(issue, ["login", "body"])) return null;
  const { login, body } = issue;
  if (typeof login !== "string" || login.length > 39 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(login)) return null;
  if (typeof body !== "string" || Buffer.byteLength(body) > 2 * maxCodeBytes + 128) return null;
  const normalized = body.replaceAll("\r\n", "\n").replace(/\n$/, "");
  if (!normalized.startsWith(opening) || !normalized.endsWith(closing)) return null;
  const code = normalized.slice(opening.length, -closing.length);
  if (!code.trim() || !code.isWellFormed() || code.includes("```") || Buffer.byteLength(code) > maxCodeBytes
    || /[\x00-\x08\x0b-\x1f\x7f]/.test(code)) return null;
  return { login: login.toLowerCase(), code };
}

export function validScore(score) {
  return exactFields(score, axes) && axes.every((axis) => Number.isFinite(score[axis]) && score[axis] >= 0);
}

// A player may earn their best time and their lowest cost with different runs.
export function leaderboard(results) {
  const rankings = {};
  for (const axis of axes) {
    const best = new Map();
    const direction = axis === "depollution" ? -1 : 1;
    for (const { login, score } of results) {
      const value = score[axis];
      if (!best.has(login) || direction * (value - best.get(login)) < 0) best.set(login, value);
    }
    rankings[axis] = Array.from(best, ([login, value]) => ({ login, value }))
      .sort((a, b) => direction * (a.value - b.value) || (a.login < b.login ? -1 : a.login > b.login ? 1 : 0));
  }
  return { format: 1, level, rankings };
}
