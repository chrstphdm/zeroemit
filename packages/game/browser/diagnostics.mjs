// Exercise the console against real runs and the Flow cursor, without seeding progress.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { loadPack } from "@zeroemit/levels/node";
import { levelFiles } from "@zeroemit/levels";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const pack = await loadPack("levels");
assert.deepEqual(pack.issues, []);
const source = (id, variant = "solution") =>
  levelFiles(pack.levels.find(({ level }) => level.id === id).level, variant).get("main.nf").trimEnd();
const workflow = body => "workflow {\n    " + body + "\n}";
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL, args: ["--mute-audio"] });
try {
  for (const [lang, width, height] of [["fr", 1100, 600], ["en", 1440, 768]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
    const fr = lang === "fr";
    const editor = page.locator(".cm-content");
    const wrap = page.getByRole("button", { name: fr ? "Retour visuel à la ligne" : "Word wrap" });
    const run = page.locator("button[aria-keyshortcuts$='+Enter']");
    const end = page.getByRole("button", { name: fr ? "Aller à la fin" : "Go to the end" });
    const consoleArea = page.locator(".console .out");
    const hint = consoleArea.locator(".explain");
    const error = consoleArea.locator(".err");
    const lines = consoleArea.locator(".line");
    const open = async id => {
      await page.goto(new URL("#/" + id, process.env.GAME_URL).href);
      await page.locator(".langs button[lang=" + lang + "]").click();
      await page.waitForURL("**/#/" + id);
    };
    const next = async (act, order) => {
      await page.locator("button.solution").click();
      await page.locator(".success-actions button").click();
      await page.locator(".head .num").filter({ hasText: act + "." + order }).waitFor();
    };
    const submit = async (code, keyboard = false) => {
      await editor.press("ControlOrMeta+a");
      await page.keyboard.insertText(code);
      if (keyboard) await editor.press("ControlOrMeta+Enter");
      else await run.click();
      await page.locator('.console[aria-busy="false"] h2').filter({ hasText: /^Console$/ }).waitFor();
      if (await end.isVisible() && await end.isEnabled()) {
        assert.equal(await hint.count(), 0, "No final guidance before the end of replay");
        await end.click();
      }
    };
    const explain = async (code, expected, failure = true, keyboard = false) => {
      await submit(code, keyboard);
      await hint.waitFor();
      assert.match(await hint.innerText(), expected);
      assert.doesNotMatch(await consoleArea.innerText(), /local mode|mode local/);
      assert.equal(await error.count(), Number(failure));
      assert.equal(await page.locator(".success").count(), 0);
      if (!failure) assert.equal(await lines.count(), 0);
      // A 96px console fits two complete lines below the header.
      await page.waitForFunction(() => {
        const area = document.querySelector(".console .out").getBoundingClientRect();
        const text = document.querySelector(".console .explain").getBoundingClientRect();
        const link = document.querySelector(".console .where")?.getBoundingClientRect();
        return (!link || (link.top >= area.top - 1 && link.bottom <= area.bottom + 1)) &&
          text.top >= area.top - 1 && area.bottom - text.top >= Math.min(40, text.height - 1);
      });
    };

    await open("one-then-fifty");
    await wrap.click();
    const typo = workflow("channel.fromPth('map/tiles/*.tsv').view()");
    await explain(typo, fr ? /orthographe.*channel\.fromPath/ : /spelling.*channel\.fromPath/, true, true);
    assert.match(await error.innerText(), /Unrecognized name .*fromPth/);
    await error.locator(".where").click();
    assert(await editor.evaluate(el => el === document.activeElement));
    assert.equal(await editor.innerText(), typo);
    await page.reload();
    await editor.waitFor();
    assert.equal(await editor.innerText(), typo);
    assert.equal(await wrap.getAttribute("aria-pressed"), "true");
    await explain(workflow("channel.of(1).noSuchOperator()"), fr ? /ne reconnaît pas/ : /doesn’t recognize/);
    await explain(workflow("channel.of(1).dump()"), fr ? /ne prend pas en charge/ : /cannot run/);
    assert.match(await error.innerText(), /not supported/);
    await explain(workflow("channel.fromPath('map/tiles/*.tsv').view()"), fr ? /fromPath.*motif/ : /fromPath.*pattern/, false);
    assert.doesNotMatch(await hint.innerText(), /json/);
    await explain(workflow("channel.of(1,2).filter { n -> n > 3 }.view()"), /filter.*2 → 0/, false);
    await explain(workflow("channel.of(1,2)"), fr ? /sans affichage.*view/ : /without being printed.*view/, false);
    console.log(lang, "spelling, draft, wrap, unknown name, simulator limit and silent channels passed");

    await open("skip-clean-tiles");
    await next(3, 2);
    const rows = "channel.fromPath('map/mission.csv').splitCsv(header: true)";
    await explain(workflow(rows.replace("splitCsv", "spltiCsv") + ".view()"), /splitCsv/);
    await explain(workflow(rows + ".map { row -> row.title }.view()"), /map.*null.*4 → 0.*CSV/, false);
    assert.doesNotMatch(await hint.innerText(), /tile/);
    for (const [expression, value] of [['"value: ${row.title}"', "value: null"], ["0", "0"]]) {
      await submit(workflow(rows + ".map { row -> " + expression + " }.view()"));
      await lines.nth(3).waitFor();
      assert.deepEqual(await lines.allTextContents(), Array(4).fill(value));
      assert.equal(await hint.count(), 0);
      assert.equal(await page.locator(".success").count(), 0);
    }
    console.log(lang, "CSV typo, actual null, interpolated null and zero passed");

    await open("first-treatment");
    await explain(source("first-treatment").replace("*.json", "*.tsv"), fr ? /fromPath.*tâches/ : /fromPath.*tasks/, false);
    await next(4, 2);
    await next(4, 3);
    await explain(source("two-station-slots").replace("maxForks 2", "maxForks 1 + 1"),
      fr ? /entier positif.*maxForks/ : /whole number.*maxForks/);
    for (const order of [4, 5, 6]) await next(4, order);
    await explain(source("share-the-culture").replace("threshold = channel.value(15)", "threshold = 15"),
      /threshold.*channel\.value.*first\(\)/);
    await next(4, 7);
    await explain(source("inspect-task-work").replace("${reading}", "${reading.name}"), /\.name.*path/);
    await explain(source("inspect-task-work", "starter"), /work.*\.command\.sh/);

    await open("close-the-chain");
    await next(5, 2);
    await explain(source("gather-the-booms").replace(".map { _meta, f -> f }.collect()", ".collect { _meta, f -> f }"),
      /collect.*map.*tuple.*absorbed\.residue/);
    await next(5, 3);
    await next(5, 4);
    await explain(source("share-the-sieve").replace("./modules/sieve", "./modules/sieve.nf"), /modules\/sieve\.nf.*include.*prepare/);
    await explain(source("share-the-sieve").replace("./modules/sieve", "./modules/missing"),
      fr ? /fichiers fournis.*include/ : /supplied files.*include/);
    assert.deepEqual(errors, []);
    console.log(lang, "empty process input, concurrency, threshold, task paths, collection and modules passed");
    await page.close();
  }
} finally {
  await browser.close();
}
