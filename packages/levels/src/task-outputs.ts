/** Match real produced file contents, not stdout, process names or inferred values. */
export interface TaskOutputFile {readonly path:string;readonly content:string}
export function compareTaskOutputs(spec:{readonly name:string;readonly contents:readonly string[]},files:readonly TaskOutputFile[]):{ok:boolean;matched:number;expected:number;actual:number}{
 const pool=files.filter(f=>f.path.split("/").at(-1)===spec.name).map(f=>f.content);
 const actual=pool.length;let matched=0;
 for(const expected of spec.contents){const i=pool.indexOf(expected);if(i>=0){pool.splice(i,1);matched++;}}
 return {ok:matched===spec.contents.length&&pool.length===0,matched,expected:spec.contents.length,actual};
}
