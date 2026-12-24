import { references } from "./reference-scores.js";
import { parseLevel, levelFiles } from "@zeroemit/levels";
import { executeStationTask } from "@zeroemit/stations";
import { runLevel } from "./run-level.js";
import { projectTreatmentChain } from "./treatment-chain.js";
import { projectTreatedTiles, projectResidueStock } from "./treated-tiles.js";
import { lintScript, run } from "@zeroemit/sim";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compareLines, evaluateChecks, firstDiff, tilesNamed } from "./checks.js";

const ACTS = ["act-01-read-the-map", "act-02-tiles-in-motion", "act-03-sort-and-assemble", "act-04-the-stations", "act-05-the-treatment-chain", "act-08-regional-centre"].map((dir) => join(import.meta.dirname, "../../../../levels", dir));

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
        const { checks: results } = runLevel({
          code: script, files, seed: 0, checks: parsed.level.checks,
          ...(parsed.level.launch === undefined ? {} : { launch: parsed.level.launch }),
          ...(parsed.level.infrastructure === undefined ? {} : { infrastructure: parsed.level.infrastructure }),
        });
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
 it.each([
  ["f", "script"],
  ["[[id: 42], f]", "unsupported"],
  ["[[id: f.baseName], f, 'extra']", "unsupported"],
 ])("rejects %s as %s without manufacturing outputs", (expr, kind) => {
  const {result,checks}=exercise(solution.replace("[[id: f.baseName], f]",expr));
  expect(result.error?.kind).toBe(kind);
  expect(result.producedFiles).toEqual([]);
  expect(checks.every(c=>c.ok)).toBe(false);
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
  for(const directive of ["maxForks 0","maxForks -1","maxForks 1.5","container 'ubuntu'"]){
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


describe("named treatment and residue outputs",()=>{
 const parsed=parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/04-separate-residue.yaml"),"utf8"));
 if(!parsed.ok)throw Error("Invalid residue lesson");
 const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution")),solution=files["main.nf"]!;
 function exercise(script:string,seed=0){
  const result=run(script,{files,seed,taskExecutor:executeStationTask});
  return {result,checks:evaluateChecks(level.checks,lintScript(script).script,result)};
 }
 it("emits separate files with shared lineage and preserves the separator model balance across 20 seeds",()=>{
  for(let seed=0;seed<20;seed++){
   const {result,checks}=exercise(solution,seed);
   expect(result.error).toBeNull();expect(checks.every(c=>c.ok)).toBe(true);
   const produced=result.producedFiles!;
   expect(produced).toHaveLength(4);
   const node=result.trace.graph.nodes.find(n=>n.kind==="SEPARATE")!;
   const emits=result.trace.events.filter(e=>e.type==="emit"&&e.node===node.id);
   expect(emits).toHaveLength(4);
   expect(result.trace.graph.edges.filter(e=>e.from===node.id).map(e=>[e.name,e.output]).sort()).toEqual([["residue",1],["treated",0]]);
   for(const tile of level.map.tiles){
    const pair=produced.filter(f=>f.metadata?.id===tile.tile);
    expect(pair).toHaveLength(2);
    const treated=pair.find(f=>f.output==="treated")!,residue=pair.find(f=>f.output==="residue")!;
    expect(treated.input).toBe(residue.input);
    expect(treated.path.split("/").slice(0,-1)).toEqual(residue.path.split("/").slice(0,-1));
    const a=JSON.parse(treated.content).pollutants,b=JSON.parse(residue.content).pollutants;
    expect(a.oil+a.solvents+b.sludge).toBe((tile.pollutants.oil??0)+(tile.pollutants.solvents??0));
   }
   const parents=new Map<number,number[]>();
   for(const e of emits)if(e.type==="emit"){expect(e.parents).toHaveLength(1);const p=e.parents[0]!;parents.set(p,[...(parents.get(p)??[]),e.output]);}
   expect([...parents.values()]).toEqual([[0,1],[0,1]]);
   expect(projectTreatedTiles(level.map.tiles,result).map(t=>t.pollutants)).toEqual([{oil:20,solvents:20},{oil:44,solvents:29}]);
   expect(projectResidueStock(level.map.tiles,result)).toBe(187);
  }
 });
 it("rejects swapped output labels even with correct file bytes and corrected view wiring",()=>{
  const swapped=solution.replace("emit: treated","emit: temp").replace("emit: residue","emit: treated").replace("emit: temp","emit: residue")
   .replace("outputs.treated.view","outputs.temp.view").replace("outputs.residue.view","outputs.treated.view").replace("outputs.temp.view","outputs.residue.view");
  const {result,checks}=exercise(swapped);
  expect(result.status).toBe("success");
  expect(checks.find(c=>c.kind==="lines")?.ok).toBe(true);
  expect(checks.filter(c=>c.kind==="task-outputs").every(c=>!c.ok)).toBe(true);
 });
 it("rejects missing declarations, duplicate labels, duplicate names and missing output files",()=>{
  for(const code of [solution.replace(", emit: residue",", emit: treated"),solution.replace("path('residue.json')","path('treated.json')"),solution.replace(", emit: residue",""),solution.replace("--residue residue.json","--residue wrong.json")]){
   const {result,checks}=exercise(code);
   expect(result.status).toBe("error");expect(result.producedFiles??[]).toEqual([]);
   expect(checks.every(c=>c.ok)).toBe(false);
  }
 });
 it("does not commit one output when its sibling is missing or collides",()=>{
  for(const extra of [{},{"work/sim/1/residue.json":"existing","work/sim/2/residue.json":"existing"}]){
   const result=run(solution,{files:{...files,...extra},taskExecutor:req=>{
    const real=executeStationTask(req);
    return Object.keys(extra).length||real.kind!=="success"?real:{kind:"success",files:{"treated.json":real.files["treated.json"]!}};
   }});
   expect(result.status).toBe("error");expect(result.producedFiles).toEqual([]);
   const node=result.trace.graph.nodes.find(n=>n.kind==="SEPARATE");
   expect(result.trace.events.filter(e=>e.type==="emit"&&e.node===node?.id)).toHaveLength(0);
   expect(projectResidueStock(level.map.tiles,result)).toBeNull();
  }
 });
});


describe("manufactured consumable queue items",()=>{
 const parsed=parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/05-braid-enough.yaml"),"utf8"));
 if(!parsed.ok)throw Error("Invalid boom lesson");
 const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution")),solution=files["main.nf"]!;
 function exercise(script:string,seed=0){
  const result=run(script,{files,seed,taskExecutor:executeStationTask});
  return {result,checks:evaluateChecks(level.checks,lintScript(script).script,result)};
 }
 it("pairs only available resources, preserves both parents and accounts for captured oil across 20 seeds",()=>{
  for(let seed=0;seed<20;seed++)for(const count of [1,2,3,4]){
   const {result,checks}=exercise(solution.replace("--count 3","--count "+count),seed);
   expect(result.error).toBeNull();
   const treated=result.producedFiles!.filter(f=>f.output==="treated");
   const residue=result.producedFiles!.filter(f=>f.output==="residue");
   expect(treated).toHaveLength(Math.min(count,3));expect(residue).toHaveLength(treated.length);
   expect(new Set(treated.map(f=>f.resource?.value)).size).toBe(treated.length);
   for(const file of treated){
    const original=level.map.tiles.find(t=>t.tile===file.metadata?.id)!;
    const waste=residue.find(f=>f.input===file.input)!;
    expect(waste.resource).toEqual(file.resource);
    expect(JSON.parse(file.content).pollutants.oil+JSON.parse(waste.content).pollutants.soaked_booms).toBe(original.pollutants.oil);
    const emit=result.trace.events.find(e=>e.type==="emit"&&e.item===file.item);
    expect(emit?.type).toBe("emit");if(emit?.type==="emit"){expect(emit.parents).toHaveLength(2);expect(emit.parents).toContain(file.resource?.item);}
   }
   expect(projectTreatedTiles(level.map.tiles,result).filter((t,i)=>t.pollutants.oil!==level.map.tiles[i]!.pollutants.oil)).toHaveLength(treated.length);
   expect(checks.every(c=>c.ok)).toBe(count===3);
  }
 });
 it("rejects duplicated or synthetic tokens even when all treatment files are correct",()=>{
  for(const fake of ["channel.of('boom-1','boom-1','boom-1')","channel.of('boom-1','boom-2','boom-3')"]){
   const code=solution.replace("ABSORB(readings, booms)","ABSORB(readings, "+fake+")");
   const {result,checks}=exercise(code);
   expect(result.status).toBe("success");
   expect(checks.filter(c=>c.kind==="task-outputs").every(c=>c.ok)).toBe(true);
   expect(checks.find(c=>c.kind==="task-resources")?.ok).toBe(false);
  }
 });
 it("refuses a list in place of separate items, and a hardcoded boom instead of the consumed one",()=>{
  for(const code of [solution.replace(".flatten()",""),solution.replace("--boom "+String.fromCharCode(36)+"{boom}","--boom boom-1")]){
   const {result,checks}=exercise(code);
   expect(result.status).toBe("error");expect(checks.every(c=>c.ok)).toBe(false);
  }
 });
});


describe("shared value channels and culture reuse",()=>{
 const parsed=parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/06-share-the-culture.yaml"),"utf8"));
 if(!parsed.ok)throw Error("Invalid culture lesson");
 const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution")),solution=files["main.nf"]!;
 function exercise(script:string,seed=0){
  const result=run(script,{files,seed,taskExecutor:executeStationTask});
  return {result,checks:evaluateChecks(level.checks,lintScript(script).script,result)};
 }
 it("shares one actual culture and threshold over all three tasks across twenty seeds",()=>{
  for(let seed=0;seed<20;seed++){
   const {result,checks}=exercise(solution,seed);
   expect(result.error).toBeNull();expect(checks.every(c=>c.ok)).toBe(true);
   const treated=result.producedFiles!.filter(f=>f.process==="BIOREMEDIATE");
   expect(treated).toHaveLength(3);
   expect(new Set(treated.map(f=>f.resource?.item)).size).toBe(1);
   expect(new Set(treated.map(f=>f.threshold?.item)).size).toBe(1);
   expect(treated.every(f=>f.resource?.mode==="value"&&f.threshold?.value===15)).toBe(true);
   for(const f of treated){
    const e=result.trace.events.find(e=>e.type==="emit"&&e.item===f.item);
    expect(e?.type).toBe("emit");if(e?.type==="emit"){expect(e.parents).toHaveLength(3);expect(e.parents).toContain(f.resource?.item);expect(e.parents).toContain(f.threshold?.item);}
   }
   expect(projectTreatedTiles(level.map.tiles,result).map(t=>t.pollutants.oil)).toEqual([30,24,15]);
  }
 });
 it("one queue item treats one tile, and an empty first launches no tasks",()=>{
  for(let seed=0;seed<20;seed++){
   const {result,checks}=exercise(solution.replace(".first()",""),seed);
   expect(result.error).toBeNull();
   expect(result.producedFiles!.filter(f=>f.process==="BIOREMEDIATE")).toHaveLength(1);
   expect(projectTreatedTiles(level.map.tiles,result).filter((t,i)=>t.pollutants.oil!==level.map.tiles[i]!.pollutants.oil)).toHaveLength(1);
   expect(checks.find(c=>c.kind==="shared-resource")?.ok).toBe(false);
  }
  const {result,checks}=exercise(solution.replace("row.id == 'oil_bacteria'","row.id == 'absent'"));
  expect(result.error).toBeNull();expect(result.producedFiles).toEqual([]);expect(checks.every(c=>c.ok)).toBe(false);
 });
 it("rejects synthetic shared cultures, repeated queue values and incorrect thresholds",()=>{
  for(const replacement of ["channel.value('culture-1')","channel.of('culture-1','culture-1','culture-1')"]){
   const {result,checks}=exercise(solution.replace("BIOREMEDIATE(readings, culture, threshold)","BIOREMEDIATE(readings, "+replacement+", threshold)"));
   expect(result.status).toBe("success");
   expect(checks.filter(c=>c.kind==="task-outputs").every(c=>c.ok)).toBe(true);
   expect(checks.find(c=>c.kind==="shared-resource")?.ok).toBe(false);
  }
  const wrong=exercise(solution.replace("channel.value(15)","channel.value(16)"));
  expect(wrong.checks.find(c=>c.kind==="shared-resource")?.ok).toBe(false);
  const queued=exercise(solution.replace("channel.value(15)","channel.of(15)"));
  expect(queued.result.error?.kind).toBe("unsupported");
 });
 it("all value inputs run once and value outputs stay reusable after map",()=>{
  const changed=solution.replace("CULTIVATE(agents)","CULTIVATE(agents.first())");
  const {result,checks}=exercise(changed);
  expect(result.error).toBeNull();expect(checks.every(c=>c.ok)).toBe(true);
  expect(result.producedFiles!.filter(f=>f.process==="CULTIVATE")).toHaveLength(1);
  expect(result.producedFiles!.filter(f=>f.process==="BIOREMEDIATE")).toHaveLength(3);
 });
});


describe("task work diagnostics and repair",()=>{
 const parsed=parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/07-inspect-task-work.yaml"),"utf8"));
 if(!parsed.ok)throw Error("Invalid task diagnosis lesson");
 const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution")),solution=files["main.nf"]!;
 const starter=Object.fromEntries(levelFiles(level,"starter"))["main.nf"]!;
 it("retains the actual failed command, staged file, stderr and exit code over twenty seeds",()=>{
  for(let seed=0;seed<20;seed++){
   const result=run(starter,{files,seed,taskExecutor:executeStationTask});
   expect(result.status).toBe("error");
   const failure=result.taskDiagnostics!.find(t=>t.state==="error")!;
   expect(failure.input).toBe("/launch/map/tiles/A02.json");
   expect(failure.staged).toEqual(["A02.json"]);
   expect(failure.command).toBe("station sieve --in A01.json --out treated.json\n");
   expect(failure.stderr).toBe("station: cannot read 'A01.json'\n");
   expect(failure.stdout).toBe("");expect(failure.exitCode).toBe(3);
   expect(result.producedFiles?.some(f=>f.input===failure.input)).toBe(false);
   expect(evaluateChecks(level.checks,lintScript(starter).script,result).every(c=>c.ok)).toBe(false);
  }
 });
 it("repairs both tasks on a fresh run, without retaining previous errors",()=>{
  const result=run(solution,{files,taskExecutor:executeStationTask});
  expect(result.error).toBeNull();
  expect(result.taskDiagnostics).toHaveLength(2);
  for(const t of result.taskDiagnostics!){
   expect(t.state).toBe("success");expect(t.exitCode).toBe(0);
   expect(t.stderr).toBe("");expect(t.stdout).toBe("");
   expect(t.command).toContain("--in "+t.staged[0]+" ");
  }
  expect(evaluateChecks(level.checks,lintScript(solution).script,result).every(c=>c.ok)).toBe(true);
 });
 it("distinguishes actual command status, missing output and unsupported command",()=>{
  const absent=run(solution.replace("--out treated.json","--out wrong.json"),{files,taskExecutor:executeStationTask});
  expect(absent.status).toBe("error");expect(absent.taskDiagnostics?.[0]?.exitCode).toBe(0);
  expect(absent.taskDiagnostics?.[0]?.state).toBe("error");expect(absent.taskDiagnostics?.[0]?.message).toContain("Missing output");
  const unsupported=run(solution.replace("station sieve","unknown-tool"),{files,taskExecutor:executeStationTask});
  expect(unsupported.error?.kind).toBe("unsupported");
  expect(unsupported.taskDiagnostics?.[0]?.exitCode).toBeNull();
  expect(unsupported.taskDiagnostics?.[0]?.stderr).toBeNull();
  expect(unsupported.taskDiagnostics?.[0]?.state).toBe("unsupported");
  const lint=run("workflow { println(missing) }",{files,taskExecutor:executeStationTask});
  expect(lint.taskDiagnostics??[]).toEqual([]);
 });
});


describe("open treatment strategy and budget",()=>{
 const parsed=parseLevel(readFileSync(join(import.meta.dirname,"../../../../levels/act-04-the-stations/08-choose-treatment.yaml"),"utf8"));
 if(!parsed.ok)throw Error("Invalid optimization lesson");
 const level=parsed.level,files=Object.fromEntries(levelFiles(level,"solution")),solution=files["main.nf"]!,starter=Object.fromEntries(levelFiles(level,"starter"))["main.nf"]!;
 const digestLine="DIGEST(oil).view { meta, _f -> meta.id }";
 if(solution.split(digestLine).length!==2)throw Error("Expected exactly one canonical treatment line");
 const separator=solution.replace(digestLine,"separated = SEPARATE(oil)\n    separated.treated.view { meta, _f -> meta.id }");
 const boom=solution.replace(digestLine,"booms = BRAID(channel.of('hair_boom')).map { f -> new groovy.json.JsonSlurper().parseText(f.text) }.flatten()\n    absorbed = ABSORB(oil, booms)\n    absorbed.treated.view { meta, _f -> meta.id }");
 function exercise(script:string,seed=0){
  const result=run(script,{files,seed,taskExecutor:executeStationTask});
  const checks=evaluateChecks(level.checks,lintScript(script).script,result,files);
  const score=checks.find(c=>c.kind==="treatment-budget");
  if(!score||score.kind!=="treatment-budget")throw Error("Missing budget result");
  return {result,checks,score};
 }
  it("compares the three working routes without adding a clock to the player's trace", () => {
    const scores = [solution, separator, boom].map(code => {
      const { result, checks } = runLevel({ code, files, seed: 7, checks: level.checks });
      expect(result.taskSchedules?.every(s => s.events.every(e => e.time === undefined))).toBe(true);
      const budget = checks.find(c => c.kind === "treatment-budget");
      return budget?.kind === "treatment-budget" ? budget.comparison : null;
    });
    expect(scores).toEqual(references[level.id]);
  });

 it("accepts three different strategies with actual costs and residues over twenty seeds",()=>{
  for(let seed=0;seed<20;seed++){
   for(const [code,cost,remaining,residues] of [[solution,5,69,79],[separator,7,77,143],[boom,7,81,139]] as const){
    const {result,checks,score}=exercise(code,seed);
    expect(result.error).toBeNull();
    expect(checks.every(c=>c.ok)).toBe(true);
    expect(score).toMatchObject({ok:true,valid:true,cost,remaining,residues,covered:3,total:3,withinTarget:3,removed:310-remaining});
    expect(projectTreatedTiles(level.map.tiles,result).reduce((sum,t)=>sum+Object.values(t.pollutants).reduce((a,v)=>a+v,0),0)).toBe(remaining);
   }
  }
 });
 it("rejects expensive complete work, incomplete work, wrong treatment and duplicate work",()=>{
  const expensive=exercise(starter);
  expect(expensive.result.status).toBe("success");
  expect(expensive.score).toMatchObject({ok:false,valid:true,cost:45,covered:3,withinTarget:3,remaining:16,residues:146});
  for(const code of [solution.replace(digestLine,""),solution.replace("DIGEST(oil)","DIGEST(solvents)"),solution.replace("SIEVE(plastics)","SIEVE(readings)")]){
   const {score}=exercise(code);expect(score.ok).toBe(false);
  }
 });
 it("rejects fabricated output, synthetic agent or hidden extra tasks",()=>{
  const fake=exercise("workflow { channel.of('A01','A02','A03').view() }");
  expect(fake.score.ok).toBe(false);
  const synthetic=exercise(boom.replace("ABSORB(oil, booms)","ABSORB(oil, channel.of('boom-1'))"));
  expect(synthetic.result.status).toBe("success");
  expect(synthetic.score.ok).toBe(false);
  const extra=exercise(solution.replace(digestLine,digestLine+"\n    CULTIVATE_FAKE = BRAID(channel.of('hair_boom'))"));
  expect(extra.score.ok).toBe(true); // actual preparation is charged, even when unused
  expect(extra.score.cost).toBe(6);
  const tampered=exercise(solution);
  const outputs=tampered.result.producedFiles!;
  const changed={...tampered.result,producedFiles:outputs.map((f,i)=>i===0?{...f,content:"{}"}:f)};
  expect(evaluateChecks(level.checks,lintScript(solution).script,changed,files).every(c=>c.ok)).toBe(false);
 });
});

describe("multistage soil and residue lineage", () => {
  const parsed = parseLevel(
    readFileSync(join(import.meta.dirname, "../../../../levels/act-05-the-treatment-chain/01-close-the-chain.yaml"), "utf8"),
  );
  if (!parsed.ok) throw Error("Invalid chain lesson");
  const level = parsed.level,
    files = Object.fromEntries(levelFiles(level, "solution")),
    solution = files["main.nf"]!,
    starter = Object.fromEntries(levelFiles(level, "starter"))["main.nf"]!;
  function exercise(code: string, seed = 0) {
    const result = run(code, { files, seed, taskExecutor: executeStationTask });
    return { result, checks: evaluateChecks(level.checks, lintScript(code).script, result, files) };
  }
  it("follows actual staged paths and terminal sludge over twenty seeds", () => {
    for (let seed = 0; seed < 20; seed++) {
      const { result, checks } = exercise(solution, seed);
      expect(result.error).toBeNull();
      expect(checks.every((c) => c.ok)).toBe(true);
      const produced = result.producedFiles!;
      expect(produced).toHaveLength(8);
      for (const tile of level.map.tiles) {
        const files = produced.filter((f) => f.metadata?.id === tile.tile);
        const sieved = files.find((f) => f.path.endsWith("/sieved.json"))!,
          soil = files.find((f) => f.path.endsWith("/separated.json"))!,
          sludge = files.find((f) => f.path.endsWith("/sludge.json"))!,
          remaining = files.find((f) => f.path.endsWith("/residual.json"))!;
        expect(sieved.input).toBe("/launch/map/tiles/" + tile.tile + ".json");
        expect(soil.input).toBe(sieved.path);
        expect(sludge.input).toBe(sieved.path);
        expect(remaining.input).toBe(sludge.path);
      }
      const projection = projectTreatmentChain(level.map.tiles, result);
      expect(projection.tiles.map((t) => t.pollutants)).toEqual([
        { plastics: 10, oil: 20, solvents: 20 },
        { plastics: 28, oil: 44, solvents: 29 },
      ]);
      expect(projection.residueStock).toBe(38);
      expect(projection.ambiguous).toEqual([]);
      expect(projectTreatmentChain(level.map.tiles, { ...result, producedFiles: [...produced].reverse() })).toEqual(projection);
    }
  });
  it("distinguishes wrong-stream digestion from residue treatment", () => {
    const { result, checks } = exercise(starter);
    expect(result.status).toBe("success");
    expect(checks.filter((c) => c.kind === "task-link").map((c) => c.ok)).toEqual([true, false]);
    const projection = projectTreatmentChain(level.map.tiles, result);
    expect(projection.residueStock).toBe(187);
    expect(projection.tiles.map((t) => t.pollutants.oil)).toEqual([8, 18]);
  });
  it("rejects falsified lineage even with identical bytes and stdout", () => {
    const { result } = exercise(solution);
    const tampered = {
      ...result,
      producedFiles: result.producedFiles!.map((f) =>
        f.path.endsWith("/residual.json") ? { ...f, input: "/launch/map/tiles/" + f.metadata?.id + ".json" } : f,
      ),
    };
    const checks = evaluateChecks(level.checks, lintScript(solution).script, tampered, files);
    expect(checks.filter((c) => c.kind === "task-outputs").every((c) => c.ok)).toBe(true);
    expect(checks.filter((c) => c.kind === "task-link").map((c) => c.ok)).toEqual([true, false]);
    const truncated = { ...result, trace: { ...result.trace, truncated: true } };
    expect(
      evaluateChecks(level.checks, lintScript(solution).script, truncated, files)
        .filter((c) => c.kind === "task-link")
        .every((c) => !c.ok),
    ).toBe(true);
  });
  it("rejects duplicated outputs, changed metadata and missing deliveries", () => {
    const { result } = exercise(solution);
    const produced = result.producedFiles!;
    const digest = produced.find((f) => f.process === "DIGEST")!;
    const check = (changed: typeof result) =>
      evaluateChecks(level.checks, lintScript(solution).script, changed, files)
        .filter((c) => c.kind === "task-link")
        .map((c) => c.ok);
    expect(check({ ...result, producedFiles: [...produced, digest] })).toEqual([true, false]);
    const metadata = produced.map((f) => (f === digest ? { ...f, metadata: { ...f.metadata, extra: "different" } } : f));
    expect(check({ ...result, producedFiles: metadata })).toEqual([true, false]);
    const input = produced.find((f) => f.path === digest.input)!;
    const events = result.trace.events.filter((e) => e.type !== "deliver" || e.item !== input.item);
    expect(check({ ...result, trace: { ...result.trace, events } })).toEqual([true, false]);
  });
  it("never chooses an arbitrary branch or double-counts residue", () => {
    const { result } = exercise(solution);
    const f = result.producedFiles!.find((f) => f.path.endsWith("/residual.json") && f.metadata?.id === "A01")!;
    const fork = { ...result, producedFiles: [...result.producedFiles!, { ...f, path: "/launch/work/sim/999/residual.json" }] };
    const projection = projectTreatmentChain(level.map.tiles, fork);
    expect(projection.ambiguous).toEqual(["A01"]);
    expect(projection.residueStock).toBeNull();
    expect(projection.tiles[0]).toEqual(level.map.tiles[0]);
    const malformed = { ...result, producedFiles: result.producedFiles!.map((p) => (p === f ? { ...p, content: "{}" } : p)) };
    expect(projectTreatmentChain(level.map.tiles, malformed).residueStock).toBeNull();
    const empty = {
      ...result,
      producedFiles: result.producedFiles!.map((p) =>
        p.output === "residue" ? { ...p, content: JSON.stringify({ ...JSON.parse(p.content), pollutants: {} }) } : p,
      ),
    };
    expect(projectTreatmentChain(level.map.tiles, empty).ambiguous).toEqual(["A01", "A02"]);
  });
});
