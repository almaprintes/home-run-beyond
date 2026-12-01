import {shadeDiscoSphere} from '../src/sprites.js';
const n=320,out=new Uint8ClampedArray(n*n*4);
const angle=.30;
shadeDiscoSphere({orientation:[Math.sin(angle/2),0,0,Math.cos(angle/2)]},[.32,.22,-6],[0,0,0],out,n);
process.stdout.write(Buffer.from(out));
