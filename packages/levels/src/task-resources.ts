/** A resource is a queue item, not an inventory counter inferred from stdout. */
export interface ResourceSpec {readonly producer:string;readonly process:string;readonly count:number}
interface ResourceFile {readonly process:string;readonly path:string;readonly content:string;readonly item?:number;readonly output?:string;readonly resource?:{readonly value:string;readonly item:number}}
interface EvidenceTrace {readonly truncated:boolean;readonly graph:{readonly nodes:readonly {id:number;kind:string}[]};readonly events:readonly ({type:string;item?:number;node?:number;parents?:readonly number[];value?:{data:unknown}})[]}
export function checkTaskResources(spec:ResourceSpec,files:readonly ResourceFile[],trace:EvidenceTrace):{ok:boolean;prepared:number;consumed:number}{
 const prep=files.filter(f=>f.process===spec.producer&&f.path.endsWith("/booms.json"));
 let tokens:unknown;
 try{tokens=prep.length===1?JSON.parse(prep[0]!.content):null;}catch{tokens=null;}
 const validTokens=Array.isArray(tokens)&&tokens.every(v=>typeof v==="string")?tokens as string[]:[];
 const applied=files.filter(f=>f.process===spec.process&&f.output==="treated");
 const prepared=validTokens.length,consumed=applied.length;
 if(trace.truncated||prep[0]?.item===undefined||prepared!==spec.count||consumed!==spec.count||new Set(validTokens).size!==prepared)return {ok:false,prepared,consumed};
 const emissions=new Map(trace.events.filter(e=>e.type==="emit"&&e.item!==undefined).map(e=>[e.item!,e]));
 const nodes=new Map(trace.graph.nodes.map(n=>[n.id,n.kind]));
 const used=new Set<string>(),items=new Set<number>();
 function descended(item:number,root:number,seen=new Set<number>()):boolean{
  if(item===root)return true;if(seen.has(item))return false;seen.add(item);
  return emissions.get(item)?.parents?.some(p=>descended(p,root,seen))??false;
 }
 for(const f of applied){
  const res=f.resource,em=f.item===undefined?undefined:emissions.get(f.item);
  if(!res||!validTokens.includes(res.value)||used.has(res.value)||items.has(res.item)||!em?.parents?.includes(res.item))return {ok:false,prepared,consumed};
  const source=emissions.get(res.item);
  if(!source||source.value?.data!==res.value||nodes.get(source.node!)!=="flatten"||!descended(res.item,prep[0]!.item!))return {ok:false,prepared,consumed};
  used.add(res.value);items.add(res.item);
 }
 return {ok:true,prepared,consumed};
}
