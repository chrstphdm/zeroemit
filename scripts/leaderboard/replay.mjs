import { resolve } from "node:path";
import { issueBody, leaderboard, maxBatchBytes, maxEntries, parseIssue, validScore } from "./board.mjs";
import { restrictedNode } from "./isolation.mjs";

const worker = resolve(import.meta.dirname, "worker.mjs");
// Reproducible local rehearsal. No repository secrets or weekly challenge.
const localSeeds = [17, 52, 97];

export function replay(issues) {
  if (!Array.isArray(issues) || issues.length < 1 || issues.length > maxEntries) throw new Error("Invalid batch");
  const results = [];
  for (const issue of issues) {
    const submission = parseIssue(issue);
    if (!submission) continue;
    const { login, code } = submission;
    const output = restrictedNode(worker, JSON.stringify({ code, seeds: localSeeds }));
    if (output === null) continue;
    const score = JSON.parse(output);
    if (validScore(score)) results.push({ login, score });
  }
  return { board: leaderboard(results), rejected: issues.length - results.length };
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

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 2 && args[0] === "--example") {
      const issue = { login: args[1], body: issueBody(await readInput()) };
      if (!parseIssue(issue)) throw new Error("Invalid example");
      console.log(JSON.stringify([issue]));
    } else {
      if (args.length) throw new Error("Unsupported arguments");
      const { board, rejected } = replay(JSON.parse(await readInput()));
      console.log(JSON.stringify(board, null, 2));
      if (rejected) console.error(`Rejected submissions: ${rejected}`);
    }
  } catch {
    console.error("Replay unavailable. Check the batch, build and OS isolation.");
    process.exitCode = 1;
  }
}
