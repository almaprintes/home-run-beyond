import {shadePirateSkull} from '../src/pirate-skull.js';
const n=320,out=new Uint8ClampedArray(n*n*4);
shadePirateSkull(null,[-2.2,1.15,-7],[0,0,0],out,n);
process.stdout.write(Buffer.from(out));
