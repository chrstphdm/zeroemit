/**
 * The stations image (ADR 0013): `localhost/zeroemit-stations:<n>`, built on
 * the player's machine from the stations of this CLI. No registry.
 */
import { spawn } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { STATIONS_IMAGE } from "@zeroemit/stations";
import { stationsDist } from "./exercise.js";
import type { Text } from "./i18n.js";

/** node:24-slim (multi-architecture index), pinned on 2026-12-09. */
export const BASE_IMAGE = "node:24-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f";

/** procps: Nextflow needs `ps` in the image to measure the tasks. */
export const DOCKERFILE = `FROM ${BASE_IMAGE}
RUN apt-get update \\
 && apt-get install -y --no-install-recommends procps \\
 && rm -rf /var/lib/apt/lists/*
COPY station/ /opt/zeroemit/station/
RUN printf '#!/bin/sh\\nexec node /opt/zeroemit/station/main.js "$@"\\n' > /usr/local/bin/station \\
 && chmod 755 /usr/local/bin/station
LABEL org.opencontainers.image.title="Zero Emit stations" \\
      org.opencontainers.image.source="https://github.com/chrstphdm/zeroemit"
`;

/** Writes the build context: the Dockerfile and the compiled station command. */
export async function writeImageContext(dir: string): Promise<void> {
  await writeFile(join(dir, "Dockerfile"), DOCKERFILE);
  const target = join(dir, "station");
  await mkdir(target, { recursive: true });
  const source = stationsDist();
  for (const file of (await readdir(source)).filter((f) => f.endsWith(".js"))) await copyFile(join(source, file), join(target, file));
  await writeFile(join(target, "package.json"), '{ "type": "module" }\n');
}

export type ImageStatus = "present" | "built" | "failed" | "no-docker";

export interface ImageResult {
  status: ImageStatus;
  /** Output of `docker build` when it failed. */
  output: string;
}

function exec(args: string[], cwd?: string): Promise<{ exit: number; output: string }> {
  return new Promise((resolve) => {
    const child = spawn("docker", args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (d: Buffer) => (output += d.toString()));
    child.stderr.on("data", (d: Buffer) => (output += d.toString()));
    child.on("error", (error) => resolve({ exit: 127, output: error.message }));
    child.on("close", (code) => resolve({ exit: code ?? 1, output }));
  });
}

/** Builds the stations image unless Docker already has it; `onBuild` is called before a build. */
export async function ensureImage(onBuild: () => void): Promise<ImageResult> {
  if ((await exec(["version", "--format", "{{.Server.Version}}"])).exit !== 0) return { status: "no-docker", output: "" };
  if ((await exec(["image", "inspect", STATIONS_IMAGE])).exit === 0) return { status: "present", output: "" };
  onBuild();
  const context = await mkdtemp(join(tmpdir(), "zeroemit-image-"));
  try {
    await writeImageContext(context);
    const built = await exec(["build", "--tag", STATIONS_IMAGE, "."], context);
    return built.exit === 0 ? { status: "built", output: "" } : { status: "failed", output: built.output };
  } finally {
    await rm(context, { recursive: true, force: true });
  }
}

/** What watch prints before building, and after. */
export const IMAGE_TEXT = {
  building: {
    fr: `Construction de l'image des stations ${STATIONS_IMAGE} (une seule fois, environ une minute)…`,
    en: `Building the stations image ${STATIONS_IMAGE} (only once, about a minute)…`,
  },
  built: { fr: `Image ${STATIONS_IMAGE} construite.`, en: `Image ${STATIONS_IMAGE} built.` },
  failed: { fr: `La construction de l'image ${STATIONS_IMAGE} a échoué :`, en: `Building the image ${STATIONS_IMAGE} failed:` },
  noDocker: {
    fr: "Cet exercice fait tourner les stations dans un conteneur : il faut Docker, démon lancé (voir « zeroemit doctor »).",
    en: "This exercise runs the stations in a container: it needs Docker, with its daemon running (see 'zeroemit doctor').",
  },
} satisfies Record<string, Text>;
