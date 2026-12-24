// The map is a view of existing campaign progress, not another save.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { loadPack } from "@zeroemit/levels/node";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const { levels, issues } = await loadPack("levels");
assert.deepEqual(issues, []);
const campaign = levels.filter(({ file, level }) => file.startsWith("act-") && level.mode === "browser")
  .map(({ level }) => level).sort((a, b) => a.act - b.act || a.order - b.order);
const acts = [...new Set(campaign.map(l => l.act))];
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [locale, width, height] of [["fr", 1100, 600], ["en", 1100, 600], ["en", 1440, 900]]) {
    const page = await browser.newPage({ locale, viewport: { width, height }, reducedMotion: "reduce" });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(process.env.GAME_URL ?? "http://127.0.0.1:4185/");
    await page.locator(`.welcome .langs [lang=${locale}]`).click();
    await page.locator(".welcome .go").click();
    await page.locator(".act-story .go").click();
    const button = page.locator(".list .map");
    const dialog = page.locator("dialog:not(.act-story)");
    const pins = dialog.locator(".pin");
    const code = page.locator(".cm-content");
    await page.evaluate(() => document.fonts.ready);
    await code.press("ControlOrMeta+a");
    await page.keyboard.insertText("// draft from the map test");
    // ResizeObserver sets the initial console height after leaving the prologue.
    await page.waitForFunction(() => {
      const expected = Math.min(220, Math.round(document.querySelector(".work").clientHeight * .29));
      return document.querySelector(".work .console").offsetHeight === expected;
    });
    const codeBox = await page.locator(".cm-editor").boundingBox();
    await button.press("Enter");
    await page.keyboard.press("Control+Enter");
    let last;
    for (const act of acts) {
      await dialog.locator("nav button").nth(acts.indexOf(act)).click();
      await dialog.locator(".chart svg image").evaluate(async image => {
        const river = new Image();
        river.src = image.href.baseVal;
        await river.decode();
        if (river.naturalWidth !== 800 || river.naturalHeight !== 500) throw new Error("Unexpected survey sheet");
      });
      const lessons = campaign.filter(l => l.act === act);
      assert.equal(await pins.count(), lessons.length);
      assert.equal(await dialog.locator(".pin:enabled").count(), 1);
      const points = await pins.evaluateAll(nodes => nodes.map(n => [n.style.left, n.style.top]));
      if (last) assert.deepEqual(points[0], last, "The next route must start at the last stop");
      last = points.at(-1);
      assert.equal(new Set(points.map(p => JSON.stringify(p))).size, lessons.length);
      for (const [i, level] of lessons.entries()) {
        const name = dialog.locator("li small").nth(i);
        const place = await name.innerText();
        assert(place && await name.evaluate(el => el.scrollWidth <= el.clientWidth));
        const pin = pins.nth(i);
        const aria = await pin.getAttribute("aria-label");
        assert(aria.includes(level.title[locale]) && aria.includes(place));
        assert((await pin.getAttribute("title")).includes(place));
      }
      assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
      assert(await dialog.locator("section").evaluate(el => el.scrollHeight <= el.clientHeight), "Itinerary clipped " + act);
      if (process.env.RC_SCREENSHOTS) {
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await page.screenshot({path: `${process.env.RC_SCREENSHOTS}/map-${act}-${locale}-${width}.png`});
      }
      assert.equal(await page.locator(".head .num").innerText(), "1.1");
    }
    await dialog.locator("footer button").click();
    await page.keyboard.press("Escape");
    await page.locator(".list .map:focus").waitFor();
    assert.match(await code.innerText(), /draft from the map test/);
    assert.deepEqual(await page.locator(".cm-editor").boundingBox(), codeBox);
    assert.equal(await page.locator(".checks .check.ko").count(), 0);
    await page.locator("button.solution").click();
    await page.locator(".success").waitFor();
    await button.click();
    await dialog.locator(".pin.here.done").waitFor();
    assert.equal(await dialog.locator(".pin:enabled").count(), 2);
    await pins.nth(1).click();
    await page.locator(".head .num").filter({hasText:"1.2"}).waitFor();
    await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated");
    await page.context().setOffline(true);
    await page.reload();
    await button.click();
    await dialog.locator(".pin.done").waitFor();
    await dialog.locator("svg image").evaluate(async node => {
      const img = new Image();
      img.src = node.href.baseVal;
      await img.decode();
    });
    await dialog.locator("nav button").nth(3).click();
    await dialog.locator("li button").first().click();
    await page.locator(".head .num").filter({hasText:"4.1"}).waitFor();
    await page.locator(".act-story .go").click();
    // Opening the map must preserve both the default and expanded flow layout.
    await page.locator(".flow .station").first().waitFor();
    await page.locator("button.solution").click();
    await page.locator(".success").waitFor();
    const expand = page.locator(".flow .expand");
    for (const expanded of [false, true, false]) {
      if ((await expand.getAttribute("aria-pressed")) !== String(expanded)) await expand.click();
      // Wait until both grid transitions and the resulting ResizeObserver
      // callback have landed before measuring the selected layout.
      await page.locator(".body").evaluate(async body => {
        const frame = () => new Promise(requestAnimationFrame);
        await frame();
        const panels = [body, body.querySelector(".left"), body.querySelector(".work")];
        await Promise.allSettled(panels.flatMap(el => el.getAnimations().map(anim => anim.finished)));
        await frame();
        await frame();
      });
      const before = await page.locator(".cm-editor").boundingBox();
      assert(before.height >= (expanded ? 100 : 200) - 1);
      await button.click();
      await dialog.locator(".dismiss").click();
      await dialog.waitFor({state:"detached"});
      assert.equal(await expand.getAttribute("aria-pressed"), String(expanded));
      assert.deepEqual(await page.locator(".cm-editor").boundingBox(), before);
      assert(await page.locator(".success").isVisible());
    }
    assert.deepEqual(errors, []);
    console.log(locale, "campaign navigation, progression, layout, draft, keyboard and offline map passed");
    await page.close();
  }
} finally { await browser.close(); }
