// SPDX-License-Identifier: Apache-2.0
import {order,army,home,canBuild} from '../combined-arms-rts/src/game.js';
import {landing} from '../combined-arms-rts/src/spatial.js';
import {cell,HOME,mirror,col,row,d2} from '../combined-arms-rts/src/maps.js';

export const PERIOD=60;
export function plan(s,tactic=s.stage===4?{go:720,spend:175}:s.stage===9?{spend:33}:{}) {
  const cmds=[], f=s.sides[0], force=army(s,0);
  const send=c=>{
    if(!order(s,0,c))return false;
    cmds.push(c);return true;
  };
  const buildings=s.buildings.filter(b=>!b.side), own=s.units.filter(u=>!u.side);
  const get=k=>buildings.find(b=>b.kind===k);
  const count=k=>own.filter(u=>u.kind===k).length;
  const rig=own.find(u=>u.kind==='engineer'), hq=home(s,0);
  const train=(b,type)=>b&&!b.queue.length&&send({kind:'train',producer:b.id,type});
  function build(type,at) {
    return canBuild(s,0,type,at)&&send({kind:'build',type,cell:at});
  }
  const stop=s.stops[tactic.stop??0].cell;
  const forge=s.mission==='forge', siege=s.mission==='siege', post=s.mission==='outpost';
  const garage=get('garage');
  if(forge&&rig&&buildings.filter(b=>b.kind==='drill').length===1) {
    const seam=s.seams[2].cell, near=cell(8,5);
    if(rig.destination!==near)send({kind:'move',ids:[rig.id],cell:near});
    build('drill',seam);
  }
  if(!garage&&!forge)build('garage',cell(8,8));
  if(forge&&buildings.filter(b=>b.kind==='mill').length<2)build('mill',cell(0,10));
  if(forge&&rig&&buildings.filter(b=>b.kind==='drill').length===2) {
    if(!get('fort'))build('fort',cell(8,9));
    if(!garage&&buildings.filter(b=>b.kind==='turbine').length===1&&f.steel>80)build('turbine',cell(5,6));
    if(!garage&&f.supply>12)build('garage',cell(11,6));
  }
  if(!rig)train(hq,'engineer');
  if(count('hauler')<(forge?3:2))train(hq,'hauler');
  if(post&&rig&&!get('depot')) {
    if(d2(rig.cell,stop)>9) {
      if(rig.destination!==stop)send({kind:'move',ids:[rig.id],cell:stop});
    } else {
      for(const [x,y] of [[-3,1],[-3,-2],[-2,2],[1,1],[2,-2],[0,-3],[0,3],[-4,-1]]) {
        if(build('depot',cell(col(stop)+x,row(stop)+y)))break;
      }
    }
  }
  if(post&&get('depot')&&!get('fort')&&f.steel>85) {
    for(const [x,y] of [[-2,-2],[1,1],[1,-2],[-3,1]])if(build('fort',cell(col(stop)+x,row(stop)+y)))break;
  }
  if((!forge||get('fort'))&&(!post||get('depot')||f.steel>=150)) {
    const unit=!count('tender')&&count('gun')>=1?'tender':
      count('gun')<2?'gun':count('armor')<2?'armor':force.length%2?'gun':'armor';
    train(garage,unit);
    if(f.steel>=(tactic.spend??95)||force.length<3)train(hq,'crew');
  }
  if(force.length&&s.tick%120===0) {
    const target=siege?landing(s,mirror(HOME,2)):forge?cell(8,11):stop;
    if(!siege||s.tick>=(tactic.go??480))
      send({kind:'attack',cell:target,ids:force.map(u=>u.id)});
  }
  return cmds;
}
