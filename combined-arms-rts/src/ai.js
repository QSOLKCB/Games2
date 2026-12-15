// SPDX-License-Identifier: Apache-2.0
import {MAPS,HOME,cell,flank,d2,col,row,WIDTH,HEIGHT} from './maps.js';
import {visibleTo,landing,open,rim} from './spatial.js';
import {DATA,RANGE} from './rules.js';

// Each policy spends the same material as a player. It can see public
// junctions, fixed starting sites and its own reports from the front.
const policies={
  raider:{interval:42,wait:188,unit:['scout','crew','armor','tender','gun'],minimum:4},
  column:{interval:56,wait:355,unit:['armor','tender','crew','armor','gun'],minimum:6},
  builder:{interval:69,wait:485,unit:['crew','armor','gun','tender','crew'],minimum:5},
};
export function think(s,i,submit) {
  const policy=policies[s.style];
  if(s.tick%policy.interval)return;
  const send=c=>submit(s,i,c), f=s.sides[i], map=MAPS[s.stage];
  const mine=s.units.filter(u=>u.side===i), bases=s.buildings.filter(b=>b.side===i);
  const find=k=>bases.find(b=>b.kind===k), count=k=>bases.filter(b=>b.kind===k).length;
  const units=k=>mine.filter(u=>u.kind===k);
  const rig=units('engineer')[0], hq=find('works'), shop=find('garage');
  const make=(b,type)=>b&&!b.build&&!b.queue.length&&send({kind:'train',producer:b.id,type});
  function build(type,at,reach=3) {
    if(!rig||DATA[type].cost>f.steel)return false;
    const options=[];
    for(let x=Math.max(0,col(at)-reach);x<Math.min(WIDTH,col(at)+reach+1);x++)
      for(let y=Math.max(0,row(at)-reach);y<Math.min(HEIGHT,row(at)+reach+1);y++){
        const p=cell(x,y);
        if(f.visible[p]&&d2(p,rig.cell)<=RANGE**2)options.push(p);
      }
    options.sort((a,b)=>d2(a,at)-d2(b,at)||a-b);
    return options.some(cell=>send({kind:'build',type,cell}));
  }
  const here=(x,y)=>flank(cell(x,y),i,2);
  const target=s.stops.slice().sort((a,b)=>
    Number(a.owner===i)-Number(b.owner===i)||d2(a.cell,hq.cell)-d2(b.cell,hq.cell))[0].cell;
  // Keep recovery money available and approach a lost producer before
  // attempting its replacement. The Rig must stand outside its footprint.
  const mineSite=here(3,5);
  const restore=!find('drill')&&s.seams.find(v=>v.cell===mineSite).left?'drill':!find('mill')?'mill':null;
  if(!rig)make(hq,'engineer');
  if(!restore&&units('hauler').length<2)make(hq,'hauler');
  const busyPower=bases.reduce((n,b)=>n+DATA[b.kind].power,0);
  if(restore) {
    const at=restore==='drill'?mineSite:here(5,13);
    if(rig&&!build(restore,at,restore==='drill'?0:3)) {
      const near=rim(at).filter(c=>open(s,c)).sort((a,b)=>d2(a,rig.cell)-d2(b,rig.cell))[0];
      if(near!==undefined&&rig.destination!==near)send({kind:'move',ids:[rig.id],cell:near});
    }
  }
  else if(busyPower<0||(!busyPower&&s.tick>450))build('turbine',rig?.cell??hq.cell);
  else if(s.mission==='forge'&&s.tick>200&&count('mill')<2)build('mill',here(8,13));
  else if(!shop)build('garage',here(8,8));
  else if(s.mission==='outpost'&&rig&&s.tick>policy.wait) {
    if(d2(rig.cell,target)>12)send({kind:'move',cell:target,ids:[rig.id]});
    else if(!find('depot'))build('depot',target);
    else if(!find('fort'))build('fort',target);
  } else if(s.style==='builder'&&!find('fort')&&s.tick>750)build('fort',here(8,11));
  const needDepot=s.mission==='outpost'&&!find('depot');
  const troops=mine.filter(u=>!['hauler','engineer'].includes(u.kind));
  const next=policy.unit[(troops.length+s.stage)%policy.unit.length];
  if(!restore&&(!needDepot||f.steel>=150||troops.length<4)) {
    if(!make(shop,next)&&f.steel>=65)make(hq,s.style==='raider'?'scout':'crew');
    if(f.steel>145)make(hq,'crew');
  }
  const dry=troops.filter(u=>DATA[u.kind].ammo&&!u.ammo);
  if(dry.length)send({kind:'move',cell:landing(s,hq.cell),ids:dry.map(u=>u.id)});
  const ready=troops.filter(u=>!dry.includes(u));
  if(!ready.length)return;
  const threat=s.units.find(u=>u.side!==i&&visibleTo(s,i,u)&&d2(u.cell,hq.cell)<58);
  let at;
  if(threat)at=threat.cell;
  else if(s.tick<policy.wait)return;
  else if(['rail','outpost'].includes(s.mission)) {
    at=target;
    // Stay at a held station instead of vacating the whole line.
    if(s.stops.some(p=>p.owner===i)&&s.mission==='rail')at=s.stops.find(p=>p.owner===i).cell;
  } else {
    if(ready.length<policy.minimum&&s.tick<960)return;
    at=landing(s,flank(HOME,1-i,2));
    if(s.style==='raider') {
      const convoy=s.units.find(u=>u.kind==='hauler'&&u.side!==i&&visibleTo(s,i,u));
      if(convoy)at=convoy.cell;
    }
  }
  send({kind:'attack',cell:at,ids:ready.map(u=>u.id)});
}
