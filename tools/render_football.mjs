import {shadeFootball} from '../src/football-volume.js';
const n=320,out=new Uint8ClampedArray(n*n*4);
shadeFootball(null,[.35,.2,-6],[0,0,0],out,n);
process.stdout.write(Buffer.from(out));
