// SPDX-License-Identifier: Apache-2.0
import {GRIP, HZ, SCALE, SLIP_TIME, STAGES} from './league.js';
import {attack, boxes, chassis, floor} from './world.js';
import {GROUND, makeArena} from './arenas.js';
import {drawFighter, palette} from './fighters.js';

const black='#151627', cream='#fff3d7', yellow='#ffc647', orange='#ff5b30', teal='#71f4df';
const W=1024, H=540;
// The lettering shares an 8 x 12 plate with 2-unit corner cuts. This keeps
// names, the clock and wordmark local, including on systems without bold fonts.
const letters = {
  A:'M0 12V2L2 0H6L8 2V12H5V8H3V12ZM3 3V5H5V3Z',
  B:'M0 0H6L8 2V5L7 6L8 7V10L6 12H0ZM3 2.5V5H5V2.5ZM3 7V9.5H5V7Z',
  C:'M8 0V3H3V9H8V12H2L0 10V2L2 0Z',
  D:'M0 0H5L8 3V10L6 12H0ZM3 3V9H5V4L4 3Z',
  E:'M0 0H8V3H3V4.7H7V7.3H3V9H8V12H0Z',
  F:'M0 0H8V3H3V5H7V8H3V12H0Z',
  G:'M8 0V3H3V9H5V7H4V5H8V10L6 12H2L0 10V2L2 0Z',
  H:'M0 0H3V4.5H5V0H8V12H5V7.5H3V12H0Z',
  I:'M0 0H3V12H0Z',
  J:'M0 0H8V10L6 12H2L0 10V7H3V9H5V3H0Z',
  K:'M0 0H3V5L5.5 0H9L5.7 5.6L9 12H5.5L3 7V12H0Z',
  L:'M0 0H3V9H8V12H0Z',
  M:'M0 0H3L5 4L7 0H10V12H7V5.5L5 9L3 5.5V12H0Z',
  N:'M0 0H3L5.4 5.8V0H8V12H5.2L2.7 6V12H0Z',
  O:'M2 0H6L8 2V10L6 12H2L0 10V2ZM3 3V9H5V3Z',
  P:'M0 0H6L8 2V6L6 8H3V12H0ZM3 3V5H5V3Z',
  Q:'M2 0H6L8 2V10L9 12H6L5 11H2L0 9V2ZM3 3V8H5V3Z',
  R:'M0 0H6L8 2V6L6.4 7.2L8.6 12H5L3 7V12H0ZM3 2.7V5H5V2.7Z',
  S:'M8 0V3H3V4.5H6L8 6.5V10L6 12H0V9H5V7.5H2L0 5.5V2L2 0Z',
  T:'M0 0H9V3H6V12H3V3H0Z',
  U:'M0 0H3V9H5V0H8V10L6 12H2L0 10Z',
  V:'M0 0H3L4.5 8L6 0H9L6.3 12H2.7Z',
  W:'M0 0H3V6.5L5 3L7 6.5V0H10V12H7L5 8L3 12H0Z',
  X:'M0 0H3.2L4.5 3.5L5.8 0H9L6.3 6L9 12H5.8L4.5 8.5L3.2 12H0L2.7 6Z',
  Y:'M0 0H3L4.5 4L6 0H9L6 7V12H3V7Z',
  Z:'M0 0H8V3L3.6 9H8V12H0V9L4.5 3H0Z',
  1:'M1 2L4 0H6V9H8V12H0V9H3V4H1Z',
  2:'M0 0H6L8 2V5.5L3 8.5V9H8V12H0V7L5 4V3H0Z',
  3:'M0 0H6L8 2V5L6.8 6L8 7V10L6 12H0V9H5V7.4H1V4.6H5V3H0Z',
  4:'M0 0H3V5H5V0H8V12H5V8H0Z',
  5:'M0 0H8V3H3V4.5H6L8 6.5V10L6 12H0V9H5V7.5H0Z',
  6:'M2 0H8V3H3V4.6H6L8 6.5V10L6 12H2L0 10V2ZM3 7V9.5H5V7Z',
  7:'M0 0H8V3L5 12H1.6L5 3H0Z',
  8:'M2 0H6L8 2V5L7 6L8 7V10L6 12H2L0 10V7L1 6L0 5V2ZM3 2.5V5H5V2.5ZM3 7V9.5H5V7Z',
  9:'M2 0H6L8 2V10L6 12H0V9H5V7.4H2L0 5.5V2ZM3 2.5V5H5V2.5Z',
};
letters[0]=letters.O;
const font = Object.fromEntries(Object.entries(letters).map(([k,d])=>[k,new Path2D(d)]));
const advance = ch => ch==='I'?4:ch===' '?5:'MW'.includes(ch)?11:'TVXYK'.includes(ch)?10:9;
function title(c,text,x,y,h,color,align='center',shade=true) {
  const word=text.toUpperCase(), k=h/12;
  const length=Array.from(word).reduce((w,ch)=>w+advance(ch),-1);
  c.save();c.translate(x,y);c.scale(k,k);
  c.translate(align==='center'?-length/2:align==='right'?-length:0,0);
  c.transform(1,0,-.16,1,1,0);
  for (const ch of word) {
    if (font[ch]) {
      if (shade) {
        c.save();c.translate(.4,.9);c.fillStyle=black;c.fill(font[ch],'evenodd');c.restore();
      }
      c.fillStyle=color;c.fill(font[ch],'evenodd');
    }
    c.translate(advance(ch),0);
  }
  c.restore();
}

export function logo(canvas) {
  const c=canvas.getContext('2d');
  c.scale(2,2);
  for(let j=0;j<3;j++) band(c,5+j*8,9,5,25,j===0?orange:j===1?yellow:cream,6);
  title(c,'Friction',32,5,32,cream,'left',false);
  title(c,'Arena',207,5,32,orange,'left',false);
}
function text(c,string,x,y,size,color=cream,align='center') {
  c.fillStyle=color;c.font='bold '+size+'px system-ui, sans-serif';
  c.textAlign=align;c.textBaseline='middle';c.fillText(string,x,y);
}
function band(c,x,y,w,h,color,skew=8) {
  if(w<=0) return;
  c.fillStyle=color;
  c.beginPath();c.moveTo(x+skew,y);c.lineTo(x+w+skew,y);
  c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.fill();
}
function matchCard(c,s) {
  const [p1,p2]=s.fighters;
  for (let i=0;i<2;i++) {
    const f=s.fighters[i], kit=chassis(f), [base,light]=palette(f,i===1 && p1.id===p2.id);
    const x=i?635:28, pos=i?953:70;
    const face=i?'right':'left';
    band(c,x,434,362,77,black,25);
    band(c,x+8,430,342,8,base,3);
    band(c,x+22,414,94,24,i?teal:yellow,8);
    text(c,i?(s.mode==='versus'?'P2':'RIVAL'):'P1',x+73,426,16,black);
    title(c,kit.name,pos,445,34,cream,face);
    text(c,kit.style.toUpperCase(),pos,496,15,light,face);
  }
  c.save();c.translate(512,299);c.rotate(-.095);
  for(let j=0;j<5;j++)band(c,-76-j*10,-36+j*15,158+j*4,7,black,11);
  band(c,-54,-41,101,91,orange,13);
  title(c,'VS',0,-33,66,cream);
  c.restore();
  band(c,342,42,323,36,black+'e6',13);
  text(c,STAGES[s.stage].name.toUpperCase(),510,61,21);
}

function hud(c,s) {
  const training=s.mode==='training';
  c.fillStyle='#131327dc';c.fillRect(0,0,W,94);
  for (const f of s.fighters) {
    const i=f.side, kit=chassis(f), side=i?'right':'left', x=i?998:26;
    const accent=i?teal:yellow;
    const who=i?(s.mode==='versus'?'P2':training?'BOT':'CPU'):'P1';
    title(c,kit.name,x,11,25,cream,side);
    text(c,who+'   '+f.hp+' / '+kit.hull,i?607:417,24,18,accent,i?'left':'right');
    c.save();
    if (i) {c.translate(W,0);c.scale(-1,1);}
    band(c,18,43,412,26,black);
    band(c,22,46,404,20,'#44344c');
    const life=Math.round(404*f.hp/kit.hull);
    band(c,22,46,life,20,accent);
    band(c,28,46,life,5,cream+'9c',2);
    for(let j=1;j<10;j++)band(c,22+j*40.4,46,2,20,black+'6b');
    band(c,21,75,132,10,'#53445b',4);
    band(c,21,75,132*f.heat/GRIP,10,orange,4);
    band(c,303,75,119,10,'#53445b',4);
    band(c,303,75,119*(1-f.charge/kit.recharge),10,f.charge?silver:accent,4);
    if (!training) {
      for(let p=0;p<2;p++) band(c,438+p*14,46,9,20,p<s.score[i]?accent:'#57546b',3);
    }
    c.restore();
    text(c,'HEAT',i?838:186,79,15,cream);
    text(c,'DRIVE',i?764:260,79,15,cream);
  }
  band(c,465,0,83,77,black,11);
  if (training) text(c,'∞',512,37,58);
  else title(c,String(Math.ceil(s.time/HZ)).padStart(2,'0'),512,16,44,cream);
  band(c,401,84,216,32,black,8);
  text(c,training?'TRAINING':'ROUND '+s.round,512,99,18,yellow);
  for (const f of s.fighters) {
    const i=f.side, kit=chassis(f), accent=i?teal:yellow;
    const x=i?W-26:26;
    band(c,i?667:0,482,354,58,black+'ed',10);
    const status=f.charge?Math.ceil(f.charge/60)+'s':'READY';
    text(c,kit.title.toUpperCase()+'  /  '+status,x,501,18,f.charge?cream:accent,i?'right':'left');
    text(c,'DODGE',x,525,14,cream,i?'right':'left');
    const progress=133*(1-f.slip/SLIP_TIME);
    band(c,i?795:92,520,133,9,'#584863',3);
    band(c,i?928-progress:92,520,progress,9,accent,3);
  }
  const deck=floor(s);
  band(c,389,495,233,35,deck.rush?orange:black,10);
  text(c,deck.label.toUpperCase(),512,512,18);
}
const silver='#9d9eb2';

function impact(c,e,t,reduced) {
  const x=e.x/SCALE+(e.side? -9:9);
  const block=['block','perfect','slip','parry','brace'].includes(e.type);
  const color=block?teal:yellow;
  c.save();c.translate(x,GROUND-104);
  if (!reduced && t<14) {
    c.globalAlpha=1-t/14;
    c.rotate((e.tick%11)*.34);
    for(let j=0;j<14;j++) {
      const length=(j%3?58:117)+t*4;
      c.rotate(Math.PI/7);
      band(c,-4,-length,6,length-t*3,j%2?cream:color,7);
    }
    c.beginPath();c.arc(0,0,22+t*4,0,7);c.strokeStyle=color;c.lineWidth=6;c.stroke();
  }
  c.restore();
  if (t>=22 || e.type==='hit' && !e.damage) return;
  const word=({perfect:'Perfect',slip:'Slip',brace:'Armour',block:'Block',break:'Guard break',toss:'Throw',
    parry:'Riposte',clash:'Clash',slam:'Rail',drive:'Drive'})[e.type] || '';
  const label=(word+' '+(e.damage? '−'+e.damage:'')).trim().toUpperCase();
  const size=label.length*14+20;
  const pos=Math.max(size/2+10, Math.min(1014-size/2,x));
  const y=163-(reduced?0:t*1.2);
  band(c,pos-size/2,y-14,size,28,black,5);
  text(c,label,pos,y,19,color);
}

function outcome(c,s) {
  const paused=s.phase==='paused', end=!paused && !s.rest;
  if (paused && s.mode==='training') {
    band(c,337,113,336,32,black,9);
    text(c,'PAUSED   /   TICK '+s.tick,510,129,19,yellow);
    return;
  }
  const draw=s.phase==='draw' || s.rest && s.winner===-1;
  const champion=s.stage===9 && s.phase==='won' && s.mode==='tournament';
  const win=s.phase==='won', vs=s.mode==='versus', drilled=s.phase==='drilled';
  const word=paused?'Paused':drilled?'Session over':draw?'Draw':s.rest?s.verdict:
    champion?'Cup champion':vs?(win?'P1 wins':'P2 wins'):win?'Victory':'Defeat';
  const label=paused?'Resume to continue':drilled?'Restart to train again':s.rest?
    (s.mode==='training'?'Resetting partner':draw?'Round tied':chassis(s.fighters[s.winner]).name+' takes the round'):
    (s.score[0]+'  –  '+s.score[1]+'     /     '+(champion?'Flywheel Cup secured':STAGES[s.stage].name));
  c.fillStyle=paused?'#0e112789':'#0e112738';c.fillRect(0,94,W,H-94);
  const width=Math.max(338,word.length*48+92);
  const top=end||paused ? 171:122;
  band(c,505-width/2,top+6,width,124,black,24);
  band(c,501-width/2,top,width,8,win?yellow:orange,4);
  title(c,word,512,top+20,60,win?yellow:cream);
  text(c,label,512,top+105,20,cream);
}

export function renderer(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const arena=makeArena();
  return function draw(s,{reduced=false,debug=false,preview=0}={}) {
    const ready=s.phase==='ready';
    const tick=reduced?0:ready?preview:s.tick;
    c.save();
    const shake=s.stop && !reduced ? Math.sin(tick*3.8)*s.stop*.6 : 0;
    if (shake) {c.translate(shake-6,-3);c.scale(1.012,1.012);}
    arena(c,s,tick);
    const mirror=s.fighters[0].id===s.fighters[1].id;
    for (const f of s.fighters) {
      const x=f.x/SCALE;
      c.fillStyle='#12172abe';c.beginPath();c.ellipse(x,GROUND+1,91,14,0,0,Math.PI*2);c.fill();
      band(c,x-33,GROUND+11,61,5,f.side?teal:yellow,5);
    }
    const [first,second]=s.fighters;
    for (const f of attack(first) && !attack(second)?[second,first]:s.fighters) {
      c.save();
      c.translate(f.x/SCALE,GROUND);
      if (ready) c.scale(1.24,1.24);
      drawFighter(c,f,tick,{reduced,close:Math.abs(first.x-second.x)<135*SCALE,alternate:mirror && f.side===1,victory:s.winner===f.side});
      c.restore();
      if (debug && !ready && s.mode==='training') {
        const {hit,hurt}=boxes(f);
        for(const box of [hurt,hit]) if(box) {
          c.strokeStyle=box===hit?'#ff395e':'#90ffe4';c.lineWidth=3;
          c.fillStyle=c.strokeStyle+'33';
          const geometry=[box.minX/SCALE,GROUND-box.maxY/SCALE,(box.maxX-box.minX)/SCALE,(box.maxY-box.minY)/SCALE];
          c.fillRect(...geometry);c.strokeRect(...geometry);
        }
      }
    }
    c.restore();
    if (ready) {matchCard(c,s);return;}
    for(const e of s.fx) impact(c,e,s.tick-e.tick,reduced);
    hud(c,s);
    if (s.phase!=='playing' || s.rest) outcome(c,s);
  };
}
