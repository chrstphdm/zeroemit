// Use the browser's real AudioContext. Observe the audio graph without requiring a speaker.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const root = new URL(process.env.GAME_URL);
const browser = await chromium.launch({ channel: process.env.RC_BROWSER_CHANNEL });
try {
  const page = await browser.newPage({ locale: "fr", viewport: { width: 1100, height: 600 }, reducedMotion: "reduce" });
  await page.addLocatorHandler(page.locator(".act-story:not(.closing)[open]"), dialog => dialog.locator(".go").click());
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    window.players = [];
    window.sources = [];
    window.AudioContext = class extends AudioContext {
      constructor(...args) { super(...args); window.players.push(this); }
      createBufferSource() {
        const source = super.createBufferSource();
        const item = { source, ended: false };
        source.addEventListener("ended", () => item.ended = true);
        window.sources.push(item);
        return source;
      }
    };
  });
  const button = page.locator("[data-music]:visible button");
  const slider = page.locator("[data-music]:visible input");
  await page.goto(root.href);
  await button.waitFor();
  assert.equal(await page.evaluate(() => players.length), 0);
  await page.keyboard.press("PageDown");
  await page.waitForFunction(() => players[0]?.state === "running");
  await button.hover();
  await slider.waitFor();
  await slider.focus();
  await slider.press("ArrowRight");
  assert.equal(await slider.inputValue(), "33");
  assert.equal(await page.locator(".panorama.active").getAttribute("data-scene"), "bank");
  await slider.press("Escape");
  await button.click();
  await page.waitForFunction(() => players[0]?.state === "suspended");
  await page.reload();
  await page.locator(".welcome .go").click();
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  assert.equal(await page.evaluate(() => players.length), 0);
  await button.click();
  await page.waitForFunction(() => players[0]?.state === "running");
  assert.equal(await slider.inputValue(), "33");
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated");
  await page.context().setOffline(true);
  await page.reload();
  await page.keyboard.press("Shift");
  const durations = new Set();
  for (const [i, id] of ["a-tile-reading", "one-then-fifty", "skip-clean-tiles", "first-treatment", "close-the-chain", "beach-readings"].entries()) {
    await page.goto(new URL("#/" + id, root).href);
    await page.waitForFunction(n => sources.length === n && sources.filter(item => !item.ended).length === 1, i + 1);
    const data = await page.evaluate(() => {
      const current = sources.at(-1).source;
      return [players.length, current.loop, current.buffer.duration];
    });
    assert.equal(data[0], 1);
    assert.equal(data[1], true);
    assert(data[2] >= 40 && data[2] < 70);
    durations.add(data[2]);
    assert(await page.locator(".rail").evaluate(el => el.scrollHeight <= el.clientHeight));
  }
  assert.equal(durations.size, 6);
  await page.locator(".langs [lang=en]").click();
  assert.equal(await button.getAttribute("aria-label"), "Music");
  assert.equal(await page.evaluate(() => sources.length), 6);
  // Delay decoding while the player switches twice. Only the latest act may start.
  await page.evaluate(() => {
    const decode = players[0].decodeAudioData.bind(players[0]);
    players[0].decodeAudioData = async bytes => {
      players[0].decodeAudioData = decode;
      await new Promise(resolve => window.finishDecoding = resolve);
      return decode(bytes);
    };
  });
  await page.goto(new URL("#/first-treatment", root).href);
  await page.waitForFunction(() => window.finishDecoding);
  await page.goto(new URL("#/one-then-fifty", root).href);
  await page.waitForFunction(() => sources.length === 7);
  await page.evaluate(() => finishDecoding());
  await page.waitForTimeout(600);
  assert.deepEqual(await page.evaluate(() => sources.filter(item => !item.ended).map(item => item.source.buffer.duration)), [[...durations][1]]);
  const silent = await browser.newPage();
  silent.on("pageerror", e => errors.push(e.message));
  await silent.addInitScript(() => { window.AudioContext = undefined; });
  await silent.goto(root.href);
  await silent.locator(".welcome .go").click();
  await silent.locator(".cm-content").waitFor();
  assert.equal(await silent.locator("[data-music]").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Six looping audio buffers, first gesture, volume, mute, reload, language and silent fallback passed");
} finally {
  await browser.close();
}
