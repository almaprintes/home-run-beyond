import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const source=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
const dir=mkdtempSync(join(tmpdir(),'hrb-glsl-'));
try{
 const paths=[];
 for(const [name,ext] of [['VERT','vert'],['FRAG','frag']]){
  const match=source.match(new RegExp('const '+name+'=`([\\s\\S]*?)`;'));
  if(!match)throw Error('Missing shader '+name);
  const path=join(dir,'engine.'+ext);writeFileSync(path,match[1]);paths.push(path);
  execFileSync('glslangValidator',[path],{stdio:'inherit'});
 }
 execFileSync('glslangValidator',['-l',...paths],{stdio:'inherit'});
}finally{rmSync(dir,{recursive:true,force:true});}
