import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const readable = [
  "package.json", "levels/act-04-the-stations/08-choose-treatment.yaml", "node_modules/.pnpm",
  "packages/game/browser/entry.ts", "packages/game/src/lib/competition.ts",
  ...["game", "sim", "levels", "stations"].flatMap((pkg) =>
    ["package.json", "node_modules", "dist"].map((item) => `packages/${pkg}/${item}`)),
];

// Node 24 permissions alone do not block network sockets. Never start a plain
// Node process if the OS cannot provide the additional network restriction.
function isolatedCommand() {
  switch (process.platform) {
    case "darwin":
      return ["/usr/bin/sandbox-exec", "-p", "(version 1)(allow default)(deny network*)(deny file-write*)"];
    case "linux":
      return ["/usr/bin/unshare", "--user", "--map-current-user", "--net", "--"];
    default:
      throw new Error("Network isolation unavailable");
  }
}

// Only trusted, fixed script paths are passed here. Player input travels on
// stdin and can never become an argument, a file name or an environment value.
export function restrictedNode(script, input, timeout = 8_000) {
  const [runner, ...prefix] = isolatedCommand();
  const args = [
    ...prefix, process.execPath, "--permission", "--experimental-strip-types", "--no-addons",
    "--disable-sigusr1", "--no-global-search-paths", "--disallow-code-generation-from-strings",
    "--max-old-space-size=128", ...readable.map((path) => `--allow-fs-read=${resolve(root, path)}`), script,
  ];
  const child = spawnSync(runner, args, {
    cwd: root, shell: false, env: {}, input, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"],
    timeout, killSignal: "SIGKILL", maxBuffer: 1024,
  });
  if (child.error?.code === "ETIMEDOUT" || child.error?.code === "ENOBUFS") return null;
  if (child.error || child.status !== 0) throw new Error("Isolated process unavailable");
  return child.stdout;
}
