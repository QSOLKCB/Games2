// SPDX-License-Identifier: Apache-2.0
import {head} from './heads.js';
import {FLOOR, UNIT as U, kit} from './league.js';
import {low, move, phase, readyCounter} from './duel.js';

const ink='#100e29', shade='#282245', cloth='#443964', white='#fff5df';
const round=Math.round;
// Centre of gravity, lead hand, rear hand and foot spread in neutral.
const styles=[
  [0,3,18,-4,-8,4,13], [1,0,16,2,1,5,15], [2,6,22,1,-13,12,16],
  [-1,-3,17,-5,-10,1,12], [4,4,14,-3,3,-3,17], [1,4,20,5,-6,7,15],
  [-1,2,24,-9,9,-4,11], [0,-1,19,-1,-12,11,15], [6,6,17,4,-14,5,18],
  [0,1,22,7,4,1,13],
];
export function pixels(ctx) {
  function box(color,x,y,w=1,h=1) {
    ctx.fillStyle=color;
    ctx.fillRect(round(x),round(y),round(w),round(h));
  }
  // Horizontal runs keep the contours crisp under integer and fractional zoom.
  function oval(c,x,y,w,h=w) {
    x=round(x);y=round(y);w=round(w);h=round(h);
    ctx.fillStyle=c;
    for(let i=-h;i<=h;i++) {
      const a=h?round(w*Math.sqrt(1-i*i/(h*h))):w;
      ctx.fillRect(x-a,y+i,2*a+1,1);
    }
  }
  function stroke(c,x,y,u,v,width=1) {
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
    const d=Math.floor(width/2);
    ctx.fillStyle=c;
    for(let i=0;i<=n;i++) ctx.fillRect(round(x+(u-x)*i/n)-d,round(y+(v-y)*i/n)-d,width,width);
  }
  function arc(c,x,y,r,from=0,to=2*Math.PI,w=1) {
    const n=Math.ceil(r*(to-from)*1.6);
    for(let i=0;i<=n;i++) {
      const a=from+(to-from)*i/n;
      box(c,x+r*Math.cos(a)-Math.floor(w/2),y+r*Math.sin(a)-Math.floor(w/2),w,w);
    }
  }
  return {box,oval,stroke,arc};
}

function stance(f,beat,reduced) {
  const act=f.action, kind=move(f), state=phase(f);
  const crouch=low(f), cover=f.cover, air=!!f.y;
  const strike=kind?.spec;
  const charge=state==='windup';
  const swing=state==='active'?1:charge?0:kind?Math.max(0,1-(f.age-strike.windup-strike.active)/8):0;
  const step=act==='walk'||(act==='guard'&&f.vx);
  const cycle=beat*.33;
  const [drop,stance,hx,hy,bx,by,spread]=styles[f.id];
  const bob=beat*(.1+kit(f).run*.0014)+f.id;
  const breath=reduced||air||crouch?0:round(step?Math.sin(cycle*2)*2:Math.sin(bob)*1.5);
  const shift=step?round(Math.cos(cycle)*9):0;
  const stun=act==='stun'||act==='recoil';
  const run=act==='dash';
  const casting=['cast','ground','nova'].includes(act);
  const kick=['fly','dive','kick','sweep','axe'].includes(act);
  const raised=['counter','return'].includes(act);
  const idle=act==='idle'||act==='walk';
  let hip=crouch?-12:air?-17:-24+breath+(idle?drop:0);
  let lean=act==='step'?9:run?14:stun?-10:cover?-3:charge?-3:idle?stance:2;
  if(kick) lean-=round(swing*10);
  if(act==='rise')hip-=round(swing*6);
  const chest=hip+(crouch?-7:air?-13:run?-11:-17);
  const backLift=step?round(Math.max(0,Math.sin(cycle)*7)):0;
  const foreLift=step?round(Math.max(0,-Math.sin(cycle)*7)):0;
  const wide=idle?spread:13;
  const back=air?[-19,-14]:[run?-27:-wide-shift,-5-backLift];
  const fore=air?[6,-7]:[run?6:wide+shift,-5-foreLift];
  const near=[lean-9+shift,chest+7],far=[lean+18-shift,chest-3];
  if(idle) {
    near[0]=lean+bx+shift;near[1]=chest+by+breath;
    far[0]=lean+hx-shift;far[1]=chest+hy-breath;
  }
  if(run) {near[0]=-13;near[1]=chest+15;far[1]+=6;}
  if(stun){near[0]=-19;near[1]=chest+9;far[0]=10;far[1]=chest+15;}
  if(raised||cover) {
    near[0]=lean+10;near[1]=chest-(raised?10:5);
    far[0]=lean+17;far[1]=chest+(raised?5:-1);
  }
  if(casting) {
    near[0]=charge?-13:20;far[0]=charge?-5:25;
    far[1]=act==='ground'?-10:chest-3;near[1]=far[1]+5;
  }
  if(kind) {
    const tip=kick?fore:near;
    if(charge) {
      tip[0]=kick?13:lean-14;
      tip[1]=kick?(act==='axe'?-47:-19):chest-2;
    }
    if(swing) {
      const x=strike.reach/U-(kick?8:5);
      const y=act==='axe'?-strike.offset/U+6*(f.age-strike.windup-2):-strike.offset/U;
      tip[0]=round(tip[0]+swing*(x-tip[0]));tip[1]=round(tip[1]+swing*(y-tip[1]));
    }
  }
  return {hip,chest,lean,near,far,fore,back,crouch,air,swing,kick,charge,stun,casting,raised};
}

export function runner(ctx,f,x,y,beat,{mirror=false,reduced=false}={}) {
  const {box,oval,stroke,arc}=pixels(ctx);
  const [dark,main,shine,scarf]=kit(f).colors;
  const top=mirror?scarf:main, thread=mirror?main:scarf;
  const {hip,chest,lean,near,far,fore,back,crouch,air,swing,kick,charge,stun,casting,raised}=stance(f,beat,reduced);
  const guard=readyCounter(f), dash=f.action==='dash';
  ctx.save();
  ctx.translate(round(x),round(y));ctx.scale(f.face,1);
  if(f.action==='out') {
    ctx.translate(-2,-12);ctx.rotate(-Math.PI/2);ctx.translate(0,26);
  }

  function leg([tx,ty],front) {
    const raised=front&&kick, stripe=front?top:dark;
    const kneeX=round(tx*.53)+(raised&&swing?0:front?6:4);
    const kneeY=round((ty+hip)/2)-(crouch||air||raised?5:0);
    for(const [c,w] of [[ink,12],[front?cloth:shade,8]]) {
      stroke(c,0,hip,kneeX,kneeY,w);stroke(c,kneeX,kneeY,tx,ty,w-2);
    }
    stroke(stripe,1,hip-1,kneeX,kneeY-2,3);stroke(ink,kneeX-3,kneeY+2,kneeX+2,kneeY+2,2);
    stroke(stripe,kneeX+1,kneeY+3,tx,ty-1,2);
    // Two-tone high tops with contrasting soles.
    box(ink,tx-5,ty-4,11,7);box(ink,tx-6,ty-1,15,6);box(ink,tx+7,ty,4,5);
    box(front?top:dark,tx-4,ty-3,8,6);box(front?shine:top,tx+2,ty,6,3);
    box(white,tx-4,ty+2,13,2);box(thread,tx-4,ty,3,2);
    box(ink,tx+1,ty-2,3);box(ink,tx+3,ty,2);
  }
  function arm([tx,ty],front) {
    const sx=lean+(front?-5:5),sy=chest+3;
    const long=front&&swing&&!kick;
    const ex=round((sx+tx)*.5)-(long?0:front?5:0),ey=round((sy+ty)*.5)+(long?1:6);
    stroke(ink,sx,sy,ex,ey,11);stroke(ink,ex,ey,tx,ty,9);
    stroke(front?top:dark,sx,sy,ex,ey,8);stroke(front?shade:ink,ex,ey,tx,ty,6);
    stroke(front?shine:main,sx-2,sy-2,ex-2,ey-2,2);
    oval(ink,tx,ty,6,5);box(dark,tx-4,ty-3,8,7);
    box(thread,tx-2,ty-3,6,6);box(white,tx-2,ty-3,5,2);box(ink,tx+2,ty,2);
    box(shine,tx-5,ty,2,3);
  }

  // Wind direction follows movement. Long tails are banded on the two climbers.
  const wind=reduced?0:round(Math.sin(beat*.16+f.id)*3);
  const length=dash||air?33:22;
  if(f.id===1||f.id===5) {
    stroke(ink,-5,hip,-18,hip+4,11);stroke(ink,-18,hip+4,-27,hip-6+wind,12);
    stroke(dark,-6,hip,-17,hip+4,7);stroke(top,-18,hip+4,-27,hip-6+wind,8);
    for(let j=0;j<3;j++)stroke(j===2?white:shade,-15-j*4,hip+6-j*4+wind,-20-j*4,hip+1-j*4+wind,3);
  }
  if(f.id===3||f.id===9||f.id===2) {
    for(let j=0;j<3;j++) {
      stroke(ink,lean-4,chest+5,lean-26+j*4,chest+wind+j*6,6);
      stroke(j===0?shine:dark,lean-4,chest+5,lean-26+j*4,chest+wind+j*6,3);
    }
  }
  leg(back,false);
  if(!kick)leg(fore,true);
  arm(far,false);
  stroke(ink,0,hip-3,lean,chest+3,20);stroke(dark,0,hip-3,lean,chest+3,17);
  stroke(top,2,hip-4,lean+2,chest+2,12);
  stroke(shine,6,hip-4,lean+6,chest+1,2);
  box(shade,-8,hip,16,5);box(ink,-9,hip-2,19,5);box(shine,3,hip-1,5,3);box(ink,5,hip,2);
  stroke(cloth,-6,hip+3,1,hip+4,2);
  // Reflective messenger bag, diagonal strap, badge and loose scarf.
  box(ink,lean-16,chest+1,11,14);box(dark,lean-14,chest+2,8,11);
  box(top,lean-14,chest+3,6,7);box(shine,lean-14,chest+6,5,2);
  stroke(ink,lean+5,chest+2,-6,hip-3,4);stroke(thread,lean+5,chest+1,-6,hip-4,2);
  stroke(ink,lean,chest,lean-13,chest-3,7);stroke(ink,lean-13,chest-3,lean-length,chest+wind-1,6);
  stroke(thread,lean,chest,lean-13,chest-3,4);stroke(thread,lean-13,chest-3,lean-length,chest+wind-1,3);
  stroke(thread,lean-9,chest-1,lean-length+5,chest+6-wind,2);
  if(kick) leg(fore,true);
  head(ctx,f.id,lean-14,chest-(crouch?24:29),stun||(!reduced&&(beat+f.id*13)%127>120),crouch?28:32);
  stroke(ink,lean-7,chest-1,lean+6,chest,6);stroke(thread,lean-7,chest-1,lean+6,chest,4);
  box(white,lean+1,chest-2,6);
  arm(near,true);
  if(casting&&charge) {
    const r=3+Math.floor(f.age/2);
    oval(shine,near[0],near[1],r);arc(thread,near[0],near[1],r+1,0,6.3,2);
  }
  if(phase(f)==='active') {
    const tip=kick?fore:near;
    arc(white,tip[0],tip[1],kick?11:8,-1.45,1.1,2);
    stroke(shine,tip[0]-16,tip[1]-6,tip[0]+1,tip[1]-7,2);
  }
  if(f.cover||raised) {
    const c=guard?'#fff46a':f.cover?shine:thread;
    arc(c,6,chest+3,18,-1.14,1.14,guard?3:1);
    if(guard||f.action==='block')arc(white,6,chest+3,21,-.83,.83,2);
  }
  if(f.shield||f.action==='escape')arc(shine,0,-29,34,.1,6.2,2);
  ctx.restore();
}

export function cast(ctx,r,c,reduced) {
  const {box,oval,arc}=pixels(ctx);
  const x=round(r.x/U),y=round(FLOOR-r.y/U),d=Math.sign(r.vx),rad=round(r.radius/U);
  const a=reduced?0:r.age*.23*d;
  if(!reduced&&!r.wait)for(let i=3;i>0;i--) {
    ctx.globalAlpha=.8-i*.18;
    oval(c,x-d*i*5,y+round(r.vy*i/U),rad-i,Math.max(2,rad-i*2));
  }
  ctx.globalAlpha=1;
  oval(ink,x,y,rad+1);arc(c,x,y,rad-1,0,6.29,4);
  arc(white,x,y,rad,a,a+4.5,2);
  arc(white,x,y,rad-3,a+2,a+5,1);
  if(r.wait)box(white,x-1,y-1,3,3);
  if(r.turns||r.type==='nova')arc('#ffe144',x,y,rad+3,a+2,a+5,2);
}
