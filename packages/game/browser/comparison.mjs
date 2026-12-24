// Run from the repository root with GAME_URL, RC_PLAYWRIGHT and optionally
// RC_BROWSER_CHANNEL and RC_SCREENSHOTS (directory for rendered reports).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { levelFiles } from "@zeroemit/levels";
import { loadPack } from "@zeroemit/levels/node";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const { levels, issues } = await loadPack("levels");
assert.deepEqual(issues, []);
const course = levels.filter(({ file, level }) => file.startsWith("act-") && [4, 5].includes(level.act))
  .map(({ level }) => level).sort((a, b) => a.act - b.act || a.order - b.order);
const expected = {
  "choose-treatment": [[77.7, 1, 5, 79], [77.7, 1, 5, 79], [75.2, 1, 7, 143], [73.9, 2, 7, 139]],
  "zero-emit-valley": [[70.9, 3, 14, 0], [72.2, 2, 6, 0], [72.2, 3, 12, 0], [70.9, 3, 14, 0]],
};
const weekly = JSON.parse(await readFile(new URL("./fixtures/weekly.json", import.meta.url), "utf8"));
const shots = process.env.RC_SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.RC_BROWSER_CHANNEL,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, reducedMotion: "reduce" });
  await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const report = page.locator(".success details.comparison");
  const summary = report.locator("summary");
  const table = report.getByRole("table");
  const first = new URL(process.env.GAME_URL ?? "http://127.0.0.1:4173/");
  first.hash = "/" + course[0].id;
  await page.goto(first.href);
  await page.locator(".head .num").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const tested = [];
  for (const level of course) {
    await page.waitForFunction(n => document.querySelector(".head .num")?.textContent === n, level.act + "." + level.order);
    await page.locator("button.solution").click();
    await page.locator(".success").waitFor();
    if (level === course.findLast(item => item.act === level.act)) {
      await page.locator(".flow .buttons .ic").nth(2).click();
      await page.locator(".closing .go").click();
    }
    if (expected[level.id]) {
      tested.push(level.id);
      await summary.waitFor();
      assert.equal(await report.getAttribute("open"), null);
      assert.equal(await table.isVisible(), false);
      for (const lang of ["fr", "en"]) {
        await page.locator(`.langs button[lang=${lang}]`).click();
        await page.locator(`html[lang=${lang}]`).waitFor();
        assert.match(await summary.innerText(), lang === "fr" ? /Comparer/ : /Compare\b/);
        const editor = page.locator(".cm-editor");
        // The graph loads asynchronously. Wait for ResizeObserver to apply
        // the console height for this level before measuring the editor.
        await page.waitForFunction(() => {
          const work = document.querySelector(".work");
          const max = Number(work.querySelector("[aria-valuemax]").getAttribute("aria-valuemax"));
          return work.querySelector(".console").offsetHeight === Math.min(max, 220, Math.max(96, Math.round(work.clientHeight * .29)));
        });
        const rect = await editor.boundingBox();
        await summary.press("Enter");
        await table.waitFor();
        assert.deepEqual(await editor.boundingBox(), rect, "Opening the report changed the editor");
        assert(await summary.evaluate(el => document.activeElement === el && getComputedStyle(el).outlineStyle !== "none"));
        assert.equal(await table.getByRole("columnheader").count(), 5);
        assert.equal(await table.getByRole("rowheader").count(), 4);
        const values = await table.locator("tbody tr").evaluateAll(rows => rows.map(row =>
          [...row.querySelectorAll("td")].map(cell => Number(cell.textContent.trim().replace(",", ".")))));
        assert.deepEqual(values, expected[level.id]);
        assert.equal(await report.locator(".compost").count(), level.act === 5 ? 1 : 0);
        if (level.act === 5) {
          assert.equal(await report.locator(".compost strong").innerText(), "69");
          assert.match(await report.locator(".compost").innerText(), lang === "fr"
            ? /Digesteur 0 · Mixte 54 · Boudins 69/ : /Digester 0 · Mixed 54 · Booms 69/);
        }
        const podium = report.locator(".podium");
        if (process.env.RC_REHEARSAL === "1" && level.id === weekly.level) {
          await podium.waitFor();
          assert.match(await podium.innerText(), lang === "fr" ? /Essai local.*14 décembre 2026/ : /Local rehearsal.*December 14, 2026/);
          assert.match(await podium.innerText(), lang === "fr" ? /pseudonyme seraient publics/ : /username would be public/);
          assert.equal(await podium.locator("ol").evaluate(el => getComputedStyle(el).listStyleType), "decimal");
          const metric = podium.getByRole("combobox");
          await summary.press("Tab");
          assert(await metric.evaluate(el => document.activeElement === el && getComputedStyle(el).outlineStyle !== "none"));
          const numbers = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
          for (const [axis, rows] of Object.entries(weekly.rankings)) {
            await metric.selectOption(axis);
            assert.deepEqual(await podium.locator("li span").allTextContents(), rows.slice(0, 3).map(row => row.login));
            assert.deepEqual((await podium.locator("li strong").allTextContents()).map(s => s.split(" ")[0]),
              rows.slice(0, 3).map(row => numbers.format(row.value)));
          }
          await metric.selectOption("depollution");
          assert.deepEqual(await editor.boundingBox(), rect);
        } else {
          assert.equal(await podium.count(), 0);
        }
        for (const width of [1100, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          await report.scrollIntoViewIfNeeded();
          const fits = await report.evaluate(el => [el.closest(".side"), el.closest(".success"), el, ...el.querySelectorAll("th, td")]
            .every(node => node.scrollWidth <= node.clientWidth + 1));
          assert(fits, `${level.id} / ${lang} / ${width}px overflow`);
          assert(await table.evaluate(el => {
            const panel = el.closest(".side").getBoundingClientRect();
            const last = el.querySelector("th:last-child").getBoundingClientRect();
            return last.right <= panel.right && el.getBoundingClientRect().left >= panel.left;
          }), "Report column outside the visible panel");
          const bars = await table.locator(".track").evaluateAll(tracks => tracks.map(track =>
            track.firstElementChild.getBoundingClientRect().width / track.getBoundingClientRect().width));
          assert.equal(bars.length, 16);
          for (const [i, fraction] of bars.entries()) {
            const axis = i % 4;
            const max = axis === 0 ? 100 : Math.max(1, ...values.map(row => row[axis]));
            assert(Math.abs(fraction - values.flat()[i] / max) < 0.003, "Reference bar scale");
          }
          if (shots) await report.screenshot({ path: join(shots, `${level.id}-${lang}-${width}.png`) });
        }
        await summary.press("Space");
        assert.equal(await table.isVisible(), false);
        assert(await summary.evaluate(el => document.activeElement === el));
      }
      // Replay the other two routes in the editor and match the full player row.
      const source = levelFiles(level, "solution").get("main.nf");
      const starter = levelFiles(level, "starter").get("main.nf");
      const digest = "DIGEST(oil).view { meta, _f -> meta.id }";
      const alternatives = level.act === 4 ? [
        [source.replace(digest, "separated = SEPARATE(oil)\n    separated.treated.view { meta, _f -> meta.id }"), 2],
        [source.replace(digest, "booms = BRAID(channel.of('hair_boom')).map { f -> new groovy.json.JsonSlurper().parseText(f.text) }.flatten()\n    absorbed = ABSORB(oil, booms)\n    absorbed.treated.view { meta, _f -> meta.id }"), 3],
      ] : [
        [source.replace("--count 3", "--count 2").replace("absorbed = ABSORB(oil, booms)",
          "DIGEST(oil.filter { meta, _f -> meta.id == 'A03' }).view { meta, _f -> meta.id }\n    absorbed = ABSORB(oil.filter { meta, _f -> meta.id != 'A03' }, booms)"), 2, 54],
        [starter.replace(/separated = SEPARATE\(oil\)\n\s*separated\.treated/, "DIGEST(oil)"), 1, 0],
      ];
      for (const [code, row, compost] of alternatives) {
        assert.notEqual(code, source);
        await page.locator(".cm-content").press("ControlOrMeta+a");
        await page.keyboard.insertText(code);
        await report.waitFor({ state: "detached" });
        await page.locator("header.head .go").click();
        await summary.press("Enter");
        const values = await table.locator(".player td").allInnerTexts();
        assert.deepEqual(values.map(value => Number(value.trim().replace(",", "."))), expected[level.id][row]);
        if (level.act === 5) assert.equal(await report.locator(".compost strong").innerText(), String(compost));
        assert.equal(await page.locator(".success .score .mono").innerText(), "0");
      }
    } else {
      assert.equal(await report.count(), 0, level.id);
    }
    if (level !== course.at(-1)) await page.locator(".success-actions button").click();
  }
  assert.deepEqual(tested, Object.keys(expected));
  assert.deepEqual(errors, []);
  console.log("Both treatment comparisons passed in French and English at 1100px and 1440px.");
} finally {
  await browser.close();
}
