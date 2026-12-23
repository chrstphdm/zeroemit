/** The game's first virtual tool capability. No shell, system access or simulator dependency. */
import { parseFieldCommand, runField } from "./field.js";
import { runAgent } from "./agents.js";
import { runStation, type StationIo } from "./command.js";
export interface VirtualStationRequest {
 readonly script:string;
 readonly files:Readonly<Record<string,string>>;
 readonly resource?:string;
 readonly resourceMode?:"queue"|"value";
 readonly threshold?:number;
}
export type VirtualStationResponse =
 | {readonly kind:"success";readonly files:Readonly<Record<string,string>>;readonly exitCode?:number;readonly stdout?:string;readonly stderr?:string}
 | {readonly kind:"error";readonly message:string;readonly exitCode?:number;readonly stdout?:string;readonly stderr?:string}
 | {readonly kind:"unsupported";readonly message:string};
export function executeStationTask({script,files,resource,resourceMode,threshold}:VirtualStationRequest):VirtualStationResponse {
 const culture=/^station (?:cultivate --agent (?:oil_bacteria|oyster_mushroom) --out [A-Za-z0-9][A-Za-z0-9_.-]*|oil_bacteria --in [A-Za-z0-9][A-Za-z0-9_.-]* --culture culture-1 --out [A-Za-z0-9][A-Za-z0-9_.-]* --threshold [0-9]+)$/.test(script.trim());
 const agent=/^station (?:braid --agent hair_boom --out [A-Za-z0-9][A-Za-z0-9_.-]* --count [0-9]+|hair_boom --in [A-Za-z0-9][A-Za-z0-9_.-]* --boom boom-[0-9]+ --out [A-Za-z0-9][A-Za-z0-9_.-]* --residue [A-Za-z0-9][A-Za-z0-9_.-]*)$/.test(script.trim());
 const compost = /^station oyster_mushroom --culture culture-1 --out [A-Za-z0-9][A-Za-z0-9_.-]* --in(?: [A-Za-z0-9][A-Za-z0-9_.-]*)+$/.test(script.trim());
 const field = script.trim().startsWith("field ") ? parseFieldCommand(script.trim().split(/[ \t]+/).slice(1)) : null;
 if(agent||culture||compost||field){
  if (compost && resource !== "culture-1") return {kind:"error",message:"Culture must match the received input"};
  if(script.trim().startsWith("station oil_bacteria ")){
   const argv=script.trim().split(" ");
   if(resource!==argv[5]||threshold===undefined||String(threshold)!==argv[9])return {kind:"error",message:"Culture and threshold must match the received inputs"};
  }
  if(script.trim().startsWith("station hair_boom ")&&resourceMode==="value")return {kind:"error",message:"A consumable requires a queue input"};
  if(script.trim().startsWith('station hair_boom ')&&(resource===undefined||!script.trim().split(' ').includes(resource)||script.trim().split(' ')[5]!==resource))return {kind:'error',message:'Applied boom must match the consumed resource'};
  const output:Record<string,string>=Object.create(null),errors:string[]=[];
  const io:StationIo={readFile:p=>Object.hasOwn(files,p)?files[p]!:null,writeFile:(p,c)=>{output[p]=c;},stderr:l=>errors.push(l)};
  const status = field ? runField(field, io) : runAgent(script.trim().split(" ").slice(1),io);
  if(status===null)return {kind:"unsupported",message:"Unknown agent command"};
  const logs={exitCode:status,stdout:"",stderr:errors.length?errors.join("\n")+"\n":""};
 return status===0?{kind:"success",files:output,...logs}:{kind:"error",message:errors.join("\n"),...logs};
 }
 const m=/^station (sieve|separator|filter|extractor|digester|incinerator) --in ([A-Za-z0-9][A-Za-z0-9_.-]*) --out ([A-Za-z0-9][A-Za-z0-9_.-]*)(?: --residue ([A-Za-z0-9][A-Za-z0-9_.-]*))?$/.exec(script.trim());
 if(!m)return {kind:"unsupported",message:"Task command outside supported treatment lessons"};
 const names=m.slice(2).filter((v):v is string=>v!==undefined);
 if(new Set(names).size!==names.length)return {kind:"error",message:"Station files must have distinct names"};
 const output:Record<string,string>=Object.create(null),errors:string[]=[];
 const status=runStation([m[1]!,"--in",m[2]!,"--out",m[3]!,...(m[4]===undefined?[]:["--residue",m[4]])],{
  readFile:p=>Object.hasOwn(files,p)?files[p]!:null,
  writeFile:(p,c)=>{output[p]=c;},stderr:l=>errors.push(l)
 });
 const logs={exitCode:status,stdout:"",stderr:errors.length?errors.join("\n")+"\n":""};
 return status===0?{kind:"success",files:output,...logs}:{kind:"error",message:errors.join("\n"),...logs};
}
