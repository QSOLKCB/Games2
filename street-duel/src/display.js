// SPDX-License-Identifier: Apache-2.0
import {COURTS, UNIT as U, FLOOR, WIDTH, BAR, HZ, kit, law} from './league.js';
import {move, boxes} from './duel.js';
import {head} from './heads.js';
import {cast, pixels, runner} from './actors.js';
import {backdrop} from './skyline.js';

// Five columns per row, seven rows per character. Each digit encodes a
// five-bit row. Display type and effects never participate in the simulation.
const letters={
  A:'ehhvhhh',B:'uhhuhhu',C:'fhggghf',D:'uhhhhhu',E:'vgguggv',F:'vgguggg',G:'fhgnhhf',
  H:'hhhvhhh',I:'e44444e',J:'72222ic',K:'hikokih',L:'ggggggv',M:'hrrlhhh',N:'hptljhh',
  O:'ehhhhhe',P:'uhhuggg',Q:'ehhhlid',R:'uhhukih',S:'fgge11u',T:'v444444',U:'hhhhhhe',
  V:'hhhhaa4',W:'hhhllra',X:'hha4ahh',Y:'hha4444',Z:'v1248gv',
  0:'ehjlphe',1:'4c4444e',2:'eh1248v',3:'u11e11u',4:'26aiv22',5:'vggu11u',6:'egguhhe',
  7:'v124888',8:'ehhehhe',9:'ehhf11e','!':'4444404','?':'eh12404','+':'004ve40',
  '-':'000v000','.':'0000033','/':'112448g',':':'0660660','>':'g84248g',' ':'0000000',
};
const glyphs={};
for(const [symbol,pattern] of Object.entries(letters)) {
  const rows=pattern.split('').map(c=>parseInt(c,32));
  const spans=[];
  for(let j=0;j<7;j++)for(let i=0;i<5;i++){
    if((16>>i)&rows[j]) {
      const start=i;
      while(i<4&&((16>>(i+1))&rows[j]))i++;
      spans.push([start,j,i-start+1]);
    }
  }
  glyphs[symbol]=spans;
}
const ink='#110e2a',paper='#fffdec',gold='#ffdf54',ruby='#fa466b';
const seats=['#40f9df','#ff7b94'];
const round=Math.round;
function type(g,str,x,y,color=paper,size=1,align='left',slant=false) {
  const text=String(str).toUpperCase(),length=(6*text.length-1)*size;
  x=round(x-(align==='center'?length/2:align==='right'?length:0));
  g.fillStyle=color;
  for(const ch of text) {
    for(const [i,j,n] of glyphs[ch]||glyphs['?']) {
      const dx=slant?Math.floor((6-j)*size*.23):0;
      g.fillRect(x+i*size+dx,y+j*size,n*size,size);
    }
    x+=6*size;
  }
}
function label(g,str,x,y,c=paper,size=1,align='center') {
  type(g,str,x+1,y+size,ink,size,align);type(g,str,x,y,c,size,align);
}

export function emblem(canvas) {
  const g=canvas.getContext('2d'),{box}=pixels(g);
  for(let j=0;j<8;j++)if(j%3!==2)box(j<3?gold:ruby,8-j,j*2,10,2);
  type(g,'RIVAL',18,3,ruby,2,'left',true);type(g,'RIVAL',18,0,gold,2,'left',true);
  type(g,'CIRCUIT',84,3,'#5967cd',2,'left',true);type(g,'CIRCUIT',84,0,paper,2,'left',true);
}
export function portrait(canvas,id) {
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;
  head(g,id,0,-1);
}

function ticket(g,x,y,text,c=paper) {
  const {box}=pixels(g);
  box(ink,x-3*text.length-5,y-3,text.length*6+10,13);
  type(g,text,x,y,c,1,'center');
}
function cut(g,x,y,w,h,c,dir=1) {
  g.fillStyle=c;
  for(let j=0;j<h;j++) {
    const inset=Math.floor(j/3);
    g.fillRect(x+(dir<0?inset:0),y+j,w-inset,1);
  }
}
function briefing(g,s) {
  const {stroke,box}=pixels(g);
  for(const f of s.players) {
    const {name,technique}=kit(f),r=f.side,align=r?'right':'left',x=r?467:13;
    const who=r?(s.mode==='arcade'?'CPU':s.mode==='practice'?'BOT':'P2'):'P1';
    cut(g,r?298:0,9,182,33,ink,r?-1:1);
    cut(g,r?307:0,42,173,2,seats[r],r?-1:1);
    type(g,who+' / '+name,x,13,seats[r],2,align);
    type(g,technique,x,31,paper,1,align);
  }
  const {name}=COURTS[s.stage];
  const mode=s.mode==='arcade'?'STAGE '+String(s.stage+1).padStart(2,'0'):s.mode;
  label(g,mode,240,13,gold);
  label(g,name,240,28);
  for(let y=-6;y<=2;y++)for(let x=-2;x<=3;x++)
    type(g,'VS',237+x,107+y,ink,5,'center',true);
  type(g,'VS',237,107,ruby,5,'center',true);
  for(let i=0;i<3;i++)type(g,'VS',237+i,103,gold,5,'center',true);
  stroke(paper,221,104,233,104,2);stroke(paper,250,104,263,104,2);
  box(ink,0,228,480,24);
  for(let i=0;i<2;i++) {
    const f=s.players[i],k=kit(f);
    const tag=k.kind+' / '+k.hp+' HP';
    type(g,tag,i?468:12,237,seats[i],1,i?'right':'left');
  }
  type(g,law(s),240,237,gold,1,'center');
}

function status(g,s) {
  const {box,oval}=pixels(g);
  for(const f of s.players) {
    const k=kit(f),r=f.side,align=r?'right':'left';
    const x=r?438:42,c=seats[r],hp=Math.ceil(f.hp*157/k.hp);
    const name=(r&&s.mode!=='versus'?'CPU':'P'+(r+1))+' '+k.name;
    cut(g,r?265:0,0,215,31,ink,r?-1:1);
    if(r){g.save();g.translate(WIDTH,0);g.scale(-1,1);}
    box(k.colors[0],6,3,30,26);
    head(g,f.id,5,-3,false);
    box('#502653',42,15,157,10);
    if(hp) {
      box(hp>40?c:ruby,42,15,hp,10);box(paper,42,15,hp,2);
      box('#160c3e55',42,23,hp,2);
    }
    for(let p=0;p<2;p++)oval(s.score[r]>p?gold:'#645a84',194-p*10,8,3);
    box(ink,0,229,200,23);
    for(let j=0;j<3;j++) {
      const amount=Math.min(BAR,Math.max(0,f.meter-j*BAR));
      box('#453759',10+j*43,237,40,8);
      if(amount) {
        box(f.meter===90?gold:c,10+j*43,237,Math.ceil(40*amount/BAR),8);
        box(paper,10+j*43,237,Math.ceil(40*amount/BAR),1);
      }
    }
    if(r)g.restore();
    type(g,name,x,5,c,1,align);
    type(g,f.hp,r?360:120,5,paper,1,align);
    type(g,f.meter===90?'NOVA':f.meter>=60?'BREAK':f.meter,r?329:151,238,
      f.meter===90?gold:paper,1,align);
    const active=f.castWait;
    const ready=active?'RING '+Math.ceil(10*active/HZ)/10:'RING OK';
    ticket(g,r?447:33,34,ready,active?'#cfb8ec':c);
    const foe=s.players[1-r];
    if(foe.chain>=2)label(g,foe.chain+' HIT',r?470:10,55,gold,2,align);
  }
  box(ink,211,0,58,31);
  type(g,s.mode==='practice'?'--':String(Math.ceil(s.time/HZ)).padStart(2,'0'),240,3,
    s.time<=600?ruby:gold,2,'center');
  type(g,s.mode==='practice'?'TRAIN':'R'+s.round,240,21,paper,1,'center');
  ticket(g,240,34,law(s),gold);
  ticket(g,240,238,s.stage===9?Math.ceil((720-s.beat%720)/60)+' SEC':'S'+(s.stage+1));
}

function feedback(g,s,reduced) {
  const {stroke,arc}=pixels(g);
  for(const e of s.fx) {
    const age=s.tick-e.tick;
    const x=round(e.x/U),y=round(FLOOR-e.y/U);
    const c=['hit','ring','interrupt','clash'].includes(e.kind)?gold:seats[e.side];
    if(['won','lost','draw'].includes(e.kind))continue;
    if(!reduced&&age<=11) {
      for(let j=0;j<8;j++) {
        const a=j*Math.PI*.25+e.tick*.4;
        const r=age*2+3,t=r+Math.max(1,12-age)+(j%2)*6;
        stroke(j%2?paper:c,x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(a)*t,y+Math.sin(a)*t,2);
      }
      arc(c,x,y,6+age,0,Math.PI*2);
    }
    const text=e.value>0?'-'+e.value:e.kind;
    const tx=Math.max(34,Math.min(446,x)),ty=Math.max(45,y-39-(reduced?0:age));
    ticket(g,tx,ty,text,c);
    if(e.kind==='interrupt')label(g,'INTERRUPT',tx,ty-13);
  }
}
function bounds(g,f) {
  const {hurt,hit}=boxes(f);
  const draw=(b,c)=>{
    const x=round(b.minX/U),y=FLOOR-round(b.maxY/U),w=round((b.maxX-b.minX)/U),h=round((b.maxY-b.minY)/U);
    g.fillStyle=c+'33';g.fillRect(x,y,w,h);
    g.strokeStyle=c;g.strokeRect(x+.5,y+.5,w,h);
  };
  draw(hurt,seats[f.side]);if(hit)draw(hit,gold);
  const m=move(f);
  if(m)ticket(g,Math.max(49,Math.min(431,round(f.x/U))),Math.max(49,FLOOR-round(f.y/U)-82),m.title);
}

export function render(canvas) {
  const g=canvas.getContext('2d',{alpha:false}),{box,oval}=pixels(g);
  g.imageSmoothingEnabled=false;
  return function draw(s,{preview=0,debug=false,reduced=false}={}) {
    const ready=s.phase==='ready',t=ready?preview:s.tick;
    backdrop(g,s.stage,reduced?0:t);
    const same=s.players[0].id===s.players[1].id;
    for(const f of s.players) {
      const x=ready?(f.side?353:127):round(f.x/U);
      const y=FLOOR-round(f.y/U);
      const zoom=ready?2:1;
      oval('#0f082cbf',x,FLOOR+3,26*zoom,3*zoom);
      g.save();g.translate(x,y);g.scale(zoom,zoom);
      if(!reduced&&f.action==='dash') {
        g.globalAlpha=.28;
        runner(g,f,-f.dir*18,0,t,{mirror:f.side&&same});g.globalAlpha=1;
      }
      runner(g,f,0,0,t,{mirror:f.side&&same,reduced});
      g.restore();
      if(!ready&&same)ticket(g,x,Math.max(49,y-84),'P'+(f.side+1),seats[f.side]);
    }
    if(ready) {briefing(g,s);return;}
    for(const r of s.rings)cast(g,r,seats[r.side],reduced);
    feedback(g,s,reduced);
    if(debug&&s.mode==='practice')for(const f of s.players)bounds(g,f);
    status(g,s);
    if(s.rest||s.phase!=='playing') {
      const paused=s.phase==='paused',practice=s.mode==='practice';
      const title=paused?'PAUSED':s.phase==='drilled'?'SESSION OVER':practice?'RESET':
        s.rest?s.winner===-1?'EVEN':'ROUND TO '+kit(s.players[s.winner]).name:
        s.phase==='draw'?'DRAW':s.mode==='versus'?'P'+(s.score[0]>s.score[1]?1:2)+' WINS':
        s.phase==='won'?s.stage===9?'CHAMPION':'VICTORY':'DEFEAT';
      const y=practice?63:90;
      box('#110d2aec',86,y,308,43);box(gold,86,y,308,2);box(ruby,86,y+41,308,2);
      label(g,title,240,y+7,paper,3);
      const sub=paused?(practice?'STEP OR RESUME':'RESUME WHEN READY'):
        practice?'PRACTICE':(s.decision==='time'?'TIME':'KO')+' / '+s.score.join(' - ');
      label(g,sub,240,y+30,gold);
    }
  };
}
