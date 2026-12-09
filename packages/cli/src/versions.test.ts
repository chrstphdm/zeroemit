import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detectLang } from "./i18n.js";
import { NEXTFLOW_VERSION, NF_TEST_VERSION, NODE_MAJOR } from "./versions.js";

const repo = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

describe("pinned versions", () => {
  it("match the repository pins", () => {
    expect(NEXTFLOW_VERSION).toBe(repo(".nextflow-version").trim());
    expect(String(NODE_MAJOR)).toBe(repo(".nvmrc").trim());
    expect(repo(".devcontainer/install-nextflow.sh")).toContain(`NF_TEST_VERSION="${NF_TEST_VERSION}"`);
  });
});

describe("detectLang", () => {
  it("prefers ZEROEMIT_LANG, then the locale, and falls back to English", () => {
    expect(detectLang({ ZEROEMIT_LANG: "en", LANG: "fr_FR.UTF-8" })).toBe("en");
    expect(detectLang({ LANG: "fr_FR.UTF-8" })).toBe("fr");
    expect(detectLang({})).toBe("en");
  });
});
