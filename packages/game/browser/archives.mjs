// Verify two trusted, extracted builds on the same origin. Use fresh browser
// profiles and the game's own update button, never clear browser storage.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const builds = await Promise.all(process.argv.slice(2).map(async dir => {
  const info = JSON.parse(await readFile(join(dir, "build-info.json"), "utf8"));
  assert.match(info.commit, /^[a-f0-9]{40}$/);
  assert(!info.rehearsal);
  return { dir, commit: info.commit.slice(0, 12) };
}));
assert.equal(builds.length, 2, "Pass previous and current extracted game directories");
const [previous, current] = builds;
assert.notEqual(previous.commit, current.commit);
let active = previous;

const types = {
  ".mp3": "audio/mpeg", ".js": "text/javascript", ".css": "text/css", ".html": "text/html",
  ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2",
};
const server = createServer(async (req, res) => {
  const name = req.url.split("?")[0].slice(1) || "index.html";
  if (!/^(assets\/)?[\w.-]+$/.test(name) || name.includes("..")) return res.writeHead(404).end();
  try {
    const data = await readFile(join(active.dir, name));
    res.setHeader("Content-Type", types[extname(name)] ?? "text/plain");
    res.setHeader("Cache-Control", name === "sw.js" ? "no-cache" : "public, max-age=3600");
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});

const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = "http://127.0.0.1:" + server.address().port;
  const page = await browser.newPage({ locale: "fr", reducedMotion: "reduce" });
  // The previous beta used an inline <details> with the same class and open attribute.
  await page.addLocatorHandler(page.locator("dialog.act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const visible = version => page.locator(".build-info").filter({ hasText: version.commit }).waitFor();
  const editor = page.locator(".cm-content");
  await page.goto(address + "/#/a-tile-reading");
  await visible(previous);
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated");
  await page.locator("button.solution").click();
  await page.locator(".success-actions button").click();
  await page.locator(".head .num").filter({ hasText: "1.2" }).waitFor();
  await page.locator(".langs button[lang=en]").click();
  await page.reload();
  await visible(previous);
  const draft = (await editor.innerText()).trimEnd() + "\n// Keep this draft";
  await editor.press("ControlOrMeta+a");
  await page.keyboard.insertText(draft);
  for (const target of [current, previous, current]) {
    const before = active;
    active = target;
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
    const button = page.locator(".notice.update button");
    await button.waitFor();
    await visible(before);
    if (target === previous) {
      // Return to the prologue while the update is waiting. Check Reload
      // against a different bundle, then resume the same unfinished level.
      await page.locator(".rail .mark").click();
      const reload = page.locator(".welcome .update button");
      assert.match(await reload.innerText(), /Reload/);
      await Promise.all([page.waitForEvent("load"), reload.click()]);
      const resume = page.locator(".welcome .go").first();
      assert.match(await resume.innerText(), /Resume\s+1\.2/);
      assert.equal(await reload.count(), 0);
      await resume.click();
    } else {
      await button.click();
    }
    await visible(target);
    await page.context().setOffline(true);
    await page.reload();
    await visible(target);
    assert.equal(await page.locator(".head .num").innerText(), "1.2");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.equal((await editor.innerText()).trimEnd(), draft);
    const downloaded = page.waitForEvent("download");
    await page.locator(".keep-actions button").first().click();
    const saved = JSON.parse(await readFile(await (await downloaded).path(), "utf8"));
    assert.equal(saved.exercises["zeroemit/a-tile-reading"].best.score, 0);
    assert.equal(saved.exercises["zeroemit/a-tile-reading"].done, true);
    assert.equal(saved.exercises["zeroemit/pollutants-map"].draft.trimEnd(), draft);
    await page.context().setOffline(false);
    console.log(before.commit, "->", target.commit, "offline draft, locale and certification preserved");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
