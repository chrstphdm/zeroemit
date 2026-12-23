// Run from the repository root with GAME_URL, RC_PLAYWRIGHT and optionally
// RC_BROWSER_CHANNEL and RC_SCREENSHOTS (directory for rendered reports).
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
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
const shots = process.env.RC_SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.RC_BROWSER_CHANNEL,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, reducedMotion: "reduce" });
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
        if (level.act === 5) assert.equal(await report.locator(".compost strong").innerText(), "69");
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
      if (level.id === "zero-emit-valley") {
        // A machine-only route must replace the old stock and stale comparison.
        const source = levelFiles(level, "starter").get("main.nf");
        const machines = source.replace(/separated = SEPARATE\(oil\)\n\s*separated\.treated/, "DIGEST(oil)");
        assert.notEqual(machines, source);
        await page.locator(".cm-content").press("ControlOrMeta+a");
        await page.keyboard.insertText(machines);
        await report.waitFor({ state: "detached" });
        await page.locator("header.head .go").click();
        await summary.press("Enter");
        assert.equal(await report.locator(".compost strong").innerText(), "0");
        assert.equal((await table.locator(".player td").nth(2).innerText()).trim(), "6");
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
