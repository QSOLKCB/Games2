// SPDX-License-Identifier: Apache-2.0
import {camera, target, lockOn, HZ, gates, JUMP} from './game.js';
import {drawShip} from './fleet.js';
import {circle, path, glow, scenery} from './scenery.js';
import {MISSIONS, SCENES, track} from './missions.js';

const aqua='#73faff', gold='#ffcf65', ice='#f0fcff', red='#ff664c';
const tau=2*Math.PI;
function type(c,str,x,y,color=ice,size=15,align='center') {
  c.fillStyle=color;
  c.textAlign=align;
  c.font='bold '+size+'px monospace';
  c.fillText(str,x,y);
}

function bracket(c,x,y,r,color) {
  for (const i of [-1,1]) for (const j of [-1,1]) {
    path(c,color,[x+i*r*.57,y+j*r,x+i*r,y+j*r,x+i*r,y+j*r*.57],2);
  }
}

function reticle(c,x,y,locked) {
  const color=locked ? gold : aqua;
  for (const w of [5,2]) {
    const k=w===2 ? color : '#05142b9c';
    circle(c,x,y,19,k,w);
    for (let i=0;i<4;i++) {
      const a=Math.cos(i*tau/4), b=Math.sin(i*tau/4);
      path(c,k,[x+a*13,y+b*13,x+a*31,y+b*31],w);
    }
  }
  circle(c,x,y,3,ice);
}

function cockpit(c,s) {
  for (const side of [-1,1]) {
    c.save();
    if (side===1) { c.translate(960,0); c.scale(-1,1); }
    c.translate(0,Math.min(8,-s.turn*side*.1));
    path(c,'#162439',[0,242,26,391,158,501,262,518,316,550,0,550]);
    path(c,'#060e1c',[0,322,15,395,149,510,267,540,0,560]);
    path(c,'#4d5f75',[0,245,26,391,158,501,150,505,19,394]);
    path(c,'#95bad0',[26,391,158,501,262,518],2);
    path(c,'#364861',[0,427,15,427,123,521,158,530,133,550,0,550]);
    path(c,'#101828',[0,442,9,442,108,531,99,550,0,550]);
    path(c,'#202d43',[6,464,78,532,6,532]);
    for (let i=0;i<5;i++) {
      const x=i*10;
      path(c,i===0 ? '#FFAE40' : '#3db9c2',[10+x,483+x,10+x,497+x],5);
    }
    path(c,aqua,[38,409,85,449],2);
    path(c,'#e88a43',[181,510,206,514],3);
    c.restore();
  }
  path(c,'#08132aee',[305,540,336,510,404,510,420,501,540,501,556,510,624,510,655,540]);
  path(c,'#81a8c8',[305,540,336,510,404,510,420,501,540,501,556,510,624,510,655,540],2);
  type(c,s.vent ? 'COOLING' : s.guard ? 'BARRIER' : 'LANCE  '+['','I','II','III','IV'][s.rank],480,527,s.vent ? red : aqua,16);
  for (const k of [-1,1]) for (let i=0;i<6;i++) {
    const x=480+k*(81+i*10);
    path(c,s.energy>i*166 ? gold : '#50403c',[x,519,x+k*5,530],6);
  }
}

function ship(c,s,e,locked) {
  const {kind,x,y,r}=e;
  if (x+r<0||y+r<0||x-r>960||y-r>540) return;
  const pod=kind==='pod', boss=kind==='boss';
  if (pod) {
    const a=r+6;
    glow(c,x,y,a*2.4,'#ffb534ae');
    path(c,'#56300e',[x-a,y,x,y-a,x+a,y,x,y+a]);
    path(c,gold,[x-a,y,x,y-a,x+a,y,x,y+a,x-a,y],3);
    path(c,ice,[x-6,y,x+6,y],4);
    path(c,ice,[x,y-6,x,y+6],4);
    type(c,'POD',x,y+a+17,gold,14);
    return;
  }
  const rolling=kind==='fighter' ? .36 : kind==='turret' ? 0 : .07;
  drawShip(c,kind,x,y,r,s.tick,rolling*Math.sin(e.age*.076+e.id),e.flash>0,e.part,s.stage);
  const alert=e.fire-e.age<18;
  if (boss) {
    const p=target(e);
    if (!e.lock) {
      glow(c,p.x,p.y,55,'#ffaf248f');
      circle(c,p.x,p.y,24,'#591037aa');
      circle(c,p.x,p.y,22,gold,3);
      circle(c,p.x,p.y,11,ice,2);
      bracket(c,p.x,p.y,33,gold);
    } else circle(c,x,y,r*.86,'#9bdeff52',5);
  } else {
    const box=Math.max(18,r+5);
    bracket(c,x,y,box,e===locked ? gold : alert ? '#ff593f' : '#fe927599');
    if (e.hp<e.max || kind==='capital') {
      c.fillStyle='#372338';
      c.fillRect(x-21,y-box-9,42,4);
      c.fillStyle=red;
      c.fillRect(x-21,y-box-9,42*e.hp/e.max,4);
    }
    if (alert) type(c,'!',x,y-box-12,gold,20);
  }
}

function fork(c,s) {
  c.fillStyle='#09112ad9';
  c.fillRect(256,60,448,58);
  type(c,'FIRE AT A GATE   /   '+(s.fork/HZ).toFixed(1)+'s',480,85,ice,20);
  type(c,'Default flight path · left',480,106,aqua,15);
  for (const [i,g] of gates.entries()) {
    const {x,y}=g, color=i ? gold : aqua;
    circle(c,x,y,86,'#080f25cf');
    glow(c,x,y,90,color+'4b');
    circle(c,x,y,85,color,4);
    circle(c,x,y,74,color,1);
    for (let n=0;n<30;n++) {
      const a=n*tau/30+s.tick*.025;
      const u=Math.cos(a),v=Math.sin(a);
      path(c,color,[x+u*90,y+v*90,x+u*96,y+v*96],6);
    }
    const m=MISSIONS[s.stage];
    type(c,i ? 'OVERDRIVE' : 'REPAIR',x,y-5,color,22);
    type(c,i ? '+1 LANCE' : '+32 SHIELD',x,y+19,ice,16);
    c.fillStyle='#09132cde';
    c.fillRect(x-133,y+112,266,36);
    type(c,(i ? 'Elite · ' : '')+SCENES[(i ? m.starboard : m.port).scene],x,y+136,color,17);
  }
}

function effects(c,s,reduced) {
  for (const p of s.effects) {
    const q=(s.tick-p.start)/p.life, {x,y,size}=p;
    c.globalAlpha=1-q;
    if (p.type==='beam') {
      for (const i of [-1,1]) {
        const ray=[480+i*371,480,x,y];
        path(c,size===4 ? '#ffb34aaf' : '#43eeff9c',ray,4+size);
        path(c,ice,ray,2);
      }
      glow(c,x,y,23,'#abffffcb');
    } else if (p.type==='hit' || p.type==='burst') {
      const r=size===1 ? 14 : size;
      glow(c,x,y,r*(.8+q),'#ff7921d8');
      circle(c,x,y,r*(.16+q*.47),'#fff9c3');
      circle(c,x,y,r*(.5+q),gold,2);
      if (!reduced) for (let n=0;n<15;n++) {
        const a=n*2.4+size, d=r*(n%4+2)*q*.69;
        const u=Math.cos(a)*d,v=Math.sin(a)*d;
        path(c,n%2 ? gold : ice,[x+u,y+v,x+.68*u,y+.68*v],3);
      }
    } else if (p.type==='parry') circle(c,x,y,55+q*60,aqua,4);
    else type(c,p.type==='upgrade' ? 'LANCE +1' : 'RESCUED',x,y-32*q,gold,18);
    c.globalAlpha=1;
  }
  for (const b of s.incoming) {
    const f=1-b.left/b.flight, r=4+f*f*18;
    const x=b.x+(480-b.x)*f, y=b.y+(379-b.y)*f;
    path(c,'#ff513b',[x,y,x+(b.x-480)*.12,y+(b.y-379)*.12],r*.85);
    glow(c,x,y,2.7*r,'#ff4422ff');
    circle(c,x,y,r*.68,'#ff6730');
    circle(c,x,y,r*.42,'#fff3b5');
  }
  if (s.guard) {
    const g=c.createRadialGradient(480,300,110,480,300,486);
    g.addColorStop(0,'#3affee03'); g.addColorStop(1,'#3affee96');
    c.fillStyle=g; c.fillRect(0,0,960,540);
    circle(c,480,383,126,aqua,2);
  } else if (s.incoming.length) {
    type(c,s.wait ? 'INCOMING' : 'BARRIER  [X]',480,435,gold,17);
  }
  if (s.damage) {
    const a=reduced ? 12 : s.damage*3;
    c.strokeStyle='#ff4f39bb';
    c.lineWidth=a;
    c.strokeRect(0,0,960,540);
  }
}

function banner(c,s) {
  const boss=s.ships.find(e=>e.kind==='boss');
  if (boss) {
    c.fillStyle='#090e21d9'; c.fillRect(272,12,416,49);
    type(c,MISSIONS[s.stage].boss.toUpperCase()+'   /   CORE 0'+(boss.part+1)+'   /   '+Math.ceil(s.finale/HZ)+'s',480,36,ice,18);
    c.fillStyle='#512438'; c.fillRect(288,45,384,6);
    c.fillStyle=red; c.fillRect(288,45,384*boss.hp/boss.max,6);
    if (boss.lock) type(c,'RECONFIGURING',480,92,gold,17);
  } else if (s.elapsed<56 && !s.jump && !s.fork) {
    c.fillStyle='#08172cdb'; c.fillRect(315,27,330,41);
    type(c,'0'+(s.leg+1)+'   /   '+SCENES[track(s).scene].toUpperCase(),480,54,ice,18);
  }
}

export function createRenderer(canvas,reduced) {
  const c=canvas.getContext('2d',{alpha:false}), plate={};
  return s=>{
    const cam=camera(s);
    c.save();
    // Gates bank the view only between encounters. Keep the gunsight in
    // exact correspondence with the projected simulation during combat.
    const bank=s.jump&&!reduced ? Math.sin(Math.PI*s.jump/JUMP) : 0;
    c.save();
    if (bank) {
      c.translate(480,270);
      c.rotate((s.route||1)*bank*.19);
      c.scale(1+bank*.37,1+bank*.37);
      c.translate(-480,-270);
    }
    scenery(c,s,cam,plate,reduced);
    c.restore();
    if (s.phase==='ready') {
      const m=MISSIONS[s.stage];
      drawShip(c,'fighter',540,202,42,31,-.3,false,0,s.stage);
      drawShip(c,'fighter',859,350,54,77,.39,false,0,s.stage);
      drawShip(c,m.boss ? 'boss' : 'capital',695,275,130,45,-.19,false,0,s.stage);
      cockpit(c,s);
    } else {
      const locked=lockOn(s);
      for (const e of [...s.ships].sort((a,b)=>b.z-a.z)) ship(c,s,e,locked);
      effects(c,s,reduced);
      if (s.fork) fork(c,s);
      if (s.jump) {
        const a=Math.sin(Math.PI*s.jump/JUMP);
        c.globalAlpha=a;
        c.fillStyle=reduced ? '#071634' : '#90eeff45';
        c.fillRect(0,0,960,540);
        c.fillStyle='#09162feb';
        const h=65*a;
        c.fillRect(0,0,960,h); c.fillRect(0,540-h,960,h);
        c.fillRect(257,237,446,65);
        type(c,s.leg===2 ? 'LANE CLEAR' : s.leg===1 ? 'FINAL APPROACH' :
          s.route===1 ? 'OVERDRIVE ENGAGED' : 'SHIELDS RESTORED',480,279,ice,24);
        c.globalAlpha=1;
      }
      cockpit(c,s);
      banner(c,s);
      if (!s.jump) reticle(c,s.aim.x,s.aim.y,locked);
    }
    c.restore();
  };
}
