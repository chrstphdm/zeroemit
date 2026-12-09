/**
 * Tool versions the exercises are written for. They must match the pins of
 * the repository (.nextflow-version, .nvmrc, .devcontainer/install-nextflow.sh):
 * versions.test.ts checks it. The CLI is run with npx, outside the
 * repository, so it carries its own copy.
 */
export const NEXTFLOW_VERSION = "26.10.7";
export const NF_TEST_VERSION = "0.9.5";
export const NODE_MAJOR = 24;
/** Java versions Nextflow accepts. */
export const JAVA_MIN = 17;
export const JAVA_MAX = 26;
