// Exercise the investigation and module reader without seeding a save.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [lang, width] of [["fr", 1100], ["en", 1440]]) {
    const page = await browser.newPage({ viewport: { width, height: width === 1100 ? 600 : 720 }, reducedMotion: "reduce" });
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(new URL("#/beach-readings", process.env.GAME_URL).href);
    await page.locator(".langs button[lang=" + lang + "]").click();
    const files = page.locator(".file select");
    const editor = page.locator(".cm-content");
    const solve = page.locator("button.solution");
    const run = page.locator("button[aria-keyshortcuts$='+Enter']");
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
    assert.match(await editor.innerText(), /splitCsv/);
    const layout = async () => {
      await page.locator(".flow .station").first().waitFor();
      await page.waitForFunction(() => {
        const work = document.querySelector(".work");
        const max = Number(work.querySelector("[aria-valuemax]").getAttribute("aria-valuemax"));
        return work.querySelector(".console").offsetHeight === Math.min(max, 220, Math.max(96, Math.round(work.clientHeight * .29)));
      });
    };
    await layout();
    const before = await page.locator(".code").boundingBox();
    const reader = page.locator(".supplied");
    const initial = await editor.innerText();
    const draft = initial.trimEnd() + "\n// Reading the beach survey";
    await replace(draft);
    await files.selectOption("map/beaches.csv");
    await reader.locator("table").waitFor();
    assert.equal(await editor.isVisible(), false);
    assert.deepEqual(await reader.locator("tbody tr").last().locator("td").allTextContents(), ["K06", "20", "14"]);
    assert.equal((await page.locator(".code").boundingBox()).height, before.height);
    await files.selectOption("");
    assert.equal(await editor.innerText(), draft);
    await editor.press("ControlOrMeta+z");
    assert.equal(await editor.innerText(), initial);
    await replace(draft);
    await files.selectOption("map/beaches.csv");
    await page.reload();
    await editor.waitFor();
    assert.equal(await editor.innerText(), draft);
    const survey = [
      ["map/beaches.csv"], ["map/branches.csv", "map/samples.csv"], ["map/tiles/M01.json"],
      ["map/drone.csv"], ["map/bottles.csv", "map/lab.csv"],
    ];
    const end = page.locator(".flow .buttons .ic").nth(2);
    for (const [index, inputs] of survey.entries()) {
      await page.locator(".head .num").filter({hasText:"8." + (index + 1)}).waitFor();
      await layout();
      assert.deepEqual(await files.locator("option").allTextContents(), ["main.nf", ...inputs.map(name => name.split("/").at(-1))]);
      assert.doesNotMatch(await page.locator("body").innerText(), /slurm|nextflow\.config|queueSize|core-seconds|secondes-cœur/i);
      for (const name of inputs) {
        await files.selectOption(name);
        if (name.endsWith(".csv")) {
          await reader.locator("table").waitFor();
          assert.equal(await reader.locator("tbody tr").count(), 6);
          await reader.locator("button").click();
          assert.equal((await reader.locator("pre").innerText()).trim().split("\n").length, 7);
        } else {
          assert.equal(JSON.parse(await reader.locator("pre").innerText()).tile, "M01");
        }
        await files.selectOption("");
      }
      await run.click();
      await end.click();
      await page.locator(".checks .check.ko,.console .err,.expected .count.ko").first().waitFor();
      assert.equal(await success.count(), 0);
      await solve.click();
      await success.waitFor();
      await end.click();
      assert.equal(await success.locator(".score .mono").innerText(), "0");
      if (index === 2) {
        await files.selectOption("M01 · treated.json");
        assert.equal(JSON.parse(await reader.locator("pre").innerText()).pollutants.forever, 31);
        await files.selectOption("");
      }
      if (width === 1100 && (index === 1 || index === 4)) {
        const stage = page.locator(".flow .stage.paired");
        await stage.waitFor();
        assert.equal(await stage.locator(".station").count(), index === 1 ? 8 : 10);
        assert(await stage.evaluate(el => {
          const box = el.getBoundingClientRect();
          return el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight &&
            [...el.querySelectorAll(".ring,.st-name,.token")].every(node => {
              const r = node.getBoundingClientRect();
              return r.top >= box.top && r.bottom <= box.bottom && r.left >= box.left && r.right <= box.right;
            });
        }), "Both inputs of join should fit in the compact flow");
        assert((await page.locator(".cm-editor").boundingBox()).height >= 199);
      }
      await shot("investigation-" + (index + 1));
      if (index < 4) await page.locator(".success-actions button").click();
    }
    await page.locator(".closing[open] .go").click();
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
    console.log(lang, "read-only files, undo, draft, survey tables and certification passed");
    await page.close();
  }
  // An old configuration must never be treated as main.nf or certify its replacement.
  const legacy = await browser.newPage({ locale: "fr", reducedMotion: "reduce" });
  await legacy.addLocatorHandler(legacy.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
  legacy.setDefaultTimeout(7500);
  await legacy.goto(process.env.GAME_URL);
  const old = { done: true, hints: 1, draft: "profiles { cluster {} }", best: { score: 95, seed: 0, code: "profiles { cluster {} }" } };
  await legacy.evaluate(entry => {
    localStorage.setItem("zeroemit:progress:v1", JSON.stringify({ format: 1, lang: "fr", packs: [], act: 8,
      exercises: { "zeroemit/bridge-survey": entry, "zeroemit/a-tile-reading": {done: true, hints: 0} } }));
    localStorage.setItem("zeroemit:last-level", "zeroemit/bridge-survey");
  }, old);
  await legacy.reload();
  assert.match(await legacy.locator(".welcome .go").innerText(), /8\.1/);
  assert.match(await legacy.locator(".welcome footer strong").innerText(), /^1\b/);
  await legacy.locator(".welcome .go").click();
  assert.match(await legacy.locator(".cm-content").innerText(), /beaches\.csv/);
  assert.equal(await legacy.locator(".level.current.done").count(), 0);
  await legacy.locator("button.solution").click();
  await legacy.locator(".success").waitFor();
  await legacy.goto(new URL("#/station-resources", process.env.GAME_URL).href);
  await legacy.locator(".head .num").filter({hasText:"8.2"}).waitFor();
  const saved = await legacy.evaluate(() => JSON.parse(localStorage.getItem("zeroemit:progress:v1")));
  assert.deepEqual(saved.exercises["zeroemit/bridge-survey"], old);
  assert(saved.exercises["zeroemit/beach-readings"].done);
  assert(saved.exercises["zeroemit/a-tile-reading"].done);
  console.log("Archived progress retained separately, resume and old bookmarks verified.");
} finally { await browser.close(); }
