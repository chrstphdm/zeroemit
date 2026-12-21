/** Match real produced file contents and, when specified, the emitted metadata paired with each file. */
export interface TaskOutputFile {readonly path:string;readonly content:string;readonly output?:string;readonly metadata?:Readonly<Record<string,string>>}
export interface TaskOutputSpec {readonly name:string;readonly contents:readonly string[];readonly emit?:string;readonly metadata?:readonly Readonly<Record<string,string>>[]}
export function equalMeta(a:Readonly<Record<string,string>>|undefined,b:Readonly<Record<string,string>>|undefined):boolean{
 if(a===undefined||b===undefined)return false;
 return Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>Object.hasOwn(b,k)&&b[k]===v);
}
export function compareTaskOutputs(spec:TaskOutputSpec,files:readonly TaskOutputFile[]):{ok:boolean;matched:number;expected:number;actual:number}{
 const pool=files.filter(f=>f.path.split("/").at(-1)===spec.name);
 const actual=pool.length;let matched=0;
 for(const [index,expected] of spec.contents.entries()){
  const i=pool.findIndex(f=>f.content===expected&&(spec.emit===undefined||f.output===spec.emit)&&(spec.metadata===undefined||equalMeta(spec.metadata[index],f.metadata)));
  if(i>=0){pool.splice(i,1);matched++;}
 }
 return {ok:matched===spec.contents.length&&pool.length===0,matched,expected:spec.contents.length,actual};
}
