// Run against the development campaign, including its offline cache.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const root = new URL(process.env.GAME_URL ?? "http://127.0.0.1:4185/");
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
const errors = [];
try {
  const page = await browser.newPage({ locale: "fr-FR", viewport: { width: 1100, height: 600 }, reducedMotion: "reduce" });
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(7500);
  const enter = page.locator(".welcome .go");
  await page.goto(root.href);
  await enter.waitFor();
  const build = await (await page.request.get(new URL("build-info.json", root).href)).json();
  const brand = page.locator(".welcome .brand");
  assert.equal(await brand.innerText(), build.beta ? "Zero Emit · Bêta" : "Zero Emit");
  await page.evaluate(() => document.fonts.ready);
  assert.match(await enter.innerText(), /Commencer/);
  assert.equal(await page.locator(".welcome nav, .welcome .next, .welcome .back").count(), 0);
  const demo = page.locator(".welcome .example");
  const story = page.locator(".welcome article.active");
  const jargon = /\b(fromPath|view|workflow|process|canal|channel|console|pipeline)\b/i;
  const ids = ["valley", "bank", "survey", "factory", "sieve", "workshop", "tile"];
  const checkScene = async (n, expected) => {
    const id = ids[n - 1];
    await page.locator('.welcome article.active[data-story="' + id + '"]').waitFor();
    await page.locator('.panorama.active[data-scene="' + id + '"] img').evaluate(img => img.decode());
    const text = await story.innerText();
    assert.match(text, expected);
    assert.doesNotMatch(text, jargon);
    if (n < 6) assert.doesNotMatch(text, /Nextflow/i);
    else assert.match(text, /Nextflow/);
    assert.equal(await story.locator(".example").count(), n === 5 ? 1 : 0);
    assert(await story.evaluate(el => {
      const area = el.getBoundingClientRect();
      return area.height === innerHeight && Math.abs(area.top) < 1 &&
        el.scrollWidth <= el.clientWidth && document.body.scrollWidth <= innerWidth;
    }));
  };
  await checkScene(1, /vallée où tu as grandi/);
  await page.keyboard.press("PageDown");
  await checkScene(2, /usine désaffectée/);
  await page.keyboard.press("ArrowRight");
  await checkScene(3, /Rachel, ton amie d’enfance/);
  await page.keyboard.press("ArrowLeft");
  await checkScene(2, /usine désaffectée/);
  await page.keyboard.press("ArrowDown");
  await checkScene(3, /Rachel/);
  await page.keyboard.press("PageDown");
  await checkScene(4, /bénéfices/);
  await page.keyboard.press("Space");
  await demo.locator(".readings").waitFor();
  await checkScene(5, /écrémeur/);
  assert.match(await demo.innerText(), /10 unités sur 100/);
  await demo.getByRole("button", { name: "argile" }).click();
  assert.match(await demo.innerText(), /28 unités sur 100/);
  await demo.locator(".step").nth(1).press("Enter");
  assert.match(await demo.locator(".explain").innerText(), /mailles/);
  await demo.locator(".step").nth(2).click();
  assert.match(await demo.locator(".explain").innerText(), /plastique/);
  await page.keyboard.press("ArrowRight");
  await checkScene(6, /drone de nettoyage/);
  assert.match(await story.innerText(), /développes des logiciels/);
  assert.match(await story.innerText(), /jamais utilisé/);
  await page.locator('[data-scene="workshop"] img').evaluate(img => img.decode());
  await page.keyboard.press("ArrowRight");
  await checkScene(7, /un seul camion/);
  assert.match(await story.innerText(), /Je reste pour t’aider/);
  assert.match(await story.locator("figcaption").innerText(), /42 unités.*10 unités/s);
  await page.keyboard.press("PageUp");
  await checkScene(6, /drone de nettoyage/);
  await page.keyboard.press("Control+Enter");
  await page.locator(".welcome [lang=en]").press("Space");
  await page.locator(".direct.go").filter({ hasText: "Start" }).waitFor({ state: "visible" });
  assert.match(await enter.innerText(), /Start/);
  assert.equal(await brand.innerText(), build.beta ? "Zero Emit · Beta" : "Zero Emit");
  await checkScene(6, /software developer/);
  for (const [i, expected] of [/grew up/, /abandoned factory/, /childhood friend/, /profits/, /skimmer/, /cleanup drone/, /one truck/].entries()) {
    await page.keyboard.press(i === 0 ? "Home" : "PageDown");
    if (i === 4) await demo.locator(".readings").waitFor();
    await checkScene(i + 1, expected);
  }
  await page.locator(".launch").press("Enter");
  await page.locator(".departure .play:focus").waitFor();
  assert.match(await page.locator(".departure").innerText(), /Rachel/);
  assert.match(await page.locator(".departure .play").innerText(), /Your turn/);
  await page.keyboard.press("Enter");
  await page.locator(".briefing").waitFor();
  assert.equal(await page.locator(".briefing .example").count(), 0);
  assert.doesNotMatch(await page.locator(".act-story p").innerText(), jargon);
  await page.locator(".screen .goal h1:focus").waitFor();
  assert.equal(await page.locator(".success").count(), 0);
  await page.locator("button.solution").click();
  await page.locator(".success-actions button").click();
  await page.locator(".head .num").filter({ hasText: "1.2" }).waitFor();
  const code = page.locator(".cm-content");
  await code.press("ControlOrMeta+a");
  await page.keyboard.insertText("// a draft");
  await page.locator(".rail .mark").press("Enter");
  assert.equal(new URL(page.url()).hash, "");
  assert.match(await enter.innerText(), /Resume\s+1\.2/);
  await enter.click();
  assert.match(await code.innerText(), /a draft/);
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated");
  await page.context().setOffline(true);
  await page.goto(root.href);
  await page.reload();
  await enter.waitFor();
  assert.match(await enter.innerText(), /Resume\s+1\.2/);
  await page.locator(".panorama img").evaluateAll(images => Promise.all(images.map(img => img.decode())));
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("PageDown");
    await page.locator('.welcome article.active[data-story="' + ids[i + 1] + '"]').waitFor();
  }
  await demo.locator(".readings").waitFor();
  assert.match(await demo.innerText(), /10 of 100 units/);
  await enter.click();
  assert.match(await code.innerText(), /a draft/);
  await page.goto(new URL("#/first-treatment", root).href);
  await page.locator(".head .num").filter({ hasText: "4.1" }).waitFor();
  await page.reload();
  await page.locator(".head .num").filter({ hasText: "4.1" }).waitFor();
  assert.equal(await enter.count(), 0);
  await page.context().setOffline(false);
  await page.goto(root.href);
  assert.match(await enter.innerText(), /Resume\s+4\.1/);

  // A distinct service worker URL installs a waiting version in this isolated context.
  await page.evaluate(() => navigator.serviceWorker.register("./sw.js?update-test").then(() => true));
  const reload = page.locator(".welcome .update button");
  await reload.waitFor();
  assert.match(await reload.innerText(), /Reload/);
  await Promise.all([page.waitForEvent("load"), reload.click()]);
  await enter.waitFor();
  assert.equal(await reload.count(), 0);
  assert.match(await enter.innerText(), /Resume\s+4\.1/);
  await page.goto(new URL("#/pollutants-map", root).href);
  await page.locator(".head .num").filter({ hasText: "1.2" }).waitFor();
  assert.match(await code.innerText(), /a draft/);

  // Check real wheel gestures separately, with full motion and a tall display.
  const wheel = await browser.newPage({ locale: "fr", viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  wheel.on("pageerror", error => errors.push(error.message));
  wheel.setDefaultTimeout(7500);
  await wheel.goto(root.href);
  await wheel.locator(".journey").waitFor();
  await wheel.mouse.move(660, 300);
  const settled = i => wheel.waitForFunction(n => {
    const track = document.querySelector(".journey");
    return Math.abs(track.scrollTop - track.clientHeight * n) < 1;
  }, i);
  await wheel.mouse.wheel(0, 100);
  await wheel.waitForFunction(() => {
    const images = document.querySelectorAll(".panorama");
    return [...images].filter(el => Number(getComputedStyle(el).opacity) > 0).length === 2;
  });
  await settled(1);
  await wheel.mouse.wheel(0, -120);
  await settled(0);
  for (let i = 1; i < ids.length; i++) {
    await wheel.mouse.wheel(0, 1800);
    await wheel.mouse.wheel(0, 140);
    await settled(i);
  }
  await wheel.locator(".launch.go").waitFor();
  await wheel.mouse.wheel(0, 45);
  // A fresh gesture after settling, not momentum, starts the game.
  await wheel.waitForTimeout(420);
  assert.equal(await wheel.locator(".journey").count(), 1);
  await wheel.mouse.wheel(0, 100);
  await wheel.locator(".departure .play:focus").waitFor();
  assert.match(await wheel.locator(".departure .play").innerText(), /À toi de jouer/);
  await wheel.locator(".departure .play").click();
  await wheel.locator(".screen .goal h1:focus").waitFor();
  assert.equal(await wheel.locator(".head .num").innerText(), "1.1");

  const narrow = await browser.newPage({ viewport: { width: 390, height: 844 } });
  narrow.on("pageerror", error => errors.push(error.message));
  narrow.setDefaultTimeout(7500);
  await narrow.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, key, { get() { throw new DOMException("Denied", "SecurityError"); } });
    }
  });
  await narrow.goto(root.href);
  await narrow.locator(".welcome .go").waitFor();
  assert(await narrow.evaluate(() => document.body.scrollWidth <= innerWidth));
  await narrow.locator(".welcome .go").click();
  await narrow.locator(".narrow .pill:focus").press("Space");
  await narrow.locator(".cm-content").waitFor();
  assert.deepEqual(errors, []);
  console.log("Welcome, keyboard, locale, resume, draft, offline, update, direct links and narrow screen without storage passed");
} finally {
  await browser.close();
}
