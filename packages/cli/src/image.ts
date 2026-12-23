/** Local, versioned Apptainer SIF (ADR 0034). */
import { spawn } from "node:child_process";
import { copyFile, link, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { STATIONS_IMAGE } from "@zeroemit/stations";
import { stationsDist } from "./exercise.js";
import type { Text } from "./i18n.js";

/** node:24-slim (multi-architecture index), pinned on 2026-12-09. */
export const BASE_IMAGE = "node@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f";

// "docker" selects the OCI registry transport. Apptainer builds the SIF itself.
export const DEFINITION = `Bootstrap: docker
From: ${BASE_IMAGE}

%files
    station /opt/zeroemit/station

%post
    apt-get update
    apt-get install -y --no-install-recommends procps
    rm -rf /var/lib/apt/lists/*
    printf '#!/bin/sh\\nexec node /opt/zeroemit/station/main.js "$@"\\n' > /usr/local/bin/station
    chmod 755 /usr/local/bin/station

%test
    test -f /opt/zeroemit/station/main.js
    command -v station
    node -v
    ps --version
`;

export function imagePath(): string {
  return join(homedir(), ".cache", "zeroemit", STATIONS_IMAGE);
}

export async function writeImageContext(dir: string): Promise<void> {
  await writeFile(join(dir, "stations.def"), DEFINITION);
  const target = join(dir, "station");
  await mkdir(target, { recursive: true });
  const source = stationsDist();
  for (const file of (await readdir(source)).filter((f) => f.endsWith(".js"))) await copyFile(join(source, file), join(target, file));
  await writeFile(join(target, "package.json"), '{ "type": "module" }\n');
}

export type ImageStatus = "present" | "built" | "failed" | "no-apptainer";

export interface ImageResult {
  status: ImageStatus;
  /** Output of `apptainer build` when it failed. */
  output: string;
}

function exec(args: string[], cwd?: string): Promise<{ exit: number; output: string }> {
  return new Promise((resolve) => {
    const child = spawn("apptainer", args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (d: Buffer) => (output += d.toString()));
    child.stderr.on("data", (d: Buffer) => (output += d.toString()));
    child.on("error", (error) => resolve({ exit: 127, output: error.message }));
    child.on("close", (code) => resolve({ exit: code ?? 1, output }));
  });
}

/** Publish only a complete image. Concurrent watches can share the winner. */
export async function ensureImage(onBuild: () => void): Promise<ImageResult> {
  if ((await exec(["version"])).exit !== 0) return { status: "no-apptainer", output: "" };
  const path = imagePath();
  const inspect = async (): Promise<ImageResult> => {
    const result = await exec(["inspect", path]);
    return result.exit === 0 ? { status: "present", output: "" } : { status: "failed", output: result.output };
  };
  if (existsSync(path)) return inspect();
  onBuild();
  try {
    const cache = dirname(path);
    await mkdir(cache, { recursive: true, mode: 0o700 });
    const context = await mkdtemp(join(cache, ".build-"));
    try {
      await writeImageContext(context);
      const built = await exec(["build", STATIONS_IMAGE, "stations.def"], context);
      if (built.exit !== 0) return { status: "failed", output: built.output };
      await link(join(context, STATIONS_IMAGE), path);
      return { status: "built", output: "" };
    } finally {
      await rm(context, { recursive: true, force: true });
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST" && existsSync(path)) return inspect();
    return { status: "failed", output: String(error) };
  }
}

/** What watch prints before building, and after. */
export const IMAGE_TEXT = {
  building: {
    fr: `Construction de l'image des stations ${STATIONS_IMAGE} avec Apptainer…`,
    en: `Building the stations image ${STATIONS_IMAGE} with Apptainer…`,
  },
  built: { fr: `Image ${STATIONS_IMAGE} construite.`, en: `Image ${STATIONS_IMAGE} built.` },
  failed: { fr: `La construction de l'image ${STATIONS_IMAGE} a échoué :`, en: `Building the image ${STATIONS_IMAGE} failed:` },
  noApptainer: {
    fr: "Cet exercice nécessite Apptainer sous Linux pour utiliser le kit des stations. Lance « zeroemit doctor ».",
    en: "This exercise needs Apptainer on Linux to run the stations kit. Run 'zeroemit doctor'.",
  },
} satisfies Record<string, Text>;
