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
  assert.match(await enter.innerText(), /Commencer\s+1\.1/);
  const selected = page.locator(".welcome nav [aria-current=step]");
  const demo = page.locator(".welcome .example");
  const story = page.locator(".welcome");
  const jargon = /\b(fromPath|view|workflow|process|canal|channel|console|pipeline)\b/i;
  const checkScene = async (n, expected) => {
    await page.locator(".welcome nav button").nth(n - 1).and(selected).waitFor();
    assert((await selected.getAttribute("aria-label")).startsWith(await selected.innerText()));
    assert.match(await story.locator("article").innerText(), expected);
    const text = await story.innerText();
    assert.doesNotMatch(text, jargon);
    if (n < 6) assert.doesNotMatch(text, /Nextflow/i);
    else assert.match(text, /Nextflow/);
    assert.equal(await demo.count(), n === 5 ? 1 : 0);
    await page.waitForFunction(() => document.body.scrollHeight <= innerHeight && document.body.scrollWidth <= innerWidth);
  };
  await checkScene(1, /vallée où tu as grandi/);
  await page.locator(".welcome .next").click();
  await checkScene(2, /usine désaffectée/);
  await page.keyboard.press("ArrowRight");
  await checkScene(3, /Rachel, ton amie d’enfance/);
  await page.keyboard.press("ArrowLeft");
  assert.equal(await selected.innerText(), "02");
  await page.locator(".welcome nav button").nth(3).click();
  await checkScene(4, /bénéfices/);
  await page.locator(".welcome .next").press("Space");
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
  await page.locator(".welcome .back").click();
  await page.keyboard.press("Control+Enter");
  await page.locator(".welcome [lang=en]").press("Space");
  assert.match(await enter.innerText(), /Start/);
  assert.equal(await brand.innerText(), build.beta ? "Zero Emit · Beta" : "Zero Emit");
  await checkScene(6, /software developer/);
  for (const [i, expected] of [/grew up/, /abandoned factory/, /childhood friend/, /profits/, /skimmer/, /cleanup drone/, /one truck/].entries()) {
    await page.locator(".welcome nav button").nth(i).click();
    if (i === 4) await demo.locator(".readings").waitFor();
    await checkScene(i + 1, expected);
  }
  await enter.press("Enter");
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
  for (const n of [1, 2, 3, 4, 6, 5]) {
    await page.locator(".welcome nav button").nth(n - 1).click();
    await page.locator(".welcome img").evaluate(img => img.decode());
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
