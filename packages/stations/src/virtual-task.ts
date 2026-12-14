/** The game's first virtual tool capability. No shell, system access or simulator dependency. */
import { runAgent } from "./agents.js";
import { runStation, type StationIo } from "./command.js";
export interface VirtualStationRequest {
 readonly script:string;
 readonly files:Readonly<Record<string,string>>;
 readonly resource?:string;
}
export type VirtualStationResponse =
 | {readonly kind:"success";readonly files:Readonly<Record<string,string>>}
 | {readonly kind:"error";readonly message:string}
 | {readonly kind:"unsupported";readonly message:string};
export function executeStationTask({script,files,resource}:VirtualStationRequest):VirtualStationResponse {
 const agent=/^station (?:braid --agent hair_boom --out [A-Za-z0-9][A-Za-z0-9_.-]* --count [0-9]+|hair_boom --in [A-Za-z0-9][A-Za-z0-9_.-]* --boom boom-[0-9]+ --out [A-Za-z0-9][A-Za-z0-9_.-]* --residue [A-Za-z0-9][A-Za-z0-9_.-]*)$/.test(script.trim());
 if(agent){
  if(script.trim().startsWith('station hair_boom ')&&(resource===undefined||!script.trim().split(' ').includes(resource)||script.trim().split(' ')[5]!==resource))return {kind:'error',message:'Applied boom must match the consumed resource'};
  const output:Record<string,string>=Object.create(null),errors:string[]=[];
  const io:StationIo={readFile:p=>Object.hasOwn(files,p)?files[p]!:null,writeFile:(p,c)=>{output[p]=c;},stderr:l=>errors.push(l)};
  const status=runAgent(script.trim().split(" ").slice(1),io);
  return status===0?{kind:"success",files:output}:{kind:"error",message:errors.join("\n")};
 }
 const m=/^station (sieve|separator) --in ([A-Za-z0-9][A-Za-z0-9_.-]*) --out ([A-Za-z0-9][A-Za-z0-9_.-]*)(?: --residue ([A-Za-z0-9][A-Za-z0-9_.-]*))?$/.exec(script.trim());
 if(!m)return {kind:"unsupported",message:"Task command outside supported treatment lessons"};
 const names=m.slice(2).filter((v):v is string=>v!==undefined);
 if(new Set(names).size!==names.length)return {kind:"error",message:"Station files must have distinct names"};
 const output:Record<string,string>=Object.create(null),errors:string[]=[];
 const status=runStation([m[1]!,"--in",m[2]!,"--out",m[3]!,...(m[4]===undefined?[]:["--residue",m[4]])],{
  readFile:p=>Object.hasOwn(files,p)?files[p]!:null,
  writeFile:(p,c)=>{output[p]=c;},stderr:l=>errors.push(l)
 });
 return status===0?{kind:"success",files:output}:{kind:"error",message:errors.join("\n")};
}
