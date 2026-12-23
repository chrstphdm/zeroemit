import type { Position } from "../ast/nodes.js";

/**
 * Raised for a construction outside the simulator's subset. The level must
 * then be played in local mode: the simulator never guesses what Nextflow
 * would do (see docs/04-simulateur.md).
 */
export class UnsupportedFeature extends Error {
  constructor(
    readonly feature: string,
    readonly pos: Position | null = null,
  ) {
    super(`${feature} is not supported by the simulator: play this level in local mode`);
  }
}

/** An error the real Nextflow would also raise while running the script. */
export class ScriptError extends Error {
  constructor(
    message: string,
    readonly pos: Position | null = null,
  ) {
    super(message);
  }
}

/** A limit of the declared simulation, never a native scheduler diagnostic. */
export class SimulationError extends Error {
  constructor(message: string, readonly pos: Position | null = null) {
    super(message);
  }
}
