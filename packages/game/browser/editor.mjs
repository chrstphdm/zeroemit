// Exercise the CodeMirror decorations and actual viewport on a short desktop.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { loadPack } from "@zeroemit/levels/node";
import { levelFiles } from "@zeroemit/levels";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const pack = await loadPack("levels");
assert.deepEqual(pack.issues, []);
const answer = id => levelFiles(pack.levels.find(({ level }) => level.id === id).level, "solution").get("main.nf");
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const lang of ["fr", "en"]) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    const open = async id => {
      await page.goto(new URL("#/" + id, process.env.GAME_URL).href);
      await page.locator(".langs button[lang=" + lang + "]").click();
      await page.waitForURL("**/#/" + id);
    };
    const editor = page.locator(".cm-content");
    const run = page.locator("button[aria-keyshortcuts$='+Enter']");
    const enter = async code => {
      await editor.press("ControlOrMeta+a");
      await page.keyboard.insertText(code);
    };

    await open("one-then-fifty");
    const good = answer("one-then-fifty").trimEnd();
    const draft = good.replace("fromPath", "fromPth").replace("workflow {", "workflow {\n    def unused = 1");
    await enter(draft);
    for (let i = 0; i < 3; i++) {
      if (i === 1) await editor.press("ControlOrMeta+Enter");
      else await run.click();
      await page.locator(".cm-lint-marker-warning").waitFor();
      await page.locator(".cm-lint-marker-error").hover();
      const tooltip = page.locator(".cm-tooltip-lint");
      await tooltip.waitFor();
      assert.equal(await tooltip.locator("li").count(), 1);
      assert.match(await tooltip.innerText(), /fromPth/);
      await page.mouse.move(0, 0);
      await tooltip.waitFor({ state: "hidden" });
    }
    assert.equal(await editor.innerText(), draft);
    await enter(good);
    await run.click();
    await page.locator(".success").waitFor();
    assert.equal(await page.locator(".cm-lint-marker").count(), 0);

    const next = async () => {
      await page.locator("button.solution").click();
      await page.locator(".success-actions button").click();
    };
    await open("skip-clean-tiles");
    await next();
    await page.waitForURL("**/#/the-mission-sheet");
    const broken = answer("the-mission-sheet").trimEnd().replace(/\.view \{(.*)\}/, ".view($1)");
    const wrap = page.getByRole("button", { name: lang === "fr" ? "Retour visuel à la ligne" : "Word wrap" });
    await enter(broken);
    for (const enabled of [false, true]) {
      if (enabled) await wrap.click();
      assert.equal(await wrap.getAttribute("aria-pressed"), String(enabled));
      await run.click();
      await page.locator(".feedback.error").waitFor();
      const arrow = page.locator(".cm-lintRange-error");
      assert.equal(await arrow.innerText(), "->");
      assert.equal(await arrow.evaluate(el => getComputedStyle(el).fontVariantLigatures), "none");
      const diagnostic = page.locator(".console .err");
      assert.equal(await diagnostic.evaluate(el => getComputedStyle(el).fontVariantLigatures), "none");
      assert.match(await diagnostic.innerText(), /Unexpected input: '->'/);
      assert.match(await page.locator(".console .explain").innerText(), lang === "fr" ? /accolades/ : /braces/);
      const link = page.locator(".console .where");
      if (enabled) await link.press("Enter");
      else await link.click();
      await page.locator(".cm-content:focus").waitFor();
      assert.equal(await editor.innerText(), broken);
      if (process.env.RC_SCREENSHOTS) await page.screenshot({path: process.env.RC_SCREENSHOTS + "/arrow-" + lang + "-" + enabled + ".png"});
    }

    const jump = page.getByRole("button", { name: lang === "fr" ? "Aller au workflow" : "Go to workflow" });
    const checkTarget = async () => {
      await page.locator(".left.with-flow").waitFor();
      // Let CodeMirror measure wrapped lines and the console settle after the Flow opens.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const position = await editor.evaluate(el => {
        const viewport = el.closest(".cm-scroller").getBoundingClientRect();
        const active = el.querySelector(".cm-activeLine");
        const line = active.getBoundingClientRect();
        return {
          focused: document.activeElement === el,
          text: active.textContent.trim(),
          visible: line.top >= viewport.top && line.bottom <= viewport.bottom,
        };
      });
      assert.deepEqual(position, { focused: true, text: "workflow {", visible: true });
    };
    for (const [first, count, previous, target] of [
      ["first-treatment", 6, "inspect-task-work", "choose-treatment"],
      ["close-the-chain", 3, "share-the-sieve", "zero-emit-valley"],
    ]) {
      await open(first);
      for (let i = 0; i < count; i++) await next();
      for (const enabled of [false, true]) {
        if (enabled) await open(previous);
        if ((await wrap.getAttribute("aria-pressed")) !== String(enabled)) await wrap.click();
        await next();
        await page.waitForURL("**/#/" + target);
        await jump.click();
        await checkTarget();
        await editor.press("ControlOrMeta+Home");
        await jump.press("Enter");
        await checkTarget();
        assert.equal(await wrap.getAttribute("aria-pressed"), String(enabled));
        if (process.env.RC_SCREENSHOTS) await page.screenshot({path: process.env.RC_SCREENSHOTS + "/" + target + "-" + lang + "-" + enabled + ".png"});
      }
    }

    assert.deepEqual(errors, []);
    await page.close();
    console.log(lang, "editor checks passed");
  }
} finally {
  await browser.close();
}
