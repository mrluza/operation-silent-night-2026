export const track = {width:640,height:206,floor:166,player:74};
export function newRun() {
  return {time:0,y:0,velocity:0,gates:[],next:1.1,finished:false,won:false};
}
export function jump(run) {
  if (!run.finished && run.y === 0) run.velocity = 480;
}
export function advance(run,elapsed) {
  if (run.finished) return;
  const dt=Math.max(0,Math.min(elapsed,.033));
  run.time+=dt;
  run.y=Math.max(0,run.y+run.velocity*dt);
  run.velocity=run.y>0?run.velocity-1460*dt:0;
  const speed=250+run.time*7;
  if(run.time>=run.next && run.next<13){
    const number=Math.round(run.next*10);
    run.gates.push({x:track.width+18,height:22+number%21,width:17+number%12});
    run.next+=1.26+(number%4)*.13;
  }
  for(const gate of run.gates){
    gate.x-=speed*dt;
    if(gate.x<track.player+29 && gate.x+gate.width>track.player+4 && run.y<gate.height-5){
      run.finished=true;return;
    }
  }
  run.gates=run.gates.filter(gate=>gate.x+gate.width>0);
  if(run.time>=16){run.won=true;run.finished=true;}
}
