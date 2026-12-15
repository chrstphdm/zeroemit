// Run with the Playwright version from the frozen FlowRenderer consumer.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.RC_PLAYWRIGHT);
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => { errors.push(error.message); console.error(error.message); });
    try {
    await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
    await page.locator(".rc-plot[data-renderer-ready=true] canvas").waitFor({ timeout: 30000 });
    assert(await page.locator(".band .tile").count() > 0, "Accessible map missing");
    await page.goto("http://127.0.0.1:4173/#/first-treatment", { waitUntil: "networkidle" });
    await page.locator(".rc-plot[data-renderer-ready=true] canvas").waitFor({ timeout: 30000 });
    await page.locator(".cm-editor").waitFor();
    await page.locator("button[aria-keyshortcuts]").click();
    const switcher = page.getByRole("button", { name: "FlowRenderer (beta)", exact: true });
    await switcher.waitFor();
    await switcher.click();
    await page.locator(".flow-view").waitFor();
    await page.locator(".flow-view .svelte-flow").waitFor({ timeout: 30000 });
    await page.getByRole("button", { name: "SVG", exact: true }).click();
    await page.locator(".stage svg").first().waitFor();
    await page.screenshot({ path: "rc-browser-smoke.png", fullPage: true });
    assert.deepEqual(errors, [], "Uncaught browser errors");
    console.log("RC smoke: GPU canvas, accessible tiles, editor, run, FlowRenderer and SVG fallback.");
    } catch (error) {
      await page.screenshot({ path: "rc-browser-smoke.png", fullPage: true }).catch(() => {});
      console.error("Page at failure:", page.url(), await page.locator("body").innerText().catch(() => ""));
      throw error;
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
