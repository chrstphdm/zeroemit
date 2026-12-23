// Fixed local test scenarios. No submitted input is ever evaluated here.
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";

const mode = readFileSync(0, "utf8");
if (mode === "slow") {
  setTimeout(() => process.stdout.write("late"), 5_000);
} else if (mode === "limit" || mode === "verbose") {
  process.stdout.write("x".repeat(mode === "limit" ? 1024 : 1025));
} else if (mode === "permissions") {
  const has = (scope, resource) => process.permission.has(scope, resource);
  const permissions = {
    heapLimit: process.execArgv.includes("--max-old-space-size=128"),
    inspector: has("inspector"),
    secret: Object.hasOwn(process.env, "ZEROEMIT_TEST_SECRET"),
    repository: has("fs.read", process.cwd() + "/.git/config"),
    challenge: has("fs.read", process.cwd() + "/levels/act-04-the-stations/08-choose-treatment.yaml"),
    otherLevels: has("fs.read", process.cwd() + "/levels/pack.yaml"),
    write: has("fs.write"), child: has("child"), worker: has("worker"), addons: has("addons"),
  };
  if (process.platform === "darwin") {
    const server = createServer();
    server.once("error", (e) => process.stdout.write(JSON.stringify({ ...permissions, network: e.code !== "EPERM" })));
    server.listen(0, "127.0.0.1", () => {
      server.close();
      process.stdout.write(JSON.stringify({ ...permissions, network: true }));
    });
  } else {
    process.stdout.write(JSON.stringify({ ...permissions, network: Object.values(networkInterfaces()).flat().length > 0 }));
  }
}
