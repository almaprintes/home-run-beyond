import {shadeBowling} from '../src/bowling-volume.js';
const n=320,out=new Uint8ClampedArray(n*n*4);
shadeBowling(null,[.12,.05,-6],[0,0,0],out,n);
process.stdout.write(Buffer.from(out));
