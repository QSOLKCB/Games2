// SPDX-License-Identifier: Apache-2.0
// Engraved atlas. All variation comes from a local, repeatable drawing seed.
export const navy='#081f3a', gold='#f4bf5a', ivory='#fff0c8';
const dark='#132039',ink='#2c202d',brass='#ab753b',light='#fffbd9';
const teams=['#20c9ae','#f46953','#b997ff','#f7bf46'];
const folds=['#086e72','#aa3443','#6b4698','#b36126'];
const tint=side=>teams[side]??'#e0d5b9';
const fold=side=>folds[side]??'#857875';

function random(seed) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function wash(c,y,h,...colors) {
  const g=c.createLinearGradient(0,y,0,h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function finish(c,fill,edge,w) {
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
}
export function line(c,p,color,w=1) {
  c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  finish(c,null,color,w);
}
export function poly(c,p,color,edge,w=1) {
  c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();
  finish(c,color,edge,w);
}
function shape(c,d,color,edge,w=1) {
  const p=new Path2D(d);
  if(color){c.fillStyle=color;c.fill(p);}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p);}
}
export function oval(c,x,y,rx,ry,fill,edge,w=1) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  finish(c,fill,edge,w);
}
function place(c,x,y,k,draw,...args) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  draw(c,...args);
  c.restore();
}
export function star(c,x,y,r,color,edge,w=1) {
  const p=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    const d=i%2?r*.5:r;
    p.push(x+d*Math.sin(a),y-d*Math.cos(a));
  }
  poly(c,p,color,edge,w);
}

// The chart border, rhumb lines and compass are decor, outside all land cells.
function compass(c) {
  oval(c,0,0,47,47,navy,brass,2);
  oval(c,0,0,43,43,null,gold,1);
  oval(c,0,0,35,35,'#153552',brass,1.5);
  for(let i=0;i<48;i++){
    line(c,[0,-41,0,i%3?-39:-36],i%3?brass:ivory,i%3?1:2);
    c.rotate(Math.PI/24);
  }
  for(let j=0;j<2;j++){
    c.rotate(Math.PI/4);
    for(let i=0;i<4;i++){
      const tip=j?-48:-33;
      poly(c,[-10,0,0,tip,10,0],j?ivory:brass,ink,2);
      poly(c,[0,tip,10,0,0,10],j?(i===0?'#ea6649':'#b07638'):gold);
      c.rotate(Math.PI/2);
    }
  }
  oval(c,0,0,10,10,navy,gold,2);
  oval(c,0,0,5,5,'#20c9ae',ivory,1.5);
  oval(c,-2,-2,1.7,1.7,light);
}
function corner(c) {
  shape(c,'M0 0H57Q32 2 28 11L12 12L11 28Q2 32 0 57Z',navy,gold,1.5);
  shape(c,'M3 3H32L14 9L9 14L3 32Z',brass);
  oval(c,6,6,3,3,gold);
  shape(c,'M17 31Q33 31 31 17Q16 17 17 31M20 29L28 20',null,brass,1.5);
}
function frame(c) {
  c.strokeStyle=navy;c.lineWidth=16;c.strokeRect(0,0,1040,684);
  for(const [k,tone,w] of [[7,gold,2],[11,brass,1]]){
    c.strokeStyle=tone;
    c.lineWidth=w;
    c.strokeRect(k,k,1040-k*2,684-k*2);
  }
  for(const x of [7,1033])for(const y of [7,677]){
    c.save();
    c.translate(x,y);
    c.scale(x<500?1:-1,y<300?1:-1);
    corner(c);
    c.restore();
  }
  for(const y of [26,658]){
    for(let i=-6;i<=6;i++){
      const x=520+i*67;
      if(i<6)line(c,[x+6,y,x+61,y],'#bd93587a',1);
      const n=i%3?2:5;
      poly(c,[x-n,y,x,y-n,x+n,y,x,y+n],n===5?gold:brass);
    }
  }
}

// A small marginal woodcut in the open sea of the first two charts.
function whale(c) {
  const shade='#0c314f',etch='#7baabe',pale='#abc8be';
  c.globalAlpha=.8;
  for(let i=0;i<8;i++) {
    const r=94-(i%3)*11;
    line(c,[-r,24+i*3,r-20,24+i*3],i%2?shade:etch,1);
  }
  shape(c,'M-82 22Q-88-18-45-28C14-43 28 15 65-1Q77-7 79-20Q56-14 49-43Q70-43 82-29Q91-48 113-50Q113-25 88-20Q88-1 65 16Q52 26 28 28L-55 28Z',shade,etch,2);
  shape(c,'M-80 21Q-75 36-40 34L25 33Q45 32 66 15Q40 25 3 10Q-14 2-27 10Q-56 25-80 21Z',etch,pale,1.5);
  shape(c,'M-68-12Q-45-34-8-19Q0-26 10-16L20-5Q31 8 59 4M80-15Q75-5 70-4M58-39L77-26M89-26L107-44',null,etch,1.3);
  for(let i=0;i<8;i++) {
    const x=-64+i*6;
    line(c,[x,22-i,x+13,31],shade,1.2);
    line(c,[16+i*4,5+i*.7,12+i*4,10+i],etch,1.2);
  }
  shape(c,'M-24 6Q-7 6 27 37Q-11 37-24 6Z',shade,etch,2);
  line(c,[-19,9,-4,22,19,34],etch,1);
  oval(c,-38,-1,5,5,etch,shade,2);
  oval(c,-39,-1,2.5,2.5,shade);
  shape(c,'M-74 7Q-69 18-45 7M-69-5Q-61-11-56-10M-52 0L-48-1',null,pale,1.2);
  shape(c,'M-43-32Q-65-45-71-31Q-76-52-56-46Q-60-62-75-51Q-60-74-45-51Q-43-72-22-67Q-38-61-38-52Q-24-66-11-49Q-27-56-43-32Z',shade,etch,1.5);
  line(c,[-46,-37,-48,-47,-52,-54],pale);
  for(const [x,y] of [[-68,-67],[-35,-78],[-28,-38],[-17,-64],[-83,-48],[-76,-35]])
    oval(c,x,y,1.6,2.5,pale);
  shape(c,'M32-43Q42-47 49-40Q54-50 66-51M13-52Q21-54 25-51Q28-57 34-57M-121 18Q-112 24-102 18Q-83 30-69 22Q-54 30-45 25M39 26Q48 33 56 25Q68 31 77 24Q91 32 103 25',null,etch,2.3);
}
export function ocean(c,stage) {
  const rng=random(4357+stage*54221);
  const g=c.createRadialGradient(480,282,30,520,330,610);
  g.addColorStop(0,'#206079');
  g.addColorStop(.48,'#133e61');
  g.addColorStop(1,'#071936');
  c.fillStyle=g;
  c.fillRect(0,0,1040,684);
  for(let i=0;i<23;i++){
    const x=1040*rng(),y=684*rng();
    const mist=c.createRadialGradient(x,y,1,x,y,160);
    mist.addColorStop(0,'#329ea838');
    mist.addColorStop(1,'#329ea800');
    c.fillStyle=mist;
    c.fillRect(x-160,y-160,320,320);
  }
  for(let x=24;x<=1016;x+=76)line(c,[x,0,x,684],'#85c7c71a');
  for(let y=7;y<684;y+=66)line(c,[0,y,1040,y],'#85c7c71a');
  for(const [x,y] of [[960,77],[72,610]]){
    for(let n=0;n<32;n++){
      const a=n*Math.PI/16;
      line(c,[x,y,x+Math.sin(a)*1300,y+Math.cos(a)*1300],'#d5b37026');
    }
    for(const r of [62,104,261,475])oval(c,x,y,r,r,null,'#d5b37024');
  }
  for(let i=0;i<1040;i++){
    const x=rng()*1040,y=rng()*684;
    const w=3+rng()*12;
    line(c,[x,y,x+w,y],i%3?'#8dc6d72f':'#76b7c544',1.15);
    if(i%6===0){
      line(c,[x-3,y+3,x+w-6,y+3],'#82e3dc4d');
      line(c,[x+5,y+6,x+w+5,y+6],'#82e3dc36');
    }
  }
  for(let i=0;i<48;i++){
    c.save();
    c.translate(rng()*1040,rng()*684);
    shape(c,'M-20 0Q-15 3-10-2Q-5 3 0-2Q5 3 10-2Q15 3 20 0M-5 5Q0 8 4 5',null,'#75d3d458',1.5);
    c.restore();
  }
  if(stage===0)place(c,827,545,1.07,whale);
  if(stage===1)place(c,862,572,.85,whale);
  frame(c);
  place(c,960,77,1.03,compass);
  place(c,72,610,.77,ship,'#e57349');
}

function ship(c,accent) {
  oval(c,0,17,40,6,'#03162a77');
  for(let i=0;i<3;i++)line(c,[-36+i*5,17+i*4,28-i*5,17+i*4],'#7bdddc',1.5);
  line(c,[-30,5,-4,-32,20,-23,39,6],brass,1);
  for(const [x,y] of [[-5,-36],[18,-25]]){
    line(c,[x,10,x,y],ink,4);
    line(c,[x-1,10,x-1,y],gold,1.4);
    poly(c,[x,y,x-20,y-3,x-14,y,x-20,y+4,x,y+5],accent,ink,1);
  }
  shape(c,'M-8-28Q-17-11-37 0L-9 1ZM17-20Q13-11 4 3L24 5Q25-8 17-20',ivory,ink,1.6);
  shape(c,'M-4-26Q-8-9-3 2L17 3Q10-15-4-26M21-19L38 3L24 1Z',light,ink,1.5);
  shape(c,'M-26-4L-10-14L-13-1ZM-4-19Q4-8 3 0L-2 0Z','#ddae65');
  poly(c,[-35,3,-16,6,12,7,36,2,26,17,-21,17],ink,gold,2);
  line(c,[-24,10,-12,12,15,12,28,8],accent,3);
  for(let i=-2;i<=2;i++)oval(c,i*8,8,1.4,1.4,light);
  shape(c,'M-42 15L-28 15L-23 19L2 19M26 17L31 14L43 14',null,'#c8fff3',2);
}

// A tide lane's midpoint carries its own merchant ship or storm warning.
export function ferry(c,closed) {
  if(!closed){
    place(c,0,0,.8,ship,gold);
    return;
  }
  oval(c,0,0,27,27,'#451f39',ivory,2);
  oval(c,0,0,24,24,'#722e47','#fb7061',3);
  shape(c,'M-14-1Q-20-10-10-11Q-4-21 5-14Q16-17 15-6Q22 0 14 3L-10 3Z','#cabde6',dark,2);
  poly(c,[1,-8,-11,9,-3,8,-6,20,11,2,3,3,7,-8],gold,ink,2);
}

const soils={
  plain:['#ffe8a2','#d7ad56','#b57841','#985c37'],
  port:['#ffdfa0','#e2ac78','#b57257','#934e49'],
  ridge:['#e0e6e4','#9fb2b7','#757f98','#53577a'],
  grove:['#d7e69d','#92bc6a','#529263','#345c55'],
};

// Subdivide each side of the province, preserving its six headlands.
// The surf, shoals, cliff faces, soil and shoreline all follow this coast.
function coastline(rng) {
  const p=[];
  for(let side=0;side<6;side++)for(let step=0;step<9;step++){
    const a=side*Math.PI/3,b=a+Math.PI/3;
    const t=step/9,r=step===0?68+rng()*6:65+rng()*10;
    p.push((Math.sin(a)*(1-t)+Math.sin(b)*t)*r,
      -(Math.cos(a)*(1-t)+Math.cos(b)*t)*r);
  }
  return p;
}
function island(c,terrain,rng) {
  const soil=soils[terrain],p=coastline(rng);
  c.save();
  c.translate(2,6);
  poly(c,p,'#061735','#05173274',22);
  c.translate(-2,-4);
  poly(c,p,'#0e5366','#3594a371',17);
  poly(c,p,'#228699','#7cd6ce68',8);
  c.setLineDash([6,4,13,8,3,5]);
  poly(c,p,navy,'#d1ffebc4',5);
  c.restore();
  c.save();
  c.translate(0,6);
  poly(c,p,'#624543','#13253b',3);
  c.restore();
  for(let i=28;i<82;i+=2){
    const x=p[i],y=p[i+1],dx=p[i+2],dy=p[i+3];
    poly(c,[x,y,dx,dy,dx,dy+6,x,y+6],x>dx&&x>0?'#593b46':i%4?'#b07952':'#e1a663');
  }
  poly(c,p,wash(c,-55,52,soil[0],soil[1],soil[2]),soil[3],4);
  c.save();
  c.clip();
  for(let i=0;i<10;i++){
    const x=rng()*140-70,y=rng()*138-69;
    const k=rng()*22+15;
    poly(c,[x-k,y+9,x-15,y-9,x+4,y-14,x+k,y-7,x+k+3,y+8,x,y+16],
      i%2?soil[3]+'38':soil[0]+'66');
  }
  c.save();
  c.translate(1,-2);
  c.scale(.85,.85);
  poly(c,p,null,soil[3]+'88',1.3);
  c.restore();
  for(let j=0;j<50;j++){
    const x=rng()*124-62,y=rng()*144-72;
    line(c,[x,y,x+2+rng()*6,y-1],j%2?soil[3]+'99':soil[0],1.4);
  }
  if(terrain==='port'){
    shape(c,'M-80-60L-47-39L-36-32L-38-23L-29-19L-13 5L-42 15L-73 10Z',
      '#237986','#ffe7a3',3);
    shape(c,'M-66-9L-43-9M-50-3L-25-3',null,'#8adcd4',2);
  }else if(terrain==='plain'){
    for(let i=0;i<9;i++)line(c,[-60+i*8,-15,-20+i*8,-48],soil[3]+'80',1.3);
    for(let i=0;i<6;i++)line(c,[i*8,-57,38+i*8,-20],gold,2.4);
  }
  c.restore();
  poly(c,p,null,'#ffe2a2',1.9);
  for(let j=0;j<8;j++){
    const a=rng()*Math.PI*2;
    const x=Math.sin(a)*73,y=Math.cos(a)*73;
    line(c,[x-3,y+2,x+4,y+2],'#7ad3d2',1.5);
    poly(c,[x-3,y+1,x-1,y-3,x+2,y-2,x+3,y+1],j%2?brass:soil[1],dark,.8);
  }
}

function fir(c,x,y,k) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  oval(c,2,2,9,3,'#19283d6b');
  line(c,[0,-20,0,2],ink,4);
  poly(c,[-10,-3,-6,-12,-9,-10,-4,-20,-6,-19,0,-33,7,-18,4,-19,10,-10,7,-11,11,-4,0,-1],
    '#105348',dark,1.8);
  poly(c,[-8,-5,-3,-14,-6,-13,-2,-20,-4,-19,0,-30,1,-14,-1,-7],'#54bc73');
  line(c,[-6,-6,-3,-10,-4,-10,0,-17],'#d6ec88',1.4);
  c.restore();
}
function peak(c,x,y,k) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  poly(c,[-30,0,-18,-21,-10,-29,0,-46,10,-35,22,-12,31,0,7,-2,4,2],
    '#585778',ink,2);
  poly(c,[-29,-1,-17,-21,-9,-28,0,-46,-4,-21,1,-25,-10,-8,-8,-17],'#afbac7');
  poly(c,[-18,-18,-10,-30,0,-46,10,-35,14,-26,5,-32,0,-21,-3,-32,-10,-18,-10,-23],light);
  poly(c,[3,-29,10,-18,9,-20,19,-7,13,-9,12,-4],'#828399');
  line(c,[4,-21,4,-12,8,-7],ink,1.5);
  line(c,[-6,-8,-1,-15],ivory,2);
  c.restore();
}
function mill(c) {
  poly(c,[-9,2,-6,-24,0,-32,7,-24,10,2],ivory,ink,2);
  poly(c,[3,-23,7,-21,9,1,4,2],'#af7647');
  poly(c,[-10,-21,0,-37,11,-21],'#ad4232',ink,1.7);
  line(c,[-2,1,-2,-5],ink,4);
  c.translate(0,-20);
  c.rotate(Math.PI/5);
  for(let i=0;i<4;i++){
    line(c,[0,0,0,-20],ink,2.6);
    poly(c,[0,-20,6,-19,4,-6,0,-7],light,ink,1.4);
    c.rotate(Math.PI/2);
  }
  oval(c,0,0,3,3,gold,ink,1.7);
}
function house(c,x,y,k) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  poly(c,[-7,0,-7,-12,6,-12,6,0],ivory,ink,1.7);
  poly(c,[2,-11,6,-11,6,0,2,0],brass);
  poly(c,[-10,-10,-1,-19,10,-10],'#df5840',ink,1.7);
  line(c,[-3,-6,-3,-2],ink,2.5);
  c.restore();
}
function village(c,variation) {
  if(variation%2) c.scale(-1,1);
  house(c,-7,-5,.84);
  house(c,6,-7,variation%3?1.12:1.45);
  if(variation%4)house(c,13,1,.82);
  house(c,-1,2,variation%3?.98:.78);
}
function rampart(c) {
  shape(c,'M-17 0L-16-29H-9V-22H-4V-29H4V-22H9V-29H16L18 0Z',ivory,ink,2.7);
  poly(c,[9,-20,15,-23,16,0,8,0],'#ad7d58');
  line(c,[-14,-18,15,-18],'#c69a67',2);
  shape(c,'M-6 0V-8Q0-19 6-8V0Z',dark);
  line(c,[-11,-12,-11,-9],ink,2.3);
  line(c,[11,-12,11,-9],ink,2.3);
  line(c,[-18,0,19,0],ink,3);
}
function stall(c) {
  poly(c,[-15,0,-15,-17,15,-17,15,0],dark,ink,2.6);
  for(const x of [-13,13])line(c,[x,0,x,-18],gold,2.5);
  for(let i=0;i<6;i++)oval(c,-9+4*i,-6-i%2,2.5,2.5,i%2?'#bcec69':'#ffba33');
  poly(c,[-16,-5,16,-5,16,1,-16,1],'#db813d',ink,1.5);
  poly(c,[-19,-15,-13,-29,13,-29,19,-15],'#da4144',ink,2);
  for(let i=-2;i<=2;i++){
    const x=i*7;
    const color=i%2?'#da4144':light;
    if(i%2===0)poly(c,[x-3.5,-15,x*.72-2,-28,x*.72+2,-28,x+3.5,-15],color);
    shape(c,'M'+(x-3.5)+' -15v2q3.5 6 7 0v-2',color,ink,1.4);
  }
  line(c,[-13,-29,13,-29],ink,2);
}

function crest(c,side,color) {
  if(side===0){
    shape(c,'M-12-8Q-7-4 8-10L5-4Q-8 0-12-8M-10-2Q-4 2 5-1L2 4Q-5 5-10-2M-6 4Q-3 7 2 7L-1 11Z',color);
  }else if(side===1){
    shape(c,'M-1-12Q9-6 6 1Q9-1 9-5Q15 10 1 11Q6 4 0 1Q0 5-4 6L-3 11Q-15 5-8-6L-7 0Q0-4-1-12Z',color);
  }else if(side===2){
    for(let i=0;i<4;i++){
      shape(c,'M0-13L4-7L0-2L-4-7Z',color);
      c.rotate(Math.PI/2);
    }
  }else if(side===3){
    oval(c,0,0,5,5,color);
    for(let i=0;i<8;i++){
      line(c,[0,-9,0,-11],color,2.5);
      c.rotate(Math.PI/4);
    }
  }else{
    shape(c,'M-9 6Q-9-10 9-10Q9 2-6 8L5-5Z',color);
    line(c,[-10,10,-2,2],color,2);
  }
}
function capital(c,side) {
  oval(c,0,0,22,6,'#00142380');
  for(const i of [-1,1]){
    c.save();
    c.translate(i*12,-4);
    c.scale(.45,.65);
    rampart(c);
    c.restore();
  }
  poly(c,[-9,0,-9,-26,9,-26,9,0],ivory,ink,2);
  poly(c,[3,-22,9,-22,9,0,3,0],brass);
  shape(c,'M-12-22Q-12-33 0-36Q12-33 12-22Z',gold,ink,2);
  line(c,[-8,-23,-4,-29],light,2);
  for(const x of [-5,0,5])line(c,[x,-18,x,-13],dark,2.4);
  shape(c,'M-5 0V-7Q0-13 5-7V0Z',dark);
  c.translate(0,-43);
  const crown=[-14,11,-19,-9,-8,-3,0,-15,8,-3,19,-9,14,11];
  poly(c,crown,fold(side),ink,9);
  poly(c,crown,tint(side),gold,4.5);
  line(c,[-12,12,12,12],ivory,2);
  place(c,0,1,.73,crest,side,ink);
}

export function province(c,land,stage) {
  const {id,terrain,seat,building}=land;
  const rng=random(99271+id*15759+stage*3911);
  island(c,terrain,rng);
  const capitalHere=seat>=0;
  const left=capitalHere?-35:-23;
  const scale=capitalHere?.74:.95;
  if(terrain==='ridge'){
    peak(c,left+14,-7,scale*.85);
    peak(c,left-9,-5,scale);
    fir(c,-47,3,.68);
  }else if(terrain==='grove'){
    for(const [x,y,k] of [[6,-20,1],[-10,-11,.91],[13,-6,.77],[0,1,1.2],[-15,0,.7]])
      fir(c,left+x,y,scale*k);
  }else if(terrain==='port'){
    place(c,-37,-16,.61,ship,'#fa6341');
    for(let i=0;i<3;i++)line(c,[-25+i*3,-3,-26+i*3,5],ink,2);
  }else{
    line(c,[-50,-1,-16,-4],'#fff2b5',3);
    place(c,left,-5,scale,mill);
  }
  fir(c,41,-19,.68);
  if(!capitalHere){
    house(c,6,-23,.73);
    house(c,1,-13,.88);
  }
  if(capitalHere)place(c,0,-8,1,capital,seat);
  const icon=building==='fort'?rampart:building==='market'?stall:village;
  const x=capitalHere?36:29;
  oval(c,x,-1,18,6,'#04202b55');
  place(c,x,-2,capitalHere?.9:1,icon,id+stage);
}

export function banner(c,side,units) {
  c.translate(0,19);
  const ribbon=[-42,-9,-60,-13,-54,0,-60,13,-38,15,-31,6];
  for(let i=0;i<2;i++){
    poly(c,ribbon,fold(side),dark,3);
    line(c,[-54,-8,-42,-5],tint(side),2);
    c.scale(-1,1);
  }
  const shield=[-43,-18,43,-18,43,13,34,21,0,25,-34,21,-43,13];
  c.save();c.translate(0,3);poly(c,shield,ink,ink,4);c.restore();
  poly(c,shield,tint(side),dark,4);
  line(c,[-40,-9,-40,-15,39,-15,39,-9],ivory,2.5);
  line(c,[-40,8,-40,12,-33,18,0,22,33,18,40,12,40,8],fold(side),2.6);
  oval(c,-22,2,15.5,15.5,dark,ivory,1.4);
  place(c,-22,2,.96,crest,side,tint(side));
  c.fillStyle=navy;
  c.font='900 37px system-ui, sans-serif';
  c.textAlign='center';
  c.textBaseline='middle';
  c.fillText(String(units),16,2,41);
}
