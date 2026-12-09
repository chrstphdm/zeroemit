/**
 * `zeroemit doctor`: are the tools of the local mode installed, at the right
 * versions? The checks read the output of each tool's version command; they
 * do not run anything themselves, so that they can be tested without the tools.
 */
import type { Text } from "./i18n.js";
import { STATIONS_IMAGE } from "@zeroemit/stations";
import { JAVA_MAX, JAVA_MIN, NEXTFLOW_VERSION, NF_TEST_VERSION, NODE_MAJOR } from "./versions.js";

/** Output of a version command, or null when the command is missing or failed. */
export type ToolOutput = string | null;

export interface ToolOutputs {
  java: ToolOutput;
  nextflow: ToolOutput;
  nfTest: ToolOutput;
  node: ToolOutput;
  docker: ToolOutput;
  /** `docker image inspect` of the stations image (ADR 0013). */
  stationsImage: ToolOutput;
}

export interface CheckResult {
  tool: string;
  /** `fail`: the exercises cannot run; `warn`: some acts need it. */
  status: "ok" | "warn" | "fail";
  /** What was found, e.g. a version. */
  found: string;
  /** How to fix it, when not ok. */
  fix: Text | null;
}

export const CODESPACES: Text = {
  fr: "Ou ouvre le dépôt Zero Emit dans GitHub Codespaces : tout y est installé.",
  en: "Or open the Zero Emit repository in GitHub Codespaces: everything is installed there.",
};

/** `java -version` prints `openjdk version "21.0.5" ...` (or `"1.8.0_..."` for Java 8). */
export function javaMajor(output: string): number | null {
  const match = /version "(\d+)(?:\.(\d+))?/.exec(output);
  if (match === null) return null;
  const first = Number(match[1]);
  return first === 1 && match[2] !== undefined ? Number(match[2]) : first;
}

/** `nextflow -v` prints `nextflow version 26.10.7.15252`. */
export function nextflowVersion(output: string): string | null {
  return /version (\d+\.\d+\.\d+)/.exec(output)?.[1] ?? null;
}

export function firstVersion(output: string): string | null {
  return /(\d+\.\d+\.\d+)/.exec(output)?.[1] ?? null;
}

export function runChecks(outputs: ToolOutputs): CheckResult[] {
  const results: CheckResult[] = [];

  const java = outputs.java === null ? null : javaMajor(outputs.java);
  results.push(
    java !== null && java >= JAVA_MIN && java <= JAVA_MAX
      ? { tool: "java", status: "ok", found: String(java), fix: null }
      : {
          tool: "java",
          status: "fail",
          found: java === null ? "-" : String(java),
          fix: {
            fr: `Nextflow demande Java ${JAVA_MIN} à ${JAVA_MAX}. Installe par exemple Java 21 (Eclipse Temurin : https://adoptium.net).`,
            en: `Nextflow needs Java ${JAVA_MIN} to ${JAVA_MAX}. Install for example Java 21 (Eclipse Temurin: https://adoptium.net).`,
          },
        },
  );

  const nextflow = outputs.nextflow === null ? null : nextflowVersion(outputs.nextflow);
  if (nextflow === NEXTFLOW_VERSION) {
    results.push({ tool: "nextflow", status: "ok", found: nextflow, fix: null });
  } else {
    results.push({
      tool: "nextflow",
      status: "fail",
      found: nextflow ?? "-",
      fix:
        nextflow === null
          ? {
              fr: `Installe Nextflow (https://www.nextflow.io/docs/latest/install.html), puis lance-le avec NXF_VER=${NEXTFLOW_VERSION}.`,
              en: `Install Nextflow (https://www.nextflow.io/docs/latest/install.html), then run it with NXF_VER=${NEXTFLOW_VERSION}.`,
            }
          : {
              fr: `Les exercices sont écrits pour Nextflow ${NEXTFLOW_VERSION} : exporte NXF_VER=${NEXTFLOW_VERSION} pour que le lanceur utilise cette version.`,
              en: `The exercises are written for Nextflow ${NEXTFLOW_VERSION}: export NXF_VER=${NEXTFLOW_VERSION} so that the launcher uses this version.`,
            },
    });
  }

  const nfTest = outputs.nfTest === null ? null : firstVersion(outputs.nfTest);
  if (nfTest === null) {
    results.push({
      tool: "nf-test",
      status: "fail",
      found: "-",
      fix: {
        fr: `Installe nf-test ${NF_TEST_VERSION} (https://www.nf-test.com/installation/).`,
        en: `Install nf-test ${NF_TEST_VERSION} (https://www.nf-test.com/installation/).`,
      },
    });
  } else {
    results.push(
      nfTest === NF_TEST_VERSION
        ? { tool: "nf-test", status: "ok", found: nfTest, fix: null }
        : {
            tool: "nf-test",
            status: "warn",
            found: nfTest,
            fix: {
              fr: `Les exercices sont testés avec nf-test ${NF_TEST_VERSION} ; une autre version peut afficher les résultats autrement.`,
              en: `The exercises are tested with nf-test ${NF_TEST_VERSION}; another version may report results differently.`,
            },
          },
    );
  }

  const node = outputs.node === null ? null : /^v(\d+)\./.exec(outputs.node.trim())?.[1];
  results.push(
    node !== undefined && node !== null && Number(node) >= NODE_MAJOR
      ? { tool: "node", status: "ok", found: outputs.node!.trim(), fix: null }
      : {
          tool: "node",
          status: "fail",
          found: outputs.node?.trim() || "-",
          fix: {
            fr: `Les stations de traitement tournent avec Node ${NODE_MAJOR} ou plus récent (https://nodejs.org).`,
            en: `The treatment stations run with Node ${NODE_MAJOR} or later (https://nodejs.org).`,
          },
        },
  );

  const docker = outputs.docker === null ? null : firstVersion(outputs.docker);
  results.push(
    docker !== null
      ? { tool: "docker", status: "ok", found: docker, fix: null }
      : {
          tool: "docker",
          status: "warn",
          found: "-",
          fix: {
            fr: "Docker (démon lancé) n'est nécessaire qu'à partir de l'acte 7 : https://docs.docker.com/get-started/get-docker/.",
            en: "Docker (with its daemon running) is only needed from act 7: https://docs.docker.com/get-started/get-docker/.",
          },
        },
  );
  if (docker !== null) {
    results.push(
      outputs.stationsImage !== null
        ? { tool: "image", status: "ok", found: STATIONS_IMAGE, fix: null }
        : {
            tool: "image",
            status: "warn",
            found: "-",
            fix: {
              fr: `L'image des stations ${STATIONS_IMAGE} n'est pas encore construite : « zeroemit watch » la construira au premier exercice qui en a besoin (acte 7).`,
              en: `The stations image ${STATIONS_IMAGE} is not built yet: 'zeroemit watch' will build it at the first exercise that needs it (act 7).`,
            },
          },
    );
  }

  return results;
}


