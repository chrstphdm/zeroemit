/**
 * The `station` command (ADR 0011):
 *
 *   station <id> --in <reading.json> --out <treated.json> [--residue <residue.json>]
 *
 * Exit codes: 0 success, 2 usage, 3 unreadable or invalid reading. Messages
 * go to stderr as `station: <message>`. File access is injected, so that the
 * command runs without Node in tests and in the simulator.
 */
import { STATION_IDS } from "./table.js";
import { hasResidue, InvalidReading, isStationId, parseReading, readingJson, treat } from "./treat.js";

export interface StationIo {
  /** Returns the file content, or null when it cannot be read. */
  readFile: (path: string) => string | null;
  writeFile: (path: string, content: string) => void;
  stderr: (line: string) => void;
}

export const USAGE = "usage: station <id> --in <reading.json> --out <treated.json> [--residue <residue.json>]";
export const EXIT_USAGE = 2;
export const EXIT_INVALID = 3;

export function runStation(argv: string[], io: StationIo): number {
  const usage = (message: string) => {
    io.stderr(`station: ${message}`);
    io.stderr(USAGE);
    return EXIT_USAGE;
  };
  const [id, ...rest] = argv;
  if (id === undefined || id.startsWith("--")) return usage("missing station id");
  if (!isStationId(id)) return usage(`unknown station '${id}' (stations: ${STATION_IDS.join(", ")})`);

  const options = new Map<string, string>();
  for (let i = 0; i < rest.length; i += 2) {
    const name = rest[i]!;
    const value = rest[i + 1];
    if (!["--in", "--out", "--residue"].includes(name)) return usage(`unknown option '${name}'`);
    if (value === undefined || value.startsWith("--")) return usage(`missing value for ${name}`);
    if (options.has(name)) return usage(`${name} given twice`);
    options.set(name, value);
  }
  const input = options.get("--in");
  const output = options.get("--out");
  const residue = options.get("--residue");
  if (input === undefined) return usage("missing --in");
  if (output === undefined) return usage("missing --out");
  if (hasResidue(id) && residue === undefined) return usage(`station '${id}' leaves residues: give --residue <file>`);
  if (!hasResidue(id) && residue !== undefined) return usage(`station '${id}' leaves no residue: remove --residue`);

  const text = io.readFile(input);
  if (text === null) {
    io.stderr(`station: cannot read '${input}'`);
    return EXIT_INVALID;
  }
  let result;
  try {
    result = treat(id, parseReading(text));
  } catch (error) {
    if (!(error instanceof InvalidReading)) throw error;
    io.stderr(`station: invalid reading '${input}': ${error.message}`);
    return EXIT_INVALID;
  }
  io.writeFile(output, readingJson(result.treated));
  if (residue !== undefined && result.residue !== null) io.writeFile(residue, readingJson(result.residue));
  return 0;
}
