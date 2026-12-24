// Exercise the shipped application through the editor, without seeding saved progress.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { loadPack } from "@zeroemit/levels/node";
import { levelFiles } from "@zeroemit/levels";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const pack = await loadPack("levels");
assert.deepEqual(pack.issues, []);
const levels = pack.levels.filter(({ file, level }) =>
  file.startsWith("act-") && level.mode === "browser"
).map(({ level }) => level).sort((a, b) => a.act - b.act || a.order - b.order);
// Fail even when a missing or unexpected act changes both the pack and the UI.
assert.deepEqual(levels.map(l => [l.act, l.order]), [6, 5, 7, 8, 6, 0, 0, 5].flatMap((count, i) =>
  Array.from({ length: count }, (_, j) => [i + 1, j + 1])));
assert.deepEqual(levels.slice(-6).map(l => l.id), [
  "mill-dispatch", "beach-readings", "fork-survey", "willow-sample", "drone-transect", "bridge-evidence",
]);
const acts = Array.from(new Set(levels.map(l => l.act)));
const answer = l => levelFiles(l, "solution").get(typeof l.solution !== "string" && Object.hasOwn(l.solution, "nextflow.config") ? "nextflow.config" : "main.nf");

// Exercise the real editor and run button as a separate path from one-click assistance.
const enterReferences = process.env.RC_ENTER_REFERENCES === "1";
const expectedScore = enterReferences ? 100 : 0;
const browser = await chromium.launch({
  channel: process.env.RC_BROWSER_CHANNEL,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [lang, width] of [["fr", 1100], ["en", 1440]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("requestfailed", request => console.error(request.url(), request.failure()));
    page.setDefaultTimeout(30000);
    try {
      await page.goto(process.env.GAME_URL);
      await page.locator(".welcome .go").click();
      await page.locator(".act-story .go").click();
      await page.locator(".langs button[lang=" + lang + "]").click();
      await page.locator("html[lang=" + lang + "]").waitFor();
      assert(await page.locator(".preferences").evaluate(row =>
        row.scrollWidth <= row.clientWidth && row.getBoundingClientRect().bottom <= innerHeight
      ), "Version or language selector clipped");
      await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated");
      await context.setOffline(true);
      await page.reload();
      await page.locator(".rail .act.now").waitFor();
      const unavailable = lang === "fr" ? "En chantier" : "Under construction";
      const label = lang === "fr" ? "Acte" : "Act";
      assert.deepEqual(await page.locator(".rail .act.off").evaluateAll(items => items.map(el => el.title)),
        [6, 7, 9, 10].map(n => label + " " + n + " · " + unavailable));
      assert.equal(await page.locator(".rail button.act").count(), acts.length);
      let epilogue;
      for (const level of levels) {
        const number = level.act + "." + level.order;
        await page.waitForFunction(value => document.querySelector("header.head .num")?.textContent === value, number);

        if (level.order === 1 && level.act !== 1) await page.locator(".act-story .go").click();
        assert.equal(await page.locator(".band .tile").count(), level.map.tiles.length, level.id);
        const code = answer(level);
        assert(code, level.id);
        if (enterReferences) {
          await page.locator(".cm-content").press("ControlOrMeta+a");
          await page.keyboard.insertText(code);
          await page.locator("button[aria-keyshortcuts$='+Enter']").click();
        } else {
          await page.locator("button.solution").click();
        }
        await page.locator(".success .stamp-num").waitFor();
        assert.equal(await page.locator(".stamp-num").innerText(), number);
        const score = await page.locator(".success .score .mono").innerText();
        assert.equal(score, String(expectedScore), level.id);
        console.log(lang, number, level.id);
        if (level === levels.findLast(item => item.act === level.act)) {
          const end = page.locator(".flow .buttons .ic").nth(2);
          if (await end.isVisible() && await end.isEnabled()) await end.click();
          if (level === levels.at(-1)) epilogue = await page.locator(".closing p").innerText();
          await page.locator(".closing .go").click();
        }
        if (level !== levels.at(-1)) await page.locator(".success-actions button").click();
      }
      const exportProgress = async () => {
        const download = page.waitForEvent("download");
        await page.locator(".keep-actions button").first().click();
        const saved = await (await download).path();
        const { readFile } = await import("node:fs/promises");
        return { saved, data: JSON.parse(await readFile(saved, "utf8")) };
      };
      const before = await exportProgress();
      assert.match(epilogue, /Rachel/);
      await page.reload();
      await page.locator(".level.current.done").waitFor();
      await page.locator(".closing-link").press("Enter");
      assert.equal(await page.locator(".closing p").innerText(), epilogue);
      await page.locator(".closing .go").click();
      assert.equal(await page.locator(".level.done").count(), levels.filter(l => l.act === levels.at(-1).act).length);
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      for (const file of ["build-info.json", "THIRD-PARTY-NOTICES.txt"]) {
        assert(await page.evaluate(async path => (await fetch(path)).ok, file), file);
      }
      const { saved, data } = await exportProgress();
      assert.deepEqual(data.exercises, before.data.exercises, "Rereading the ending changed progress");
      assert.equal(Object.keys(data.exercises).length, levels.length, "Unexpected certification after epilogue");
      for (const l of levels) {
        const savedLevel=data.exercises["zeroemit/"+l.id];
        assert.equal(savedLevel.best.score, expectedScore, l.id);
        assert.equal(savedLevel.best.code,answer(l),l.id);
        assert.equal(savedLevel.solutionUsed ?? false, !enterReferences, l.id);
      }
      const fresh = await browser.newContext({ viewport: {width, height: 900}, reducedMotion:"reduce" });
      const restored = await fresh.newPage();
      await restored.goto(process.env.GAME_URL);
      await restored.locator(".welcome .go").click();
      await restored.locator(".act-story .go").click();
      await restored.locator(".keep-actions input").setInputFiles(saved);
      await restored.locator("dialog button.ink").click();
      for (const act of acts) {
        const count = levels.filter(l => l.act === act).length;
        await restored.locator(".rail button.act").nth(acts.indexOf(act)).click({timeout:4000});
        await restored.waitForFunction(count => document.querySelectorAll(".level.done").length === count, count);
      }
      console.log(lang, levels.length, "certifications exported and imported in a new browser context");
      await fresh.close();
      assert.deepEqual(errors, []);
      console.log(lang, levels.length, "levels passed offline, progress and locale preserved");
    } catch (error) {
      console.error(page.url(), errors, (await page.locator("body").innerText()).slice(-800));
      if (process.env.RC_FAILURE_SCREENSHOT) await page.screenshot({ path: process.env.RC_FAILURE_SCREENSHOT }).catch(() => {});
      throw error;
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
