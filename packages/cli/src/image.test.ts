import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { STATIONS_IMAGE } from "@zeroemit/stations";
import { afterEach, describe, expect, it } from "vitest";
import { loadPack } from "@zeroemit/levels/node";
import { BASE_IMAGE, DOCKERFILE, writeImageContext } from "./image.js";
import { BUILTIN_PACK_DIR } from "./packs.js";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("the stations image (ADR 0013)", () => {
  it("is a local name, never pulled from Docker Hub, on a pinned base", () => {
    expect(STATIONS_IMAGE).toMatch(/^localhost\/zeroemit-stations:\d+$/);
    expect(BASE_IMAGE).toMatch(/^node:24-slim@sha256:[0-9a-f]{64}$/);
    expect(DOCKERFILE).toContain(`FROM ${BASE_IMAGE}\n`);
    expect(DOCKERFILE).toContain("procps");
  });

  it("is built from the Dockerfile and the compiled station command", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zeroemit-image-test-"));
    dirs.push(dir);
    await writeImageContext(dir);
    expect(await readFile(join(dir, "Dockerfile"), "utf8")).toBe(DOCKERFILE);
    const files = await readdir(join(dir, "station"));
    expect(files).toEqual(expect.arrayContaining(["main.js", "command.js", "treat.js", "table.js", "package.json"]));
  });

  it("is referenced at its current version by every level", async () => {
    const pack = await loadPack(BUILTIN_PACK_DIR);
    for (const { file, level } of pack.levels) {
      const text = JSON.stringify([level.starter, level.solution, level.config ?? "", level.files ?? {}, level.tests ?? {}]);
      for (const found of text.match(/[\w./-]*zeroemit-stations:[\w.-]*/g) ?? []) expect(found, file).toBe(STATIONS_IMAGE);
    }
  });
});
