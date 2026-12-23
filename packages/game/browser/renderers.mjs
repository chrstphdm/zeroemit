// Confirm a live, visible graph at the minimum desktop size and after switching back to SVG.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.RC_PLAYWRIGHT);
const browser = await chromium.launch({
  channel: process.env.RC_BROWSER_CHANNEL,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [level, width, height, lang] of [
    ["regional-queue", 1100, 600, "fr"],
    ["close-the-chain", 1280, 720, "en"],
    ["first-treatment", 1440, 900, "fr"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.goto(new URL("#/" + level, process.env.GAME_URL).href);
    await page.locator(".langs button[lang=" + lang + "]").click();
    const build = await (await page.request.get(new URL("build-info.json", process.env.GAME_URL).href)).json();
    assert.deepEqual(build.features, { flow: true, biome: true, hd: true });
    assert.equal(await page.locator(".build-info span").first().textContent(), "Version v" + build.version);
    assert.equal(await page.locator(".build-info > span").last().textContent(), "Commit " + build.commit.slice(0, 12));
    const plot = page.locator(".rc-plot[data-renderer-ready=true] canvas");
    await plot.waitFor();
    if (level === "regional-queue") {
      const top = () => page.locator(".side").evaluate(el => el.scrollTop);
      await plot.evaluate(el => el.scrollIntoView({block: "center"}));
      await plot.hover();
      const start = await top();
      const before = await plot.screenshot();
      await page.mouse.wheel(0, start > 90 ? -70 : 70);
      await page.waitForFunction(y => document.querySelector(".side").scrollTop !== y, start);
      assert(before.equals(await plot.screenshot()), "Plain wheel zoomed the plot");
      const scrolled = await top();
      await page.keyboard.down("Alt");
      await page.mouse.wheel(0, -160);
      await page.keyboard.up("Alt");
      // Wait for the camera to redraw, without relying on a fixed frame rate.
      let changed = false;
      for (let i = 0; i < 10 && !changed; i++) changed = !before.equals(await plot.screenshot());
      assert(changed, "Alt + wheel did not zoom the plot");
      assert.equal(await top(), scrolled, "Alt + wheel scrolled the panel");
    }
    assert(await page.locator(".band .tile").count() > 0);
    const editor = page.locator(".cm-editor");
    await page.locator("button.solution").click();
    await page.locator(".success .stamp-num").waitFor();
    const before = await editor.boundingBox();
    assert(before.height >= 199);
    await page.getByRole("button", { name: "FlowRenderer (beta)", exact: true }).click();
    await page.waitForFunction(() => {
      const area = document.querySelector(".rc-stage")?.getBoundingClientRect();
      if (!area) return false;
      const nodes = [...document.querySelectorAll(".svelte-flow__node")];
      return nodes.length && nodes.every(node => {
        const rect = node.getBoundingClientRect();
        return rect.height > 0 && rect.top >= area.top - 1 && rect.bottom <= area.bottom + 1;
      });
    });
    assert((await editor.boundingBox()).height >= before.height - 1);
    await page.getByRole("button", { name: "SVG", exact: true }).click();
    await page.locator(".stage svg").first().waitFor();
    assert.deepEqual(errors, []);
    console.log(level, lang, width, "HD, visible graph, SVG, editor and revision verified");
    await page.close();
  }
} finally { await browser.close(); }
