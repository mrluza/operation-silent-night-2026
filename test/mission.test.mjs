import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync,crc32} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {verify,command,decrypt,challenges,greeting} from '../src/mission.mjs';
const resource=(file)=>new URL('../public/recursos/'+file,import.meta.url);
test('doble envoltura y normalización',()=>{
  const base64=command('hex '+challenges[0].data,0);
  assert.equal(command('b64 '+base64,0),'ICEBERG');
  assert.ok(verify(0,' iceberg '));
  assert.equal(verify(0,'ICE'),false);
  assert.equal(verify(6,'anything'),false);
});
test('PNG válido, metadatos y canal rojo recuperable',()=>{
  const png=readFileSync(resource('postal.png'));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const data=[];let metadata='';
  for(let i=8;i<png.length;){
    const count=png.readUInt32BE(i),end=i+count+8;
    assert.equal(crc32(png.subarray(i+4,end)),png.readUInt32BE(end));
    const type=png.toString('ascii',i+4,i+8);
    if(type==='IDAT')data.push(png.subarray(i+8,end));
    if(type==='tEXt')metadata+=png.toString('ascii',i+8,end);
    i=end+4;
  }
  assert.match(metadata,/Atlas AI Labs.*inode 1969/);
  const raw=inflateSync(Buffer.concat(data));assert.equal(raw[0],0);
  const word=Buffer.from(Array.from({length:6},(_,row)=>{
    let byte=0;
    for(let bit=0;bit<8;bit++)byte=(byte<<1)|(raw[1+3*(row*8+bit)]&1);
    return byte;
  })).toString();
  assert.ok(verify(1,word));
});
test('PCAP contiene un ACK con CRC correcto en el puerto esperado',()=>{
  const pcap=readFileSync(resource('relay.pcap'));
  assert.equal(pcap.readUInt32LE(0),0xa1b2c3d4);
  assert.equal(pcap.readUInt32LE(20),1);
  const matches=[];
  let records=0;
  for(let i=24;i<pcap.length;records++){
    const len=pcap.readUInt32LE(i+8),p=pcap.subarray(i+16,i+16+len);
    assert.equal(p.readUInt16BE(12),0x0800);
    assert.equal(p[23],17);
    assert.equal(p.readUInt16BE(16),p.length-14);
    assert.equal(p.readUInt16BE(38),p.length-34);
    const data=p.toString('ascii',42);
    if(p.readUInt16BE(36)===2626&&data.startsWith('TYPE=ACK;')&&data.endsWith('CRC=OK'))matches.push(data.match(/WORD=([A-Z]+)/)[1]);
    i+=16+len;
  }
  assert.equal(records,5);assert.equal(matches.length,1);assert.ok(verify(2,matches[0]));
});
test('verificador aislado y cinta de Vigenère',()=>{
  const file=resource('esclusa.mjs');
  const artifact=readFileSync(file,'utf8');
  const expected=JSON.parse(artifact.match(/expected = (\[[^\]]+\])/)[1]);
  const word=String.fromCharCode(...expected.map(n=>(n^39)-3).reverse());
  assert.ok(verify(3,word));
  const launch=(word)=>spawnSync(process.execPath,[fileURLToPath(file),word]);
  assert.equal(launch(word).status,0);assert.equal(launch('BADKEY').status,1);
  assert.ok(verify(4,decrypt(challenges[4].data.split(': ').at(-1),'IANW')));
  assert.match(decrypt('ABC',''),/Usa dos/);
});
test('terminal completa, modo directo y saludo exacto',()=>{
  const cwd=new URL('../',import.meta.url);
  const launch=(args,input)=>spawnSync(process.execPath,['terminal.mjs',...args],{cwd,input,encoding:'utf8'});
  const game=launch(['--reduced-motion'],'hint\nsubmit fail\nsubmit ICEBERG\nsubmit AURORA\nsubmit NORTH\nsubmit WINTER\nsubmit SOLSTICE\n');
  assert.equal(game.status,0,game.stderr);
  assert.equal(game.stdout.match(/Fragmento recuperado/g).length,5);
  assert.match(game.stdout,/La baliza no coincide/);
  for(const sample of [game,launch(['--direct','--low'])]){
    for(const line of greeting)assert.ok(sample.stdout.includes(line));
    assert.ok(sample.stdout.includes('Atlas AI Labs — Christmas 2026.'));
  }
});
