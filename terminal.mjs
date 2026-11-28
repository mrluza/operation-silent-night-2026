#!/usr/bin/env node
import {buildLabel} from './scripts/build-id.mjs';
import {createInterface} from 'node:readline';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {boot,challenges,command,greeting,messages,verify} from './src/mission.mjs';
const flags=new Set(process.argv.slice(2));
const motion=process.stdout.isTTY&&!flags.has('--reduced-motion');
const low=flags.has('--low');
const level=flags.has('--hard')?'hard':flags.has('--easy')?'easy':'normal';
function tree(progress,frame=0){
  const rows=low?7:12, grid=[];
  for(let r=0;r<rows;r++){
    const tier=4-Math.floor(r*5/rows);
    const width=2*r+1;
    const row=Array.from({length:width},(_,i)=>'01ABCDEF+*'[(i*17+r*3+frame)%10]).join('');
    const code=tier<progress?(progress===5?'96':'92'):'32;2';
    grid.push(' '.repeat(rows-r)+(process.stdout.isTTY?'\x1b['+code+'m'+row+'\x1b[0m':row));
  }
  return ' '.repeat(rows)+'✶\n'+grid.join('\n')+'\n'+' '.repeat(rows-1)+'101';
}
async function finish(){
  if(motion&&!low)for(let f=0;f<4;f++){
    console.log('\x1b[2J\x1b[H'+tree(5,f));await delay(115);
  }else console.log(tree(5));
  console.log('\n'+greeting.join('\n\n')+'\n\nAtlas AI Labs — Christmas 2026.');
}
if(flags.has('--version')){
  console.log('ATLAS shell '+buildLabel);
}else if(flags.has('--help')){
  console.log('node terminal.mjs [--direct] [--reduced-motion] [--low] [--easy | --hard]\nDurante la misión: help, hint, submit RESPUESTA, status, direct, quit.');
}else if(flags.has('--direct')){
  await finish();
}else{
  for(const line of boot){console.log(line);if(motion)await delay(low?70:145);}
  console.log('\nATLAS shell '+buildLabel);
  console.log('\nOPERATION SILENT NIGHT — Christmas 2026\nhelp · hint · submit RESPUESTA · status · direct · quit');
  const cli=createInterface({input:process.stdin,output:process.stdout,terminal:Boolean(process.stdin.isTTY),prompt:'relay> '});
  let index=0, h=0;
  function display(){
    const c=challenges[index];h=0;
    console.log('\n'+tree(index)+'\n\n'+(index+1)+'/5 · '+c.name+' · '+c.level+'\n'+c.brief+'\n'+c.data);
    for(const file of c.links)console.log(fileURLToPath(new URL('./public/recursos/'+file,import.meta.url)));
    if(level==='easy')console.log(c.hints[h++]);
  }
  display();cli.prompt();
  for await(const line of cli){
    const raw=line.trim(), [name]=raw.toLowerCase().split(/\s+/);
    if(name==='quit')break;
    if(name==='direct'){await finish();break;}
    if(name==='submit'){
      if(!verify(index,raw.slice(6)))console.log('La baliza no coincide.');
      else{
        console.log('Fragmento recuperado · '+messages[index]);index++;
        if(index===5){await finish();break;}
        display();
      }
    }else if(name==='hint'){
      console.log(level==='hard'?'Pistas desactivadas en Criptógrafo.':challenges[index].hints[h++]??'Todas las pistas han sido mostradas.');
    }else if(name==='status')console.log(index+'/5\n'+messages.slice(0,index).join('\n'));
    else if(name==='clear'&&process.stdout.isTTY)console.log('\x1b[2J\x1b[H');
    else if(name==='help')console.log('hint · submit RESPUESTA · status · direct · quit\n'+command(raw,index,buildLabel));
    else console.log(command(raw,index,buildLabel));
    cli.prompt();
  }
  cli.close();
}
