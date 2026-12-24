// Check the development campaign against the authored text, including levels
// without a debrief. Use a fresh browser context for each language.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { loadPack } from "@zeroemit/levels/node";
import { lessonTopic } from "../src/lib/lesson-docs.ts";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const { pack, levels, issues } = await loadPack("levels");
assert.deepEqual(issues, []);
const campaign = levels.filter(({ file, level }) => file.startsWith("act-") && level.mode === "browser")
  .map(({ level }) => level).sort((a, b) => a.act - b.act || a.order - b.order);
const plain = text => text.replaceAll("`", "").replace(/\s+/g, " ").trim();
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  for (const [lang, width] of [["fr", 1100], ["en", 1440]]) {
    const page = await browser.newPage({ viewport: { width, height: 720 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? "http://127.0.0.1:4185/");
    await page.locator(`.welcome .langs [lang=${lang}]`).click();
    await page.locator(".welcome .go").click();
    const pending = page.locator(".rail .act.off");
    assert.deepEqual(await pending.evaluateAll(items => items.map(el => el.title)), [6, 7, 9, 10].map(n =>
      lang === "fr" ? `Acte ${n} · En chantier` : `Act ${n} · Under construction`));
    const checkScreen = async (selector, text) => {
      const story = page.locator(selector);
      await story.locator("p").waitFor();
      assert.equal(plain(await story.locator("p").innerText()), plain(text));
      assert(await story.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
      assert(await story.evaluate(el => el.contains(document.activeElement)));
      await page.keyboard.press("Control+Enter");
      await page.keyboard.press("Escape");
      await story.waitFor({state: "detached"});
      const link = page.locator(selector.includes(":not") ? ".opening-link" : ".closing-link");
      await link.press("Enter");
      assert.equal(plain(await story.locator("p").innerText()), plain(text));
      await story.locator(".go").click();
      await story.waitFor({state: "detached"});
      assert(await link.evaluate(el => el === document.activeElement));
    };
    for (const [index, level] of campaign.entries()) {
      const number = `${level.act}.${level.order}`;
      await page.waitForFunction(id => document.querySelector(".head .num")?.textContent === id, number);
      assert.equal(plain(await page.locator(".level.current .name").innerText()), plain(level.title[lang]), number);
      assert(await page.locator(".goal p").evaluate(el => el.scrollHeight <= el.clientHeight + 1), number + " clipped goal");
      assert.equal(plain(await page.locator(".goal p").innerText()), plain(level.goal[lang]), number);
      assert.equal(plain(await page.locator(".briefing .story > p").first().innerText()), plain(level.story[lang]), number);
      const links = await page.locator(".briefing .links a").evaluateAll(items =>
        items.map(a => ({ href: a.href, text: a.innerText, target: a.target })));
      assert.deepEqual(links.map(a => a.href), level.docs, number);
      assert(links.length > 0, number);
      assert.equal(new Set(links.map(a => a.href)).size, links.length, number);
      assert.deepEqual(links.map(a => a.text), level.docs.map(url => lessonTopic(url, lang)), number);
      for (const { href, text, target } of links) {
        assert(new URL(href).hash && text && !text.includes("#"), number);
        assert.equal(target, "_blank");
      }
      if (number === "1.2") assert.deepEqual(links.map(a => a.text),
        [lang === "fr" ? "Lire une map" : "Reading a map", "Map.containsKey"]);
      if (number === "1.5") {
        assert.match(level.story[lang], /groupBy.*each.*zone.*size\(\)/s);
        assert(links.some(link => link.href.endsWith("#closures")));
        assert(links.some(link => link.text === "groupBy"), number);
      }
      if (number === "3.2") {
        assert(level.story[lang].includes("file('map/tiles/A01.json')"));
        assert(links.some(link => link.href.endsWith("#retrieving-files")));
      }
      if (number === "2.5") assert.deepEqual(links.map(a => a.text), ["mix", "view"]);
      if (number === "1.1") {
        const image = page.locator(".briefing .workshop");
        await image.evaluate(img => img.decode());
        assert((await image.getAttribute("src")).includes("workshop"));
      }
      if (number === "4.2" || number === "4.3" || number === "5.6") {
        const river = page.locator(".briefing .jetty svg");
        await river.waitFor();
        assert.equal(await river.evaluate(svg => svg.classList.contains("sailing")), number === "4.3");
        assert.equal(await river.evaluate(svg => svg.getAnimations({ subtree: true }).length), 0);
        assert.equal(await page.locator(".success .workshop").count(), 0);
        if (number === "4.3" && lang === "fr") {
          // A player returning to a folded briefing can watch the launch too.
          const summary = page.locator(".briefing summary");
          await summary.press("Space");
          await river.waitFor({ state: "detached" });
          await page.emulateMedia({ reducedMotion: "no-preference" });
          await summary.press("Enter");
          const trip = await river.evaluate(async svg => {
            const drone = svg.querySelector(".drone");
            const bottle = svg.querySelector(".bottle");
            const start = drone.getBoundingClientRect().x;
            const animations = svg.getAnimations({ subtree: true });
            await Promise.all(animations.map(a => a.finished));
            const hull = drone.getBoundingClientRect();
            const waste = bottle.getBoundingClientRect();
            return {
              moved: hull.x > start,
              caught: waste.x > hull.x && waste.right < hull.right,
              stopped: svg.getAnimations({ subtree: true }).length === 0,
            };
          });
          assert.deepEqual(trip, { moved: true, caught: true, stopped: true });
          await page.emulateMedia({ reducedMotion: "reduce" });
        }
      }
      const route = page.locator(".band .route");
      const hasRule = ["1.1", "1.3", "1.5", "3.1", "4.1", "4.6", "4.8", "5.3", "5.5", "5.6"].includes(number);
      assert.equal(await page.locator(".tile .seam").count(), 0, number);
      if (hasRule) {
        const rule = await route.innerText();
        assert(rule.includes(String(level.map.threshold)), number);
        if (number === "5.3") assert.match(rule, /2 .*40/);
        if (number === "4.8" || number === "5.5") assert.match(rule, /par polluant|per pollutant/);
      } else {
        assert.equal(await route.count(), 0, number);
      }
      const screens = pack.acts?.find(item => item.act === level.act);
      if (screens && campaign[index - 1]?.act !== level.act) {
        await checkScreen(".act-story:not(.closing)", screens.opening[lang]);
      } else {
        assert.equal(await page.locator(".act-story[open]").count(), 0, number);
      }
      assert.equal(await page.locator(".debrief").count(), 0);
      // Try the starters that introduce the console and the first channel.
      // Even at minimum desktop size the result should be visible after Run.
      if (number === "1.1" || number === "2.1") {
        await page.setViewportSize({ width: 1100, height: 600 });
        await page.locator("header.head .go").click();
        if (number === "2.1") {
          await page.getByRole("button", { name: lang === "fr" ? "Aller à la fin" : "Go to the end" }).click();
        }
        const output = page.locator(".console .line");
        await output.first().waitFor();
        assert.equal(await output.count(), 1);
        assert.match(await output.innerText(), number === "1.1" ? /\$\{tile\}/ : /^map\/tiles\/A01\.json$/);
        assert(await output.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), number);
        assert.equal(await page.locator(".success").count(), 0);
        await page.setViewportSize({ width, height: 720 });
      }
      if (width > 1100) await page.setViewportSize({ width: 1100, height: 720 });
      assert(await page.locator(".side:not([hidden])").evaluate(side => side.scrollWidth <= side.clientWidth),
        `${lang} ${number} briefing overflows before hints`);
      for (const [i, hint] of level.hints.entries()) {
        await page.locator("button[aria-describedby=hint-cost]").click();
        const text = page.locator(".hints li").nth(i).locator("details[open] p");
        assert.equal(plain(await text.innerText()), plain(hint[lang]), number);
        assert(await page.locator(".side:not([hidden])").evaluate(side => side.scrollWidth <= side.clientWidth),
          `${lang} ${number} hint ${i + 1} overflows`);
      }
      if (width > 1100) await page.setViewportSize({ width, height: 720 });
      await page.locator("button.solution").click();
      await page.locator(".success").waitFor();
      assert.equal(await page.locator(".act-story:not(.closing)[open]").count(), 0);
      if (number === "4.2") {
        const image = page.locator(".success .workshop");
        await image.evaluate(img => img.decode());
        assert((await image.getAttribute("src")).includes("dispatched"));
        assert(await page.locator(".success-actions button").evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
      }
      if (level.debrief) {
        assert.equal(plain(await page.locator(".debrief").innerText()), plain(level.debrief[lang]), number);
      } else {
        assert.equal(await page.locator(".debrief").count(), 0);
      }
      if (screens && campaign[index + 1]?.act !== level.act) {
        const end = page.locator(".flow .buttons .ic").nth(2);
        if (await end.isVisible() && await end.isEnabled()) await end.click();
        await checkScreen(".act-story.closing", screens.closing[lang]);
        assert.doesNotMatch(await page.locator(".success").innerText(), /README|zeroemit sync|10\.1|exercices locaux|local exercises/i);
        if (number === "5.6") assert.equal(campaign[index + 1].id, "beach-readings");
      } else {
        assert.equal(await page.locator(".closing").count(), 0);
      }
      assert(await page.locator(".side:not([hidden])").evaluate(side => side.scrollWidth <= side.clientWidth), number);
      if (campaign[index + 1]?.act !== level.act) {
        await page.locator(".list .map").click();
        const chart = page.locator("dialog");
        await chart.locator(".pin.here.done").waitFor();
        assert.equal(await chart.locator(".pin.done").count(), level.order);
        assert.equal(await chart.locator(".pin:disabled").count(), 0);
        await page.keyboard.press("Escape");
        await chart.waitFor({state:"detached"});
      }
      if (campaign[index + 1]) await page.locator(".success-actions button").click();
      else {
        assert.equal(number, "8.5");
        await page.locator(".closing-link").click();
        const ending = page.locator(".act-story.closing");
        assert.match(await ending.locator("h2").innerText(), /Épilogue|Epilogue/);
        assert.match(await ending.innerText(), /Rachel/);
        assert.match(await ending.innerText(), /drone/);
        assert.match(await ending.innerText(), /canif|pocketknife/);
        await ending.locator(".dismiss").click();
        assert.match(await page.locator(".success-actions").innerText(), /Fin de la campagne|End of the campaign/);
      }
    }
    // A completed act stays readable when the transient score panel is gone.
    const last = campaign.findLast(level => pack.acts?.some(item => item.act === level.act));
    if (last) {
      await page.goto(new URL("#/" + campaign[0].id, page.url()).href);
      await page.locator(".success").waitFor({ state: "detached" });
      assert.equal(await page.locator(".act-story").count(), 0);
      await page.goto(new URL("#/" + last.id, page.url()).href);
      await page.locator(".closing-link").waitFor();
      await page.reload();
      assert.equal(await page.locator(".act-story").count(), 0);
      await page.locator(".closing-link").press("Enter");
      assert(await page.locator(".closing p").isVisible());
      assert.equal(plain(await page.locator(".closing p").innerText()), plain(pack.acts.find(act => act.act === last.act).closing[lang]));
      assert.equal(await page.locator(".success").count(), 0);
      await page.keyboard.press("Escape");
      await page.locator(".solution").click();
      await page.locator(".success").waitFor();
      await page.locator(".flow .fold-flow").click();
      await page.locator(".checks .check.ok").first().waitFor();
      assert.equal(await page.locator(".act-story").count(), 0, "Certification should only interrupt once");
    }
    assert.deepEqual(errors, []);
    console.log(`${lang}: ${campaign.length} levels, act screens and debriefs verified`);
    await page.close();

    // A fresh player can jump to the investigation before completing any other act.
    const direct = await browser.newPage({ viewport: { width: 1100, height: 720 }, reducedMotion: "reduce" });
    await direct.goto(new URL("#/beach-readings", process.env.GAME_URL ?? "http://127.0.0.1:4185/").href);
    await direct.locator(".act-story .go").click();
    await direct.locator(".langs button[lang=" + lang + "]").click();
    for (let i = 1; i <= 5; i++) {
      await direct.locator(".head .num").filter({ hasText: "8." + i }).waitFor();
      await direct.locator("button.solution").click();
      await direct.locator(".success").waitFor();
      if (i < 5) await direct.locator(".success-actions button").click();
    }
    const finish = direct.locator(".flow .buttons .ic").nth(2);
    if (await finish.isVisible() && await finish.isEnabled()) await finish.click();
    await direct.locator(".closing .go").click();
    const actions = direct.locator(".success-actions");
    assert.match(await actions.innerText(), /Enquête terminée|Investigation complete/);
    assert.match(await actions.innerText(), /32 missions/);
    assert.doesNotMatch(await actions.innerText(), /Fin de la campagne|End of the campaign/);
    assert.match(await actions.locator("button").innerText(), /1\.1/);
    await actions.locator("button").press("Enter");
    await direct.locator(".head .num").filter({ hasText: "1.1" }).waitFor();
    await direct.close();
  }
} finally {
  await browser.close();
}
