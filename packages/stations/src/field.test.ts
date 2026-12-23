import { describe, expect, it } from "vitest";
import { executeStationTask } from "./virtual-task.js";

const drone = "field drone --in A01.json --out sample.csv";
const lab = "field lab --in sample.csv --out order.csv";
const mobile = "field mobile --in order.csv --out receipt.csv";

function success(script: string, files: Readonly<Record<string, string>>) {
  const result = executeStationTask({ script, files });
  if (result.kind !== "success") throw Error(result.message);
  expect(result.exitCode).toBe(0);
  return result.files;
}

describe("field equipment", () => {
  it.each([
    ["sand", 20, "sieve", 2],
    ["clay", 20, "sieve", 6],
    ["rock", 11, "sieve", 2],
    ["urban", 10, "hold", 10],
    ["marsh", 0, "hold", 0],
  ] as const)("tracks %s with %i units through three staged files", (terrain, plastics, action, after) => {
    const input = JSON.stringify({ tile: "A01", zone: "A", terrain, pollutants: { plastics } });
    const sample = success(drone, { "A01.json": input });
    expect(sample).toEqual({ "sample.csv": `tile,terrain,plastics\nA01,${terrain},${plastics}\n` });
    const order = success(lab, sample);
    expect(order).toEqual({ "order.csv": `tile,terrain,plastics,action\nA01,${terrain},${plastics},${action}\n` });
    expect(success(mobile, order)).toEqual({ "receipt.csv": `tile,action,before,after\nA01,${action},${plastics},${after}\n` });
  });

  it("uses only the specified file and keeps the ID from the sample", () => {
    const files = { "sample.csv": "invalid", "copy-2.csv": "tile,terrain,plastics\r\nD17,sand,12\r\n" };
    expect(success(lab.replace("sample.csv", "copy-2.csv"), files)).toEqual({
      "order.csv": "tile,terrain,plastics,action\nD17,sand,12,sieve\n",
    });
    expect(executeStationTask({ script: mobile, files })).toMatchObject({ kind: "error", exitCode: 3 });
  });

  it.each([
    { tile: "A01", zone: "B", pollutants: { plastics: 20 } },
    { tile: "A,1", zone: "A", pollutants: { plastics: 20 } },
    { tile: "A01", zone: "A", pollutants: { plastics: 20, oil: 1 } },
    { tile: "A01", zone: "A", pollutants: { oil: 1 } },
    { tile: "A01", zone: "A", pollutants: { plastics: -1 } },
  ])("rejects inconsistent drone data %o", data => {
    const files = { "A01.json": JSON.stringify({ ...data, terrain: "clay" }) };
    expect(executeStationTask({ script: drone, files })).toMatchObject({ kind: "error", exitCode: 3 });
  });

  it.each([
    "tile,terrain,plastics\nA01,sand,20\nB01,sand,12",
    "tile,terrain,plastics\nA01,sand,20\n\n",
    "tile,terrain,plastics\nA01,sand,20,hold",
    "terrain,tile,plastics\nA01,sand,20",
    "tile,terrain,plastics\nA01,sand,",
    "tile,terrain,plastics\nA01,sand,2.4",
    "tile,terrain,plastics\nA01,sand,9007199254740992",
    "tile,terrain,plastics\nA01,unknown,12",
    "tile,terrain,plastics\nA1,sand,12",
  ])("rejects ambiguous samples %s", text => {
    expect(executeStationTask({ script: lab, files: { "sample.csv": text } })).toMatchObject({ kind: "error", exitCode: 3 });
  });

  it.each(["20,hold", "10,sieve", "15,skip", "20,sieve,", "11"])("rejects inconsistent orders %s", data => {
    const files = { "order.csv": `tile,terrain,plastics,action\nA01,sand,${data}\n` };
    expect(executeStationTask({ script: mobile, files })).toMatchObject({ kind: "error", exitCode: 3 });
  });

  it.each([
    drone + " --in extra.json", lab + "\nother", mobile + " > file",
    lab.replace("sample.csv", "../sample.csv"), mobile.replace("order.csv", "receipt.csv"),
    lab.replace("order.csv", "report.csv"), drone.replace("drone", "other"),
  ])("refuses commands outside the contract: %s", script => {
    expect(executeStationTask({ script, files: {} }).kind).toBe("unsupported");
  });
});
