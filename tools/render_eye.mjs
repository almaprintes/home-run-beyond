import {shadeEyeballSphere} from '../src/sprites.js';
const n=320,out=new Uint8ClampedArray(n*n*4);
shadeEyeballSphere({orientation:[0,0,0,1]},[.12,.08,6],[0,0,0],out,n);
process.stdout.write(Buffer.from(out));
