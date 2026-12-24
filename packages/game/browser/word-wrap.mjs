// Wrap long lines without editing main.nf, moving the other panels or losing a selection.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [lang, label] of [["fr", "Retour visuel à la ligne"], ["en", "Word wrap"]]) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 600 }, reducedMotion: "reduce" });
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    // Exercise both physical locations, regardless of the machine's keyboard layout.
    await page.addInitScript(french => {
      Object.defineProperty(navigator, "keyboard", { value: {
        getLayoutMap: async () => new Map(french ? [["KeyZ", "w"], ["KeyW", "z"]] : [["KeyZ", "z"]])
      } });
    }, lang === "fr");
    await page.goto(new URL("#/beach-readings", process.env.GAME_URL).href);
    await page.locator(".langs button[lang=" + lang + "]").click();
    await page.locator(".flow .station").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const editor = page.locator(".cm-content");
    const button = page.getByRole("button", { name: label, exact: true });
    const files = page.locator(".file select");
    const sizes = () => page.locator(".flow, .file, .cm-editor, .console").evaluateAll(nodes =>
      nodes.map(el => [el.clientWidth, el.clientHeight]));
    const before = await sizes();
    const initial = await editor.innerText();
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    assert.equal(await button.getAttribute("aria-keyshortcuts"), "Alt+Z");
    assert((await page.locator(".cm-editor").boundingBox()).height >= 199);
    assert(await page.locator(".file").evaluate(el =>
      el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= document.querySelector(".side").getBoundingClientRect().left));

    const line = "// -> != <= " + "beach ".repeat(24) + "Z";
    await editor.press("ControlOrMeta+a");
    await page.keyboard.insertText(line + "\n" + initial.trimEnd());
    await editor.press("ControlOrMeta+Home");
    await editor.press("Shift+ArrowRight");
    const draft = await editor.innerText();
    assert(draft.startsWith("// -> != <= "));
    const operators = editor.locator(".cm-line").first().locator("span").first();
    assert.equal(await operators.evaluate(el => getComputedStyle(el).fontVariantLigatures), "none");
    assert.match(await operators.evaluate(el => getComputedStyle(el).fontFeatureSettings), /"calt" (0|off)/);
    const check = async enabled => {
      assert.equal(await button.getAttribute("aria-pressed"), String(enabled));
      // CodeMirror measures the reflow on the next animation frame.
      await page.waitForFunction(wrapped => {
        const el = document.querySelector(".cm-scroller");
        return (el.scrollWidth <= el.clientWidth) === wrapped;
      }, enabled);
      assert.equal(await editor.innerText(), draft);
      assert.equal(await editor.evaluate(el => el === document.activeElement && getSelection().toString()), "/");
      assert.deepEqual(await sizes(), before);
    };
    await check(false);
    await button.click();
    await check(true);
    await page.keyboard.press("Alt+z");
    await check(false);
    // Option+Z on a US Mac yields a symbol. An AZERTY keyboard can send KeyW for Z.
    if (await page.evaluate(() => navigator.platform.includes("Mac"))) {
      await editor.dispatchEvent("keydown", { altKey: true, key: "Ω", code: lang === "fr" ? "KeyW" : "KeyZ" });
    } else {
      await editor.dispatchEvent("keydown", { altKey: true, key: "z", code: "KeyW" });
    }
    await check(true);
    await page.keyboard.press("ControlOrMeta+z");
    assert.equal(await editor.innerText(), initial);
    await files.selectOption("map/beaches.csv");
    assert.equal(await button.count(), 0);
    await page.keyboard.press("Alt+z");
    await files.selectOption("");
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await page.reload();
    await editor.waitFor();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert(await editor.evaluate(el => el.classList.contains("cm-lineWrapping")));
    await button.press("Space");
    assert(await button.evaluate(el => el === document.activeElement));
    await page.reload();
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    assert.deepEqual(errors, []);
    await page.close();
    console.log(lang, "word wrap OK");
  }
} finally {
  await browser.close();
}
