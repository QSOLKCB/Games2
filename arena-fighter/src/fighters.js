// SPDX-License-Identifier: Apache-2.0
// Original cut-metal athletes. Local origin at the feet, looking right. All
// articulation is presentation only. Portraits use the very same head drawings.
import {FIGHTERS, SCALE} from './league.js';
import {attack, chassis, windowAt} from './world.js';

const ink = '#17182a', steel = '#59617a', silver = '#a1b1bd', paper = '#fff4d3';
const paths = new Map();
function plate(c, d, fill, width=4, edge=ink) {
  if (!paths.has(d)) paths.set(d,new Path2D(d));
  const p=paths.get(d);
  if (fill) {c.fillStyle=fill;c.fill(p);}
  if (width) {c.lineWidth=width;c.strokeStyle=edge;c.stroke(p);}
}
function disc(c,x,y,r,fill,w=3,line=ink) {
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=fill;c.fill();
  if (w) {c.lineWidth=w;c.strokeStyle=line;c.stroke();}
}
function bar(c,x,y,u,v,width,color) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function joint(c,x,y,r) {
  disc(c,x,y,r,steel,4);
  disc(c,x,y,r*.6,ink,0);
  disc(c,x-1,y-1,r*.36,silver,0);
  bar(c,x-r*.2,y+2,x+r*.2,y-2,2,ink);
}
function visor(c,a,blink) {
  plate(c,'M-13 -9L39 -15 35 8 25 15 -4 12Z',ink,3);
  if (blink) {
    bar(c,6,0,22,6,4,paper); bar(c,6,6,22,0,4,paper);
  } else {
    plate(c,'M-7 -6L35 -10 32 -4 9 5 2 4Z',a,0);
    plate(c,'M2 -5L31 -9 10 -3Z',paper,0);
  }
}

function head(c,id,colors,blink) {
  const [base,light,dark]=colors;
  switch (id) {
    case 'rivet':
      plate(c,'M-25 -14L-47 -48 -16 -42 14 -21Z',dark);
      plate(c,'M-12 -25L-30 -57 0 -48 24 -27Z',base);
      plate(c,'M-32 8L-35 -18 -17 -36 18 -36 36 -24 42 -8 34 8 31 25 10 29 -14 21Z',base,5);
      plate(c,'M-30 -14L-20 2 4 9 31 14 29 22 9 26 -19 17Z',dark,0);
      plate(c,'M-24 -27L-14 -35 11 -35 26 -23 4 -22Z',light,0);
      plate(c,'M-11 -35L1 -35 19 -18 6 -16Z',paper,0);
      visor(c,light,blink);
      plate(c,'M-3 -15L45 -22 49 -15 12 -7Z',light,3);
      plate(c,'M7 11L32 7 30 21 14 22Z',paper,2);
      for (let i=0;i<3;i++) bar(c,14+i*6,14,15+i*6,18,2,ink);
      joint(c,-23,3,14);
      break;
    case 'trawl':
      plate(c,'M-27 -20L-33 -37 -22 -45 14 -46 16 -33Z',dark);
      plate(c,'M-37 25L-40 -4Q-39 -38 -4 -39Q34 -40 38 -6L38 22 23 31 -21 31Z',base,5);
      plate(c,'M-38 -3Q-21 -28 -2 -35Q-25 -35 -34 -17Z',light,0);
      plate(c,'M-38 2L33 -5 35 22 19 29 -27 24Z',dark,0);
      disc(c,14,-3,29,'#d79642',4);disc(c,14,-3,23,'#ffe288',1);disc(c,14,-3,20,ink,2);
      disc(c,18,-5,13,'#195067',0);
      bar(c,10,-10,20,-13,4,paper);
      bar(c,14,4,blink?21:26,blink?5:-2,6,light);
      for (let i=0;i<8;i++) disc(c,14+26*Math.cos(i*.7854),-3+26*Math.sin(i*.7854),1.6,ink,0);
      joint(c,-29,7,11);
      plate(c,'M-36 20L-15 25 28 25 33 33 -31 34Z','#ecaa52',3);
      break;
    case 'zip':
      plate(c,'M-9 -22L-47 -63 -44 -77 -22 -62 5 -32Z',dark);
      plate(c,'M-26 -17L-32 -78 -24 -85 -7 -62 1 -15Z',base);
      plate(c,'M-21 -37L-27 -73 -14 -55 -10 -31Z',light,0);
      plate(c,'M-30 13L-34 -10 -22 -31 11 -31 30 -17 39 6 24 25 1 29Z',base);
      plate(c,'M-19 -21L8 -28 27 -16 -15 -8Z',light,0);
      visor(c,'#fff881',blink);
      plate(c,'M-16 8L23 14 35 4 25 23 1 26Z',paper,2);
      disc(c,-22,4,16,dark);disc(c,-22,4,10,paper,2);
      plate(c,'M-16 -5L-26 3 -22 4 -27 11 -17 3 -21 2Z',dark,0);
      break;
    case 'rime':
      plate(c,'M-27 8L-56 -19 -32 -20 -52 -47 -14 -38 0 -58 17 -37 32 -38 36 -14 31 14 9 31 -18 20Z',base);
      plate(c,'M-40 -40L-21 -33 -7 -10 -28 -23ZM4 -48L13 -35 8 -16Z',light,0);
      plate(c,'M-35 -11L-11 -5 28 4 10 28 -19 17Z',dark,0);
      visor(c,light,blink);
      plate(c,'M-12 6L18 12 34 3 12 31Z',light);
      plate(c,'M-30 -8L33 -28 46 -19 11 -8Z',paper,3);
      break;
    case 'kiln':
      plate(c,'M-36 8L-42 -43 -26 -46 -17 -10 -14 -57 4 -57 9 -19Z',steel,5);
      bar(c,-41,-42,-27,-45,5,light);bar(c,-13,-56,3,-56,5,light);
      plate(c,'M-34 18L-31 -24 0 -35 30 -26 42 9 28 26 -3 29Z',base);
      plate(c,'M-28 -17L-10 -27 29 -22 0 -14Z',light,0);
      visor(c,light,blink);
      plate(c,'M-10 -15L8 -9 38 -19 35 3 27 24 1 20Z',ink,2);
      for (let i=0;i<5;i++) bar(c,2+i*6,-2,6+i*5,15,4,i%2?light:base);
      joint(c,-25,7,11);
      break;
    case 'briar':
      plate(c,'M-29 -10L-58 -31 -36 -34 -46 -55 -10 -38 1 -68 16 -34 37 -48 27 -9Z',base);
      plate(c,'M-29 -11L-38 -46 -11 -25 0 -9Z',dark,0);
      plate(c,'M-31 -11Q-19 -44 10 -31L34 -18 39 2 24 21 -5 29 -29 14Z',base);
      plate(c,'M-29 -10Q-3 1 39 -8L31 14 5 24 -19 19Z',dark,2);
      visor(c,light,blink);
      for(let i=0;i<5;i++) disc(c,-19+10*Math.cos(i*1.26),-22+10*Math.sin(i*1.26),7,'#ff7668',2);
      disc(c,-19,-22,6,'#ffe582',2);
      break;
    case 'prism':
      plate(c,'M-44 4L-28 -30 14 -43 41 -5 17 27 -24 25Z',base);
      plate(c,'M-31 -16L7 -37 -8 -2 -35 7ZM-3 3L16 23 -14 24Z',light,0);
      disc(c,13,-3,27,dark,5);disc(c,13,-3,21,ink,2);
      if (!blink) {
        disc(c,18,-5,14,light,0);disc(c,21,-4,8,dark,0);
        disc(c,14,-10,5,paper,0);
      } else bar(c,1,-1,27,0,5,light);
      for(let i=0;i<3;i++) bar(c,-26+i*4,5,-24+i*4,12,2,ink);
      break;
    case 'pylon':
      plate(c,'M-33 -8L-32 -26 -16 -39 17 -36 35 -18 40 11 22 28 -17 25 -34 13Z',base,5);
      visor(c,paper,blink);
      plate(c,'M-42 -17L25 -21 50 -16 48 -9 -41 -7Z',light);
      bar(c,-13,-31,-15,-17,7,ink);bar(c,1,-31,-1,-17,7,ink);
      plate(c,'M-20 7L14 13 38 6 31 31 -18 31Z',dark);
      for(let i=0;i<4;i++) bar(c,-9+10*i,17,-13+10*i,26,4,ink);
      joint(c,-31,4,13);
      break;
    case 'vane':
      plate(c,'M-12 21L-70 -17 -45 -19 -80 -41 -22 -35 7 -18Z',base);
      plate(c,'M-25 -16L-62 -35 -17 -28 -37 -47 3 -36 25 -17Z',light);
      plate(c,'M-30 -2L-1 -29 29 -26 41 -8 27 12 8 29 -12 16Z',base);
      visor(c,light,blink);
      plate(c,'M9 8L32 -1 50 11 25 11 14 24Z',paper);
      plate(c,'M-18 -20L31 -22 43 -16 4 -9Z',light,2);
      joint(c,-21,1,12);
      break;
    case 'regent':
      disc(c,-4,-13,43,ink,3,light);
      disc(c,-4,-13,38,light,2);
      plate(c,'M-30 -10L-40 -52 -16 -39 -4 -67 9 -41 33 -54 27 -12Z',light);
      plate(c,'M-33 -19L31 -24 39 -7 28 19 7 33 -20 21Z',base,5);
      visor(c,light,blink);
      plate(c,'M-5 -19L10 -29 21 -19 13 21 3 26Z',light,2);
      disc(c,9,-18,5,'#ff4961',2);
      plate(c,'M-30 -7L-15 -2 -4 25 -29 15Z',dark,2);
      break;
  }
}

export function palette(f, alternate=false) {
  const [base,light,dark]=chassis(f).colors;
  return alternate ? [paper,base,steel] : [base,light,dark];
}

export function portrait(canvas, index, flip=false, alternate=false) {
  const c=canvas.getContext('2d');
  const kit=FIGHTERS[index], colors=palette({id:index}, alternate);
  c.save();
  c.clearRect(0,0,canvas.width,canvas.height);
  c.translate(canvas.width/2,canvas.height*.66);
  c.scale((flip?-1:1)*canvas.width/108,canvas.height/108);
  c.lineJoin='round';c.lineCap='round';
  plate(c,'M-68 46L-25 12 14 18 58 48Z',colors[2],5);
  head(c,kit.id,colors,false);
  c.restore();
}

function piston(c,x,y,u,v,width,base,light) {
  bar(c,x,y,u,v,width+7,ink);
  bar(c,x,y,u,v,width,base);
  bar(c,x-3,y-3,u-3,v-3,width*.25,light);
}

function leg(c,colors,side,hipY,stride,lift,wide) {
  const [base,light,dark]=colors;
  const x=side*20, knee=side*32+15+stride*.35, y=hipY/2-6-lift;
  const sole=side*wide+stride;
  piston(c,x,hipY,knee,y,21,steel,silver);
  piston(c,knee,y,sole,-21-lift,25,dark,base);
  joint(c,knee,y,14);
  c.save();c.translate(sole,-lift);
  plate(c,'M-19 -32L10 -34 15 -19 35 -14 41 -3 36 1 -23 1Z',base);
  plate(c,'M-21 -8L39 -8 40 1 -23 1Z',ink,2);
  plate(c,'M-12 -29L9 -30 12 -21 -14 -19Z',light,0);
  bar(c,21,-15,17,-9,4,ink);
  c.restore();
}

function glove(c,kit,colors,x,y,angle,open) {
  const [base,light,dark]=colors;
  c.save();c.translate(x,y);c.rotate(angle);
  const k=kit.radius/128;
  c.scale(k,k);
  if (kit.id==='trawl' || open) {
    plate(c,'M-21 -20L8 -28 28 -20 32 -8 18 -12 4 -9 -1 4 18 13 33 8 22 25 1 25 -22 12Z',base);
    plate(c,'M-13 -18L7 -23 21 -18 6 -19 -9 -13Z',light,0);
    joint(c,-11,3,10);
  } else if (kit.id==='briar' || kit.id==='rime') {
    plate(c,'M-24 -16L-6 -33 1 -23 18 -31 16 -16 33 -15 25 -3 32 7 11 24 -22 17Z',base);
    plate(c,'M-19 -8L13 -21 5 -7 20 -7 7 6Z',light,0);
    plate(c,'M-19 -2L7 9 23 6 9 21 -19 14Z',dark,0);
  } else {
    plate(c,'M-25 -16L-8 -28 17 -26 28 -14 27 10 19 21 -8 24 -27 12Z',base,5);
    plate(c,'M-23 -3L-4 7 26 4 23 13 16 19 -8 21 -23 10Z',dark,0);
    plate(c,'M-17 -17L-5 -25 13 -23 20 -16 -7 -15Z',light,0);
    plate(c,'M-15 3L-5 -7 9 -5 13 6 4 14 -11 12Z',base,3);
    for(let j=0;j<3;j++) bar(c,17,-9+j*7,25,-10+j*7,2,ink);
    if (kit.id==='kiln'||kit.id==='pylon') {
      for(let j=0;j<3;j++) bar(c,-14+j*10,-19,-9+j*10,-13,4,ink);
    }
  }
  c.restore();
}

function arm(c,kit,colors,x,y,endX,endY,near,open) {
  const [base,light,dark]=colors;
  const length=Math.hypot(endX-x,endY-y);
  // Two links folded under the shoulder. The telescoping elbow has a second sleeve.
  const bend=Math.sqrt(Math.max(0,58*58-length*length/4));
  const ex=(x+endX)/2-(endY-y)*bend/Math.max(1,length)-8, ey=(y+endY)/2+bend;
  const angle=Math.atan2(endY-ey,endX-ex);
  piston(c,x,y,ex,ey,20,steel,silver);
  joint(c,ex,ey,15);
  piston(c,ex,ey,endX,endY,22,dark,silver);
  c.save();c.translate(ex,ey);c.rotate(angle);
  if (length>133) {
    const size=length*.44;
    bar(c,5,-3,size,-3,11,steel);
    for(let j=12;j<size;j+=14) bar(c,j,-8,j,8,3,ink);
  }
  plate(c,'M4 -14L30 -21 37 17 3 15Z',near?base:dark);
  plate(c,'M7 -10L28 -16 29 -10 10 -5Z',light,0);
  bar(c,16,-1,17,10,3,ink);
  c.restore();
  glove(c,kit,colors,endX,endY,angle*.5,open);
  if (near) {
    joint(c,x,y,22);
    c.save();c.translate(x,y);
    plate(c,'M-27 -2L-23 -21 -7 -29 14 -21 26 -4 11 10 -17 12Z',base,4);
    plate(c,'M-20 -15L-8 -26 13 -18 -7 -17 -24 -4Z',light,0);
    bar(c,-11,-6,4,-7,4,ink);
    c.restore();
  }
}

function body(c,kit,colors,guard) {
  const [base,light,dark]=colors;
  const id=kit.id;
  c.save();c.scale(kit.radius/128,1);
  if (id==='regent' || id==='zip' || id==='vane') {
    plate(c,'M-12 -20Q-57 -42 -86 -25L-117 -38 -93 -9 -112 4 -52 -5 -29 30Z',dark);
    plate(c,'M-104 -30L-83 -21 -63 -26 -81 -15Z',light,0);
  }
  if (id==='trawl' || id==='kiln') {
    plate(c,'M-14 -12Q-64 -65 -65 -9Q-68 37 -22 28',null,14,ink);
    plate(c,'M-14 -12Q-64 -65 -65 -9Q-68 37 -22 28',null,7,light);
    plate(c,'M-61 26L-58 -18 -32 -22 -30 36Z',dark);
    for(let j=0;j<4;j++) bar(c,-55,-10+j*9,-38,-12+j*9,3,steel);
  }
  if (id==='briar' || id==='rime') {
    plate(c,'M-30 35L-58 20 -46 10 -82 -6 -53 -14 -70 -44 -22 -25Z',dark);
    plate(c,'M-61 -34L-35 -19 -50 -19ZM-70 -3L-40 4 -54 6Z',light,0);
  }
  plate(c,'M-23 -8L25 -9 25 53 -30 49Z',steel,5);
  for (let i=0;i<3;i++) bar(c,-15,24+i*9,24,26+i*9,4,ink);
  plate(c,'M-51 -13L-27 -30 24 -28 51 -7 34 31 6 41 -36 24Z',base,6);
  plate(c,'M-43 2L13 21 43 3 32 29 10 36 -34 21Z',dark,0);
  plate(c,'M-30 -24L22 -24 43 -10 34 -6 3 -16 -32 -12Z',light,0);
  if (id==='pylon') {
    for(let j=0;j<4;j++) bar(c,-8+j*12,-7,-15+j*12,12,7,ink);
  } else if (id==='kiln') {
    plate(c,'M-6 -9L39 -7 32 19 2 23Z',ink,2);
    for(let j=0;j<4;j++) bar(c,2+j*10,-1,5+j*8,13,5,light);
  } else {
    disc(c,15,5,17,ink,2);
    disc(c,15,5,12,guard?paper:light,2);
    plate(c,'M17 -6L7 7 14 7 12 16 24 3 17 3Z',dark,0);
  }
  bar(c,-24,40,17,43,10,ink);
  bar(c,-19,39,-7,40,4,silver);
  c.restore();
}

export function drawFighter(c,f,tick,{reduced=false,alternate=false,victory=false,close=false}={}) {
  const kit=chassis(f), colors=palette(f,alternate);
  const [base,light,dark]=colors, move=attack(f), phase=windowAt(f);
  const guard=['guard','block'].includes(f.action), ko=f.action==='ko';
  const hit=f.action==='stun'||f.action==='break', slipping=f.action==='dodge';
  const walk=f.action==='walk', a=f.age;
  const cycle=reduced ? 0 : Math.sin((tick+f.id*11)*.105);
  const stride=walk?Math.sin(a*.28):0;
  const bob=walk?Math.abs(stride)*7:cycle*3;
  const duck=slipping?36:guard?10:ko?65:hit?14:0;
  const prep=phase==='startup'?(a+1)/move.spec.windup:0;
  const extension=phase==='active'?1:phase==='recovery'?Math.max(0,1-(a-move.spec.windup-move.spec.active+1)/10):f.action==='riposte'?1-a/14:0;
  const swing=extension*extension;
  const tossed=f.tossed ? Math.sin(Math.PI*Math.min(1,(a+4)/26)) : 0;
  const torque=(guard?-.13:hit?-.28:slipping?.34:walk?.12:0)+swing*.23-prep*.16;
  const hip=-86+bob+duck;
  const lean=torque*71-(close?11:0);
  const hand=(move?.spec.reach ?? 120*SCALE)/SCALE-21;
  const grab=move?.throw;
  c.save();
  c.lineJoin='round'; c.lineCap='round';
  c.scale(f.face,1);
  if (tossed) {
    c.translate(-tossed*38,-85-tossed*88);
    c.rotate(reduced ? -.35 : -tossed*2.5);
    c.translate(0,85);
  }
  if (ko) {c.translate(-7,0);c.rotate(-.39);}
  const wide=45+(kit.radius/4-30)+duck*.2;
  leg(c,[dark,base,steel],1,hip,stride*20,Math.max(0,-stride*15),wide);
  leg(c,colors,-1,hip,-stride*20,Math.max(0,stride*15),wide);
  c.translate(lean,hip-43);
  const high=move && !grab && f.action!=='light';
  const rearX=guard?61:ko?47:grab?58+swing*23:slipping?16:hit?19:(close?44:64)+cycle*3;
  const rearY=guard?-47:ko?61:hit?27:victory?-110:-12-stride*6;
  arm(c,kit,colors,26,-7,rearX,rearY,false,grab);
  c.save();
  c.rotate(torque);
  body(c,kit,colors,guard);
  c.translate(4+(guard?-6:5),-53+duck*.1);
  c.rotate(hit?-.32:guard?.19:cycle*.04);
  head(c,kit.id,colors,ko||hit);
  c.restore();
  let x=guard?47:hit?-55:slipping?-74:ko?-30:21+stride*9;
  let y=guard?-19:hit?-19:slipping?41:ko?58:17+cycle*4;
  x-=prep*(high?62:42);
  y-=prep*(high?78:16);
  if (victory) {x=5;y=-114;}
  x+=(hand-lean-x)*swing;
  y+=(31-duck-y)*swing;
  if (f.action==='special' && (phase==='startup'||phase==='active')) {
    const radius=33+5*cycle;
    disc(c,x,y,radius,light+'55',4,light);
    for(let i=0;i<6;i++) {
      const a=i*1.047+(reduced?0:tick*.085);
      bar(c,x+Math.cos(a)*radius,y+Math.sin(a)*radius,x+Math.cos(a)*46,y+Math.sin(a)*46,3,light);
    }
  }
  arm(c,kit,colors,-30,-1,x,y,true,grab||guard);
  if (guard) {
    const glow=f.heat>65?'#ff6832':'#87fff0';
    plate(c,'M59 -74Q124 -2 72 78L53 48Q79 -3 45 -56Z',glow+'45',3,glow);
  }
  c.restore();
}
