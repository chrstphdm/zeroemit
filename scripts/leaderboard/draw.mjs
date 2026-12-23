import { randomInt } from "node:crypto";
import { closeSync, constants, fstatSync, fsyncSync, openSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { exactFields } from "./board.mjs";
import { weeklyRound } from "./week.mjs";

const root = realpathSync(resolve(import.meta.dirname, "../.."));
const level = "choose-treatment";
const variants = 3;

function closedWeek(date) {
  const round = weeklyRound(date);
  if (round.week >= weeklyRound().week) throw new Error("Week still open");
  return round;
}

// The child can read selected source and build directories. Keep the draw out
// of the entire project, including when a parent directory is a symlink.
function privatePath(filename) {
  const dir = realpathSync(dirname(resolve(filename)));
  const path = relative(root, dir);
  if (path !== ".." && !path.startsWith(".." + sep)) throw new Error("Store draws outside the project");
  return join(dir, basename(filename));
}

// A different seed alone does not guarantee different sites. Check the real
// generator and exclude the public rehearsal seeds as well as the public map.
function surveyGuard(round, survey) {
  const used = new Set([round.publicSeed, ...round.seeds]);
  const sites = new Set(survey(round.publicSeed).tiles.map(tile => tile.tile));
  return seed => {
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || used.has(seed)) return false;
    const ids = survey(seed).tiles.map(tile => tile.tile);
    if (ids.some(id => sites.has(id))) return false;
    used.add(seed);
    for (const id of ids) sites.add(id);
    return true;
  };
}

export function createDraw(filename, date, survey) {
  const round = closedWeek(date);
  const target = privatePath(filename);
  const accept = surveyGuard(round, survey);
  const seeds = [];
  for (let attempt = 0; seeds.length < variants && attempt < 32; attempt++) {
    const seed = randomInt(2 ** 32);
    if (accept(seed)) seeds.push(seed);
  }
  if (seeds.length !== variants) throw new Error("Insufficient independent surveys");
  const record = { format: 1, level, week: round.week, seeds };
  const fd = openSync(target, "wx", 0o600);
  try {
    writeFileSync(fd, JSON.stringify(record) + "\n");
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

export function readDraw(filename, survey) {
  const fd = openSync(privatePath(filename), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  let record;
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.geteuid() || (stat.mode & 0o077) || stat.size > 1024) {
      throw new Error("Expected a private draw");
    }
    record = JSON.parse(readFileSync(fd, "utf8"));
  } finally {
    closeSync(fd);
  }
  if (!exactFields(record, ["format", "level", "week", "seeds"]) || record.format !== 1 || record.level !== level ||
      !Array.isArray(record.seeds) || record.seeds.length !== variants) throw new Error("Invalid draw");
  const round = closedWeek(record.week);
  if (record.week !== round.week || !record.seeds.every(surveyGuard(round, survey))) throw new Error("Invalid surveys");
  return { week: round.week, publicSeed: round.publicSeed, seeds: record.seeds };
}
