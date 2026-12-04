import {shadeCandySphere} from '../src/sprites.js';
const n=320,out=new Uint8ClampedArray(n*n*4);
shadeCandySphere({orientation:[.22,.14,0,Math.sqrt(1-.22**2-.14**2)]},[.12,.08,6],[0,0,0],out,n);
process.stdout.write(Buffer.from(out));
