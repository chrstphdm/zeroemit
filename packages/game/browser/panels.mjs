// Exercise all eight layouts in fresh desktop sessions, including a failed and an assisted run.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [lang, width, height] of [["fr",1100,600], ["en",1280,720], ["fr",1440,900], ["en",1920,1080]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(7500);
    await page.goto(new URL("#/beach-readings", process.env.GAME_URL).href);
    await page.locator(".langs button[lang=" + lang + "]").click();
    const flow = page.locator(".flow .station").first();
    const editor = page.locator(".cm-editor");
    await flow.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const draft = await editor.innerText();
    const ids = ["levels", "console", "mission"];
    const toggle = id => page.locator('.panels button[aria-controls="' + id + '"]');
    const shot = async name => {
      if (process.env.RC_SCREENSHOTS) await page.screenshot({path:join(process.env.RC_SCREENSHOTS, width + "-" + name + ".png")});
    };
    const layout = async mask => {
      for (const [i, id] of ids.entries()) {
        const show = Boolean(mask & (1 << i));
        if (show !== await page.locator("#" + id).isVisible()) await toggle(id).press("Space");
        assert.equal(await page.locator("#" + id).isVisible(), show);
        assert.equal(await toggle(id).getAttribute("aria-expanded"), String(show));
      }
      assert.equal(await page.locator(".resize").isVisible(), Boolean(mask & 2));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await editor.innerText(), draft);
      assert(await flow.isVisible());
      assert(await page.locator(".rail").isVisible());
      const rect = await editor.boundingBox();
      assert(rect.height >= 199);
      const overflow = await page.evaluate(() => [...document.querySelectorAll("html,header.head,.left,.preferences,.file,.panels,.console,.goal p")]
        .filter(el => el.clientHeight && (el.getBoundingClientRect().bottom > innerHeight + 1 ||
          el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
        .map(el => [el.className,el.scrollHeight,el.clientHeight]));
      assert.deepEqual(overflow, [], width + "px, mask " + mask + ": " + JSON.stringify(overflow));
      return rect;
    };
    const before = await layout(7);
    await shot("default");
    await page.locator("#tab-results").click();
    assert(await page.locator(".checks summary").evaluate(el => el.getBoundingClientRect().bottom < innerHeight));
    for (const section of [".expected", ".checks"]) {
      await page.locator(section + " summary").press("Space");
      assert(!await page.locator(section + " ol").isVisible());
      await page.locator(section + " summary").press("Enter");
      assert(await page.locator(section + " ol").isVisible());
    }
    await page.locator(".flow .fold-flow").press("Space");
    await flow.waitFor({ state:"hidden" });
    await page.locator(".flow .fold-flow").press("Space");
    await flow.waitFor();
    await page.locator(".side:not([hidden])").evaluate(el => el.scrollTo(0,0));
    for (const mask of [6,4,5,1,3,2,0]) {
      const now = await layout(mask);
      if (!(mask & 2)) assert(now.height > before.height);
      if (!(mask & 4)) assert(now.width > before.width);
    }
    await shot("focus");
    // A valid but incomplete starter need not raise a console error.
    await page.locator(".cm-content").press("ControlOrMeta+a");
    await page.keyboard.insertText("workflow { println(1 / 0) }");
    await page.locator(".actions .go").click();
    await toggle("console").locator(".badge").waitFor();
    await toggle("console").click();
    await page.locator(".console .err").first().waitFor();
    await toggle("console").click();
    await page.locator(".actions button").first().click();
    await page.locator(".hints summary:focus").waitFor();
    await toggle("mission").press("Enter");
    await page.locator("button.solution").click();
    await toggle("mission").locator(".passed").waitFor();
    await toggle("mission").click();
    assert.equal(await page.locator(".score .mono").innerText(), "0");
    await page.locator(".success-actions button").click();
    await page.locator(".head .num").filter({hasText:"8.2"}).waitFor();
    assert.equal(await page.locator(".list").isVisible(), false);
    await page.locator(".rail .now").click();
    await page.locator(".list").waitFor();
    await toggle("levels").click();
    await toggle("mission").click();
    await page.reload();
    for (const id of ids) await page.locator("#" + id).waitFor();
    assert.deepEqual(errors, []);
    console.log(lang, width, height, "all layouts passed");
    await page.close();
  }
} finally {
  await browser.close();
}
