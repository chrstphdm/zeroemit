// Run against the built game with the Playwright installation used for the RC.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { loadPack } from "@zeroemit/levels/node";
import { levelFiles } from "@zeroemit/levels";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const pack = await loadPack("levels");
assert.deepEqual(pack.issues, []);
const answer = (id) => levelFiles(pack.levels.find(({ level }) => level.id === id).level, "solution").get("main.nf");
const browser = await chromium.launch({
  channel: process.env.RC_BROWSER_CHANNEL,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ locale: "fr-FR", viewport: { width: 1100, height: 900 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const run = page.locator("button[aria-keyshortcuts$='+Enter']");
  const solution = page.locator("button.solution");
  const score = page.locator(".success .score .mono");
  const enter = async (code) => {
    await page.locator(".cm-content").press("ControlOrMeta+a");
    await page.keyboard.insertText(code);
    await run.click();
  };
  await page.goto(process.env.GAME_URL ?? "http://127.0.0.1:4173/");
  await page.locator(".welcome .go").click();
  await page.locator(".act-story .go").click();
  await solution.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert(await page.locator(".file").evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.equal(await solution.innerText(), "Solution · 0 pt");

  // A correct answer entered manually still earns full credit.
  await enter(answer("a-tile-reading"));
  await score.waitFor();
  assert.equal(await score.innerText(), "100");
  await solution.press("Enter");
  await page.waitForFunction(() => document.querySelector(".success .score .mono")?.textContent === "0");
  const next = page.locator(".success-actions button");
  assert(await next.evaluate(button =>
    button.getBoundingClientRect().right <= button.closest(".success").getBoundingClientRect().right
  ), "Next level button clipped");
  await next.click();
  await page.waitForFunction(() => document.querySelector("header.head .num")?.textContent === "1.2");
  await page.locator(".langs button[lang=en]").click();
  assert.equal(await solution.innerText(), "Solution · 0 pts");
  await solution.click();
  await score.waitFor();
  assert.equal(await score.innerText(), "0");
  const code = answer("pollutants-map");
  assert.equal((await page.locator(".cm-content").innerText()).trim(), code.trim());
  await page.reload();
  await page.locator(".level.current.done").waitFor();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Reset code" }).click();
  await enter(code + "\n");
  await score.waitFor();
  assert.equal(await score.innerText(), "0");
  const file = page.waitForEvent("download");
  await page.locator(".keep-actions button").first().click();
  const { exercises } = JSON.parse(await readFile(await (await file).path(), "utf8"));
  assert.equal(exercises["zeroemit/a-tile-reading"].best.score, 100);
  assert.equal(exercises["zeroemit/pollutants-map"].best.score, 0);
  assert.equal(exercises["zeroemit/pollutants-map"].solutionUsed, true);
  assert.deepEqual(errors, []);
  console.log("One-click solution, unlocking, manual score, prior best, reset, reload and export passed.");
} finally {
  await browser.close();
}
