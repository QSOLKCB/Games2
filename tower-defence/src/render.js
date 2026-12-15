// SPDX-License-Identifier: Apache-2.0
import {drawTower, drawEnemy, drawTerrain, drawCore} from './art.js';
import {MAPS, WIDTH, HEIGHT} from './maps.js';
import {TOWERS, TILE, cx, cy, range, blackout} from './game.js';

const SIZE = 64, scale = SIZE/TILE;
const x = i => cx(i)*scale, y = i => cy(i)*scale;
const palettes = {
  lagoon:['#95d66b','#a0dc71','#6cbb59','#c1ec81','#0e879e','#21b9b7','#fee29c','#d69c63'],
  alpine:['#c9edf0','#d7f3f0','#9cd9e4','#fff','#276a9c','#5cb5d0','#b4c8e6','#7a9abc'],
  glade: ['#74c77a','#7cce77','#53a76a','#c0e584','#156e76','#38b3a3','#f6da94','#b88858'],
  mesa:  ['#eda668','#f0b175','#db8858','#fec886','#1c758b','#39aba9','#ffe09d','#b46545'],
  dusk:  ['#6698a4','#70a6aa','#4f798e','#89c5b2','#344c80','#45789c','#e0ae9b','#975e79'],
};
const terrain = {T:'tree','#':'boulder','+':'relay',A:'spawn',W:'airspawn'};
function line(c,x1,y1,x2,y2,color,width) {
  c.strokeStyle=color;
  c.lineWidth=width;
  c.beginPath();
  c.moveTo(x1,y1);
  c.lineTo(x2,y2);
  c.stroke();
}
function ring(c,x,y,r,color,width,fill) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  if (fill) {c.fillStyle=fill; c.fill();}
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke();
}

function landscape(c,map,route) {
  const [grass,light,shade,tip,sea,shore,sand,clay] = palettes[map.biome];
  let seed = 613;
  function roll(n) {
    seed = seed * 16807 % 2147483647;
    return (seed % n)*2;
  }
  function rect(color,left,top,w,h) {
    c.fillStyle=color;
    c.fillRect(left,top,w,h);
  }
  const ocean = i => map.tiles[i] === '~';
  rect(sea,0,0,1024,640);
  for (let i=0;i<map.tiles.length;i++) {
    const l=x(i)-32, t=y(i)-32;
    if (ocean(i)) {
      for (let b=0;b<12;b++) {
        const px=l+roll(25), py=t+roll(30);
        rect(shore,px,py,6+roll(5),2);
        if (!(b%4)) rect('#acf5e0',px+4,py-2,6,2);
      }
      continue;
    }
    rect((i+Math.floor(i/WIDTH))%2 ? grass : light,l,t,64,64);
    rect('#17394d15',l,t,64,2);
    rect('#17394d15',l,t,2,64);
    for (let b=0;b<12;b++) {
      const px=l+4+roll(25), py=t+6+roll(27);
      rect(b%2 ? shade : tip,px,py,4,2);
      if (b%6===0) {
        rect(shade,px+2,py-4,2,6);
        rect(shade,px+6,py-2,2,2);
        if (!roll(4)) rect('#fffaab',px,py-6,4,4);
      }
    }
    for (let side=0;side<4;side++) {
      const n=i+[-WIDTH,1,WIDTH,-1][side];
      if (!ocean(n) || (side%2 && y(n)!==y(i))) continue;
      c.save();
      c.translate(x(i),y(i));
      c.rotate(side*Math.PI/2);
      for (let a=-32;a<32;a+=8) {
        const r=roll(4);
        rect(shore,a,-44-r,8,14+r);
        rect('#ceffe6',a,-37-r,8,5+r);
        rect('#825947',a,-34-r,8,6+r);
        rect(clay,a,-32-r,8,6+r);
        rect(sand,a,-30-r,8,4+r);
        rect(tip,a,-28-r,8,4+r);
      }
      c.restore();
    }
  }

  // Cut one continuous trail, including the common part after each merge.
  const trail = new Set();
  for (let i of map.starts) {
    while (i !== map.goal) { trail.add(i); i=route.next[i]; }
  }
  c.lineCap='round';
  for (const [color,width] of [[shade,46],[clay,40],[sand,34]]) {
    for (const a of trail) {
      const b=route.next[a];
      line(c,x(a),y(a),x(b),y(b),color,width);
    }
  }
  for (const a of trail) {
    const b=route.next[a];
    c.save();
    c.translate((x(a)+x(b))/2,(y(a)+y(b))/2);
    c.rotate(Math.atan2(y(b)-y(a),x(b)-x(a)));
    for (const dy of [-1,1]) {
      line(c,-4,dy*6,2,0,clay,4);
      rect(clay,roll(29)-29,dy*11,5,2);
    }
    c.restore();
  }
  c.setLineDash([4,12]);
  line(c,x(map.air),y(map.air),x(map.goal),y(map.goal),'#33476894',5);
  line(c,x(map.air),y(map.air),x(map.goal),y(map.goal),'#fffcde',2);
  c.setLineDash([]);
  for (let i=0;i<map.tiles.length;i++) {
    const kind=terrain[map.tiles[i]];
    if (kind) drawTerrain(c,kind,x(i),y(i),i,map.biome);
  }
}

export function renderBoard(canvas,reduced) {
  const c=canvas.getContext('2d',{alpha:false});
  c.imageSmoothingEnabled=false;
  const bed=document.createElement('canvas');
  bed.width=WIDTH*SIZE;
  bed.height=HEIGHT*SIZE;
  let last;
  return function paint(s, cursor, kind, allowed, selected) {
    const map=MAPS[s.stage], tick=reduced ? 0 : s.tick;
    if (s.route!==last) {
      landscape(bed.getContext('2d'),map,s.route);
      last=s.route;
    }
    c.drawImage(bed,0,0);
    if (blackout(s) && !s.planning) {
      c.fillStyle='#28185958';
      c.fillRect(0,0,1024,640);
    }
    const focus=selected ?? s.towers.find(t=>t.cell===cursor);
    const cell=focus?.cell ?? cursor;
    if (s.phase==='playing' && cell>=0) {
      const color=focus || allowed ? '#fffbd2' : '#fc5d50';
      if (focus || allowed) {
        c.setLineDash([7,6]);
        if ((focus?.kind ?? kind) === "mortar") ring(c,x(cell),y(cell),SIZE*1.5,"#ff8450",3,"#a6424322");
        ring(c,x(cell),y(cell),SIZE*range(s,focus??{kind,level:1}),color,2,'#03568024');
        c.setLineDash([]);
      }
      c.strokeStyle='#163953';
      c.lineWidth=8;
      c.strokeRect(x(cell)-29,y(cell)-29,58,58);
      c.strokeStyle=color;
      c.lineWidth=4;
      c.strokeRect(x(cell)-29,y(cell)-29,58,58);
      if (!focus && allowed) {
        c.globalAlpha=0.57;
        drawTower(c,kind,x(cell),y(cell),1,-Math.PI/2,0,0);
        c.globalAlpha=1;
      }
    }
    drawCore(c,x(map.goal),y(map.goal),tick,s.hp);
    for (const t of s.towers) {
      const px=x(t.cell), py=y(t.cell);
      if (map.tiles[t.cell]==='+') ring(c,px,py,28,'#fff38a',4);
      const kick=reduced ? 0 : Math.max(0,1-(s.tick-t.fired)/7);
      drawTower(c,t.kind,px,py,t.level,t.angle,kick,tick);
      if (t.jammed) ring(c,px,py,24,'#ee5b9c',3);
    }
    for (const e of s.enemies) {
      const px=Math.round(e.x*scale),py=Math.round(e.y*scale);
      if (e.chill) ring(c,px,py,18,'#91ffff',3,'#9cefff70');
      drawEnemy(c,e.kind,px,py,e.angle,tick,e.hit>0 && !reduced);
      if (e.hp<e.max || e.kind==='boss') {
        const w=e.kind==='boss'?52:28;
        c.fillStyle='#361e31';
        c.fillRect(px-w/2-2,py-27,w+4,7);
        c.fillStyle='#ff765d';
        c.fillRect(px-w/2,py-25,w*e.hp/e.max,3);
      }
    }
    for (const a of s.shots) {
      const p=1-a.life/a.duration;
      const px=(a.x+(a.tx-a.x)*p)*scale;
      const py=(a.y+(a.ty-a.y)*p)*scale-(a.kind==='mortar'?55*Math.sin(p*Math.PI):0);
      ring(c,px,py,a.kind==='mortar'?7:4,'#192e4c',2,TOWERS[a.kind].color);
    }
    for (const f of s.effects) {
      const color=TOWERS[f.kind]?.color ?? (f.kind==='heal'?'#9effa0':f.kind==='leak'?'#ff6756':'#fffee4');
      const px=f.x*scale,py=f.y*scale;
      c.globalAlpha=f.life/9;
      if (f.x!==f.tx || f.y!==f.ty) {
        line(c,px,py,f.tx*scale,f.ty*scale,color,7);
        line(c,px,py,f.tx*scale,f.ty*scale,'white',2);
      } else {
        const wide=['mortar','flak','frost','heal'].includes(f.kind);
        ring(c,px,py,(11-f.life)*(wide?6:2),color,4,color+'38');
      }
    }
    c.globalAlpha=1;
  };
}
