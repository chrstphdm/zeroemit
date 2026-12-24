// Run after a game build. Exercise the real worker against an HTTP cache that
// considers the previous prologue fresh for another hour.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { waitForOfflineReady } from "./offline-ready.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const worker = await readFile(new URL("../dist/sw.js", import.meta.url));
let edition = "old";
const server = createServer((request, response) => {
  if (request.url === "/sw.js") {
    response.setHeader("Content-Type", "text/javascript");
    response.end(worker);
    return;
  }
  response.setHeader("Cache-Control", "public, max-age=3600");
  response.setHeader("Content-Type", "text/html");
  // Make registration finish before the new HTML has entered the cache.
  if (edition === "new" && request.url === "/index.html") {
    setTimeout(() => response.end("<title>new</title>"), 500);
    return;
  }
  response.end(`<title>${edition}</title>`);
});
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const root = `http://127.0.0.1:${server.address().port}/`;
  const page = await browser.newPage();
  await page.goto(root + "index.html");
  assert.equal(await page.title(), "old");
  edition = "new";
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("./sw.js");
  });
  await waitForOfflineReady(page);
  await page.context().setOffline(true);
  await page.goto(root);
  assert.equal(await page.title(), "new");
  console.log("The new offline shell replaces a still-fresh HTTP copy of the previous prologue.");
} finally {
  await browser.close();
  server.close();
}
