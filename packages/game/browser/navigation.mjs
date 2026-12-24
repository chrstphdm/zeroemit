// Search and follow calls in a real, offline draft without opening the browser's page search.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { waitForOfflineReady } from "./offline-ready.mjs";

import { loadPack } from "@zeroemit/levels/node";
const { levels } = await loadPack("levels");
const { chromium, expect } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL, args: ["--mute-audio"] });
try {
  for (const [lang, width, height] of [["fr", 1100, 600], ["en", 1366, 768]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    const visit = id => page.goto(new URL("#/" + id, process.env.GAME_URL).href);
    const editor = page.locator(".cm-content");
    const find = page.locator(".find");
    const bar = page.locator(".find-bar");
    const input = bar.locator("input");
    const status = bar.getByRole("status");
    const back = page.locator('[aria-keyshortcuts="Alt+ArrowLeft"]');
    const line = page.locator(".cm-lineNumbers .cm-activeLineGutter");
    const selection = () => page.evaluate(() => getSelection().toString());
    const fit = async name => {
      assert(await page.locator(".file").evaluate(el => el.scrollWidth <= el.clientWidth));
      if (process.env.RC_SCREENSHOTS) await page.screenshot({path:join(process.env.RC_SCREENSHOTS, lang + "-" + name + ".png")});
    };
    const go = async number => {
      await editor.press("Control+g");
      await input.fill(String(number));
      await input.press("Enter");
      await expect(editor).toBeFocused();
      await expect(line).toHaveText(String(number));
    };
    // Already completed missions enable direct links. Each starts from its own starter.
    await page.addInitScript(ids => {
      const exercises = Object.fromEntries(ids.map(id => ["zeroemit/" + id, { done: true, hints: 0 }]));
      localStorage.setItem("zeroemit:progress:v1", JSON.stringify({ format: 1, packs: [], exercises, lang: "fr", act: 4 }));
    }, levels.map(({ level }) => level.id));
    await visit("choose-treatment");
    await page.locator("#levels .langs button[lang=" + lang + "]").click();
    await page.locator(".flow .station").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await waitForOfflineReady(page);
    await page.context().setOffline(true);
    await go(89);
    await editor.press("End");
    await page.keyboard.insertText(" // draft");
    await editor.press("Alt+z");
    const editorHeight = (await editor.locator("..").boundingBox()).height;
    await find.click();
    await input.fill("SIEVE");
    await expect(status).toHaveText("1/2");
    await fit("search");
    assert.equal((await editor.locator("..").boundingBox()).height, editorHeight);
    await input.fill("INCINERATE");
    await expect(status).toHaveText("1/2");
    await input.press("Enter");
    await expect(status).toHaveText("2/2");
    await input.press("Shift+Enter");
    await expect(status).toHaveText("1/2");
    await bar.locator("button").nth(1).click();
    await expect(status).toHaveText("2/2");
    await input.fill("missing text");
    await expect(status).toHaveText(lang === "fr" ? "Aucun résultat" : "No matches");
    await input.press("Escape");
    await expect(editor).toBeFocused();
    await expect(line).toHaveText("89");
    await expect(page.locator(".cm-activeLine")).toContainText("// draft");
    await editor.press("ControlOrMeta+f");
    await input.fill("INCINERATE(");
    await bar.locator("button").nth(2).click();
    await expect(line).toHaveText("89");
    await editor.press("ArrowLeft");
    await editor.press("Shift+ArrowRight");
    assert.equal(await selection(), "I");
    await expect(line).toBeInViewport();
    await editor.press("F12");
    await expect(line).toHaveText("47");
    await expect.poll(selection).toBe("INCINERATE");
    await expect(line).toBeInViewport();
    await fit("definition");
    await editor.press("Alt+ArrowLeft");
    await expect(line).toHaveText("89");
    await expect(line).toBeInViewport();
    assert.equal(await selection(), "I");
    await editor.press("ControlOrMeta+z");
    await expect(page.locator(".cm-activeLine")).not.toContainText("// draft");
    await expect(page.locator(".wrap")).toHaveAttribute("aria-pressed", "true");
    await editor.press("Control+g");
    await input.fill("9999");
    await input.press("Enter");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await input.press("Escape");
    await go(89);
    await editor.press("Home");
    await expect(line).toBeInViewport();
    await editor.press("F12");
    await expect(line).toHaveText("89");
    await expect(back).toHaveCount(0);

    for (const [id, number, name, destination] of [
      ["zero-emit-valley", 86, "SIEVE", "1"],
      ["total-pollution", 15, "total", "1"],
      ["share-the-sieve", 13, "prepare", "3"],
      ["share-the-sieve", 14, "SIEVE", "module"],
    ]) {
      await visit(id);
      await editor.click();
      await page.setViewportSize({ width, height: 1010 });
      await go(number);
      await editor.press("ControlOrMeta+f");
      await input.fill(name + "(");
      await bar.locator("button").nth(2).click();
      await editor.press("ArrowLeft");
      await expect(line).toBeInViewport();
      await page.setViewportSize({ width, height });
      await expect.poll(() => line.evaluate(el => {
        const bounds = document.querySelector(".cm-scroller").getBoundingClientRect();
        const active = el.getBoundingClientRect();
        return active.bottom > bounds.top && active.top < bounds.bottom;
      })).toBe(true);
      await editor.press("F12");
      if (destination === "module") {
        await expect(page.locator(".supplied mark")).toContainText("process SIEVE");
        await expect(editor).toBeHidden();
        await fit("module");
        await find.click();
        await input.fill("SIEVE");
        await expect(page.locator(".supplied mark")).toHaveText("SIEVE");
        await expect(status).toHaveText("1/2");
        await input.press("Escape");
        await expect(page.locator(".supplied")).toBeFocused();
      } else {
        await expect(line).toHaveText(destination);
        assert.equal(await selection(), name);
      }
      await back.click();
      await expect(editor).toBeFocused();
      await expect(line).toHaveText(String(number));
    }
    await find.click();
    await bar.locator("select").first().selectOption("findSymbol");
    await bar.locator(".symbols").selectOption("SIEVE");
    await expect(page.locator(".supplied mark")).toContainText("process SIEVE");
    await back.click();
    await expect(editor).toBeFocused();
    await expect(line).toHaveText("14");
    assert.deepEqual(errors, []);
    console.log(lang, "offline text, line, symbols, module, return selection, word wrap and undo passed");
    await page.close();
  }
} finally { await browser.close(); }
