import { parseLevel } from "@zeroemit/levels";
import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { routeNote } from "./i18n.js";

const levels = globSync("act-0[1-5]*/*.yaml", { cwd: new URL("../../../../levels/", import.meta.url), withFileTypes: true })
  .map((file) => {
    const result = parseLevel(readFileSync(`${file.parentPath}/${file.name}`, "utf8"));
    if (!result.ok) throw new Error(file.name);
    return result.level;
  });

it("shows only the eight mission-specific rules in both languages", () => {
  for (const lang of ["fr", "en"] as const) {
    const visible = levels.filter((level) => routeNote(lang, level) !== null);
    expect(visible.map((level) => `${level.act}.${level.order}`).sort()).toEqual([
      "1.1", "1.3", "1.5", "3.1", "4.1", "4.6", "4.8", "5.3",
    ]);
    for (const level of visible) expect(routeNote(lang, level)).toContain(String(level.map.threshold));
  }
});

it("uses the launch threshold and budget for the sieve route", () => {
  const level = levels.find((item) => item.id === "sieve-on-demand")!;
  const route = { ...level, launch: { params: { threshold: 60, budget: 3 } } };
  expect(routeNote("fr", route)).toBe("3 passages au-delà de 60 unités de plastique");
  expect(routeNote("en", route)).toBe("3 stops above 60 units of plastic");
});
