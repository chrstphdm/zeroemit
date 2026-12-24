// Confirm a live, visible graph at the minimum desktop size and after switching back to SVG.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({
  channel: process.env.RC_BROWSER_CHANNEL,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [level, width, height, lang] of [
    ["beach-readings", 1100, 600, "fr"],
    ["close-the-chain", 1100, 600, "fr"],
    ["close-the-chain", 1280, 720, "en"],
    ["first-treatment", 1440, 900, "fr"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.goto(new URL("#/" + level, process.env.GAME_URL).href);
    await page.locator(".langs button[lang=" + lang + "]").click();
    const build = await (await page.request.get(new URL("build-info.json", process.env.GAME_URL).href)).json();
    assert.deepEqual(build.features, { flow: true, biome: true, hd: true });
    const label = build.beta ? (lang === "fr" ? "Bêta " : "Beta ") : "";
    assert.equal(await page.locator(".build-info span").first().textContent(), label + "Version v" + build.version);
    assert.equal(await page.locator(".build-info > span").last().textContent(), "Commit " + build.commit.slice(0, 12));
    assert(await page.locator(".build-info .version").evaluate(el =>
      el.getClientRects().length === 1 && el.closest(".preferences").scrollWidth <= el.closest(".preferences").clientWidth
    ), "The version must stay readable next to the language switch");
    await page.locator("#tab-plot").click();
    const plot = page.locator(".rc-plot[data-renderer-ready=true] canvas");
    await plot.waitFor();
    if (level === "beach-readings") {
      const top = () => page.locator(".side:not([hidden])").evaluate(el => el.scrollTop);
      await plot.evaluate(el => el.scrollIntoView({block: "center"}));
      await plot.hover();
      const start = await top();
      const before = await plot.screenshot();
      await page.mouse.wheel(0, start > 90 ? -70 : 70);
      await page.waitForFunction(y => document.querySelector(".side:not([hidden])").scrollTop !== y, start);
      assert(before.equals(await plot.screenshot()), "Plain wheel zoomed the plot");
      const scrolled = await top();
      await page.keyboard.down("Alt");
      await page.mouse.wheel(0, -160);
      await page.keyboard.up("Alt");
      // Wait for the camera to redraw, without relying on a fixed frame rate.
      let changed = false;
      for (let i = 0; i < 10 && !changed; i++) changed = !before.equals(await plot.screenshot());
      assert(changed, "Alt + wheel did not zoom the plot");
      assert.equal(await top(), scrolled, "Alt + wheel scrolled the panel");
    }
    const parcel = page.locator(".parcel summary");
    await parcel.press("Space");
    assert.equal(await plot.isVisible(), false);
    assert.equal(await page.locator(".band").isVisible(), false);
    await parcel.press("Enter");
    await plot.waitFor();
    assert(await page.locator(".band .tile").count() > 0);
    const editor = page.locator(".cm-editor");
    await page.locator("button.solution").click();
    await page.locator(".success .stamp-num").waitFor();
    await page.waitForFunction(() => {
      const area = document.querySelector(".work");
      const max = Number(area.querySelector("[aria-valuemax]").getAttribute("aria-valuemax"));
      return area.querySelector(".console").offsetHeight === Math.min(max, 220, Math.max(96, Math.round(area.clientHeight * .29)));
    });
    const before = await editor.boundingBox();
    assert(before.height >= 199);
    const graphView = page.getByRole("button", { name: lang === "fr" ? "Vue graphe" : "Graph view", exact: true });
    await graphView.click();
    assert.equal(await graphView.getAttribute("aria-pressed"), "true");
    await page.waitForFunction(() => {
      const area = document.querySelector(".rc-stage")?.getBoundingClientRect();
      if (!area) return false;
      const nodes = [...document.querySelectorAll(".svelte-flow__node")];
      return nodes.length && nodes.every(node => {
        const rect = node.getBoundingClientRect();
        return rect.height > 0 && rect.top >= area.top - 1 && rect.bottom <= area.bottom + 1;
      });
    });
    assert((await editor.boundingBox()).height >= before.height - 1);
    const fold = page.locator(".flow .fold-flow");
    for (const stage of [".rc-stage", ".stage:not(.rc-stage)"]) {
      if (stage !== ".rc-stage") await graphView.click();
      const graph = page.locator(stage);
      await graph.waitFor();
      await fold.press("Space");
      await graph.waitFor({state:"hidden"});
      assert.equal(await fold.getAttribute("aria-expanded"), "false");
      await page.waitForFunction(h => document.querySelector(".cm-editor").clientHeight > h + 40, before.height);
      assert.equal(await page.locator(".flow .controls").isVisible(), false);
      assert.equal(await page.locator(".checks .check.ko").count(), 0);
      assert(await page.locator(".checks .check.ok").count() > 0);
      await fold.press("Enter");
      await graph.waitFor();
      assert.equal(await fold.getAttribute("aria-expanded"), "true");
      await page.waitForFunction(h => Math.abs(document.querySelector(".cm-editor").clientHeight - h) <= 1, before.height);
      assert((await graph.boundingBox()).height > 40);
    }
    await page.locator(".stage svg").first().waitFor();
    if (level === "close-the-chain" && width === 1100) {
      for (let n = 2; n <= 6; n++) {
        await page.locator(".success-actions button").click();
        await page.waitForFunction(i => document.querySelector(".head .num")?.textContent === "5." + i, n);
        await page.locator("button.solution").click();
        await page.locator(".success").waitFor();
      }
      const stage = page.locator(".flow .stage.compact");
      await stage.waitFor();
      const labels = await stage.locator(".st-name").allTextContents();
      assert.deepEqual(labels.map(s => s.trim()), ["fromPath", "DRONE", "LAB", "MOBILE", "splitCsv", "view"]);
      const fits = () => stage.evaluate(async el => {
        // The caption can wrap on a new step. Measure after Svelte has applied
        // the resulting ResizeObserver update to the compact SVG.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const area = el.getBoundingClientRect();
        return el.scrollWidth <= el.clientWidth && [...el.querySelectorAll(".ring,.st-name,.token")].every(node => {
          const r = node.getBoundingClientRect();
          return r.left >= area.left && r.right <= area.right && r.top >= area.top && r.bottom <= area.bottom;
        });
      });
      await page.getByRole("button", { name: "Pas suivant", exact: true }).click();
      await stage.locator(".token").first().waitFor();
      assert(await fits(), "Clipped overview at the first event");
      const cursor = page.locator(".flow .meta .mono");
      const step = await cursor.textContent();
      const heightBefore = (await editor.boundingBox()).height;
      await page.getByRole("button", { name: "Afficher les détails du flux" }).click();
      await page.locator(".flow .st-detail").first().waitFor();
      assert.equal(await cursor.textContent(), step);
      await page.locator(".flow .expand").click();
      await stage.waitFor();
      assert.equal(await cursor.textContent(), step);
      // ResizeObserver restores the default console height after the compact graph returns.
      await page.waitForFunction(h => document.querySelector(".cm-editor").getBoundingClientRect().height === h, heightBefore);
      assert.equal((await editor.boundingBox()).height, heightBefore);
      await page.getByRole("button", { name: "Aller à la fin", exact: true }).click();
      await page.locator(".closing .go").click();
      const receipts = stage.locator(".token").filter({ hasText: /^3$/ });
      await receipts.waitFor();
      assert(await receipts.evaluate(el => {
        const disk = getComputedStyle(el.querySelector("circle")).fill;
        return disk === getComputedStyle(el.closest(".flow")).backgroundColor &&
          disk !== getComputedStyle(el.querySelector("text")).fill;
      }), "Unreadable receipt counter");
      assert(await fits(), "Clipped end of the chain");
      await page.locator("button.solution").focus();
      await page.keyboard.press("Tab");
      await page.locator(".cm-content:focus").waitFor();
      await page.keyboard.press("PageDown");
      await page.waitForFunction(() => document.querySelector(".cm-scroller").scrollTop > 0);
      await page.keyboard.press("Escape");
      await page.keyboard.press("Tab");
      assert(!await page.locator(".cm-content").evaluate(el => el === document.activeElement));
    }
    assert.deepEqual(errors, []);
    console.log(level, lang, width, "HD, visible graph, SVG, editor and revision verified");
    await page.close();
  }
} finally { await browser.close(); }
