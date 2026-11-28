import {deflateSync,crc32} from 'node:zlib';
import {writeFileSync} from 'node:fs';
const dir=new URL('../public/recursos/',import.meta.url);
function chunk(tag,data){
  const type=Buffer.from(tag), bytes=Buffer.alloc(data.length+12);
  bytes.writeUInt32BE(data.length);type.copy(bytes,4);data.copy(bytes,8);
  bytes.writeUInt32BE(crc32(Buffer.concat([type,data])),8+data.length);
  return bytes;
}
const w=640,h=360, pixels=Buffer.alloc((w*3+1)*h);
const header=Buffer.alloc(13);header.writeUInt32BE(w,0);header.writeUInt32BE(h,4);header[8]=8;header[9]=2;
let seed=2626;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const trees=Array.from({length:39},(_,i)=>({x:i*17+rand()*16,y:225+rand()*48,h:29+rand()*68}));
const code=[...Buffer.from('AURORA')].flatMap(b=>Array.from({length:8},(_,i)=>(b>>(7-i))&1));
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=x-441,dy=y-98, halo=Math.exp(-Math.hypot(dx,dy)/55);
  const aurora=Math.exp(-((y-91-Math.sin(x*.012)*34-x*.08)**2)/450)*(.56+.31*Math.sin(x*.021));
  const snowLine=271+8*Math.sin(x*.014)+5*Math.cos(x*.029);
  let rgb=[9+halo*39+aurora*17,31+halo*39+aurora*65,39+halo*21+aurora*43];
  if(y>snowLine) rgb=[112+(y-snowLine)*.47,155+(y-snowLine)*.36,154+(y-snowLine)*.42];
  else if(y>249+10*Math.sin(x*.021))rgb=[53,96,100];
  for(const tree of trees){
    const t=(y-tree.y+tree.h)/tree.h;
    if(t>0&&t<1&&Math.abs(x-tree.x)<tree.h*.29*t*(.7+.3*Math.cos(t*31)))rgb=[10,45,43];
  }
  if((dy*dy+dx*dx<18)||Math.abs(dx)*2+Math.abs(dy)<18||Math.abs(dx)+Math.abs(dy)*2<18)rgb=[255,225,152];
  const r=rand();
  if(r<.0035&&y<snowLine)rgb=[185,226,210];
  const offset=y*(w*3+1)+1+x*3;
  rgb.forEach((v,i)=>{pixels[offset+i]=Math.min(255,Math.round(v+r*4));});
  if(y===0&&x<code.length)pixels[offset]=(pixels[offset]&254)|code[x];
}
const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
  chunk('tEXt',Buffer.from('Author\0Atlas AI Labs')),chunk('tEXt',Buffer.from('Relay\0SOS / .--. --- .-.. .- .-. / inode 1969')),
  chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
writeFileSync(new URL('postal.png',dir),png);
function checksum(bytes){
  let sum=0;
  for(let i=0;i<bytes.length;i+=2)sum+=(bytes[i]<<8)+(bytes[i+1]??0);
  while(sum>65535)sum=(sum&65535)+(sum>>>16);
  return (~sum)&65535;
}
const events=[
  [2626,'TYPE=METEO; TEMP=-39; CRC=OK'],
  [2627,'TYPE=ACK; WORD=SOUTH; CRC=OK'],
  [2626,'TYPE=ACK; WORD=FALSE; CRC=BAD'],
  [2626,'TYPE=ACK; WORD=NORTH; CRC=OK'],
  [2626,'TYPE=BEACON; SEQ=05; CRC=OK']
];
const head=Buffer.alloc(24);head.writeUInt32LE(0xa1b2c3d4);head.writeUInt16LE(2,4);head.writeUInt16LE(4,6);head.writeUInt32LE(65535,16);head.writeUInt32LE(1,20);
const records=events.map(([port,text],i)=>{
  const data=Buffer.from(text), ethernet=Buffer.from('0200000000020200000000010800','hex');
  const ip=Buffer.alloc(20);ip[0]=0x45;ip[8]=64;ip[9]=17;ip.writeUInt16BE(28+data.length,2);ip.writeUInt16BE(i+1,4);
  Buffer.from([192,0,2,26,198,51,100,90]).copy(ip,12);
  ip.writeUInt16BE(checksum(ip),10);
  const udp=Buffer.alloc(8);udp.writeUInt16BE(1225,0);udp.writeUInt16BE(port,2);udp.writeUInt16BE(8+data.length,4);
  const packet=Buffer.concat([ethernet,ip,udp,data]);
  const record=Buffer.alloc(16);record.writeUInt32LE(1798156800+i,0);record.writeUInt32LE(packet.length,8);record.writeUInt32LE(packet.length,12);
  return Buffer.concat([record,packet]);
});
writeFileSync(new URL('relay.pcap',dir),Buffer.concat([head,...records]));
writeFileSync(new URL('tramas.txt',dir),'Volcado accesible / mismo orden que relay.pcap\n'+events.map(([port,data],i)=>
  (i+1)+' | 192.0.2.26:1225 → 198.51.100.90:'+port+' | '+Buffer.from(data).toString('hex').match(/../g).join(' ')).join('\n')+'\n');
