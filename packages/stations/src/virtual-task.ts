/** The game's first virtual tool capability. No shell, system access or simulator dependency. */
import { runStation } from "./command.js";
export interface VirtualStationRequest {
 readonly script:string;
 readonly files:Readonly<Record<string,string>>;
}
export type VirtualStationResponse =
 | {readonly kind:"success";readonly files:Readonly<Record<string,string>>}
 | {readonly kind:"error";readonly message:string}
 | {readonly kind:"unsupported";readonly message:string};
export function executeStationTask({script,files}:VirtualStationRequest):VirtualStationResponse {
 const m=/^station sieve --in ([A-Za-z0-9][A-Za-z0-9_.-]*) --out ([A-Za-z0-9][A-Za-z0-9_.-]*)$/.exec(script.trim());
 if(!m)return {kind:"unsupported",message:"Task command outside first lesson"};
 const output:Record<string,string>=Object.create(null),errors:string[]=[];
 const status=runStation(["sieve","--in",m[1]!,"--out",m[2]!],{
  readFile:p=>Object.hasOwn(files,p)?files[p]!:null,
  writeFile:(p,c)=>{output[p]=c;},stderr:l=>errors.push(l)
 });
 return status===0?{kind:"success",files:output}:{kind:"error",message:errors.join("\n")};
}
