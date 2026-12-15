// SPDX-License-Identifier: Apache-2.0
import {drawWorld,drawBase,drawMech} from './art.js';
import {BASES} from './rules.js';
import {dist,cells} from './maps.js';
import {point} from './input.js';
import {mapOf,canPlace,online,control,activeBells,tide,ringing,protectedKeep} from './game.js';

const ink='#251d37',gold='#ffce52',colors=['#55ffe0','#ff745e','#ffe789'];
export function position(u) {
  const a=point(u.cell);
  if(!u.travel||!u.path.length)return a;
  const b=point(u.path[0]), f=u.travel/u.pace;
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
}
export function pick(s,p) {
  const hits=[];
  let best=30**2;
  for(const u of s.units){
    if(u.side)continue;
    const q=position(u), d=(p.x-q.x)**2+(p.y-q.y)**2;
    if(d<best){best=d;hits.length=0;}
    if(d===best)hits.unshift(u.id);
  }
  const ids=s.teams[0].ids;
  if(!hits.length)return;
  if(p.add)return hits.find(id=>!ids.includes(id))??hits[0];
  return hits[ids.length===1?(hits.indexOf(ids[0])+1)%hits.length:0];
}

export function renderer(canvas,reduced) {
  const c=canvas.getContext('2d',{alpha:false});
  const world=document.createElement('canvas');
  world.width=canvas.width;world.height=canvas.height;
  let stage=-1,options=null;
  const line=(a,b,color,width=2)=>{
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  };
  function circle(x,y,r,color,w=2){
    c.strokeStyle=color;c.lineWidth=w;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
  }
  function bar(x,y,amount,color) {
    c.fillStyle=ink;c.fillRect(x-21,y,42,6);
    c.fillStyle=color;c.fillRect(x-20,y+1,40*amount,4);
  }
  function label(x,y,text,color) {
    c.font='bold 14px system-ui';c.textAlign='center';c.lineWidth=4;
    c.strokeStyle=ink;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  function entity(s,e,time,v) {
    const {x,y}=position(e),mobile=!!e.frame,team=colors[e.side];
    const selected=mobile?s.teams[0].ids.includes(e.id):e.id===v.factory;
    if(selected){
      c.fillStyle='#88ffcd69';c.fillRect(x-26,y-24,52,48);
      c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(x-27,y-24,54,48);
    }
    if(e.shield||e.kind==='keep'&&protectedKeep(s,e.side))circle(x,y,29,'#9fdcff',2.5);
    c.save();c.translate(x,y);
    if(mobile)drawMech(c,{...e,moving:!reduced&&!!e.travel},time);
    else drawBase(c,e,time);
    c.restore();
    const offset=e.kind==='keep'?34:30;
    if(!mobile&&!online(e)){
      if(e.building)bar(x,y+22,1-e.building/BASES[e.kind].work,gold);
      if(!e.linked)label(x,y,'OFFLINE','#ffd095');
    }
    if(!mobile&&e.queue.length){
      const [q]=e.queue;
      bar(x,y+22,1-q.left/q.work,gold);label(x+18,y+15,e.queue.length,gold);
    }
    if(e.hp<e.max||selected)bar(x,y-offset,e.hp/e.max,team);
    if(e.heat||e.lock)bar(x,y+20,e.heat/100,e.lock?'#fc4e46':'#ffa551');
    if(e.lock)label(x,y+4,'HOT','#ffab82');
    else if(mobile){
      const wing=s.teams[0].wings.findIndex(ids=>ids.includes(e.id));
      if(wing>=0)label(x-19,y+12,String(wing+1),gold);
    }
  }
  return function paint(s,v) {
    const map=mapOf(s),time=reduced?0:s.tick/10;
    if(stage!==s.stage){
      drawWorld(world.getContext('2d'),map);
      stage=s.stage;
    }
    c.drawImage(world,0,0);
    c.lineCap='round';c.lineJoin='round';
    if(map.tide){
      const x=tide(s)*60-60, warning=ringing(s)<=25;
      c.fillStyle=warning?'#ff64432e':'#ff995519';c.fillRect(x,19,180,572);
      c.strokeStyle=warning?'#ffb363':'#ffbd8199';c.lineWidth=2;
      c.setLineDash([5,7]);c.strokeRect(x,19,180,572);c.setLineDash([]);
      label(x+90,613,warning?'HEAT TIDE':'TIDE',warning?'#ffbc88':'#ffe9c1');
    }
    c.setLineDash([4,7]);
    for(const a of s.bases)for(const b of s.bases)
      if(a.side===b.side&&b.id>a.id&&a.linked&&b.linked&&dist(a.cell,b.cell)<=16)
        line(point(a.cell),point(b.cell),a.side?'#ff7a6690':'#74ffe4b0');
    c.setLineDash([]);
    for(const i of activeBells(s)){
      const {x,y}=point(i),color=colors[control(s,i)]??gold;
      c.fillStyle=color+'20';c.fillRect(x-88,y-76,176,152);
      c.setLineDash([12,7]);c.strokeStyle=color;c.lineWidth=3;c.strokeRect(x-88,y-76,176,152);c.setLineDash([]);
      circle(x,y,22+2*Math.sin(time*4),gold,3);
      label(x,y-36,'◆ '+(map.pads.indexOf(i)+1),color);
    }
    for(const u of s.units){
      if(!s.teams[0].ids.includes(u.id)||!u.path.length)continue;
      let p=position(u);
      c.setLineDash([3,7]);
      for(const i of u.path){const b=point(i);line(p,b,ink,4);line(p,b,'#a8ffdc',2);p=b;}
      c.setLineDash([]);circle(p.x,p.y,6,'#b5ffde');
    }
    for(const b of s.bases)entity(s,b,time,v);
    for(const u of s.units)entity(s,u,time,v);
    for(const f of s.fx){
      const a=point(f.from),b=point(f.to),color=f.kind==='mend'?'#83ff96':f.kind==='beam'?'#fff29f':colors[f.side];
      if(f.from!==f.to){
        line(a,b,ink,5);line(a,b,color,3);
      }
      circle(b.x,b.y,reduced?9:(7-f.left)*4,color,3);
    }
    if(v.build){
      if(options?.s!==s||options.tick!==s.tick||options.kind!==v.build||options.version!==s.version||options.glass!==s.teams[0].glass)
        options={s,tick:s.tick,version:s.version,glass:s.teams[0].glass,kind:v.build,spots:cells.filter(i=>canPlace(s,0,v.build,i))};
      for(const i of options.spots){
        const p=point(i);c.fillStyle='#80ffcd67';c.fillRect(p.x-25,p.y-21,50,42);
        c.strokeStyle='#86ffdf';c.lineWidth=2;c.strokeRect(p.x-25,p.y-21,50,42);
      }
    }
    if(v.box){
      const {a,b}=v.box;
      c.fillStyle='#adffcc44';c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);
      c.lineWidth=2;c.strokeStyle=gold;c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
    }else if(s.phase==='playing'){
      const p=point(v.cursor);
      c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(p.x-29,p.y-25,58,50);
      c.strokeStyle='#fffae5';c.lineWidth=2;c.strokeRect(p.x-29,p.y-25,58,50);
    }
  };
}
