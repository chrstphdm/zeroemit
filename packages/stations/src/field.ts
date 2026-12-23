/** Simulated field equipment. Each task exchanges one header and one data row. */
import { EXIT_INVALID, type StationIo } from "./command.js";
import { TERRAINS, type Terrain } from "./table.js";
import { InvalidReading, parseReading, treat } from "./treat.js";

export const FIELD_PLASTICS_LIMIT = 10;
const SAMPLE = "tile,terrain,plastics";
const ORDER = SAMPLE + ",action";
const OUTPUTS = { drone: "sample.csv", lab: "order.csv", mobile: "receipt.csv" } as const;

type Stage = keyof typeof OUTPUTS;
interface FieldCommand {
  stage: Stage;
  input: string;
  output: string;
}

export function parseFieldCommand(args: readonly string[]): FieldCommand | null {
  const [stage, from, input, to, output] = args;
  if (args.length !== 5 || from !== "--in" || to !== "--out") return null;
  if (stage !== "drone" && stage !== "lab" && stage !== "mobile") return null;
  if (!input || input === output || output !== OUTPUTS[stage]) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(input) || !input.endsWith(stage === "drone" ? ".json" : ".csv")) return null;
  return { stage, input, output };
}

function sample(text: string): string {
  const { tile, zone, terrain, pollutants } = parseReading(text);
  if (!/^[A-Z][0-9]{2}$/.test(tile) || zone !== tile[0]) throw new InvalidReading("invalid tile or zone");
  if (pollutants.plastics === undefined || Object.keys(pollutants).length !== 1) {
    throw new InvalidReading("expected a plastics-only reading");
  }
  return `${SAMPLE}\n${tile},${terrain},${pollutants.plastics}\n`;
}

function processRow(text: string, stage: "lab" | "mobile"): string {
  // Field instruments only produce identifiers and unsigned integers. Reject
  // extra rows, quoted fields and missing columns instead of guessing a value.
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  const header = stage === "lab" ? SAMPLE : ORDER;
  const [columns, row] = lines;
  if (columns !== header || !row || lines.length !== 2) throw new InvalidReading(`expected '${header}' and one row`);
  const cells = row.split(",");
  const [tile, terrain, units, action] = cells;
  if (cells.length !== (stage === "lab" ? 3 : 4)) throw new InvalidReading("wrong number of columns");
  if (!tile || !/^[A-Z][0-9]{2}$/.test(tile)) throw new InvalidReading("invalid tile");
  if (!terrain || !(TERRAINS as readonly string[]).includes(terrain)) throw new InvalidReading("invalid terrain");
  if (!units || !/^(0|[1-9][0-9]*)$/.test(units) || !Number.isSafeInteger(Number(units))) {
    throw new InvalidReading("invalid plastics measurement");
  }

  const before = Number(units);
  const decision = before > FIELD_PLASTICS_LIMIT ? "sieve" : "hold";
  if (stage === "lab") return `${ORDER}\n${row},${decision}\n`;
  if (action !== decision) throw new InvalidReading("action does not match the plastics threshold");
  const reading = { tile, zone: tile.charAt(0), terrain: terrain as Terrain, pollutants: { plastics: before } };
  const after = action === "sieve" ? treat("sieve", reading).treated.pollutants.plastics : before;
  return `tile,action,before,after\n${tile},${action},${before},${after}\n`;
}

export function runField({ stage, input, output }: FieldCommand, io: StationIo): number {
  const text = io.readFile(input);
  if (text === null) {
    io.stderr(`field ${stage}: cannot read '${input}'`);
    return EXIT_INVALID;
  }
  try {
    io.writeFile(output, stage === "drone" ? sample(text) : processRow(text, stage));
    return 0;
  } catch (error) {
    if (!(error instanceof InvalidReading)) throw error;
    io.stderr(`field ${stage}: invalid '${input}': ${error.message}`);
    return EXIT_INVALID;
  }
}
