import { resolve } from "node:path";
import { issueBody, leaderboard, maxBatchBytes, maxEntries, parseIssue, validScore } from "./board.mjs";
import { restrictedNode } from "./isolation.mjs";
import { createDraw, readDraw } from "./draw.mjs";
import { fromSnapshot } from "./snapshot.mjs";
import { weeklyRound } from "./week.mjs";

const worker = resolve(import.meta.dirname, "worker.mjs");
// Preserve the original four-map rehearsal when no week is requested.
const localSeeds = [17, 52, 97];

function survey(publicSeed) {
  const output = restrictedNode(worker, JSON.stringify({ mapOnly: true, publicSeed }));
  const map = output && JSON.parse(output);
  if (!map?.tiles) throw new Error("Weekly map unavailable");
  return map;
}

export function replay(issues, round) {
  if (!Array.isArray(issues) || issues.length < 1 || issues.length > maxEntries) throw new Error("Invalid batch");
  const { publicSeed, seeds } = round ?? { seeds: localSeeds };
  const results = [];
  for (const issue of issues) {
    const submission = parseIssue(issue);
    if (!submission) continue;
    const { login, code } = submission;
    const output = restrictedNode(worker, JSON.stringify({ code, seeds, publicSeed }));
    if (output === null) continue;
    const score = JSON.parse(output);
    if (validScore(score)) results.push({ login, score });
  }
  const board = leaderboard(results);
  if (round) board.week = round.week;
  return { board, rejected: issues.length - results.length };
}

async function readInput() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > maxBatchBytes) throw new Error("Batch too large");
    chunks.push(chunk);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

async function main(args) {
  const snapshots = args[0] === "--issues";
  if (snapshots) args = args.slice(1);
  const [mode, option, date] = args;
  if (snapshots && mode !== "--weekly" && mode !== "--replay") throw new Error("Expected weekly replay");
  if (mode === "--example" && args.length === 2) {
    const issue = { login: option, body: issueBody(await readInput()) };
    if (!parseIssue(issue)) throw new Error("Invalid example");
    console.log(JSON.stringify([issue]));
    return;
  }
  let round;
  if (mode === "--draw" && args.length === 4 && args[2] === "--date") {
    createDraw(option, args[3], survey);
    return;
  }
  if (mode === "--replay" && args.length === 2) {
    round = readDraw(option, survey);
  } else if (args.length) {
    const validDateOption = args.length === 3 && option === "--date";
    if (!["--map", "--weekly"].includes(mode) || (args.length !== 1 && !validDateOption)) {
      throw new Error("Unsupported arguments");
    }
    round = weeklyRound(date);
    if (mode === "--map") {
      const { week, publicSeed } = round;
      console.log(JSON.stringify({ format: 1, level: "choose-treatment", week, publicSeed, map: survey(publicSeed) }, null, 2));
      return;
    }
  }
  const input = JSON.parse(await readInput());
  const { board, rejected } = replay(snapshots ? fromSnapshot(input, round.week) : input, round);
  console.log(JSON.stringify(board, null, 2));
  if (rejected) console.error(`Rejected submissions: ${rejected}`);
}

if (import.meta.main) {
  try {
    await main(process.argv.slice(2));
  } catch {
    console.error("Replay unavailable. Check the options, closed week, private draw, batch, build and OS isolation.");
    process.exitCode = 1;
  }
}
