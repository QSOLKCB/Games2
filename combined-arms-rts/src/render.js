// SPDX-License-Identifier: Apache-2.0
import {MAPS,WIDTH,HEIGHT,col,row,cell,pad,valid,HOME,flank} from './maps.js';
import {TILE,RATE,DATA,TRAIN,SEAM,CAPACITY,RANGE,STORE} from './rules.js';
import {visibleTo} from './spatial.js';
import {COLORS,drawTerrain,drawUnit,drawBuilding} from './art.js';

const ink='#182733', cream='#fff1cb', sun='#ffcf52', mint='#7effdc';
const x=i=>col(i)*32+16, y=i=>row(i)*32+16;

// Hit testing and drawing share one position, including on slow ground.
export function position(e) {
  const a=e.cell, b=e.next;
  if(e.queue) return [x(a)+16,y(a)+16];
  if(b===null) return [x(a),y(a)];
  const p=e.progress/TILE;
  return [x(a)+(x(b)-x(a))*p,y(a)+(y(b)-y(a))*p];
}
export function atPoint(s,p) {
  let best=17**2;
  const picks=[];
  for(const u of s.units) {
    if(!visibleTo(s,0,u)) continue;
    const [px,py]=position(u);
    const distance=(px-p.x)**2+(py-p.y)**2;
    if(distance<best){best=distance;picks.length=0;}
    if(distance===best)picks.unshift(u);
  }
  // Last drawn is topmost. Repeated picks on coincident friendlies reach
  // every unit, including trucks sharing a loading bay.
  if(picks.length){
    // An alternate click issues a command, so a friendly sprite cannot
    // hide a visible rival at the same distance from the pointer.
    if(p.alternate)return picks.find(u=>u.side)??picks[0];
    const friendly=picks.filter(u=>!u.side);
    if(!friendly.length)return picks[0];
    const selected=s.selected.length===1?friendly.findIndex(u=>u.id===s.selected[0]):-1;
    return friendly[(selected+1)%friendly.length];
  }
  return s.buildings.find(b=>pad(b.cell).includes(p.cell) && visibleTo(s,0,b));
}
function rect(c,color,left,top,w,h) {
  c.fillStyle=color;
  c.fillRect(Math.round(left),Math.round(top),w,h);
}
function arc(c,px,py,r,color,width=2,fraction=1) {
  c.strokeStyle=color;
  c.lineWidth=width;
  c.beginPath();
  c.arc(px,py,r,-Math.PI/2,Math.PI*(2*fraction-.5));
  c.stroke();
}
function brackets(c,px,py,r,color) {
  const len=r>20?12:8;
  for(const a of [-1,1]) for(const b of [-1,1]) {
    const l=px+a*r,t=py+b*r;
    rect(c,ink,l,t,-a*(len+1),-b*4);
    rect(c,ink,l,t,-a*4,-b*(len+1));
    rect(c,color,l-a,t-b,-a*len,-b*2);
    rect(c,color,l-a,t-b,-a*2,-b*len);
  }
}
function bar(c,px,py,w,f,color) {
  rect(c,ink,px-w/2-1,py-1,w+2,5);
  rect(c,'#455562',px-w/2,py,w,3);
  if(f>0) rect(c,color,px-w/2,py,Math.max(1,Math.round(f*w)),3);
}

function landscape(c,map,stage) {
  let seed=741+stage*31;
  const roll=n=>{seed=seed*16807%2147483647;return seed%n;};
  const rails=new Set();
  const road=i=>map.tiles[i]==='road'||map.tiles[i]==='bridge';
  // The survey can leave gaps at a Works plot or seam. Run the track
  // through the connected part of the road with the actual stop on it.
  for(const stop of map.stops) for(const step of [-1,1]) {
    for(let i=stop;road(i)&&row(i)===row(stop);i+=step) rails.add(i);
  }
  map.tiles.forEach((type,i)=>{
    const px=x(i),py=y(i);
    drawTerrain(c,px,py,type,roll(256),map.biome);
    if(type==='grass' && !roll(5)) {
      const a=px-6+roll(13),b=py-6+roll(13);
      const flowers=roll(4)===0;
      for(let j=0;j<6;j++) {
        const l=a+roll(17)-8,h=b+roll(15)-7;
        rect(c,'#16281d30',l,h,3+roll(4),2);
        rect(c,'#20332e42',l,h-2,2,2);
        if(flowers && j%2===0) rect(c,j===2?sun:cream,l,h-3,2,2);
      }
    }
    if(type==='water') {
      // Cut a stepped earth bank along the river, leaving the bridge spans open.
      for(const [neighbor,angle] of [[i-1,0],[i+1,Math.PI],[i-WIDTH,Math.PI/2],[i+WIDTH,-Math.PI/2]]) {
        const n=map.tiles[neighbor];
        if(!n||n==='water'||n==='bridge') continue;
        c.save();c.translate(px,py);c.rotate(angle);
        for(let k=-16;k<16;k+=4) {
          const w=2+roll(3);
          rect(c,'#25352f',-16,k,w,4);
          rect(c,'#937548',-16,k,w-1,4);
          rect(c,'#14244545',w-16,k,3,4);
          if(!roll(3)) rect(c,'#b4f4e7',w-13,k,1,4);
        }
        c.restore();
      }
    }
    if(!road(i)) return;
    if(rails.has(i)) {
      // Only the roads serving the marked stations carry track.
      for(let j=-14;j<=14;j+=8) rect(c,'#744f3990',px+j,py-10,4,20);
      for(const j of [-7,5]) {
        rect(c,'#413d37',px-16,py+j,32,3);
        rect(c,'#d6cfad',px-16,py+j,32,1);
      }
      for(const end of [-1,1]) if(!rails.has(i+end)) {
        rect(c,ink,px+end*13-3,py-12,6,24);
        for(let j=-10;j<10;j+=7) rect(c,sun,px+end*13-2,py+j,4,4);
      }
    } else {
      const vertical=col(i)===7||col(i)===WIDTH-8;
      if(vertical&&(road(i-1)||road(i+1))) return;
      c.save();c.translate(px,py);
      if(vertical) c.rotate(Math.PI/2);
      for(const j of [-12,4]) rect(c,'#fff1cbb0',j,-1,8,2);
      for(const j of [-10,8]) rect(c,'#69432a26',-16,j,32,3);
      for(const j of [-15,14]) rect(c,'#753b2755',-16,j,32,1);
      c.restore();
    }
  });
}

// Blend a row at a time. No unit, building, stock or effect is cached in the map.
function fog(c,{visible,explored}) {
  const shade=i=>visible[i]?0:explored[i]?1:2;
  for(let j=0;j<HEIGHT;j++) {
    for(let first=0,last;first<WIDTH;first=last) {
      const value=shade(cell(first,j));
      last=first+1;
      while(last<WIDTH && shade(cell(last,j))===value) last++;
      if(value) rect(c,value===1?'#1724443e':'#15234075',first*32,j*32,(last-first)*32,32);
    }
  }
}
function seam(c,site,seen,drilling) {
  const px=x(site.cell)+16,py=y(site.cell)+16;
  const empty=seen && !site.left;
  for(const [dx,dy,h] of [[-8,-10,10],[6,-13,12],[15,3,9],[-17,6,8],[-3,6,15],[6,13,9]]) {
    const a=px+dx,b=py+dy;
    rect(c,'#533c33',a-7,b-3,14,10);
    rect(c,'#674533',a-5,b-6,10,14);
    if(empty) continue;
    rect(c,'#b55527',a-6,b+4-h,12,h);
    rect(c,'#ff9833',a-6,b+4-h,5,h-1);
    rect(c,sun,a-4,b+2-h,9,4);
    rect(c,cream,a-3,b+2-h,4,2);
  }
  if(!empty) brackets(c,px,py,31,drilling?mint:sun);
  if(seen && site.left>0 && site.left<SEAM) bar(c,px,py+23,32,site.left/SEAM,sun);
}
function station(c,stop) {
  const px=x(stop.cell),py=y(stop.cell);
  const tint=stop.owner===-1?sun:COLORS[stop.owner];
  const rim=stop.contested?'#ff7255':cream;
  arc(c,px,py,19,ink,6);
  arc(c,px,py,19,rim,3);
  if(stop.charge) {
    arc(c,px,py,23,ink,6);
    arc(c,px,py,23,tint,4,stop.charge/TRAIN);
  }
  rect(c,ink,px-12,py-6,24,12);
  rect(c,tint,px-10,py-5,20,8);
  for(let j=-7;j<=5;j+=6) rect(c,ink,px+j,py-3,3,4);
  rect(c,ink,px-10,py-50,4,44);
  rect(c,cream,px-9,py-50,2,42);
}
// Raised above the formation so occupation and departure progress are
// legible even if the whole platform is filled with vehicles.
function pennant(c,stop,t) {
  const px=x(stop.cell),py=y(stop.cell)-30;
  const tint=stop.owner===-1?sun:COLORS[stop.owner];
  rect(c,ink,px-10,py-37,4,20);
  rect(c,cream,px-9,py-37,2,18);
  for(let i=0;i<2;i++) {
    const left=px-6+i*11,top=py-37+i*Math.round(2*Math.cos(t*3));
    rect(c,ink,left,top,13,16);
    rect(c,tint,left,top+2,11,12);
    rect(c,stop.owner<0?ink:cream,left,top+5,11,3);
  }
  if(stop.contested) {
    rect(c,'#e0432e',px-3,py-35,6,12);
    rect(c,cream,px-1,py-34,2,6);
    rect(c,cream,px-1,py-27,2,2);
  }
  if(stop.charge) bar(c,px+3,py-18,26,stop.charge/TRAIN,sun);
}
function headquarters(c,side) {
  const at=flank(HOME,side,2),px=x(at)+16,py=y(at)+16;
  brackets(c,px,py,30,COLORS[side]);
  rect(c,ink,px-19,py-12,38,24);
  rect(c,COLORS[side],px-17,py-10,34,20);
  c.fillStyle=cream;c.textAlign='center';c.font='bold 16px monospace';
  c.fillText('HQ',px,py+6);
}

function salvage(c,at) {
  const px=x(at),py=y(at);
  rect(c,ink,px-10,py-4,20,12);
  for(const dx of [-8,-1,5]) {
    rect(c,'#965433',px+dx,py-5,4,11);
    rect(c,sun,px+dx,py-5,4,3);
  }
  rect(c,ink,px-4,py-11,9,8);
  rect(c,mint,px-3,py-8,7,2);
  rect(c,mint,px-1,py-10,3,6);
}
function range(c,at,r,color) {
  c.setLineDash([8,5]);
  arc(c,x(at),y(at),32*r,ink+'88',4);
  arc(c,x(at),y(at),32*r,color,2);
  c.setLineDash([]);
}
function paths(c,s,chosen,t) {
  c.save();
  c.beginPath();
  for(const u of s.units) {
    if(!chosen.has(u.id)) continue;
    c.moveTo(...position(u));
    if(u.next!==null) c.lineTo(x(u.next),y(u.next));
    for(const at of u.path) c.lineTo(x(at),y(at));
  }
  c.lineWidth=5;c.strokeStyle=ink+'75';c.stroke();
  c.setLineDash([6,8]);c.lineDashOffset=-(t*14)%14;
  c.lineWidth=2;c.strokeStyle=cream;c.stroke();
  c.restore();
  for(const u of s.units) if(chosen.has(u.id)) {
    const at=u.path.at(-1)??u.next;
    if(at!==null) brackets(c,x(at),y(at),9,sun);
  }
}
function plume(c,px,py,t) {
  for(let k=0;k<4;k++) {
    const a=(t*.55+k*.25)%1;
    const left=px+Math.round(16*a*a),top=py-28*a;
    const r=2+Math.round(a*5);
    c.globalAlpha=(1-a)*.62;
    rect(c,'#c9d2cc',left-r,top-r+2,2*r,2*r-2);
    rect(c,cream,left-r+2,top-r,2*r-2,r+1);
  }
  c.globalAlpha=1;
}
function building(c,b,selected,t) {
  const [px,py]=position(b);
  if(b.kind==='mill' && !b.build && b.powered && t) {
    plume(c,px-17,py-27,t);
    plume(c,px-1,py-23,t+.4);
  }
  drawBuilding(c,b.kind,px,py,b.side,b.powered?t:0,b.build);
  if(selected) brackets(c,px,py,32,mint);
  if(selected||b.hp<b.max) bar(c,px,py-29,42,b.hp/b.max,b.hp<b.max/3?sun:COLORS[b.side]);
  if(b.build || (!b.side && b.queue.length)) {
    const job=b.queue[0], progress=b.build?1-b.build/DATA[b.kind].time:1-job.left/job.total;
    bar(c,px,py+27,46,progress,sun);
    for(let j=1;j<b.queue.length;j++) rect(c,cream,px-22+6*j,py+23,4,2);
  } else if(b.kind==='drill' && !b.side) {
    bar(c,px,py+27,40,b.ore/STORE,sun);
  }
  if(!b.powered && !b.build) {
    // Blackout badge. A white slash indicates manual load shedding.
    rect(c,ink,px+10,py-22,18,20);
    for(let j=0;j<2;j++) for(let i=0;i<4;i++)
      rect(c,sun,px+19+j*2-i*2,py-20+8*j+2*i,6,2);
    if(b.off) for(let j=0;j<8;j++) rect(c,cream,px+10+j*2,py-5-j*2,3,3);
  }
}
function unit(c,u,selected,t) {
  const [px,py]=position(u);
  const supply=DATA[u.kind].ammo;
  if(selected) rect(c,'#9cfff53b',px-15,py-15,30,30);
  drawUnit(c,u.kind,px,py,u.side,u.facing,t,u.cargo>0);
  if(selected) brackets(c,px,py,16,mint);
  if(selected||u.hp<u.max) bar(c,px,py-15,18,u.hp/u.max,u.hp<u.max/3?sun:COLORS[u.side]);
  if(!u.side) {
    if(supply && (selected||u.ammo<=supply/3)) {
      bar(c,px,py+12,18,u.ammo/supply,u.ammo<=supply/3?sun:cream);
      if(!u.ammo) rect(c,'#ff674c',px-9,py+13,18,1);
    }
    if(u.cargo) bar(c,px,py+12,18,u.cargo/CAPACITY,sun);
  }
}
function train(c,px,py,p,side) {
  c.save();
  c.translate(px,py);
  if(!side) c.scale(-1,1);
  c.translate(Math.round(112*p)-16,0);
  for(const j of [-24,0]) {
    rect(c,ink,j-11,-7,23,16);
    rect(c,COLORS[side],j-10,-6,20,11);
    rect(c,cream,j-10,-3,20,3);
    for(const k of [-9,5]) rect(c,ink,j+k,6,5,5);
  }
  rect(c,ink,-11,-16,13,10);
  rect(c,'#8df0fb',-9,-14,8,6);
  rect(c,ink,5,-13,5,8);
  rect(c,sun,10,-4,4,6);
  c.restore();
}
function effects(c,s,seen,reduced) {
  for(const shot of s.shots) {
    const travel=(7-shot.life)/6;
    const a=x(shot.from),b=y(shot.from);
    const dx=x(shot.at)-a,dy=y(shot.at)-b;
    const px=a+dx*travel,py=b+dy*travel;
    if(!seen[cell(Math.floor(px/32),Math.floor(py/32))]) continue;
    if(!reduced) {
      c.beginPath();c.moveTo(px-dx/6,py-dy/6);c.lineTo(px,py);
      c.strokeStyle=COLORS[shot.side];c.lineWidth=4;c.stroke();
      c.strokeStyle=cream;c.lineWidth=2;c.stroke();
    }
    rect(c,ink,px-3,py-3,7,7);
    rect(c,sun,px-2,py-2,5,5);
    rect(c,cream,px-2,py-2,3,3);
  }
  for(const event of s.effects) {
    if(!seen[event.at] && event.kind!=='train') continue;
    const px=x(event.at),py=y(event.at),p=reduced?.5:1-event.life/12;
    c.globalAlpha=Math.min(1,event.life/6);
    if(event.kind==='train') {
      train(c,px,py,p,event.side);
    } else if(event.kind==='hit'||event.kind==='down') {
      const r=(event.kind==='hit'?12:26)*p+4;
      for(let j=0;j<8;j++) {
        const a=j*Math.PI/4,ax=px+r*Math.cos(a),ay=py+r*Math.sin(a);
        rect(c,j%2?sun:'#ff7833',ax-2,ay-2,5,5);
        rect(c,cream,ax-2,ay-2,3,3);
      }
    } else {
      const color=event.kind==='repair'?mint:sun;
      const top=py-12-p*18;
      rect(c,ink,px-7,top-7,14,14);
      rect(c,color,px-5,top-2,10,4);
      rect(c,color,px-2,top-5,4,10);
    }
  }
  c.globalAlpha=1;
}
function cursor(c,v) {
  if(valid(v.cursor)) {
    const px=x(v.cursor),py=y(v.cursor);
    if(v.build) {
      const color=v.allowed?mint:'#ff6952';
      c.globalAlpha=.65;
      drawBuilding(c,v.build,px+16,py+16,0,0,false);
      c.globalAlpha=1;
      rect(c,color+'50',px-16,py-16,64,64);
      brackets(c,px+16,py+16,32,color);
      if(!v.allowed) for(let k=0;k<17;k++) {
        rect(c,ink,px-12+k*3,py-12+k*3,9,9);
        rect(c,color,px-11+k*3,py-11+k*3,6,6);
      }
    } else brackets(c,px,py,15,v.command?sun:cream);
  }
  if(v.box) {
    const {a,b}=v.box;
    rect(c,mint+'38',a.x,a.y,b.x-a.x,b.y-a.y);
    c.strokeStyle=cream;c.lineWidth=2;
    c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
  }
}

export function renderer(board,reducedMotion) {
  const c=board.getContext('2d',{alpha:false}),ground=document.createElement('canvas');
  ground.width=WIDTH*32;ground.height=HEIGHT*32;
  c.imageSmoothingEnabled=false;
  let cached;
  return function paint(s,v) {
    const map=MAPS[s.stage],f=s.sides[0],t=reducedMotion?0:s.tick/RATE;
    if(cached!==map) {
      landscape(ground.getContext('2d'),map,s.stage);
      cached=map;
    }
    c.drawImage(ground,0,0);
    // Public survey marks are independent of hidden activity at these sites.
    for(const site of s.seams) seam(c,site,pad(site.cell).some(i=>f.visible[i]),v.build==='drill');
    fog(c,f);
    const chosen=new Set(s.selected);
    for(const b of s.buildings) {
      if(b.kind==='works'&&!visibleTo(s,0,b)) headquarters(c,b.side);
      if(chosen.has(b.id) && b.powered && !b.build) {
        if(b.kind==='works'||b.kind==='depot') range(c,b.cell,5,mint);
        if(DATA[b.kind].range) range(c,b.cell,DATA[b.kind].range,sun);
      }
    }
    for(const u of s.units) {
      if(u.side) continue;
      if(v.build && u.kind==='engineer') range(c,u.cell,RANGE,cream);
      else if(chosen.has(u.id)) {
        if(u.kind==='engineer'||u.kind==='tender') {
          range(c,u.cell,4,mint);
          range(c,u.cell,2,sun);
        } else if(chosen.size===1 && DATA[u.kind].range) range(c,u.cell,DATA[u.kind].range,sun);
      }
    }
    if(chosen.size) paths(c,s,chosen,t);
    for(const w of s.wrecks) if(f.visible[w.cell]) salvage(c,w.cell);
    if(v.build==='depot' && valid(v.cursor)) range(c,v.cursor,5,mint);
    for(const stop of s.stops) station(c,stop);
    for(const b of s.buildings) if(visibleTo(s,0,b)) building(c,b,chosen.has(b.id),t);
    for(const u of s.units) if(visibleTo(s,0,u)) unit(c,u,chosen.has(u.id),t);
    effects(c,s,f.visible,reducedMotion);
    for(const stop of s.stops) pennant(c,stop,t);
    if(s.phase==='playing') cursor(c,v);
  };
}
