import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,jump,newRun,track} from '../src/rex.mjs';
import {command,isRexCommand} from '../src/mission.mjs';

test('el comando secreto identifica a REX-26', () => {
  assert.match(command('  TrEx ',0),/REX-26/);
  assert.match(command('help',0),/huella.*dino/i);
  for(const alias of ['dino','  TrEx  ','/DINO']) {
    assert.ok(isRexCommand(alias));
    assert.match(command(alias,0),/REX-26/);
  }
  assert.equal(isRexCommand('dinosaurs'),false);
  assert.equal(command('version',0,'v1.1.0 · build abcd'),'ATLAS shell v1.1.0 · build abcd');
});
test('la colisión detiene el juego y reintentar reinicia el estado', () => {
  const run=newRun();
  while(!run.finished && run.time<16) advance(run,1/120);
  assert.ok(run.finished);
  assert.equal(run.won,false);
  assert.ok(run.time<16);
  assert.equal(newRun().time,0);
});
test('saltos sincronizados entregan la baliza', () => {
  const run=newRun();
  while(!run.finished && run.time<17){
    const gate=run.gates.find(gate=>gate.x+gate.width>=track.player+4);
    const speed=250+run.time*7;
    if(gate&&gate.x-track.player-29<speed*.225&&gate.x>track.player+20)jump(run);
    advance(run,1/120);
  }
  assert.equal(run.won,true);
  assert.ok(run.time>=16);
});
