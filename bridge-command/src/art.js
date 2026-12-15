// SPDX-License-Identifier: Apache-2.0
// Deepwatch Bridge. The chart and four officer illustrations are local
// to this cartridge. The renderer never advances the mission clock.
import {distance,range,task} from './game.js';
import {HZ} from './missions.js';

const polar=Math.PI*2, night='#070f23', foam='#64f7df', gold='#ffcf63', coral='#ff6679';
const white='#f0faff', ice='#73c9ff';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));

// All contours are static drawing literals. Reuse their parsed geometry.
const contours=new Map();
function path(c,d,color,line,width=1) {
  if(!contours.has(d))contours.set(d,new Path2D(d));
  const p=contours.get(d);
  if(color){c.fillStyle=color;c.fill(p);}
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p);}
}
function stroke(c,color,width=1) {
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}
function circle(c,x,y,r,fill,line,width=1) {
  c.beginPath();c.arc(x,y,r,0,polar);
  if(fill){c.fillStyle=fill;c.fill();}
  if(line)stroke(c,line,width);
}
function bar(c,x,y,w,h,color) {
  c.fillStyle=color;c.fillRect(x,y,w,h);
}
function gradient(c,y,h,...colors) {
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function glow(c,x,y,r,color,alpha=1) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);
  g.addColorStop(1,color+'00');
  const a=c.globalAlpha;
  c.globalAlpha*=alpha;
  bar(c,x-r,y-r,2*r,2*r,g);
  c.globalAlpha=a;
}
function image(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}

// Cel-shaded profile studies. An illuminated earpiece picks out each
// station's colour. All portraits use the same shoulder and collar seam.
const officers={
  helm:[foam,'#f4ac83','#a85251','#182344','#426489'],
  science:['#beb0ff','#ffcf9f','#bb6e5f','#453b7e','#d2d7ff'],
  tactical:[coral,'#cc714f','#853c49','#2f1a38','#ab3f4c'],
  engineering:[gold,'#bc735f','#693844','#252546','#eb8252'],
};

export function portrait(c,key) {
  const [accent,skin,shade,hair,shine]=officers[key];
  c.save();
  c.beginPath();c.rect(0,0,100,100);c.clip();
  c.lineJoin=c.lineCap='round';
  bar(c,0,0,100,100,gradient(c,0,100,'#101930','#1f3650'));
  glow(c,66,40,62,accent,.48);
  circle(c,53,47,42,null,accent+'6a');
  path(c,'M0 92L79 0H89L9 100ZM90 45L100 33V36L50 100H44Z',accent+'3d');
  // Far shoulder, rear hair and the nape.
  path(c,'M11 102L24 84L64 66L91 82L99 105Z',hair,night,2);
  if(key==='helm') {
    path(c,'M30 29Q17 8 6 21L12 18Q0 51 18 71L15 54L30 77L26 38Z',hair,night,2);
    path(c,'M19 26L14 48L13 27L6 30L12 18L22 16Z',shine);
    path(c,'M27 16L19 28L26 36L33 23Z',accent);
  }else if(key==='science'){
    path(c,'M32 20C12 21 27 61 11 65L18 69L12 73L47 80L64 58L49 16Z',shine,night,2);
    path(c,'M25 31L39 59L34 75L23 66L28 62Z',hair);
  }else if(key==='tactical'){
    for(const [x,y,r] of [[21,41,13],[25,24,13],[36,17,12],[48,16,12],[59,18,15],[34,34,17]])
      circle(c,x,y,r,hair);
  }else{
    path(c,'M26 60L18 28L32 8L63 7L72 26L54 62Z',hair,night,2);
  }
  path(c,'M33 47L64 57L56 75L64 81L32 89L23 71L34 63Z',shade,night,2);
  path(c,'M35 55L60 65L56 74L50 78Z',night);
  // Profile highlight runs from brow to nose and chin.
  path(c,'M31 25Q52 -1 73 22L75 35L73 40L82 51L75 53L76 57L73 60L74 64Q73 74 65 73L49 68L35 57L29 43Z',skin,night,2.2);
  path(c,'M33 25L70 26L55 40L49 53L64 56L53 60L57 68L43 61L31 50Z',shade);
  path(c,'M70 24L74 35L71 40L79 50L73 50L70 44L64 41L67 36Z','#fff2c5b8');
  path(c,'M57 36L65 33L73 36L67 36L58 39Z',night);
  path(c,'M59 42L70 38L69 44L64 45Z',white,night,1.2);
  circle(c,67,41.5,2.5,night);
  path(c,'M67 52L72 51M65 58L74 57M69 62H72',null,night,1.6);
  if(key==='helm'){
    path(c,'M24 46L18 21L34 10L57 6L84 16L73 23L59 22L71 30L52 27L40 50Z',hair,night,2);
    path(c,'M21 26L37 12L57 9L72 15L53 14L33 25L42 15Z',shine);
    path(c,'M38 37L74 32L78 41L64 48L58 48L47 39Z',accent+'91',night,1.8);
    path(c,'M58 36L71 34L64 38L54 40Z',white);
  }else if(key==='science'){
    path(c,'M20 58L23 23Q29 6 48 6L67 9L81 18L75 29L53 22L52 36L46 30L45 64L41 68L40 45L31 52L30 43Z',shine,night,2);
    path(c,'M21 54L25 27L35 17L31 34L42 20L39 43L34 39Z',hair);
    path(c,'M37 39L57 43L56 38L72 35L71 46L61 49L56 44',null,night,1.6);
    path(c,'M55 12L77 19L74 23L59 19Z',white);
    circle(c,53,51,2.1,accent);
  }else if(key==='tactical'){
    path(c,'M21 41L17 25L33 11L61 10L77 15L74 24L51 24L47 35L38 36L38 53Z',hair);
    path(c,'M26 46L23 28L47 18L31 30L34 36L45 26L41 39Z',shine);
    path(c,'M47 50L51 59L62 63L72 61L71 71L59 76L40 62L36 48Z',hair,night,1.6);
    path(c,'M45 57L52 65L63 72L49 67Z',shine);
    path(c,'M58 28L64 39M60 45L65 51',null,'#ffe1b3',1.5);
  }else{
    path(c,'M26 45L19 35L28 12L49 9L77 15L73 26L58 21L48 24L50 36L39 43Z',hair);
    path(c,'M29 17Q36 -2 59 6L83 13L79 25L62 19L36 23Z',shine,night,2);
    path(c,'M30 18L62 14L76 18L48 17Z',gold);
    path(c,'M21 24L62 19L78 24L78 31L62 27L41 31L32 44H23Z',night);
    path(c,'M49 16L69 14L78 22L71 30L51 26Z','#639fb3',night,2);
    path(c,'M55 17H65L60 25H53Z',white);
    path(c,'M46 55L54 60L48 67L40 60Z',hair);
  }
  // Uniform, service ribbon and bone-conduction receiver.
  path(c,'M1 101L9 84L24 73L24 64L50 71L62 80L67 100Z',night);
  path(c,'M15 81L24 76L47 81L58 100H5Z','#36536a');
  path(c,'M24 66L46 73L50 79L27 74ZM9 90L20 81L43 87L42 94L18 87L5 100Z',accent);
  path(c,'M66 86L79 81L89 87L72 92ZM76 96L90 90L93 93L82 98Z',accent);
  circle(c,34,47,11,night,accent,1.6);
  circle(c,34,47,7,'#50647e');
  circle(c,34,47,4.6,accent);
  path(c,'M35 50L42 60L54 63',null,night,3.4);
  path(c,'M49 61L56 63',null,accent,2.2);
  c.restore();
}

// Sector portraits. Broken cloud bands and a narrow atmospheric rim on
// the sunward edge. A single deterministic texture is retained per chart.
// [planet x, y, radius, tilt, sunlight, surface, dust, gas]
const sky=[
  [802,12,172,-.45,'#98fff3','#337d9b','#9652c8','#1483ad'],
  [40,427,155,.23,'#ffca8d','#a64049','#ab3764','#694da8'],
  [690,580,208,.35,'#ccdeff','#6056ad','#225caf','#9549b9'],
  [278,-102,214,.38,'#9fffb6','#35797f','#274798','#127e87'],
  [943,92,189,-.73,'#ffb65e','#c04c34','#bf6049','#6e358f'],
  [609,-114,245,.32,'#b1c7ff','#5643a9','#7053e4','#4b7aad'],
  [58,86,131,.47,'#ffe8a1','#a25046','#a13a50','#535bab'],
  [804,580,214,.03,'#90ffd4','#177590','#1e6aa1','#288b87'],
  [170,565,233,-.48,'#ffb3d4','#9c4284','#4936bd','#dc5659'],
  [862,43,198,-.41,'#fff2a6','#947142','#c25562','#1a7093']
];
const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));

function field(seed) {
  let number=4729+seed*1301;
  function random() {
    number=Math.imul(number,1664525)+1013904223>>>0;
    return number/4294967296;
  }
  const values=Float32Array.from({length:65536},random);
  function noise(x,y) {
    const a=Math.floor(x),b=Math.floor(y),i=(a+b*256)&65535;
    let u=x-a,v=y-b;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (values[i]*(1-u)+values[i+1&65535]*u)*(1-v)+
      (values[i+256&65535]*(1-u)+values[i+257&65535]*u)*v;
  }
  return {random,noise};
}

function nebula(c,stage,noise){
  const dust=rgb(sky[stage][6]),gas=rgb(sky[stage][7]);
  const map=image(480,270),ctx=map.getContext('2d'),pixels=ctx.createImageData(480,270);
  const data=pixels.data;
  for(let y=0,k=0;y<270;y++){
    for(let x=0;x<480;x++){
      const u=x*.008,v=y*.011;
      const warp=noise(u,v)+.24*noise(4*u,4*v);
      const band=.5-Math.abs((y-135)/240+(stage%2?1:-1)*(x-240)/401+.96*(warp-.63));
      const gasMix=noise(u+1.4,v-2.6);
      const stream=noise(u*8,v*8+warp*1.5)+.6*noise(u*19,v*19);
      const density=Math.max(0,band)*(.37+stream)*(.3+warp);
      const grain=noise(x,y)*3;
      for(let j=0;j<3;j++)
        data[k++]=[3,9,23][j]+grain+density*(dust[j]*gasMix+gas[j]*(1-gasMix))*.62;
      data[k++]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
  c.drawImage(map,0,0,960,540);
}

function planet(c,stage,noise) {
  const [x,y,r,tilt,edge,tone]=sky[stage];
  const light=rgb(edge),ground=rgb(tone);
  const left=x>480?-1:1, up=y>270?-1:1;
  const globe=image(r*2,r*2),ctx=globe.getContext('2d'),pixels=ctx.createImageData(r*2,r*2);
  const data=pixels.data;
  const cs=Math.cos(tilt),sn=Math.sin(tilt);
  const stripes=stage%3===0||stage===7;
  for(let j=0,k=0;j<2*r;j++) {
    for(let i=0;i<2*r;i++,k+=4) {
      const u=(i-r+.5)/r,v=(j-r+.5)/r;
      const z2=1-u*u-v*v;
      if(z2<0)continue;
      const z=Math.sqrt(z2);
      const slope=.83*u*left+.54*v*up;
      const shade=Math.max(0,slope-z*.47);
      const ax=(u*cs+v*sn)*3+z,ay=(v*cs-u*sn)*4;
      const wind=noise(ax,ay)+.25*noise(ax*5,ay*4);
      const by=stripes?ay*6+wind*1.8:ay*2+wind;
      const a=noise(ax*2,by)+noise(ax*7,by*2)*.4+noise(ax*12,by*7)*.24;
      const cloud=clamp((a+.23*wind-.87)*2,0,1)*.56;
      const rim=Math.exp(-z*6)*(.44+.97*shade);
      for(let n=0;n<3;n++){
        const level=ground[n]*(1-cloud)+light[n]*cloud;
        data[k+n]=[4,9,24][n]+level*(.09+.68*shade)*(.69+.31*wind)+light[n]*rim;
      }
      data[k+3]=Math.min(255,z2*r*168);
    }
  }
  ctx.putImageData(pixels,0,0);
  const ringed=stage%3===2||stage===9;
  const ring=(front)=>{
    c.save();c.translate(x,y);c.rotate(tilt);
    for(let i=0;i<34;i++) {
      if(i>23&&i<28)continue;
      c.beginPath();
      c.ellipse(0,0,r*(1.39+i*.017),r*(.24+i*.003),0,front?0:Math.PI,front?Math.PI:polar);
      stroke(c,tone+(i%4?'62':'aa'),2.5);
    }
    c.restore();
  };
  if(ringed)ring(false);
  c.save();
  c.shadowColor=edge;c.shadowBlur=27;
  c.drawImage(globe,x-r,y-r);
  c.restore();
  glow(c,x+r*.83*left,y+r*.54*up,r*.42,edge,.22);
  if(ringed)ring(true);
}

function starfield(stage) {
  const chart=image(960,540),c=chart.getContext('2d');
  const {random,noise}=field(stage);
  nebula(c,stage,noise);
  for(let i=0;i<1660;i++) {
    const x=960*random(),y=540*random(),size=random();
    const color=[white,ice,'#ffd7b5','#dac5ff'][i%4];
    if(size>.98) {
      glow(c,x,y,7+size*4,color,.4);
      bar(c,x-4,y,9,.7,color);
      bar(c,x,y-3,.7,7,color);
    }
    c.globalAlpha=.21+.74*size;
    bar(c,x,y,.45+size,.45+size,color);
    c.globalAlpha=1;
  }
  planet(c,stage,noise);
  // Thin survey graticule and edge graduations, spaced in chart units.
  c.beginPath();
  for(let x=0;x<=960;x+=60){c.moveTo(x+.5,0);c.lineTo(x+.5,540);}
  for(let y=30;y<=540;y+=60){c.moveTo(0,y+.5);c.lineTo(960,y+.5);}
  stroke(c,'#a5dfff1a');
  for(let x=60;x<960;x+=120){
    for(let y=30;y<540;y+=120){
      bar(c,x-3,y,7,1,'#b2e9ff56');
      bar(c,x,y-3,1,7,'#b2e9ff56');
    }
  }
  for(let i=0;i<=960;i+=15){
    const n=i%60?3:8;
    bar(c,i,0,1,n,'#8cdcff88');bar(c,i,540-n,1,n,'#8cdcff88');
    if(i<540){
      bar(c,0,i,n,1,'#8cdcff88');bar(c,960-n,i,n,1,'#8cdcff88');
    }
  }
  return chart;
}

function radial(c,count,paint) {
  c.save();
  for(let i=0;i<count;i++){paint(i);c.rotate(polar/count);}
  c.restore();
}
function arc(c,r,from,to,color,w) {
  c.beginPath();c.arc(0,0,r,from,to);
  stroke(c,color,w);
}
function segment(c,x,y,tx,ty,color,w=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);
  stroke(c,color,w);
}

const lavender='#c390ff', steel='#6883a6';
const hazards={storm:'#ff9373',rift:lavender,shoal:'#ffb881'};
function zone(c,{x,y,r,kind},stage) {
  const color=hazards[kind];
  const {random}=field(stage+Math.round(r));
  c.save();c.translate(x,y);
  const fieldGlow=c.createRadialGradient(0,0,.07*r,0,0,r);
  fieldGlow.addColorStop(0,color+'47');
  fieldGlow.addColorStop(.63,color+'21');
  fieldGlow.addColorStop(1,color+'41');
  circle(c,0,0,r,fieldGlow,color+'a0',1.4);
  c.setLineDash([7,5]);circle(c,0,0,r-4,null,color+'9f',1.4);c.setLineDash([]);
  if(kind==='storm') {
    radial(c,5,()=>{
      c.beginPath();c.moveTo(0,0);
      for(let i=1;i<=10;i++)
        c.lineTo(i*.082*r,r*(random()-.5)*.26);
      stroke(c,color+'c8',1.4);
    });
    path(c,'M1 -17L-11 3H-3L-7 16L12 -6H3L9 -17Z',color,night,2);
  }else if(kind==='shoal'){
    for(let k=0;k<22;k++){
      const a=random()*polar,d=(r-12)*Math.sqrt(random());
      const size=.3+.88*random();
      c.save();c.translate(d*Math.cos(a),d*Math.sin(a));c.scale(size,size);c.rotate(a);
      path(c,'M-11 0L-7 -8L1 -10L10 -5L7 6L0 10L-9 6Z','#704a59',color,1.3);
      path(c,'M-7 -8L1 -10L10 -5L2 0L-11 0Z','#d79068');
      c.restore();
    }
  }else{
    radial(c,6,()=>{
      c.beginPath();
      c.moveTo(0,0);
      c.bezierCurveTo(-r*.61,0,-r*.2,-r*.95,r*.48,-r*.63);
      stroke(c,color+'b0',2);
    });
    circle(c,0,0,r*.23,night,color,2);
    glow(c,r*.2,0,r*.42,color,.56);
  }
  c.restore();
}

function relay(c) {
  // Three folding panels and a live central transmitter.
  radial(c,3,()=>{
    path(c,'M-2 0L-4 -18H4L2 0Z',steel,night,1.5);
    path(c,'M-10 -16L-5 -22H7L11 -16L8 -10H-9Z','#31508d',ice,1.5);
    path(c,'M-4 -21V-11M4 -21V-11M-9 -16H9',null,'#98ceff88',1);
  });
  circle(c,0,0,8,white,night,2);
  circle(c,0,0,5,foam,steel,1.5);
}

function freighter(c,damaged) {
  c.rotate(damaged?.52:-.28);
  path(c,'M-22 -3L-12 -5L-7 -13L8 -11L13 -5L23 -3L24 3L10 7L8 12L-12 10L-15 4L-22 4Z',
    '#6784a4',night,2);
  path(c,'M-18 -4L7 -5L16 -3L14 3L-21 3Z',white,night);
  for(let i=0;i<3;i++){
    const x=-15+i*8;
    if(!damaged||i>0)bar(c,x,-11,7,7,gold);
    bar(c,x,4,7,7,'#d38a43');
  }
  path(c,'M7 -4L15 -6L20 -2L20 2L15 5L7 4Z',white,night,1);
  bar(c,14,-2,5,4,ice);
  if(damaged) {
    path(c,'M-18 -2L-8 -11L-13 0L-3 -3L-15 5Z',night);
    path(c,'M-18 -9L-26 -14L-21 -18ZM-15 -13L-17 -20L-12 -19Z',gold);
    glow(c,-13,-6,12,'#ff823d',.88);
    circle(c,-12,-6,3,white);
  }
}
function marker(c,kind,t) {
  c.save();
  if(kind==='relay') relay(c);
  if(kind==='ark'||kind==='wreck') freighter(c,kind==='wreck');
  if(kind==='haven') {
    circle(c,0,0,18,'#142b4c',steel,3);
    radial(c,4,()=>{
      path(c,'M-6 -10L-10 -15L-6 -22H6L10 -15L6 -10Z',white,night,1.5);
      bar(c,-4,-20,8,4,foam);
    });
    path(c,'M-4 -10H4V-4H10V4H4V10H-4V4H-10V-4H-4Z',foam);
  }
  if(kind==='gate') {
    c.rotate(t*.22);
    circle(c,0,0,17,'#14365c',ice,2.4);
    circle(c,0,0,10,null,foam,2.4);
    radial(c,4,()=>{
      path(c,'M-11 -19L0 -23L11 -19L9 -12L0 -15L-9 -12Z',white,night,2);
      bar(c,-4,-21,8,3,foam);
    });
    glow(c,0,0,13,foam,.78);
  }
  if(kind==='anomaly') {
    c.rotate(t*.5);
    radial(c,3,()=>{
      c.beginPath();c.ellipse(0,0,22,7,0,0,polar);stroke(c,lavender,2.4);
      circle(c,-22,0,2.6,white);
    });
    glow(c,0,0,16,'#b44bff');
    circle(c,0,0,5,white);
  }
  if(kind==='vault'){
    c.rotate(-t*.13);
    path(c,'M-21 0L-11 -18H11L21 0L11 18H-11Z',steel,white,2);
    radial(c,6,()=>{
      path(c,'M0 -18L4 -8L0 1L-5 -9Z',night);
    });
    circle(c,0,0,9,'#4c3276',gold,2);
    path(c,'M0 -6L4 0L0 6L-4 0Z',white);
  }
  c.restore();
}

function brackets(c,r,color) {
  radial(c,4,()=>{
    c.beginPath();
    c.moveTo(r-9,-r);c.lineTo(r,-r);c.lineTo(r,-r+9);
    stroke(c,night,5);stroke(c,color,2.6);
  });
}

function site(c,node,active,target,t) {
  c.save();c.translate(node.x,node.y);
  const color=node.done?foam:active?gold:ice;
  if(!active&&!target&&node.done)c.globalAlpha=.69;
  glow(c,0,0,active?56:38,color,active?.42:.23);
  circle(c,0,0,26,'#07162ae0',color,active?2.6:1.3);
  if (active) {
    arc(c,30,0,polar,gold+'70',1.5);
    c.save();c.rotate(t*.57);
    radial(c,3,()=>arc(c,31,.1,.5,gold,3));
    c.restore();
  }
  marker(c,node.kind,t);
  if(node.progress>0&&!node.done){
    arc(c,35,-Math.PI*.5,polar*node.progress/100-Math.PI*.5,night,6);
    arc(c,35,-Math.PI*.5,polar*node.progress/100-Math.PI*.5,white,3.5);
  }
  if(target)brackets(c,31,foam);
  if(node.done){
    circle(c,18,-16,10,foam,night,2);
    path(c,'M13 -16L17 -12L24 -21',null,night,2.7);
  }
  c.restore();
}

function threat(c,foe,lock,t) {
  c.save();c.translate(foe.x,foe.y);
  const heavy=foe.kind==='warden';
  const hull=foe.hit?white:coral;
  const r=heavy?25:19;
  glow(c,0,0,36,coral,.31+.09*Math.sin(t*3));
  c.save();
  c.rotate(foe.angle);
  if(foe.kind==='wisp'){
    path(c,'M-14 -12L4 -9L17 0L4 9L-14 12L-6 0Z',hull,night,2);
    path(c,'M-9 -7L3 -4L9 0L3 4L-9 7L-3 0Z','#7e234b');
    circle(c,4,0,3,white);
  }else if(foe.kind==='cutter'){
    path(c,'M13 -18L16 -8L8 0L16 8L13 18L-8 12L-19 0L-8 -12Z',hull,night,2);
    path(c,'M-9 0L4 -9L13 -7L8 0L13 7L4 9Z','#481f44');
    path(c,'M-6 -4L16 0L-6 4Z',white);
    bar(c,-14,-2,6,4,'#ffed87');
  }else{
    path(c,'M24 0L14 10L18 19L-7 22L-23 10L-17 0L-23 -10L-7 -22L18 -19L14 -10Z',hull,night,2);
    path(c,'M-16 -8L-5 -18L11 -16L0 -8ZM-16 8L-5 18L11 16L0 8Z','#5f2048');
    path(c,'M-13 0L0 -10L17 0L0 10Z',night);
    path(c,'M-7 0L0 -6L11 0L0 6Z',white);
  }
  c.restore();
  if(lock)brackets(c,r+3,coral);
  bar(c,-r,r+5,r*2,6,night);
  bar(c,1-r,r+6,(2*r-2)*foe.hp/foe.max,4,hull);
  c.restore();
}

// A split-tail rescue launch. Keep the small tug in the wake and the
// strength gauge upright when the hull turns with the plotted course.
function launch(c,p,t,tow) {
  c.save();
  c.translate(p.x,p.y);
  const tint=p.hit?coral:foam;
  glow(c,0,0,56,tint,p.hit?.82:.32);
  circle(c,0,0,31,tint+'1d',tint+'89',1.3);
  if(p.shield>0)arc(c,31,-Math.PI*.5,polar*p.shield/100-Math.PI*.5,p.hit?coral:white,2.2);
  c.rotate(p.angle);
  if(tow){
    segment(c,-20,0,-52,0,gold,2);
    path(c,'M-57 -7L-46 -6L-42 0L-46 6L-57 7L-64 0Z',gold,night,2);
    path(c,'M-57 -2H-54V-5H-51V-2H-48V1H-51V4H-54V1H-57Z',night);
  }
  const flame=7+p.speed*.26+Math.sin(t*22)*2;
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign);
    glow(c,-23,12,flame+6,foam,.72);
    c.beginPath();c.moveTo(-18,8);c.lineTo(-21-flame,12);c.lineTo(-18,16);
    c.fillStyle=foam;c.fill();
    segment(c,-19,12,-21-flame*.47,12,white,2.6);
    path(c,'M19 2L0 16L-17 23L-12 15L-23 13L-10 4L-10 1Z',white,night,2);
    path(c,'M7 5L-11 18L-6 9L-17 11L-2 3Z','#508fab');
    path(c,'M-21 9L-4 7L4 11L-8 15H-21Z','#bde1eb',night,1.6);
    bar(c,-21,10,10,4,'#144465');
    bar(c,-22,10,3,4,foam);
    c.restore();
  }
  path(c,'M-15 -7L1 -9L22 -4L30 0L22 4L1 9L-15 7L-11 0Z',white,night,2.2);
  path(c,'M25 1L0 8L-12 6L-8 2L0 0Z','#81b4cc');
  path(c,'M0 -4L9 -4L16 0L9 4H0L-3 0Z','#154663',night,1.4);
  path(c,'M4 -3H9L14 0L7 1L2 0Z',foam);
  bar(c,-10,-5,3,10,'#16928d');
  bar(c,-6,-5,2,10,'#16928d');
  path(c,'M34 -6L42 0L34 6Z',foam,night,1.4);
  c.restore();
}

function trail(c,node,active){
  const {x,y,r,sign}=node.orbit;
  const color=active?gold:ice;
  c.save();c.translate(x,y);
  circle(c,0,0,2.5,color);
  c.setLineDash([4,5]);
  circle(c,0,0,r,null,color+'c1',1.4);
  c.setLineDash([]);
  c.rotate(Math.atan2(node.y-y,node.x-x));
  c.scale(1,sign);
  arc(c,r,-2.4,0,color+'99',2);
  c.rotate(1.18);
  c.translate(r,0);
  path(c,'M-5 -5L0 -2L5 -5L0 6Z',color,night);
  c.restore();
}

function navigation(c,s,t) {
  const p=s.ship,site=s.sites[s.goal];
  c.save();
  if(!site.done){
    const r=task(s)[2];
    circle(c,site.x,site.y,r,gold+'0c',gold+'56',1.4);
  }
  c.translate(p.x,p.y);
  const reach=range(s);
  circle(c,0,0,reach,null,foam+'62');
  radial(c,36,i=>{
    const n=i%3?3:8;
    segment(c,reach-n,0,reach,0,foam+'85',1.5);
  });
  if(s.field){
    circle(c,0,0,110,ice+'1e',ice,2);
    arc(c,110,-Math.PI*.5,polar*s.field/(4*HZ)-Math.PI*.5,white,3.5);
  }
  const to=s.course===-2?s.waypoint:s.sites[s.course];
  if(to){
    const x=to.x-p.x,y=to.y-p.y;
    c.setLineDash([8,6]);
    c.lineDashOffset=-t*21;
    segment(c,0,0,x,y,night,4.5);
    segment(c,0,0,x,y,foam,2.1);
    c.setLineDash([]);
    if(s.course===-2){
      c.save();c.translate(x,y);
      path(c,'M0 -13L13 0L0 13L-13 0Z',night,foam,2);
      circle(c,0,0,4,foam);
      c.restore();
    }
  }
  const foe=s.foes[s.lock];
  if(foe?.hp){
    c.setLineDash([2,7]);
    segment(c,0,0,foe.x-p.x,foe.y-p.y,coral,2);
    c.setLineDash([]);
  }
  if(p.speed>0&&!to){
    c.rotate(p.angle);
    segment(c,42,0,42+p.speed*.7,0,foam+'c8',2.3);
  }
  c.restore();
}

function effect(c,{x,y,tx,ty,kind,life}) {
  const color=kind==='sting'?coral:kind==='scan'?lavender:kind==='burst'?gold:kind==='ward'?ice:foam;
  c.save();
  c.globalAlpha=life;
  if(kind==='pulse'||kind==='sting'||kind==='scan'){
    segment(c,x,y,tx,ty,color+'60',9);
    segment(c,x,y,tx,ty,color,4.3);
    segment(c,x,y,tx,ty,white,1.8);
    glow(c,tx,ty,24,color);
    circle(c,tx,ty,8+23*(1-life),null,color,1.7);
  }else{
    c.translate(x,y);
    const r=kind==='ward'?30+80*(1-life):12+41*(1-life);
    glow(c,0,0,r,color,.72);
    circle(c,0,0,r,null,color,3.4);
    c.rotate(1-life);
    if(kind==='burst')radial(c,12,()=>segment(c,r-6,0,r+9,0,white,2));
    if(kind==='repair')radial(c,6,()=>{
      bar(c,r-6,-2,12,4,foam);
      bar(c,r-2,-6,4,12,foam);
    });
  }
  c.restore();
}

// Place names beside their contact if a passing object would be hidden
// by the normal caption. Prefer a stable vertical label while in motion.
function label(c,node,id,active,blocked,obstacles,boxes) {
  const w=Math.ceil(c.measureText(node.name).width)+20+(blocked?18:0);
  const room=w/2+5;
  const color=node.done?foam:active?gold:ice;
  let x,y,best=Infinity;
  for(const [dx,dy] of [[0,52],[0,-52],[w/2+42,0],[-w/2-42,0]]){
    const u=clamp(node.x+dx,room,960-room),v=clamp(node.y+dy,20,520);
    let score=0;
    for(const other of obstacles){
      const a=Math.max(0,Math.abs(other.x-u)-w/2),b=Math.max(0,Math.abs(other.y-v)-15);
      const r=other.kind==='warden'?32:other.hp?26:35;
      score+=Math.max(0,r*r-a*a-b*b);
    }
    for(const other of boxes)if(Math.abs(other.x-u)<(other.w+w)/2+2&&Math.abs(other.y-v)<33)
      score+=5000;
    if(score<best){x=u;y=v;best=score;}
    if(!score)break;
  }
  boxes.push({x:Math.round(x),y:Math.round(y),w,id});
  c.save();c.translate(Math.round(x),Math.round(y));
  c.beginPath();c.roundRect(-w/2,-15,w,30,7);
  c.fillStyle=active?gold:'#071228eb';c.fill();
  stroke(c,active?night:color+'a0',1.5);
  c.fillStyle=active?night:node.done?foam:white;
  c.fillText(node.name,blocked?9:0,1);
  if(blocked) {
    c.translate(-w/2+14,0);
    const ink=active?night:coral;
    arc(c,4,-Math.PI,0,ink,2.4);
    bar(c,-6,-1,12,9,ink);
  }
  if(node.kind==='ark'&&node.health<100){
    bar(c,-w/2+4,13,w-8,7,night);
    bar(c,-w/2+5,14,(w-10)*node.health/100,5,node.health<35?coral:foam);
  }
  c.restore();
}

// Multiple trips to the same haven share one chart marker. The active
// task always wins, then a pending trip, then the completed contact.
function visible(s) {
  const nodes=[];
  s.sites.forEach((node,i)=>{
    const prior=nodes.find(entry=>entry.node.name===node.name&&distance(entry.node,node)<1);
    const active=s.goal===i&&!node.done;
    if(!prior)nodes.push({node,active,target:i===s.target});
    else{
      if(active||(prior.node.done&&!node.done))prior.node=node;
      prior.active||=active;
      prior.target||=i===s.target;
    }
  });
  return nodes;
}

// Labels have the same tap behaviour as their chart contacts. Inspect
// the last rendered positions even if an orbit has advanced since then.
let captions=[];
export function labelAt(x,y) {
  return captions.findLast(b=>Math.abs(b.x-x)<=b.w/2&&Math.abs(b.y-y)<=15)?.id??-1;
}

let lastStage,chart;
export function draw(c,s) {
  c.save();
  c.lineCap=c.lineJoin='round';
  if(lastStage!==s.stage){
    chart=starfield(s.stage);
    const ctx=chart.getContext('2d');
    for(const z of s.zones)zone(ctx,z,s.stage);
    lastStage=s.stage;
  }
  c.drawImage(chart,0,0);
  const t=s.tick/HZ,nodes=visible(s);
  const obstacles=[s.ship,...s.foes.filter(f=>f.hp),...nodes.map(({node})=>node)];
  for(const entry of nodes){
    const {node,active}=entry;
    if(node.orbit)trail(c,node,active);
    entry.blocked=node.sealed&&!node.done&&s.foes.some(f=>f.hp&&distance(node,f)<=195);
    if(active&&entry.blocked){
      c.setLineDash([9,6]);
      circle(c,node.x,node.y,195,coral+'10',coral+'ba',1.8);
      c.setLineDash([]);
    }
  }
  navigation(c,s,t);
  for(const {node,active,target} of nodes)site(c,node,active,target,t);
  s.foes.forEach((f,i)=>{if(f.hp)threat(c,f,i===s.lock,t);});
  launch(c,s.ship,t,s.tow);
  for(const e of s.effects)effect(c,e);
  c.font='700 19px system-ui,sans-serif';
  c.textBaseline='middle';c.textAlign='center';
  const boxes=[];
  for(const {node,active,blocked} of nodes)label(c,node,s.sites.indexOf(node),active,blocked,obstacles,boxes);
  captions=boxes;
  c.restore();
}
