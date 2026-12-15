// SPDX-License-Identifier: Apache-2.0
import {MAPS,WIDTH,HEIGHT,col,row,pad} from './maps.js';
import {TILE,DATA,costTime} from './rules.js';
import {visibleTo} from './spatial.js';
import {drawUnit,drawBuilding,drawFeature,COLORS} from './art.js';

const x=i=>col(i)*32+16, y=i=>row(i)*32+16;
const biomes={
  violet:['#312751','#48396f','#685299','#9b77bd','#eca3fe'],
  ember:['#482639','#663541','#954f53','#bc7560','#ffb768'],
  moss:['#143342','#23504e','#346c69','#49998d','#a1f697'],
  ice:['#23305f','#304d7d','#4069a9','#6691cb','#93ecfe'],
  salt:['#44324e','#614565','#92687a','#bb8880','#ffd291'],
};
export function position(e) {
  if (e.queue) return [x(e.cell)+16,y(e.cell)+16];
  if (e.next===null) return [x(e.cell),y(e.cell)];
  return [x(e.cell)+(x(e.next)-x(e.cell))*e.progress/TILE,
    y(e.cell)+(y(e.next)-y(e.cell))*e.progress/TILE];
}
export function atPoint(s,p) {
  let unit=null,best=17**2;
  for (const u of s.units) {
    if (!visibleTo(s,0,u)) continue;
    const [px,py]=position(u);
    const d=(p.x-px)**2+(p.y-py)**2;
    if (d<best) {unit=u;best=d;}
  }
  return unit ?? s.buildings.find(b=>visibleTo(s,0,b) && pad(b.cell).includes(p.cell));
}
function rect(c,color,left,top,w,h) {
  c.fillStyle=color;
  c.fillRect(Math.round(left),Math.round(top),w,h);
}
function line(c,a,b,color,width=1) {
  c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
}
function ring(c,px,py,r,color,fraction=1) {
  c.strokeStyle=color;c.lineWidth=2;c.beginPath();
  c.arc(px,py,r,-Math.PI/2,-Math.PI/2+fraction*2*Math.PI);
  c.stroke();
}
function bar(c,px,py,w,f,color) {
  rect(c,'#07131f',px-w/2-1,py-1,w+2,5);
  rect(c,color,px-w/2,py,Math.max(1,Math.round(f*w)),3);
}
function corners(c,i,size,color) {
  for (const a of [0,size]) for(const b of [0,size]) {
    const px=x(i)-16+a,py=y(i)-16+b;
    rect(c,color,px,py,a?-9:9,b?-3:3);
    rect(c,color,px,py,a?-3:3,b?-9:9);
  }
}
function geology(c,map,stage) {
  let seed=1234+stage*19;
  function roll(n) {seed=seed*16807%2147483647;return seed%n;}
  const colors=biomes[map.biome];
  const bands=(a,b)=>Math.sin(a/13+stage)+Math.cos(b/18)+Math.cos((a-b)/9)+Math.sin((b+a)/22);
  for(let i=0;i<256;i++) for(let j=0;j<160;j++) {
    const z=bands(i,j)+roll(9)/50;
    const index=z<-1.85?0:z<0.55?1:z<2.65?2:3;
    rect(c,colors[index],4*i,4*j,4,4);
    if(Math.abs(z+1.87)<0.07 || Math.abs(z-2.65)<0.05) rect(c,colors[3],4*i,4*j,4,2);
  }
  for (let i=0;i<2600;i++){
    const px=roll(512)*2,py=roll(320)*2;
    rect(c,roll(2)?'#19133255':'#fbe8ff24',px,py,2+roll(3)*2,2);
    if (i<210) {
      rect(c,colors[0],px-4,py+2,12,2);
      for(let j=0;j<3;j++) {
        const h=2+roll(4)*2;
        rect(c,colors[3],px+(j-1)*4,py+2-h,2,h);
        rect(c,colors[4],px+(j-1)*4,py-h,2,2);
      }
    }
  }
  for(let i=0;i<WIDTH;i++) rect(c,'#10122f33',32*i,0,1,640);
  for(let j=0;j<HEIGHT;j++) rect(c,'#10122f33',0,32*j,1024,1);
  for(const i of map.walls) drawFeature(c,'crag',x(i),y(i),i,map.biome);
  for(const i of map.ore) {
    ring(c,x(i),y(i),16,'#ffe49877');
    drawFeature(c,'crystal',x(i),y(i),i,map.biome);
  }
}
export function renderer(canvas,reduced) {
  const c=canvas.getContext('2d',{alpha:false}),bed=document.createElement('canvas');
  bed.width=1024;bed.height=640;
  c.imageSmoothingEnabled=false;
  let cached=-1;
  return function paint(s,v) {
    const map=MAPS[s.stage],f=s.sides[0], t=reduced?0:s.tick;
    if (cached!==s.stage) {
      geology(bed.getContext('2d'),map,s.stage);
      cached=s.stage;
    }
    c.drawImage(bed,0,0);
    for(const vein of s.ore) {
      if(f.visible[vein.cell] && vein.left===0) rect(c,biomes[map.biome][0],x(vein.cell)-16,y(vein.cell)-16,32,32);
    }
    // Geography and founding coordinates are public. Fog hides live activity.
    for(let i=0;i<f.visible.length;i++) {
      if(f.visible[i]) continue;
      rect(c,f.explored[i]?'#080e2a68':'#050c24ae',x(i)-16,y(i)-16,32,32);
      if(!f.explored[i] && (row(i)+col(i))%2===0) rect(c,'#a2c5fa33',x(i),y(i),2,2);
    }
    for(const p of s.beacons) {
      const tint=p.owner<0?'#ffedba':COLORS[p.owner];
      ring(c,x(p.cell),y(p.cell),22+Math.sin(t/6)*2,tint+'80');
      drawFeature(c,'beacon',x(p.cell),y(p.cell),0,map.biome);
      ring(c,x(p.cell),y(p.cell),17,tint);
      if(p.charge) ring(c,x(p.cell),y(p.cell),20,COLORS[p.candidate],p.charge/45);
      if (p.contested) ring(c,x(p.cell),y(p.cell),24,'#ff725f');
    }
    for (const [side,faction] of s.sides.entries()) {
      const at=map.starts[side];
      if (side && faction.alive && !f.visible[at]) {
        corners(c,at,64,COLORS[side]);
        c.textAlign='center';c.font='bold 12px monospace';c.fillStyle=COLORS[side];
        c.fillText('HQ '+side,x(at)+16,y(at)+20);
      }
    }
    const chosen=new Set(s.selected);
    if (chosen.size<=8) {
      c.setLineDash([4,5]);
      for(const u of s.units) if(chosen.has(u.id) && u.order!=='guard') {
        let start=position(u);
        for(const i of [u.next,...u.path]) {
          if(i===null) continue;
          const end=[x(i),y(i)];
          line(c,start,end,'#dcfff4a0',2);
          start=end;
        }
        if (u.path.length) ring(c,...start,5,COLORS[0]);
      }
      c.setLineDash([]);
    }
    for (const b of s.buildings) {
      if (!visibleTo(s,0,b)) continue;
      const [px,py]=position(b);
      if (chosen.has(b.id)) {
        corners(c,b.cell,64,COLORS[0]);
        if(DATA[b.kind].range) ring(c,x(b.cell),y(b.cell),DATA[b.kind].range*32,'#7bffff70');
      }
      if(b.build) c.globalAlpha=.58;
      drawBuilding(c,b.kind,px,py,b.side,t,b.build || b.queue.length);
      c.globalAlpha=1;
      bar(c,px,py-28,44,b.hp/b.max,COLORS[b.side]);
      if (b.build || (b.queue.length && !b.side)) {
        const job=b.queue[0], progress=b.build ? 1-b.build/costTime(s.sides[b.side],b.kind) : 1-job.left/job.total;
        bar(c,px,py+26,42,progress,'#ffcd5b');
      }
    }
    for (const u of s.units) {
      if (!visibleTo(s,0,u)) continue;
      const [px,py]=position(u);
      if (chosen.has(u.id)) ring(c,px,py,16,'#6dffce');
      const angle=u.facing===1?0:u.facing===-1?Math.PI:Math.sign(u.facing)*Math.PI/2;
      drawUnit(c,u.kind,px,py,u.side,angle,t,u.cargo>0);
      if (chosen.has(u.id)||u.hp<u.max||u.side) bar(c,px,py-15,20,u.hp/u.max,COLORS[u.side]);
    }
    for(const p of s.shots) {
      if (!f.visible[p.at] && !f.visible[p.from]) continue;
      const a=[x(p.from),y(p.from)],b=[x(p.at),y(p.at)];
      const point=k=>a.map((val,i)=>val+(b[i]-val)*k);
      const start=point((4-p.life)/4),end=point((5-p.life)/4);
      line(c,start,end,p.power<0?'#68ff93':COLORS[p.side],4);
      line(c,start,end,'#fff',1);
    }
    if(!reduced) for(const effect of s.effects) {
      if(!f.visible[effect.at]) continue;
      c.globalAlpha=effect.life/6;
      ring(c,x(effect.at),y(effect.at),(7-effect.life)*(effect.kind==='down'?5:2),
        effect.kind==='repair'?'#94ff95':effect.kind==='down'?'#ffa75f':'#ffe9b2');
    }
    c.globalAlpha=1;
    if(s.phase!=='playing') return;
    if(v.cursor>=0) {
      if (v.build) {
        const color=v.allowed?COLORS[0]:'#ff7559';
        rect(c,color+'55',x(v.cursor)-16,y(v.cursor)-16,64,64);
        drawBuilding(c,v.build,x(v.cursor)+16,y(v.cursor)+16,0,0,false);
        corners(c,v.cursor,64,color);
      } else corners(c,v.cursor,32,v.command?'#ffdb79':'#fff');
    }
    if(v.box) {
      const {a,b}=v.box;
      c.strokeStyle=COLORS[0];c.lineWidth=2;
      c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
      rect(c,'#38f7db30',a.x,a.y,b.x-a.x,b.y-a.y);
    }
  };
}
