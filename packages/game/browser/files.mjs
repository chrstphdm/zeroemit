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
    await page.locator(".success-actions button").click();
    await page.locator(".head .num").filter({hasText:"8.4"}).waitFor();
    await layout();
    await page.locator(".briefing img").evaluate(img => img.decode());
    assert.match(await page.locator(".briefing img").getAttribute("src"), /willow/);
    await shot("willow");
    assert.match(await editor.innerText(), /executor.queueSize = 1/);
    const starter = await editor.innerText();
    const end = page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" });
    for (const [limit, duration] of [[1, 6], [4, 2], [3, 2]]) {
      if (limit !== 1) await replace(starter.replace("queueSize = 1", "queueSize = " + limit));
      await run.click();
      await end.click();
      const last = page.locator(".checks .check").last();
      await last.locator("p.state").waitFor();
      const summary = await last.innerText();
      assert.match(summary, new RegExp((lang === "fr" ? limit + " en parallèle" : "up to " + limit) + ".*" + duration + " s"));
      assert.equal(await success.count(), limit === 3 ? 1 : 0);
      assert.equal(await page.locator(".checks .check.ko").count(), limit === 3 ? 0 : 1);
    }
    await page.locator(".checks").scrollIntoViewIfNeeded();
    await shot("slots");
    await page.locator(".success-actions button").click();
    await page.locator(".head .num").filter({hasText:"8.5"}).waitFor();
    await layout();
    await page.locator(".briefing img").evaluate(img => img.decode());
    await shot("bridge");
    const startConfig = await editor.innerText();
    const report = page.locator(".checks details.comparison");
    const solo = [1, 6, 6], duo = [3, 2, 12], relay = [3, 2, 6];
    for (const [name, cpus, slots, memory, metrics] of [
      ["duo", 2, 3, 2, duo], ["solo", 1, 1, 2, solo],
      ["oversized", 1, 4, 4, relay], ["uncapped", 1, 0, 4, relay], ["relay", 1, 3, 2, relay],
    ]) {
      if (name !== "duo") {
        await replace(startConfig.replace("process.cpus = 2", "process.cpus = " + cpus)
          .replace("queueSize = 3", "queueSize = " + slots).replace("2 GB", memory + " GB"));
        await report.waitFor({state: "detached"});
      }
      await run.click();
      await end.click();
      await report.waitFor();
      assert.equal(await success.count(), name === "relay" ? 1 : 0);
      if (slots === 0 || slots === 4) {
        const warning = page.locator(".checks .check.ko p.state");
        assert.match(await warning.innerText(), slots === 0 ? /executor.queueSize.*1.*3.*0/ : /4.*executor.queueSize.*3/);
        assert(await warning.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      }
      assert.equal(await report.getAttribute("open"), null);
      const rect = await editor.boundingBox();
      await report.locator("summary").press("Enter");
      await report.scrollIntoViewIfNeeded();
      assert.deepEqual(await editor.boundingBox(), rect);
      const scores = await report.locator("tbody tr").evaluateAll(rows => rows.map(row =>
        [...row.querySelectorAll("td")].map(cell => Number(cell.textContent.trim()))));
      assert.deepEqual(scores, [metrics, solo, duo, relay]);
      assert(await report.evaluate(el => el.scrollWidth <= el.clientWidth));
      await shot("profiles-" + name);
    }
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
