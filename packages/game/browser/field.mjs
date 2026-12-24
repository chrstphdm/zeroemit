// Follow a real draft, mission sheet and field delivery without importing a save.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [lang, width, height] of [["fr", 1100, 600], ["en", 1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.stack ?? e.message));
    const files = page.locator(".file select");
    const editor = page.locator(".cm-content");
    const reader = page.locator(".supplied");
    const solution = page.locator("button.solution");
    const end = page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" });
    const shot = async name => {
      if (process.env.RC_SCREENSHOTS) await page.screenshot({path:join(process.env.RC_SCREENSHOTS, lang + "-" + name + ".png")});
    };
    const open = async (id, act, order) => {
      await page.goto("about:blank");
      await page.goto(new URL("#/" + id, process.env.GAME_URL).href);
      await page.locator(".langs button[lang=" + lang + "]").click();
      for (let i = 1; i <= order; i++) {
        await page.locator(".head .num").filter({hasText:act + "." + i}).waitFor();
        if (i < order) {
          await solution.click();
          await page.locator(".success-actions button").click();
        }
      }
    };
    await open("one-then-fifty", 2, 4);
    for (const [when, amount] of [["before",15],["after",9]]) {
      await files.selectOption("map/pairs/A02_" + when + ".json");
      assert.equal(JSON.parse(await reader.locator("pre").innerText()).pollutants.plastics, amount);
    }
    await open("skip-clean-tiles", 3, 2);
    const draft = await editor.innerText();
    // ResizeObserver first applies the console default to the new workspace.
    // Measure both views after that initial layout, as in the profile exercise.
    const codeHeight = async () => {
      await page.waitForFunction(() => {
        const work = document.querySelector(".work");
        return work.querySelector(".console").offsetHeight === Math.min(220, Math.round(work.clientHeight * .29));
      });
      return (await page.locator(".code").boundingBox()).height;
    };
    const before = await codeHeight();
    await files.selectOption("map/mission.csv");
    await reader.locator("table").waitFor();
    assert.equal(await reader.locator("tbody tr").count(), 4);
    assert.deepEqual(await reader.locator("th").allTextContents(), ["tile","zone","priority"]);
    assert.equal(await editor.isVisible(), false);
    assert.equal(await codeHeight(), before);
    await shot("sheet");
    await reader.locator("button").click();
    assert.match(await reader.locator("pre").innerText(), /^tile,zone,priority\nA01,A,high/);
    await files.selectOption("");
    assert.equal(await editor.innerText(), draft);
    await open("close-the-chain", 5, 6);
    assert.equal(await files.count(), 0);
    await page.locator("button[aria-keyshortcuts$='+Enter']").click();
    await end.click();
    await page.locator(".checks .check.ko").first().waitFor();
    await files.waitFor();
    assert.deepEqual(await files.locator("option").allTextContents(), ["main.nf", "sample.csv"]);
    assert.equal(await page.locator(".success").count(), 0);
    await files.selectOption("sample.csv");
    assert.equal(await reader.locator("th").last().innerText(), "plastics");
    await files.selectOption("");
    await solution.click();
    await page.locator(".success").waitFor();
    await end.click();
    await page.locator(".closing .go").click();
    await files.waitFor();
    assert.deepEqual(await files.locator("option").allTextContents(), ["main.nf", "sample.csv", "order.csv", "receipt.csv"]);
    for (const [name, last] of [["sample","plastics"], ["order","action"], ["receipt","after"]]) {
      await files.selectOption(name + ".csv");
      assert.equal(await reader.locator("th").last().innerText(), last);
      assert.equal(await reader.locator("tbody tr").count(), 3);
      assert(await page.locator(".file").evaluate(el => el.scrollWidth <= el.clientWidth));
      await shot(name);
    }
    assert.deepEqual(await reader.locator("tbody tr").last().locator("td").allTextContents(), ["A03", "hold", "10", "10"]);
    await reader.locator("button").click();
    assert.equal(await reader.locator("pre").count(), 3);
    await files.selectOption("");
    await editor.press("ControlOrMeta+a");
    await page.keyboard.insertText("workflow {}");
    await files.waitFor({state:"detached"});
    // Edit just after running a longer chain, before the editor refreshes its plan.
    // Output tokens from the third station must never be drawn on the two-station plan.
    await editor.press("ControlOrMeta+a");
    await page.keyboard.insertText("workflow { channel.of(1).view() }");
    await page.waitForFunction(() => document.querySelectorAll(".flow .station").length === 2);
    await editor.press("ControlOrMeta+a");
    await page.keyboard.insertText("workflow { channel.of(1).map { x -> x + 1 }.map { x -> x + 1 } }");
    await editor.press("ControlOrMeta+Enter");
    await end.click();
    await page.locator(".flow .token").first().waitFor();
    await editor.press("End");
    await editor.press("Space");
    await page.locator(".flow .token").first().waitFor({ state: "detached" });
    await page.locator(".flow .station").nth(2).waitFor();
    assert.deepEqual(errors, []);
    console.log(lang, width, "paired readings, CSV, raw task files, receipt and edited draft verified");
    await page.close();
  }
} finally {
  await browser.close();
}
