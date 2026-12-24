// Exercise the four panes using only public interactions. A change of pane is
// independent of scoring, editing and the current position in the Flow replay.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [lang, width, height] of [["fr", 1100, 600], ["en", 1440, 900]]) {
    const page = await browser.newPage({ locale: lang, viewport: { width, height }, reducedMotion: "reduce" });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.stack));
    const find = selector => page.locator(selector);
    const editor = find(".cm-content");
    const run = find(".actions .go");
    const check = async pane => {
      assert.equal(await page.getByRole("tabpanel").count(), 1);
      assert.equal(await page.getByRole("tabpanel").getAttribute("id"), "pane-" + pane);
      assert.equal(await page.getByRole("tab", { selected: true }).getAttribute("id"), "tab-" + pane);
      assert.equal(await find('[role=tab][tabindex="0"]').count(), 1);
      assert(await page.getByRole("tabpanel").evaluate(el => el.scrollWidth <= el.clientWidth));
    };
    const replace = async text => {
      await editor.press("ControlOrMeta+a");
      await page.keyboard.insertText(text);
    };
    await page.goto(new URL("#/a-tile-reading", process.env.GAME_URL).href);
    await find(".act-story .go").click();
    await check("mission");
    assert.deepEqual(await page.getByRole("tab").allTextContents().then(xs => xs.map(x => x.trim())),
      lang === "fr" ? ["Mission", "Résultats", "Parcelle", "Aide"] : ["Mission", "Results", "Plot", "Help"]);
    await find(".mission-actions .text-action").click();
    await check("results");
    await find("#tab-results:focus").waitFor();
    await page.keyboard.press("ArrowRight");
    await check("plot");
    await page.keyboard.press("End");
    await check("help");
    assert(await find("#pane-help .links a").first().isVisible());
    assert.equal(await find(".hints li").count(), 0);
    await page.keyboard.press("ArrowRight");
    await check("mission");
    await page.keyboard.press("ArrowLeft");
    await check("help");
    await page.keyboard.press("Home");
    await check("mission");

    const initial = await editor.innerText();
    await replace("workflow { println( }");
    await run.click();
    await find(".feedback.error button").waitFor();
    await check("results");
    assert.equal(await find(".check.ko,.expected .ko").count(), 0);
    await find(".feedback.error button").click();
    await find(".cm-content:focus").waitFor();
    await replace(initial.replaceAll("'", '"'));
    await run.click();
    await find(".success").waitFor();
    assert.equal(await find(".success .score .mono").innerText(), "100");
    await replace("workflow {}");
    await find(".feedback").waitFor();
    assert.equal(await find(".success").count(), 0);
    assert(await find("#console-title").innerText().then(s => s.includes("·")));
    await page.reload();
    await find(".record button").waitFor();
    assert.equal((await editor.innerText()).trim(), "workflow {}");
    await find(".record button").press("Enter");
    await find(".goal h1:focus").waitFor({ state: "attached" });
    await check("mission");
    assert.equal(await find(".head .num").innerText(), "1.2");

    await page.goto(new URL("#/beach-readings", process.env.GAME_URL).href);
    await find(".act-story .go").click();
    await find(".flow .station").first().waitFor();
    await run.click();
    await find(".flow .buttons .ic").nth(1).click();
    const step = await find(".flow .meta .mono").textContent();
    const before = await editor.innerText();
    await find("#tab-plot").click();
    await check("plot");
    assert.equal(await find(".board .tile").count(), 6);
    assert(await find(".board .tile").evaluateAll(tiles => tiles.every(t => t.scrollWidth <= t.clientWidth)));
    await find("#tab-results").click();
    assert.equal(await find(".flow .meta .mono").textContent(), step);
    assert.equal(await editor.innerText(), before);
    await find(".flow .buttons .ic").nth(2).click();
    await find(".expected .got .text").first().waitFor();
    assert.equal(await find(".expected .missing,.expected .extra").count(), 0);
    assert.equal(await find(".expected .got .text").count(), 6);
    assert.equal(await find(".expected .got .text").first().innerText(), "K01: 20");
    assert.equal(await find(".success").count(), 0);
    assert.deepEqual(errors, []);
    console.log(lang, width, "tabs, free help, errors, score, resume, replay and plot passed");
    await page.close();
  }
} finally {
  await browser.close();
}
