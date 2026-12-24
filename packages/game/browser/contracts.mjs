// Revisit a level from a completed campaign, then supply the edits as a learner would.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { loadPack } from "@zeroemit/levels/node";
import { levelFiles } from "@zeroemit/levels";

const { chromium, expect } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const { levels } = await loadPack("levels");
const source = (id, variant = "solution") =>
  levelFiles(levels.find(({ level }) => level.id === id).level, variant).get("main.nf").trimEnd();
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL, args: ["--mute-audio"] });
try {
  for (const [lang, width, height] of [["fr", 1100, 600], ["en", 1366, 768]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    await page.addInitScript(({ ids, lang }) => {
      const exercises = Object.fromEntries(ids.map(id => ["zeroemit/" + id, { done: true, hints: 0 }]));
      localStorage.setItem("zeroemit:progress:v1", JSON.stringify({ format: 1, packs: [], exercises, lang, act: 4 }));
    }, { ids: levels.map(({ level }) => level.id), lang });
    const editor = page.locator(".cm-content");
    const files = page.locator(".file select");
    const rules = page.locator("#pane-results .checks");
    const open = async id => {
      await page.goto(new URL("#/" + id, process.env.GAME_URL).href);
      await page.locator("#tab-results").click();
      await expect(rules).toBeVisible();
    };
    const submit = async code => {
      await editor.press("ControlOrMeta+a");
      await page.keyboard.insertText(code);
      await page.locator("button[aria-keyshortcuts$='+Enter']").click();
      await page.locator('.console[aria-busy="false"] h2').filter({ hasText: /^Console$/ }).waitFor();
      const end = page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" });
      if (await end.isVisible() && await end.isEnabled()) await end.click();
      await page.locator("#tab-results").click();
      await expect(rules.locator(".check .state").first()).toBeVisible();
    };

    await open("first-treatment");
    const direct = source("first-treatment");
    await submit(direct.replace("path 'treated.json'", "path 'TODO.json'"));
    await expect(page.locator(".console .explain")).toContainText(/--out.*output:/);
    await submit(direct.replace("SIEVE(readings).view", "treated = SIEVE(readings)\n    treated.view"));
    await expect(page.locator(".success")).toBeVisible();
    for (const [id, value] of [["A01", 10], ["A02", 28]]) {
      await files.selectOption(id + " · treated.json");
      const data = JSON.parse(await page.locator(".supplied pre").innerText());
      assert.equal(data.tile, id);
      assert.equal(data.pollutants.plastics, value);
      await files.selectOption("");
    }
    await submit(direct);
    await expect(page.locator(".success")).toBeVisible();

    await open("gather-the-booms");
    const compost = page.locator(".work > details").filter({ hasText: "COMPOST" });
    for (const variant of ["starter", "solution"]) {
      await submit(source("gather-the-booms", variant));
      await expect(compost).toHaveCount(1);
      const staged = compost.locator(":scope > p").nth(1);
      await expect(staged).toContainText(variant === "starter" ? "soaked.json" : /soaked1.json.*soaked2.json.*soaked3.json/);
    }

    await open("the-land-register");
    await expect(rules).toContainText("join");
    for (const id of ["fork-survey", "bridge-evidence"]) {
      await open(id);
      const prompt = lang === "fr" ? "Une correspondance" : "One match";
      await expect(rules).toContainText(prompt);
      await expect(rules).not.toContainText("join");
      await submit(source(id, "starter"));
      await expect(rules).toContainText(prompt);
      await submit(source(id));
      await expect(page.locator(".success")).toBeVisible();
      await expect(rules).toContainText("join");
    }
    assert.deepEqual(errors, []);
    console.log(lang, "sieve, compost and matching contracts passed");
    await page.close();
  }
} finally {
  await browser.close();
}
