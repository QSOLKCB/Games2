// SPDX-License-Identifier: Apache-2.0
import {at,hearth,dist} from './maps.js';
import {BLUEPRINTS,VENT_COST} from './rules.js';
import {activeBells,keep,online,mapOf,owned,protectedKeep} from './game.js';

// The coral choir sees the same open board. Every purchase, assignment
// and march must pass the same checks as a jade order.
const recipes={
  weaver:[2,0,3,1,4,0],lancer:[0,0,4,1,2,3],warden:[1,5,2,4,0,1]
};
export function think(s,send) {
  const hard=s.skirmish?7:s.stage;
  if(s.tick%(32-hard*2)!==1)return;
  const t=s.teams[1],home=keep(s,1),pieces=owned(s,1);
  const sites=s.bases.filter(b=>b.side===1);
  const has=kind=>sites.some(b=>b.kind===kind);
  const put=(type,x,y)=>send({kind:'build',type,cell:at(x,y)});
  if(!has('tap'))put('tap',15,2)||put('tap',15,8);
  else if(hard>=3 && sites.filter(b=>b.kind==='tap').length===1 && t.glass>91)
    put('tap',15,8)||put('tap',15,2);
  else if(!has('bay')&&t.glass>=100&&hard>=2)
    put('bay',14,3)||put('bay',14,7);
  else if(s.style==='warden'&&!has('prism')&&t.glass>=120)put('prism',13,5);
  else if(hard>=5&&!has('aegis')&&t.glass>=124)put('aegis',13,4)||put('aegis',13,6);
  const b=sites.find(x=>x.kind==='bay'&&online(x))??home;
  const recipe=recipes[s.style],index=(t.kills+s.beat+pieces.length)%recipe.length;
  if(b&&!b.queue.length&&s.tick>=(5-hard)*19){
    const design=BLUEPRINTS[!pieces.length?0:recipe[index]];
    if(!send({kind:'train',id:b.id,design})&&pieces.length<2)
      send({kind:'train',id:b.id,design:BLUEPRINTS[0]});
  }
  if(!pieces.length||s.tick<Math.max(18,98-hard*12))return;
  if(!t.vent&&hard>=4&&t.glass>=VENT_COST&&pieces.some(u=>u.lock))
    send({kind:'vent',ids:pieces.map(u=>u.id)});
  const objectives=activeBells(s);
  const siege=mapOf(s).mode==='breach'&&!protectedKeep(s,0);
  const threatened=owned(s,0).some(u=>dist(u.cell,home.cell)<=6);
  const teams=new Map();
  for(const [j,u] of pieces.entries()){
    let goal=objectives[s.beat%objectives.length];
    if(siege)goal=hearth(0);
    else if(threatened&&s.style==='warden'&&j<2)goal=home.cell;
    else if(objectives.length>1&&s.style!=='lancer'&&pieces.length>=4)
      goal=objectives[Math.floor(j/2)%objectives.length];
    if(!teams.has(goal))teams.set(goal,[]);
    teams.get(goal).push(u);
  }
  for(const [cell,team] of teams){
    if(team.some(u=>dist(cell,u.dest)<=2)&&team.every(u=>dist(cell,u.dest)<=4))continue;
    send({kind:'march',cell,ids:team.map(u=>u.id)});
  }
}
