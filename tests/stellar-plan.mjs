// SPDX-License-Identifier: Apache-2.0
import {army,base,order} from '../star-command-rts/src/game.js';
import {MAPS,d2,cell,col,row} from '../star-command-rts/src/maps.js';
import {DATA} from '../star-command-rts/src/rules.js';
import {landing,placement} from '../star-command-rts/src/spatial.js';

export const PERIOD=60;

// Spend on freight first. Select the fleet or its structures using only
// information shown to the commander. No direct state or save writes.
export function plan(s) {
  const opts=s.sides[0].doctrine!=='lumen'?{} : s.stage===4?{early:true,spire:6000} :
    s.stage===9?{workers:5,tech:840}:{};
  const cmds=[];
  function send(cmd) {
    if(!order(s,0,cmd)) return false;
    cmds.push(cmd);
    return true;
  }
  const f=s.sides[0],map=MAPS[s.stage],home=base(s,0),forces=army(s,0);
  const own=s.buildings.filter(b=>!b.side);
  const get=k=>own.find(b=>b.kind===k);
  const forge=get('foundry'),lab=get('archive');
  function line(factory,type,n=1) {
    if(!factory || factory.build || factory.queue.length>=n || f.bank<DATA[type].cost) return false;
    return send({kind:'train',producer:factory.id,type});
  }
  function deploy(type) {
    if (DATA[type].cost>f.bank) return false;
    const x=col(home.cell),y=row(home.cell),dy=y>10?-1:1;
    const options=type==='spire'?[[3,4],[4,3],[2,3],[0,3]]:[[-2,0],[-2,3],[0,-3],[3,-3],[-2,-3],[1,3]];
    for (const [a,b] of options) {
      const at=cell(x+a,y+dy*b);
      if (placement(s,0,at)) return send({kind:'build',cell:at,type});
    }
    return false;
  }
  const miners=s.units.filter(u=>!u.side && u.kind==='harvester').length;
  const workers=opts.workers??(s.mission==='freight'?6:4);
  while(miners+home.queue.filter(q=>q.kind==='harvester').length<workers && line(home,'harvester',4)) {}
  if (s.mission==='freight') return cmds;
  if (opts.early && !lab) deploy('archive');
  if (!forge) deploy('foundry');
  if (s.tick>=(opts.spire??0) && !get('spire') && s.stage>0) deploy('spire');
  if (!lab && !opts.early && (s.mission==='science'||s.tick>=(opts.tech??420))) deploy('archive');
  if (lab && f.tier<2) line(lab,f.tier?'phase':'lens');
  if (s.mission!=='science' || f.tier===2 || f.research) {
    line(forge,forces.length%5===0?'mender':f.tier && forces.length%3===0?'kite':'crawler',2);
    if(miners>=workers) line(home,'ranger',2);
  }
  const unclaimed=s.beacons.filter(b=>b.owner!==0).sort((a,b)=>d2(a.cell,home.cell)-d2(b.cell,home.cell));
  const opponents=map.starts.filter((_,i)=>i && s.sides[i]?.alive).sort((a,b)=>d2(home.cell,a)-d2(home.cell,b));
  let at;
  if(s.mission==='siege') {
    if (forces.length>=10) at=landing(s,opponents[0]);
  } else if (unclaimed.length) at=unclaimed[0].cell;
  if (forces.length && at!==undefined && s.tick%120===0)
    send({kind:'attack',ids:forces.map(u=>u.id),cell:at});
  return cmds;
}
