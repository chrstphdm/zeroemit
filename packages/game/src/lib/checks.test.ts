import { parseLevel, levelFiles } from "@zeroemit/levels";
import { executeStationTask } from "@zeroemit/stations";
import { projectTreatedTiles } from "./treated-tiles.js";
import { lintScript, run } from "@zeroemit/sim";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compareLines, evaluateChecks, firstDiff, tilesNamed } from "./checks.js";

const ACTS = ["act-01-read-the-map", "act-02-tiles-in-motion", "act-03-sort-and-assemble", "act-04-the-stations"].map((dir) => join(import.meta.dirname, "../../../../levels", dir));

describe("compareLines", () => {
  it("marks each expected line, in order, and counts extra lines", () => {
    expect(compareLines(["a", "b"], ["a", "c", "d"], false)).toEqual({
      ok: false,
      lines: [
        { want: "a", ok: true, got: "a" },
        { want: "b", ok: false, got: "c" },
      ],
      extra: 1,
    });
  });

  it("ignores the order when asked, each printed line matching once", () => {
    expect(compareLines(["a", "a", "b"], ["b", "a", "a"], true).ok).toBe(true);
    expect(compareLines(["a", "a"], ["a", "b"], true)).toMatchObject({ ok: false, extra: 1 });
  });
});

describe("firstDiff", () => {
  it("points at the first character that differs", () => {
    expect(firstDiff("Tile A01, zone A", "Tile ${tile}, zone ${zone}")).toBe(5);
  });
  it("points past the end when the line stops short", () => {
    expect(firstDiff("A01: 42", "A01:")).toBe(4);
  });
  it("points at the first extra character when the line runs long", () => {
    expect(firstDiff("42", "42 ")).toBe(2);
  });
  it("is -1 for equal lines", () => {
    expect(firstDiff("8", "8")).toBe(-1);
  });
  it("counts in UTF-16 units after a character outside the BMP", () => {
    expect(firstDiff("\u{1F30D} a", "\u{1F30D} b")).toBe(3);
  });
});

describe("tilesNamed", () => {
  it("finds the known tile ids of a line, once each", () => {
    const known = new Set(["A01", "B02"]);
    expect(tilesNamed("A01: polluted, B02 and A01, C09, XA01, A012", known)).toEqual(["A01", "B02"]);
  });
});

describe("browser acts in the game", () => {
  for (const [dir, name] of ACTS.flatMap((dir) => readdirSync(dir).map((name) => [dir, name] as const))) {
    it(`${name}: the solution passes every check and the starter does not`, () => {
      const parsed = parseLevel(readFileSync(join(dir, name), "utf8"));
      if (!parsed.ok) throw new Error(`${name}: invalid level`);
      for (const code of ["solution", "starter"] as const) {
        const files = Object.fromEntries(levelFiles(parsed.level, code));
        const script = files["main.nf"]!;
        const results = evaluateChecks(parsed.level.checks, lintScript(script).script, run(script, { files, seed: 0, taskExecutor: executeStationTask }));
        expect(results.every((r) => r.ok), code).toBe(code === "solution");
      }
    });
  }
});


describe("first treatment level, no fake cleanup", () => {
  const parsed = parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/01-first-treatment.yaml"),"utf8"));
  if(!parsed.ok)throw Error("Invalid treatment level");
  const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution"));
  const solution=files["main.nf"]!;
  const before=structuredClone(level.map.tiles);
  function exercise(script:string){
    const result=run(script,{files,seed:3,taskExecutor:executeStationTask});
    return {result,checks:evaluateChecks(level.checks,lintScript(script).script,result)};
  }
  it("uses actual files, retains untreated pollutants and never mutates the level",()=>{
    const {result,checks}=exercise(solution);
    expect(checks.every(c=>c.ok)).toBe(true);
    expect(projectTreatedTiles(level.map.tiles,result).map(t=>t.pollutants)).toEqual([{plastics:10,oil:8},{plastics:28}]);
    expect(level.map.tiles).toEqual(before);
  });
  it("rejects printed expected values, absent/missing outputs, and incomplete treatment",()=>{
    const scripts=[
      'workflow { channel.of(10,28).view() }',
      solution.replace('SIEVE(readings).view','readings.view'),
      solution.replace('--out treated.json','--out wrong.json'),
      solution.replace("map/tiles/*.json","map/tiles/A01.json"),
    ];
    for(const script of scripts){
      const {result,checks}=exercise(script);
      expect(checks.every(c=>c.ok)).toBe(false);
      expect(checks.find(c=>c.kind==="task-outputs")?.ok).toBe(false);
      if(!result.producedFiles?.length||result.status==="error")expect(projectTreatedTiles(level.map.tiles,result)).toEqual(before);
    }
  });
  it("does not interpret a second treatment or a foreign reading as the original tile",()=>{
    const {result}=exercise(solution);
    const first=result.producedFiles![0]!;
    expect(projectTreatedTiles(level.map.tiles,{...result,producedFiles:[{...first,input:"/launch/other/A01.json"}]})).toEqual(before);
    expect(projectTreatedTiles(level.map.tiles,{...result,producedFiles:[first,first]})).toEqual(before);
  });
});


describe("metadata travels with the actual produced file",()=>{
 const parsed=parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/02-metadata-travels.yaml"),"utf8"));
 if(!parsed.ok)throw Error("Invalid metadata lesson");
 const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution")),solution=files["main.nf"]!;
 function exercise(script:string,seed=0){
  const result=run(script,{files,seed,taskExecutor:executeStationTask});
  return {result,checks:evaluateChecks(level.checks,lintScript(script).script,result)};
 }
 it("preserves each metadata map and the associated output across 20 seeds",()=>{
  for(let seed=0;seed<20;seed++){
   const {result,checks}=exercise(solution,seed);
   expect(result.error).toBeNull();
   expect(checks.every(c=>c.ok)).toBe(true);
   const produced=result.producedFiles!;
   expect(produced.map(f=>[f.metadata?.id,JSON.parse(f.content).tile]).sort()).toEqual([["A01","A01"],["A02","A02"]]);
   const node=result.trace.graph.nodes.find(n=>n.kind==="SIEVE")!;
   const emits=result.trace.events.filter(e=>e.type==="emit"&&e.node===node.id);
   expect(emits).toHaveLength(2);
   for(const e of emits)if(e.type==="emit"){
    expect(e.parents).toHaveLength(1);
    const parent=result.trace.events.find(p=>p.type==="emit"&&p.item===e.parents[0]);
    if(parent?.type!=="emit")throw Error("Missing tuple parent");
    expect(Array.isArray(e.value.data)).toBe(true);
    expect(Array.isArray(parent.value.data)).toBe(true);
    if(Array.isArray(e.value.data)&&Array.isArray(parent.value.data))expect(e.value.data[0]).toEqual(parent.value.data[0]);
   }
  }
 });
 it("rejects swapped metadata even when the real files and printed lines are correct",()=>{
  const bad=solution.replace("id: f.baseName","id: f.baseName == 'A01' ? 'A02' : 'A01'")
   .replace('meta.id}', 'new groovy.json.JsonSlurper().parseText(f.text).tile}');
  const {result,checks}=exercise(bad);
  expect(result.status).toBe("success");
  expect(checks.find(c=>c.kind==="lines")?.ok).toBe(true);
  expect(checks.find(c=>c.kind==="task-outputs")?.ok).toBe(false);
 });
 it("refuses malformed tuple inputs without manufacturing outputs",()=>{
  for(const expr of ["f","[[id: 42], f]","[[id: f.baseName], f, 'extra']"]){
   const bad=solution.replace("[[id: f.baseName], f]",expr);
   const {result,checks}=exercise(bad);
   expect(result.error?.kind).toBe("unsupported");
   expect(result.producedFiles).toEqual([]);
   expect(checks.every(c=>c.ok)).toBe(false);
  }
 });
});


describe("bounded task scheduling",()=>{
 const parsed=parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/03-two-station-slots.yaml"),"utf8"));
 if(!parsed.ok)throw Error("Invalid maxForks lesson");
 const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution")),solution=files["main.nf"]!;
 function exercise(script:string,seed=0){
  const result=run(script,{files,seed,taskExecutor:executeStationTask});
  return {result,checks:evaluateChecks(level.checks,lintScript(script).script,result)};
 }
 it("limits the active set without losing or duplicating output, across twenty seeds",()=>{
  for(let seed=0;seed<20;seed++){
   for(const limit of [1,2,4,null]){
    const code=limit===null?solution.replace("    maxForks 2\n",""):solution.replace("maxForks 2","maxForks "+limit);
    const {result,checks}=exercise(code,seed);
    expect(result.error).toBeNull();
    expect(result.producedFiles).toHaveLength(4);
    expect(result.taskSchedules).toHaveLength(1);
    const s=result.taskSchedules![0]!;
    expect(s.maxForks).toBe(limit);
    expect(s.events).toHaveLength(8);
    const active=new Set<number>(),done=new Set<number>();
    for(const e of s.events){
     if(e.phase==="start"){expect(active.has(e.task)||done.has(e.task)).toBe(false);active.add(e.task);}
     else{expect(e.phase).toBe("finish");expect(active.delete(e.task)).toBe(true);done.add(e.task);}
     expect(e.active).toBe(active.size);
     expect(e.active).toBeLessThanOrEqual(limit??4);
    }
    expect(active.size).toBe(0);expect(done.size).toBe(4);
    expect(Math.max(...s.events.map(e=>e.active))).toBe(limit??4);
    expect(checks.filter(c=>c.kind!=="task-concurrency").every(c=>c.ok)).toBe(true);
    expect(checks.find(c=>c.kind==="task-concurrency")?.ok).toBe(limit===2);
   }
  }
 });
 it("refuses unsupported directives and cannot pass through an empty or incomplete schedule",()=>{
  for(const directive of ["maxForks 0","maxForks -1","maxForks 1.5","cpus 2"]){
   const {result,checks}=exercise(solution.replace("maxForks 2",directive));
   expect(result.status).toBe("error");
   expect(checks.find(c=>c.kind==="task-concurrency")?.ok).toBe(false);
  }
  const {result,checks}=exercise(solution.replace("map/tiles/*.json","map/tiles/A01.json"));
  expect(result.producedFiles).toHaveLength(1);
  expect(checks.find(c=>c.kind==="task-concurrency")?.ok).toBe(false);
 });
 it("does not certify interrupted tasks",()=>{
  const result=run(solution,{files,taskExecutor:()=>({kind:"error",message:"station failed"})});
  expect(result.status).toBe("error");
  expect(result.producedFiles).toEqual([]);
  expect(result.taskSchedules?.[0]?.events.some(e=>e.phase==="error")).toBe(true);
  expect(evaluateChecks(level.checks,lintScript(solution).script,result).find(c=>c.kind==="task-concurrency")?.ok).toBe(false);
 });
});
