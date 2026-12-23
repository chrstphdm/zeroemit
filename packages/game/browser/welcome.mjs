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
  await page.evaluate(() => document.fonts.ready);
  assert.match(await enter.innerText(), /Commencer\s+1\.1/);
  const selected = page.locator(".welcome nav [aria-current=step]");
  const demo = page.locator(".welcome .example");
  await demo.locator(".readings").waitFor();
  assert.equal(await selected.innerText(), "01");
  assert.match(await demo.innerText(), /10 unités sur 100/);
  await demo.getByRole("button", { name: "A02" }).click();
  assert.match(await demo.innerText(), /28 unités sur 100/);
  await demo.locator(".step").nth(1).press("Enter");
  assert.match(await demo.locator(".explain").innerText(), /une tâche par fichier/);
  await demo.locator(".step").nth(2).click();
  assert.match(await demo.locator(".explain").innerText(), /console/);
  await page.locator(".welcome .next").click();
  assert.match(await page.locator(".welcome h1").innerText(), /Rachel/);
  await page.keyboard.press("ArrowRight");
  assert.match(await page.locator(".welcome article").innerText(), /écrémeur/);
  await page.keyboard.press("ArrowLeft");
  assert.equal(await selected.innerText(), "02");
  await page.locator(".welcome nav button").last().click();
  assert.match(await page.locator("figcaption").innerText(), /42 unités/);
  assert.match(await page.locator(".welcome article").innerText(), /workflow/);
  await page.locator(".welcome .back").click();
  await page.locator(".welcome .next").press("Space");
  assert(await page.evaluate(() => document.body.scrollHeight <= innerHeight));
  await page.keyboard.press("Control+Enter");
  await page.locator(".welcome [lang=en]").press("Space");
  assert.match(await enter.innerText(), /Start/);
  assert.match(await demo.innerText(), /28 of 100 units/);
  await enter.press("Enter");
  await page.locator(".briefing .example .step").first().waitFor();
  assert(await page.locator(".briefing .example").evaluate(el => el.clientWidth > 200 && el.scrollWidth <= el.clientWidth));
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
  for (const n of [1, 2, 3]) {
    await page.locator(".welcome nav button").nth(n - 1).click();
    await page.locator(".welcome img").evaluate(img => img.decode());
  }
  await demo.locator(".readings").waitFor();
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
  console.log("Welcome, keyboard, locale, resume, draft, offline, direct links and narrow screen without storage passed");
} finally {
  await browser.close();
}
