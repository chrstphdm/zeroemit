// Correct console lines alone must not award a badge or unlock the next level.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
const display = '    .view { line -> "${line.tile} (zone ${line.zone}, ${line.priority}): ${line.tile}.json" }';
const start = "workflow {\n  channel.fromPath('map/mission.csv')\n    .splitCsv(header: true)\n";
const shortcut = start + display + "\n}";
const alternative = start + `    .map { line ->
      def info = [priority: line.priority, zone: line.zone, id: line.tile]
      [info, file("map/tiles/\${line.tile}.json")]
    }
    .view { info, report -> "\${info.id} (zone \${info.zone}, \${info.priority}): \${report.name}" }
}`;

try {
  for (const lang of ["fr", "en"]) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 600 }, reducedMotion: "reduce" });
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    page.setDefaultTimeout(11000);
    await page.goto(new URL("#/skip-clean-tiles", process.env.GAME_URL).href);
    await page.locator(".langs button[lang=" + lang + "]").click();
    await page.locator("button.solution").click();
    await page.locator(".success-actions button").click();
    await page.waitForURL("**/#/the-mission-sheet");
    const editor = page.locator(".cm-content");
    const submit = async code => {
      await editor.press("ControlOrMeta+a");
      await page.keyboard.insertText(code);
      await page.locator("button[aria-keyshortcuts$='+Enter']").click();
    };
    await submit(shortcut);
    await page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" }).click();
    const note = page.locator(".console .practice");
    await note.waitFor();
    assert.match(await note.innerText(), lang === "fr" ? /Avant view/ : /Before view/);
    assert(await note.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight + 1));
    assert.equal(await page.locator(".console .line").count(), 4);
    assert.equal(await page.locator(".success").count(), 0);
    assert.equal(await page.locator(".list li:has(.level.current) + li .level:disabled").count(), 1);
    await submit(alternative);
    await page.locator(".success .score .mono").waitFor();
    assert.equal(await page.locator(".success .score .mono").innerText(), "100");
    assert.equal(await note.count(), 0);
    await page.locator(".success-actions button").click();
    await page.waitForURL("**/#/one-pipe-per-pollutant");
    console.log(lang, "3.2 feedback, locked shortcut, alternative tuple and unlock passed");
    await page.close();
  }
} finally {
  await browser.close();
}
