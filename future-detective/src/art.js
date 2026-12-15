// SPDX-License-Identifier: Apache-2.0
// Vela, above the fog. Local drawing coordinates use a half-height projection.
export const ink='#0d1023',mint='#55edcc',lilac='#b99aff',rose='#ff7293',amber='#ffca78';
export const white='#fff9ed';
const steel='#333666',ice='#a5f7ff',night='#181833',plum='#643f82';
function random(seed) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function finish(c,fill,stroke,w) {
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
export function line(c,p,color,w=1) {
  c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  finish(c,null,color,w);
}
export function poly(c,p,fill,stroke,w=1) {
  c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();
  finish(c,fill,stroke,w);
}
export function box(c,x,y,w,h,r,fill,stroke,n=1) {
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  finish(c,fill,stroke,n);
}
export function oval(c,x,y,a,b,fill,stroke,w=1) {
  c.beginPath();
  c.ellipse(x,y,a,b,0,0,Math.PI*2);
  finish(c,fill,stroke,w);
}
export function shape(c,d,color,edge,w=1) {
  const p=new Path2D(d);
  if(color){c.fillStyle=color;c.fill(p);}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p);}
}
function blend(g,tones) {
  tones.forEach((tone,i)=>g.addColorStop(i/(tones.length-1),tone));
  return g;
}
function wash(c,y1,y2,...tones) {
  return blend(c.createLinearGradient(0,y1,0,y2),tones);
}
function glow(c,x,y,r,color) {
  const g=blend(c.createRadialGradient(x,y,0,x,y,r),[color+'aa',color+'36',color+'00']);
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
}
function place(c,x,y,k,draw,...args) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  draw(c,...args);
  c.restore();
}

// The three evidence traits are independent. Keep the shell, entire aerials
// and the silhouette of the lens readable even in the small witness list.
export function portrait(c,id) {
  c.save();
  c.clearRect(0,0,96,96);
  c.lineJoin='round';c.lineCap='round';
  c.translate(48,55);
  const gold=id>=4;
  const tone=gold?amber:mint,lit=gold?'#fff2a3':'#b8fff0';
  const mid=gold?'#e57842':'#12a4ae',low=gold?'#813354':'#196178';
  const shell=wash(c,-30,34,lit,tone,tone,mid);
  const glass=wash(c,-17,17,'#e0e2ff','#a07ff9','#453978','#223263');
  const w=[34,35,32,35,35,32,35,34][id];
  const crown=[28,7,14,19,11,22,25,9][id];
  const lens=id&1?4:21;
  for(const k of id&2?[-1,1]:[0]){
    const p=[k*16,-21,k*24,-45];
    line(c,p,ink,7);line(c,p,lit,3);
    oval(c,k*24,-45,6.5,6.5,tone,ink,3);
    oval(c,k*24-2,-47,2.3,2.3,white);
  }
  // Neck, ear covers, then the helmet and its inset camera.
  box(c,-22,27,44,11,4,low,ink,3);
  line(c,[-15,34,13,34],lilac,2);
  for(const k of [-1,1]){
    box(c,k*35-8,-11,16,27,6,low,ink,3);
    box(c,k*39-4,-9,8,20,3,mid);
    line(c,[k*41,-4,k*41,5],lit,2);
  }
  box(c,-w,-29,w*2,61,crown,shell,ink,3.5);
  box(c,-w+5,-25,w*2-10,51,Math.max(3,crown-4),null,lit,2);
  box(c,-w+3,-19,w*2-6,43,Math.min(crown,19),low,ink,2);
  box(c,-w+5,-18,w*2-10,39,Math.min(crown,18),night);
  for(const x of [-27,27])line(c,[x,-2,x,6],tone,2);
  box(c,-22,-20,44,44,lens+2,mid,ink,3);
  box(c,-21,-20,42,42,lens+2,tone);
  box(c,-17.5,-16.5,35,35,lens,glass,ink,3);
  oval(c,1,2,10,10,ink,lilac,1);
  oval(c,-4,-5,5.5,5.5,white);
  oval(c,8,7,2,2,ice);
  for(let i=-1;i<=1;i++)line(c,[i*6,26,i*6,28],ink,2.6);
  c.restore();
}

// Distant buildings are deliberately lighter and softer than the street layer.
const skies=[
  ['#171435','#533578','#c76396'],['#0d1933','#22497a','#488db3'],
  ['#140f31','#43286c','#9a6cca'],['#171739','#38457c','#dd7797'],
  ['#0a1234','#244670','#3a908f'],['#251438','#692e66','#fc966f'],
  ['#13152e','#26396b','#a477ad'],['#120e31','#4c277d','#738de1'],
  ['#111730','#274571','#54829c'],['#221442','#804080','#fc9972'],
];
function horizon(c,stage) {
  const sky=skies[stage],rng=random(57917+stage*1021);
  c.fillStyle=wash(c,0,326,...sky);
  c.fillRect(0,0,1000,540);
  for(let i=0;i<139;i++){
    const x=rng()*1000,y=rng()*176;
    oval(c,x,y,i%7?1:1.6,i%7?1:1.6,'#ffe5ffb3');
    if(i%11===0){
      line(c,[x,y-5,x,y+5],white,1.3);
      line(c,[x-3,y,x+3,y],white,1.3);
    }
  }
  const x=stage%2?668:333,y=67,moon=stage%3?ice:'#ffeacd';
  glow(c,x,y,114,sky[2]);
  glow(c,x,y,62,moon);
  oval(c,x,y,33,33,wash(c,32,103,white,moon,sky[2]));
  c.save();c.translate(x,y);c.rotate(-.23);
  oval(c,0,0,69,8.5,null,moon,1.4);
  oval(c,0,0,78,11,null,sky[2]+'a9',1.2);
  oval(c,55,-5.5,3,3,white);c.restore();
  for(let i=0;i<37;i++){
    const p=rng()*1000,h=rng()*166+19;
    const w=50+rng()*127;
    poly(c,[p,h,p+w*.4,h-3,p+w*.47,h-7,p+w*.82,h-8,p+w*.86,h-5,p+w,h-4],
      i%2?sky[2]+'5e':sky[1]+'9d');
    line(c,[p+w*.3,h+3,p+w*.65,h+1],sky[2]+'65');
  }
}

function tower(c,rng,x,y,w,layer) {
  const face=['#403975','#272852','#171932',ink][layer];
  const side=['#664a88','#464074','#302856','#232444'][layer];
  const tint=[mint,lilac,rose,amber,ice][Math.floor(rng()*5)];
  const a=x+w*.69;
  let roof=y;
  if(rng()<.58){
    roof=y-w*.52;
    box(c,x+w*.22,roof,w*.57,y-roof+3,1,face);
  }
  if(rng()<.53){
    const b=x+w*.55,h=roof-16-rng()*36;
    line(c,[b,roof,b,h],face,2);
    oval(c,b,h,1.8,1.8,rose);
  }
  poly(c,[x,y,x+w*.33,y-w*.11,x+w,y,x+w,540,x,540],face);
  poly(c,[a,y+2,x+w,y,x+w,540,a,540],side);
  line(c,[x,y,a,y+2,x+w,y],tint+'a8',1.4);
  if(w>31){
    const top=y+21+rng()*65;
    box(c,x-2,top,w+4,6,1,face);
    line(c,[x-1,top+1,x+w,top+1],tint,1.6);
    if(rng()<.7)line(c,[a-2,top+13,a-2,top+49],tint,2);
  }
  for(let yy=y+8;yy<540;yy+=10){
    for(let xx=x+3;xx<a-4;xx+=7){
      if(rng()<.55)continue;
      c.fillStyle=rng()<.35?amber+'95':tint+'b8';
      c.fillRect(xx,yy,4,3);
    }
  }
}
export function skyline(c,stage,near) {
  const rng=random(stage*8731+(near?41927:1177));
  if(!near)horizon(c,stage);
  for(const layer of near?[2,3]:[0,1]){
    c.globalAlpha=[.54,.76,.9,1][layer];
    for(let x=-15;x<1000;){
      const w=13+layer*8+rng()*(19+layer*5);
      const y=125+layer*80+rng()*127-(x<68||x>950?77:0);
      tower(c,rng,x,y,w,layer);
      x+=w-2;
    }
  }
  c.globalAlpha=1;
  if(near){
    c.fillStyle=wash(c,205,540,'#18102a00','#261f453d','#070d28e6');
    c.fillRect(0,205,1000,335);
  }else{
    c.fillStyle=wash(c,105,400,'#55508c00',skies[stage][2]+'73','#29244f');
    c.fillRect(0,105,1000,435);
  }
}

export function weather(c,stage,t) {
  // Drift between the city and the station layer. At zero time the whole
  // composition holds still, including the transit lights.
  for(let i=0;i<11;i++){
    const dir=i%2?1:-1;
    const x=dir*(((t*(.023+.004*(i%4))+i*217)%1100)-550)+480;
    const y=83+(i*73)%420;
    line(c,[x-43*dir,y,x,y],i%2?'#ff76be99':'#9bffee99',1.7);
    line(c,[x-6*dir,y,x,y],white,2.6);
  }
  if([1,4,6,8].includes(stage)){
    for(let i=0;i<134;i++){
      const y=(i*137+t*.13)%578-22;
      const x=(i*337+163-y*.23)%1000;
      line(c,[x,y,x-4,y+17],i%2?'#aeebff6b':'#b299fc5e',1.3);
    }
  }else{
    for(let i=0;i<37;i++){
      const x=(i*137+Math.sin(.001*t+i)*9)%960;
      const y=540-(i*313+.008*t)%540;
      oval(c,x,y,1,2,i%3?'#ffe2bca1':'#acf7ffbd');
    }
  }
}

const accents=[amber,mint,rose,'#df92ff','#ff965f',ice];
// All six districts sit on a bevelled maglev podium, with four induction
// coils beneath it and a coloured strip facing the viewer.
function podium(c,color) {
  glow(c,0,23,125,color);
  for(const x of [-76,-35,35,76]){
    const y=30+(80-Math.abs(x))*.18;
    poly(c,[x-13,y,x+13,y,x+10,y+14,x-6,y+17,x-13,y+7],steel,ink,3);
    line(c,[x-6,y+13,x+7,y+11],mint,3);
    line(c,[x-4,y+19,x+5,y+18],ice,1.5);
  }
  const top=[-106,10,-40,-13,19,-15,105,6,104,14,37,36,-26,37,-103,18];
  c.save();
  c.translate(0,15);
  poly(c,top,ink,ink,5);
  c.restore();
  poly(c,[-103,18,-26,37,37,36,104,14,104,27,36,49,-26,50,-103,31],night,ink,3);
  poly(c,[-102,20,-25,37,-25,50,-102,31],plum);
  poly(c,[-24,37,37,36,37,48,-24,50],steel);
  line(c,[-101,22,-25,41,37,40,102,19],color,2.8);
  for(let i=0;i<6;i++){
    const x=45+i*10,y=40-i*3.25;
    line(c,[x,y,x+5,y-1.6],i%2?white:color,2.4);
  }
  for(let x=-17;x<32;x+=7)line(c,[x,45,x+2,45],ink,3);
  poly(c,top,wash(c,-15,32,'#8b82dc','#686dbe','#454984'),ink,2.3);
  line(c,[-102,16,-25,35,36,34,102,13],white,1.6);
  oval(c,0,11,72,18,night+'b2',color+'76');
}
function block(c,x,y,w,h,lit,shade,top) {
  const a=x-w,b=x+w,d=w*.26;
  poly(c,[a,y-d,a,y-h-d,x,y-h-2*d,b,y-h-d,b,y-d,x,y],shade,ink,2.5);
  poly(c,[a,y-d,a,y-h-d,x,y-h,x,y],lit,ink,1.3);
  poly(c,[a,y-h-d,x,y-h-2*d,b,y-h-d,x,y-h],top,ink,1.4);
}
function windows(c,x,y,w,color) {
  for(let i=0;i<w;i++){
    const n=4+5*i;
    line(c,[x-n,y-n*.26,x-n,y-n*.26-5],color,2.4);
    line(c,[x+n,y-n*.26,x+n,y-n*.26-5],ice,2.4);
  }
}
function light(c,x,y,tone) {
  line(c,[x,y,x,y-24],ink,5);
  line(c,[x-1,y,x-1,y-21],lilac,1.3);
  glow(c,x,y-23,14,tone);
  box(c,x-2.7,y-27,5.4,10,2,tone,ink,1.3);
  line(c,[x,y-24,x,y-19],white,2.2);
}

function clock(c) {
  for(const x of [-49,48]){
    block(c,x,12,23,25,'#cd586e','#563362','#f3987d');
    block(c,x,0,15,32,'#835083','#342d68','#ffc780');
    windows(c,x,-5,2,amber);
    windows(c,x,-18,2,rose);
    poly(c,[x-17,-33,x,-53,x+17,-33,x,-28],rose,ink,2);
    poly(c,[x,-53,x+16,-34,x,-29],'#783269');
    line(c,[x,-52,x,-59],amber,2.5);
  }
  block(c,0,25,37,18,'#a5546e','#452858',amber);
  block(c,1,13,24,79,'#db734c','#614067','#ffdbc6');
  for(const y of [-1,-14,-27])windows(c,1,y,4,amber);
  poly(c,[-29,-57,-19,-88,3,-99,24,-83,31,-60,7,-46],'#6d396a',ink,3);
  poly(c,[-24,-62,-17,-87,4,-100,4,-61],'#bb505a');
  line(c,[2,-99,2,-111],amber,3);
  for(let i=0;i<3;i++){
    const w=14+i*4;
    line(c,[-w,-91+i*6,2,-87+i*6,w,-91+i*6],amber,2);
  }
  oval(c,1,-52,31,32,'#943b64',ink,4);
  oval(c,-3,-53,29,30,'#6f395d',amber,3);
  oval(c,-3,-53,23.5,24,wash(c,-70,-31,white,'#ffe088'),ink,2.3);
  c.save();
  c.translate(-3,-53);
  for(let j=0;j<12;j++){
    line(c,[0,-21,0,j%3?-19:-16],ink,j%3?1.5:3);
    c.rotate(Math.PI/6);
  }
  line(c,[-11,6,0,0,3,-14],ink,3.8);
  oval(c,0,0,3.5,3.5,rose,ink,1.6);
  c.restore();
  block(c,1,23,21,6,'#75376e','#4a2b60','#ae6075');
  windows(c,1,23,3,amber);
  for(const x of [-80,79])light(c,x,14,rose);
}
function leaves(c,x,y,k) {
  c.save();c.translate(x,y);c.scale(k,k);
  for(let i=-2;i<=2;i++){
    c.save();c.rotate(i*.6);
    shape(c,'M0 0Q-14-11 2-28Q14-13 0 0Z',i%2?'#108874':'#5ed899',night,1.6);
    line(c,[0,-2,1,-20],i%2?mint:'#daf08b',1.6);
    c.restore();
  }
  c.restore();
}
function bloom(c,x,y,k) {
  c.save();c.translate(x,y);c.scale(k,k);
  for(let i=0;i<5;i++){
    oval(c,0,-5,4.5,6,'#fc72ad',plum,1.6);
    c.rotate(Math.PI*.4);
  }
  oval(c,0,0,3.6,3.6,amber);
  c.restore();
}
function garden(c) {
  oval(c,0,6,69,19,'#18506a',ink,4);
  shape(c,'M-62 0V-13A62 62 0 0 1 62-13V0Q0 37-62 0',
    wash(c,-76,6,'#efffff','#54f1d5','#146580','#13485c'),ink,4);
  for(const [x,y,k] of [[-27,1,1.13],[5,-10,1.82],[33,3,1.05]])leaves(c,x,y,k);
  for(const [x,y,k] of [[-23,-25,.75],[21,-27,1.05],[-2,-42,.68],[4,-10,.8]])bloom(c,x,y,k);
  shape(c,'M-56-41Q0-18 56-41M-62-15Q0 13 62-15M-31 12Q-36-57 0-75Q36-57 31 12M0-75V17',
    null,'#0e4b62',4);
  shape(c,'M-56-42Q0-19 56-42M-62-16Q0 12 62-16M-32 11Q-37-57 0-75Q34-57 30 12M-1-75V17',
    null,ice,1.7);
  shape(c,'M-56-22Q-53-60-12-70L-25-41Q-52-9-56-22M21-66Q51-50 54-27L41-32Z',
    '#fcffff63');
  shape(c,'M-60-34Q-55-54-34-65',null,white,3.6);
  oval(c,0,-75,13,4,mint,ink,2);
  line(c,[0,-76,0,-90],ice,2);
  poly(c,[0,-103,-7,-93,0,-85,7,-93],rose,ink,2);
  shape(c,'M-65-2Q0 34 65-2V6Q0 43-65 6Z',mint,ink,2.4);
  for(const x of [-69,69]){
    leaves(c,x,12,.92);
    bloom(c,x+3,-1,.75);
  }
  block(c,0,27,17,12,'#149e95','#233965',mint);
  windows(c,0,25,3,white);
}
function quay(c) {
  block(c,-41,10,23,20,'#a2447a','#422e67',rose);
  block(c,47,14,18,37,plum,steel,ice);
  windows(c,47,9,3,ice);
  windows(c,-41,4,4,rose);
  line(c,[-53,0,-31,-43,34,-30,55,-2],ink,2.8);
  block(c,2,24,34,13,'#7f548d','#363768',lilac);
  windows(c,2,20,6,amber);
  c.save();
  c.translate(2,-55);c.scale(.89,.96);c.rotate(-.13);
  poly(c,[-50,-12,-85,-34,-78,-8,-90,-3,-73,7,-80,25,-42,11],rose,ink,3);
  poly(c,[-51,-4,-78,-24,-73,-7,-57,2],amber);
  poly(c,[-21,23,-10,42,28,42,39,28],steel,ink,3);
  line(c,[-9,34,31,34],ice,4);
  oval(c,0,0,73,32,wash(c,-30,32,white,'#ffb392',rose,'#a93976','#413472'),ink,3.4);
  shape(c,'M-66-13Q-6-9 62-17Q72-11 75-1Q6 8-71 0Z',white);
  shape(c,'M-66 9Q13 19 71 5M-61 17Q6 26 66 14',null,'#812658',1.8);
  shape(c,'M-23-30Q-46-2-25 30M23-30Q7-1 26 30',null,ink,5);
  shape(c,'M-24-30Q-46-2-26 30M22-30Q6-1 25 30',null,amber,2.5);
  poly(c,[-20,-6,7,-17,-1,-7,11,-5,-18,5,-7,-4],rose,ink,1.9);
  line(c,[-48,-18,-31,-23],white,3);
  oval(c,72,-1,4,7,amber,ink,1.8);
  c.restore();
  light(c,-83,15,rose);light(c,81,10,ice);
}
function speaker(c,x,y,r) {
  oval(c,x,y,r,r,steel,ink,3.5);
  oval(c,x,y,r*.8,r*.8,night,lilac,2);
  oval(c,x,y,r*.55,r*.55,plum,ink,2);
  oval(c,x,y,r*.34,r*.34,rose);
  oval(c,x-2,y-2,r*.17,r*.17,white);
}
function note(c,x,y,k) {
  c.save();c.translate(x,y);c.scale(k,k);
  const d='M-6 0V-29L20-37V-9';
  shape(c,d,null,ink,10);
  shape(c,d,null,amber,5);
  line(c,[-5,-21,19,-28],amber,4);
  oval(c,-12,1,9,7,amber,ink,2);
  oval(c,14,-8,9,7,amber,ink,2);
  c.restore();
}
function hall(c) {
  for(const x of [-54,54]){
    block(c,x,14,20,59,'#573781','#3b2f6b',lilac);
    speaker(c,x,-9,14);
    speaker(c,x,-34,9);
  }
  for(let i=-3;i<=3;i++){
    const h=81-Math.abs(i)*8;
    box(c,12*i-5,-h,10,h,5,steel,ink,2.8);
    line(c,[12*i,-h+4,12*i,-5],i%2?rose:lilac,5);
  }
  oval(c,0,-21,40,40,wash(c,-61,15,'#ed78dc',plum,'#3f2a68'),ink,3.5);
  oval(c,0,-21,31,31,night,rose,3);
  for(let i=-3;i<=3;i++){
    const h=[5,12,17,9][Math.abs(i)];
    line(c,[7*i,-21-h,7*i,-21+h],i%2?mint:lilac,4);
  }
  shape(c,'M-48-13Q-45-80 0-80Q45-80 48-13',null,ink,10);
  shape(c,'M-48-13Q-45-80 0-80Q45-80 48-13',null,lilac,5);
  block(c,1,28,43,10,'#8747aa','#513877',rose);
  windows(c,1,27,8,white);
  note(c,45,-62,.94);note(c,-47,-59,.55);
  light(c,-81,15,rose);light(c,81,15,rose);
}
function glass(c) {
  for(const [x,h] of [[-58,53],[-35,72],[53,64]]){
    shape(c,'M'+(x-5)+' '+(-h)+'q-11-11-4-17t-8-14q10-1 15 8t2 16l9 7Z','#e4a7ff94');
    poly(c,[x-8,-h,x+8,-h,x+13,3,x-13,3],'#923f66',ink,3);
    for(let i=0;i<4;i++)box(c,x-9,-h+12*i,18,5,1,i?amber:rose);
    line(c,[x+5,-h+5,x+7,-2],'#42295199',5);
  }
  for(const x of [-48,47]){
    block(c,x,15,26,27,'#9f4d49','#673b69','#ffa260');
    windows(c,x,11,4,amber);
    windows(c,x,-1,4,amber);
    block(c,x,-13,18,8,plum,'#352759',rose);
  }
  block(c,1,24,34,23,'#bf5f4a','#5d3262','#fdb764');
  oval(c,0,-10,36,14,'#952f57',ink,3);
  oval(c,0,-10,30,10,'#ffb05c','#ffdf8f',3);
  for(let i=0;i<6;i++)line(c,[-20+i*8,10,-20+i*8,15],amber,3);
  glow(c,0,-44,64,ice);
  poly(c,[0,-91,24,-66,21,-35,0,-13,-18,-28,-24,-66],mint,ink,3);
  poly(c,[0,-89,-23,-65,-5,-52,22,-66],ice);
  poly(c,[0,-17,-4,-52,22,-65,20,-36],'#368dc0');
  poly(c,[-4,-52,0,-17,12,-40,22,-64],'#52ddf2');
  poly(c,[-23,-65,-14,-34,-4,-52],white);
  line(c,[-8,-56,0,-88,10,-68],white,2.5);
  for(const x of [80,-80])light(c,x,9,amber);
}
function archive(c) {
  block(c,-4,18,65,12,steel,'#493870',ice);
  block(c,1,27,48,9,'#9789d3','#62599c',white);
  for(let i=0;i<3;i++){
    line(c,[-19+i*4,15+i*4,20-i*4,15+i*4],ice,2);
  }
  for(const x of [-55,-35,-16,16,35,55]){
    const y=10-Math.abs(x)*.24;
    box(c,x-6,y-42,12,43,2,wash(c,-38,5,white,lilac,'#9089ec'),ink,2);
    line(c,[x-3,y-38,x-3,y],white,2.4);
    box(c,x-9,y-3,18,6,2,lilac,ink,2);
  }
  block(c,0,-25,71,10,'#655ab4','#533978',ice);
  for(const y of [-48,-60,-72]){
    poly(c,[-49,y-18,-4,y-7,49,y-15,48,y-5,-3,y+5,-49,y-7],ice,ink,2);
    line(c,[-46,y-16,-4,y-5,45,y-13],y===-60?lilac:mint,3);
  }
  shape(c,'M0-44Q-15-56-47-56L-54-90Q-22-93 0-78Q18-94 54-90L47-56Q14-57 0-44Z',
    '#967bf0',ink,3);
  shape(c,'M0-48Q-18-62-44-60L-49-94Q-20-95 0-80Q20-95 49-94L44-60Q15-60 0-48Z',
    wash(c,-94,-49,white,'#dcfdff','#85a2e4'),ink,2);
  line(c,[0,-79,0,-51],plum,2.4);
  for(let i=0;i<3;i++)for(const k of [-1,1]){
    line(c,[k*38,-84+i*7,k*25,-82+i*7,k*11,-77+i*7],'#6652a4',2);
  }
  poly(c,[10,-86,24,-91,23,-66,16,-68,9,-60],rose,plum,1.5);
  for(const x of [-81,81])light(c,x,11,ice);
}

const districts=[clock,garden,quay,hall,glass,archive];
export function station(c,i) {
  podium(c,accents[i]);
  districts[i](c);
}
