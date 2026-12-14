import { describe, expect, it } from "vitest";
import { run, type Trace } from "@zeroemit/sim";
import { consoleTimeline } from "./console-replay.js";

describe("console replay", () => {
  it("reveals actual output ranges, including println and a multiline view", () => {
    const result = run("workflow {\n    println('start')\n    channel.of(21).view { n -> \"n=${n}\\nnext=${n + 1}\" }.map { n -> n * 2 }.view()\n}\n");
    expect(result.status).toBe("success");
    expect(result.stdout).toEqual(["start", "n=21", "next=22", "42"]);
    const at = consoleTimeline(result.trace,result.stdout,result.viewLines);
    expect(at(-1).count).toBe(0);
    const outputs = result.trace.events.filter((e) => e.type === "view" || e.type === "println");
    expect(outputs.map((e) => at(e.step).count)).toEqual([1,3,4]);
    expect(at(result.trace.events.length - 1)).toMatchObject({count:4,pending:false,partial:false});
    expect(at(-1).count).toBe(0);
  });
  it("never pretends a truncated or unversioned trace contains later output", () => {
    const trace: Trace = {schemaVersion:2,graph:{nodes:[],edges:[]},events:[{step:0,type:"println",stdout:0,count:1}],truncated:true};
    expect(consoleTimeline(trace,["a","b"],[])(0)).toEqual({count:1,pending:false,partial:true,errorVisible:false});
    const {schemaVersion: _, ...legacy} = trace;
    expect(consoleTimeline(legacy,["a"],[])(0).count).toBe(0);
  });
  it("rejects mismatching ranges and exposes errors only at their event", () => {
    const trace: Trace = {schemaVersion:2,graph:{nodes:[],edges:[]},events:[{step:0,type:"println",stdout:0,count:1},{step:1,type:"error",line:2,column:1,message:"fault"}],truncated:false};
    const at = consoleTimeline(trace,["a"],[]);
    expect(at(0).errorVisible).toBe(false);
    expect(at(1).errorVisible).toBe(true);
    expect(consoleTimeline({...trace,events:[{step:0,type:"println",stdout:1,count:1}]},["a"],[])(0)).toMatchObject({count:0,partial:true});
  });
});
