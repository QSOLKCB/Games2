// SPDX-License-Identifier: Apache-2.0
import {MAPS,SIZE,d2} from './maps.js';
import {DATA} from './rules.js';
import {visibleTo,landing} from './spatial.js';

const tempo={cadet:73,line:48,ace:35};
const miners={cadet:2,line:3,ace:4};
const muster={cadet:420,line:320,ace:235};

// Colony founding sites, previously charted terrain and beacon broadcasts
// are public. Tactical reactions require a live sighting. This controller
// can only change the world through the same validated orders as the HUD.
export function think(s,side,dispatch) {
  const interval=tempo[s.level];
  if ((s.tick+side*7)%interval) return;
  const send=cmd=>dispatch(s,side,cmd);
  const map=MAPS[s.stage], f=s.sides[side];
  const buildings=s.buildings.filter(b=>b.side===side);
  const mine=s.units.filter(u=>u.side===side);
  const forces=mine.filter(u=>u.kind!=='harvester');
  const get=kind=>buildings.find(b=>b.kind===kind);
  const home=get('nexus'), factory=get('foundry'), lab=get('archive');
  function build(type) {
    if (f.bank<DATA[type].cost) return false;
    const sites=[];
    for (let i=0;i<SIZE;i++) {
      const d=d2(i,home.cell);
      if (d>=9 && d<=32 && f.visible[i]) sites.push(i);
    }
    sites.sort((a,b)=>d2(a,map.beacons[0])-d2(b,map.beacons[0]) || a-b);
    return sites.some(cell=>send({kind:'build',type,cell}));
  }
  function train(producer,type) {
    return producer && !producer.build && !producer.queue.length &&
      send({kind:'train',producer:producer.id,type});
  }
  const workers=mine.length-forces.length;
  const targetMiners=miners[s.level]+Number(s.mission==='freight');
  if (workers<targetMiners) train(home,'harvester');
  const needsLab=s.mission==='science' || s.tick>550;
  if (!factory) build('foundry');
  else if (!lab && needsLab) build('archive');
  else if (!get('spire') && s.tick>750 && !f.research) build('spire');
  if (lab && f.tier<2) train(lab,f.tier?'phase':'lens');
  // Save enough for a research job before committing to more military work.
  const saving=(needsLab && !lab) || (lab && !f.research && f.tier<2);
  if (!saving || forces.length<3) {
    const mix=forces.length%5;
    const next=mix===3?'mender':mix===4 && f.tier?'kite':'crawler';
    train(factory,next);
    if (workers>=targetMiners && (s.level!=='cadet'||s.tick%3===0)) train(home,'ranger');
  }
  if (!forces.length) return;
  const enemies=s.units.filter(u=>u.side!==side && visibleTo(s,side,u) && d2(home.cell,u.cell)<60);
  let target;
  if (enemies.length) target=landing(s,enemies[0].cell);
  else if (s.tick<muster[s.level]) return;
  else {
    const free=s.beacons.filter(b=>b.owner!==side);
    const links=s.beacons.length-free.length;
    if (free.length && ['link','science'].includes(s.mission) && links<Math.ceil(s.beacons.length/2)) {
      free.sort((a,b)=>d2(home.cell,a.cell)-d2(home.cell,b.cell));
      target=free[0].cell;
    } else {
      const rivals=map.starts.filter((_,i)=>i!==side && s.sides[i]?.alive);
      rivals.sort((a,b)=>d2(home.cell,a)-d2(home.cell,b));
      if (!rivals.length) return;
      target=landing(s,rivals[0]);
    }
  }
  if (target>=0) send({kind:'attack',cell:target,ids:forces.map(u=>u.id)});
}
