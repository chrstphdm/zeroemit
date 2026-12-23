import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { STATIONS_IMAGE } from "@zeroemit/stations";
import { afterEach, describe, expect, it } from "vitest";
import { loadPack } from "@zeroemit/levels/node";
import { BASE_IMAGE, DEFINITION, imagePath, writeImageContext } from "./image.js";
import { BUILTIN_PACK_DIR } from "./packs.js";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("the stations image (ADR 0034)", () => {
  it("uses a versioned SIF and a digest-only OCI base supported by Apptainer", () => {
    expect(STATIONS_IMAGE).toMatch(/^zeroemit-stations-\d+\.sif$/);
    expect(imagePath()).toBe(join(homedir(), ".cache", "zeroemit", STATIONS_IMAGE));
    expect(BASE_IMAGE).toMatch(/^node@sha256:[0-9a-f]{64}$/);
    expect(DEFINITION).toContain(`From: ${BASE_IMAGE}\n`);
    expect(DEFINITION).toContain("procps");
    expect(DEFINITION).toContain("command -v station");
  });

  it("includes the definition and compiled station command", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zeroemit-image-test-"));
    dirs.push(dir);
    await writeImageContext(dir);
    expect(await readFile(join(dir, "stations.def"), "utf8")).toBe(DEFINITION);
    const files = await readdir(join(dir, "station"));
    expect(files).toEqual(expect.arrayContaining(["main.js", "command.js", "treat.js", "table.js", "package.json"]));
  });

  it("is referenced at its current version by every level", async () => {
    const pack = await loadPack(BUILTIN_PACK_DIR);
    for (const { file, level } of pack.levels) {
      const kit = "file://${env('HOME')}/.cache/zeroemit/" + STATIONS_IMAGE;
      for (const code of [level.starter, level.solution]) {
        const text = JSON.stringify([code, level.config ?? "", level.files ?? {}, level.tests ?? {}]);
        if (level.environment?.station === "container") {
          expect(text, file).toContain(kit);
          expect(text, file).not.toContain("docker.enabled");
          if (code === level.solution) {
            expect(text, file).toContain("apptainer.enabled = true");
            expect(text, file).toMatch(/container (?:= )?params\.kit/);
          }
        }
        for (const found of text.match(/zeroemit-stations[\w.:-]*/g) ?? []) expect(found, file).toBe(STATIONS_IMAGE);
      }
    }
  });
});
