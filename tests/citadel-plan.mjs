// SPDX-License-Identifier: Apache-2.0
import {createGame,step,order,owned,online,keep,mapOf,activeBells,protectedKeep,canPlace} from '../mech-rts/src/game.js';
import {hearth,at,dist} from '../mech-rts/src/maps.js';
import {BLUEPRINTS,price} from '../mech-rts/src/rules.js';
export const PERIOD=30;
// On Coral Crown approach the southern gate with two marksmen and
// a heavy frame in rotation instead of contesting the northern crossing.
export function plan(s) {
  const south=s.stage===7,recipe=south?[4,2,2]:[2,2,2,2,3];
  const events=[];
  const send=a=>{
    if(!order(s,0,a))return false;
    events.push(a);return true;
  };
  const t=s.teams[0],units=owned(s,0),bases=s.bases.filter(b=>b.side===0);
  const place=(type,cell)=>canPlace(s,0,type,cell)&&send({kind:'build',type,cell});
  for(const c of [at(3,2),at(3,8)])place('tap',c);
  const bay=bases.find(b=>b.kind==='bay');
  if(!bay)place('bay',at(5,south?7:3));
  const b=online(bay)?bay:keep(s,0);
  if(!b.queue.length){
    const design=BLUEPRINTS[recipe[Math.floor(t.spent/60)%recipe.length]];
    if(t.glass>=price(design))send({kind:'train',id:b.id,design});
  }
  const ids=units.map(u=>u.id);
  if(!ids.length)return events;
  if(!t.vent&&units.filter(u=>u.heat>=86||u.lock).length)
    send({kind:'vent',ids});
  const bells=activeBells(s);
  const m=mapOf(s);
  const siege=m.mode==='breach'&&!protectedKeep(s,1);
  const primary=bells[south?1:0];
  const cell=siege?hearth(1):primary;
  if(units.some(u=>dist(u.dest,cell)>4)||!units.some(u=>dist(u.dest,cell)<=2))send({kind:'march',cell,ids});
  return events;
}
export function play(stage,settings,choose=plan) {
  const s=createGame(stage,settings),orders=[];
  while(s.phase==='playing'&&s.tick<s.limit){
    for(const a of choose(s))orders.push({tick:s.tick,a});
    for(let j=0;j<PERIOD&&s.phase==='playing';j++)step(s);
  }
  return {s,orders};
}
