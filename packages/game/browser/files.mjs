// Exercise the fixed pipeline and the editable profile without seeding a save.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [lang, width] of [["fr", 1100], ["en", 1440]]) {
    const page = await browser.newPage({ viewport: { width, height: 720 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(new URL("#/regional-queue", process.env.GAME_URL).href);
    await page.locator(".langs button[lang=" + lang + "]").click();
    const files = page.locator(".file select");
    const editor = page.locator(".cm-content");
    const solve = page.locator("button.solution");
    const run = page.locator("button[aria-keyshortcuts]");
    const success = page.locator(".success");
    const replace = async text => {
      await editor.press("ControlOrMeta+a");
      await page.keyboard.insertText(text);
    };
    const shot = async name => {
      if (process.env.RC_SCREENSHOTS) await page.screenshot({path:join(process.env.RC_SCREENSHOTS, lang + "-" + name + ".png")});
    };
    await files.waitFor();
    assert.equal(await files.inputValue(), "");
    assert.match(await editor.innerText(), /process.executor = 'local'/);
    const layout = async () => {
      await page.locator(".flow .station").first().waitFor();
      await page.waitForFunction(() => {
        const work = document.querySelector(".work");
        return work.querySelector(".console").offsetHeight === Math.min(220, Math.round(work.clientHeight * .29));
      });
    };
    await layout();
    const before = await page.locator(".code").boundingBox();
    await shot("config");
    const sieve = page.locator(".flow .station").filter({ hasText: "SIEVE" }).first();
    await sieve.press("Enter");
    assert.equal(await files.inputValue(), "main.nf");
    const line = page.locator(".supplied mark");
    await line.waitFor();
    assert.match(await line.innerText(), /SIEVE\(readings\)/);
    assert(await line.evaluate(el => {
      const box = el.closest(".supplied").getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return bounds.top >= box.top && bounds.bottom <= box.bottom;
    }));
    assert.equal((await page.locator(".code").boundingBox()).height, before.height);
    await shot("source");
    await files.selectOption("");
    assert.match(await editor.innerText(), /process.executor = 'local'/);
    await run.click();
    await page.locator(".console .err").first().waitFor();
    assert.equal(await success.count(), 0);
    const draft = "profiles { cluster { process.executor = 'slurm' } }";
    await replace(draft);
    await files.selectOption("main.nf");
    await page.locator(".supplied").waitFor();
    await shot("pipeline");
    assert.match(await page.locator(".supplied").innerText(), /process SIEVE/);
    assert.equal(await editor.isVisible(), false);
    assert(await page.locator(".file").evaluate(el => el.scrollWidth <= el.clientWidth));
    await files.selectOption("");
    assert.equal(await editor.innerText(), draft);
    await editor.press("ControlOrMeta+z");
    assert.match(await editor.innerText(), /'local'/);
    await replace(draft);
    await files.selectOption("main.nf");
    await page.reload();
    await editor.waitFor();
    assert.equal(await editor.innerText(), draft);
    await layout();
    assert.equal((await page.locator(".code").boundingBox()).height, before.height);
    await replace("process.executor = 'slurm'\n" + draft);
    await run.click();
    await page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" }).click();
    await page.locator(".checks .check.ko").waitFor();
    assert.equal(await success.count(), 0);
    await files.selectOption("main.nf");
    await solve.click();
    await success.waitFor();
    assert.equal(await files.inputValue(), "");
    assert.equal(await success.locator(".score .mono").innerText(), "0");
    await page.locator(".success-actions button").click();
    await page.locator(".head .num").filter({hasText:"8.2"}).waitFor();
    await run.click();
    await page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" }).click();
    await page.locator(".checks .check.ko").waitFor();
    assert.match(await page.locator(".checks .check.ko").innerText(), /0\/6/);
    await solve.click();
    await success.waitFor();
    await page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" }).click();
    await page.locator(".checks").scrollIntoViewIfNeeded();
    assert.match(await page.locator(".checks").innerText(), /6\/6/);
    await shot("queue");
    await page.locator(".success-actions button").click();
    await page.locator(".head .num").filter({hasText:"8.3"}).waitFor();
    await run.click();
    await page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" }).click();
    const failure = page.locator(".console .err").first();
    await failure.waitFor();
    assert.match(await failure.innerText(), /Error executing process > 'SIEVE'\s+Simulated SLURM task SIEVE requested 4 GB but needs 6 GB/);
    assert.equal(await success.count(), 0);
    await solve.click();
    await success.waitFor();
    assert.equal(await page.locator(".console .err").count(), 0);
    await page.goto(new URL("#/close-the-chain", process.env.GAME_URL).href);
    for (let i=1;i<=3;i++) {
      await page.locator(".head .num").filter({hasText:"5."+i}).waitFor();
      await solve.click();
      await page.locator(".success-actions button").click();
    }
    await page.locator(".head .num").filter({hasText:"5.4"}).waitFor();
    await layout();
    await files.selectOption("modules/sieve.nf");
    await shot("module");
    assert.match(await page.locator(".supplied").innerText(), /station sieve/);
    assert(await page.locator(".file").evaluate(el => el.scrollWidth <= el.clientWidth));
    await solve.click();
    await success.waitFor();
    assert.match(await editor.innerText(), /include \{ SIEVE \}/);
    assert.deepEqual(errors, []);
    console.log(lang, "read-only files, undo, draft, queue settings and certification passed");
    await page.close();
  }
} finally { await browser.close(); }
