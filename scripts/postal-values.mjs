import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
const png=readFileSync(new URL('../public/recursos/postal.png',import.meta.url));
const blocks=[];
for(let start=8;start<png.length;){
  const length=png.readUInt32BE(start);
  if(png.toString('ascii',start+4,start+8)==='IDAT')blocks.push(png.subarray(start+8,start+8+length));
  start+=length+12;
}
const raw=inflateSync(Buffer.concat(blocks));
for(let row=0;row<6;row++)console.log(Array.from({length:8},(_,col)=>raw[1+3*(row*8+col)]).join(' '));
