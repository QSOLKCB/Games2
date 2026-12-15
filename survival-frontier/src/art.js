// SPDX-License-Identifier: Apache-2.0
// Farland field journal. Draw on a two-pixel grid, using a fresh local
// random stream for ornaments so the renderer never advances the world.
import {seededRandom} from '../vendor/vanillajs/modules/math/index.js';

const ink='#142637',cream='#fff4ca',sun='#ffcd53',ocean='#88edf0';
const X=x=>12+24*x,Z=z=>15+24*z;
export function pick(s,px,py){
  if(!Number.isFinite(px)||!Number.isFinite(py)||px<0||px>=960||py<6||py>=534)return null;
  return {x:Math.floor(px/48),z:Math.floor((py-6)/48)};
}
// Soil, light, shade, water, shallows and the three canopy values.
const regions=[
  ['#99bc58','#c7dc6e','#619955','#217694','#42c4be','#1b594c','#369554','#96c848'],
  ['#75905a','#b3b56b','#407564','#245864','#419982','#20464a','#457543','#96b652'],
  ['#d69352','#f1bd66','#b76a42','#246890','#3db2bb','#534939','#8a814a','#cebb50'],
  ['#8cac9b','#bad1ad','#598b88','#2e6594','#70c1d1','#1d455a','#3d7a75','#88bbb1'],
  ['#709866','#afc766','#537d73','#286b85','#4dadab','#274d54','#348170','#90bf78'],
  ['#78a14c','#b4c256','#417c4e','#1b586e','#38a599','#194855','#257055','#7db24a'],
  ['#79a0a0','#b5c6ba','#598386','#355996','#54a5cc','#243a60','#42728b','#83bdbf'],
  ['#98715d','#c99061','#695266','#385675','#48818f','#433142','#894545','#df8b37'],
  ['#94a278','#cbbe94','#737a6e','#315d8a','#4fa7c1','#333c59','#4b7870','#94ac8c'],
  ['#7087a1','#b4aec1','#52647f','#29406d','#449eac','#252e53','#366578','#71b494'],
];
function sheet(){
  const a=document.createElement('canvas');a.width=480;a.height=270;return a;
}
function box(c,k,x,y,w=1,h=1){
  c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function stroke(c,k,w,...p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.lineWidth=w;c.strokeStyle=k;c.stroke();
}
function area(c,k,...p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=k;c.fill();
}
function ellipse(c,k,x,y,rx,ry){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=k;c.fill();
}
function haze(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.5,color+'71');g.addColorStop(1,color+'00');
  box(c,g,x-r,y-r,r*2,r*2);
}
function ramp(c,x,z,h,...colors){
  const g=c.createLinearGradient(x,z,x,z+h);
  for(const [i,k] of colors.entries())g.addColorStop(i/(colors.length-1),k);
  return g;
}
function sparkle(c,x,y,k){
  box(c,k,x-1,y,3);box(c,k,x,y-2,1,5);box(c,cream,x,y);
}
const wet=kind=>kind==='water'||kind==='bridge';
function ground(c,s,i,p,rand){
  const kind=s.cells[i],x=i%20,z=Math.floor(i/20),a=x*24,b=z*24+3;
  if(wet(kind)){
    box(c,p[3],a,b,24,24);
    for(let j=0;j<24;j++)box(c,j%2?'#0b285028':p[4]+'5a',a+rand()*17,b+rand()*22,1+rand()*6,j%3?1:2);
    for(let j=0;j<4;j++){
      const target=[i-20,x<19?i+1:-1,i+20,x?i-1:-1][j];
      if(!s.cells[target]||wet(s.cells[target]))continue;
      c.save();c.translate(a+12,b+12);c.rotate(j*Math.PI/2);
      for(let k=-12;k<12;k+=2){
        const n=Math.floor(rand()*2.9);
        box(c,p[4]+'80',k,-12,2,n+6);
        box(c,p[4],k,-12,2,n+4);
        box(c,'#164361',k,-12,2,n+2);
        box(c,'#fcdb93',k,-12,2,1+n);
        if(rand()>.46)box(c,'#e3fff0',k,-10+n,2);
      }
      c.restore();
    }
    if(rand()>.73){
      ellipse(c,'#1e5260',a+8,b+11,3,2);
      box(c,'#6eab70',a+5,b+9,5,2);box(c,'#afcc7a',a+6,b+8,3);
    }
    return;
  }
  const ice=kind==='snow',mud=kind==='mud';
  const terrain=ice?['#cee3df','#fff7e8','#9bbccd']:mud?['#a37959','#c19156','#70564c']:p;
  box(c,terrain[0],a,b,24,24);
  box(c,(x+z)%2?'#fcd16812':'#1337550a',a,b,24,24);
  if(!mud&&!ice){
    const u=a+Math.floor(rand()*8),v=b+Math.floor(rand()*14);
    area(c,terrain[1]+'5c',u,v+4,u+9,v+2,u+11,v,u+17,v+2,u+13,v+6,u+5,v+7);
    box(c,terrain[1]+'55',u+6,v+8,3);
    if(rand()>.7)box(c,terrain[2]+'38',a+1,b+11,9,6);
  }
  for(let j=0;j<12;j++){
    const u=a+Math.floor(rand()*17),v=b+Math.floor(rand()*21),tone=j%3?terrain[1]:terrain[2];
    box(c,tone+'75',u,v,2+rand()*5,j%2?1:2);box(c,tone+'39',u+2,v+1,rand()*3,2);
  }
  if(mud){
    for(let j=0;j<4;j++){
      const u=a+Math.floor(rand()*14),v=b+Math.floor(rand()*15);
      box(c,'#684540',u,v,7,2);box(c,'#684540',u+1,v-1,4);
      box(c,'#b07955',u+1,v+1,6);box(c,'#ffdb8d',u,v+2,4);
    }
  }else if(ice){
    stroke(c,'#f7ffff',1,a+2,b+17,a+6,b+15,a+13,b+15,a+17,b+17);
    box(c,'#9cbccb',a+8,b+18,10);box(c,'#b3ced4',a+2,b+7,9);
  }else{
    for(let j=0;j<4;j++){
      const u=a+Math.floor(rand()*18),v=b+Math.floor(rand()*19)+2;
      box(c,terrain[2]+'cd',u,v,4);
      box(c,terrain[2],u+1,v-1);box(c,terrain[2],u+3,v-2,1,2);
      box(c,terrain[1],u+1,v-2);
      if(rand()>.88)box(c,j%2?cream:'#fbac63',u+3,v-3,2,2);
    }
  }
  if(wet(s.cells[i+20]))box(c,'#fff4b783',a,b+23,24);
  if(z<10&&kind!==s.cells[i+20]&&!wet(s.cells[i+20]))box(c,terrain[2]+'4e',a,b+23,24);
}
function pine(c,p,rand,ice){
  box(c,'#453440',-2,-4,5,13);box(c,'#a4673d',-1,1,2,7);
  box(c,'#653840',-4,8,8,1);box(c,'#382e39',-1,7,2,2);
  for(let i=0;i<3;i++){
    const w=10-i*2,h=10+i,b=5-i*5;
    area(c,p[5],-w,b,-w+4,b-6,0,b-h,w-4,b-6,w,b-1,w-2,b+1,1,b+3,-3,b+1,-7,b+2);
    area(c,p[6],-w,b-1,-2,b-h,1,b-h-1,w-1,b-2,3,b-4,5,b,0,b-2,-3,b+1,-4,b-3);
    area(c,p[7],-w+2,b-3,0,b-h-1,1,b-h+6,-3,b-5,-6,b-2);
    for(let j=0;j<5;j++){
      const dx=Math.floor(rand()*(w+1))-w*.66;
      box(c,ice?'#d3eaf2':p[7],dx,b-3-rand()*3,1+rand()*3,1);
    }
    if(ice)area(c,'#e9faf4',-w+3,b-5,0,b-h-1,w-4,b-7,2,b-7,0,b-5,-2,b-7);
  }
}
function crown(c,p,rand,palm){
  box(c,'#493338',-2,-3,5,12);box(c,'#b2744d',-2,-3,2,10);
  stroke(c,'#573344',2,-6,9,0,5,6,9);
  if(palm){
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7,b=Math.cos(a)*11,d=Math.sin(a)*6;
      area(c,p[5],0,-6,b*.6,-11+d,b,-2+d,b*.52,-6+d,0,-3);
      stroke(c,i%2?p[6]:p[7],1.7,0,-6,b*.58,-9+d,b,-3+d);
    }
  }else{
    for(const [x,y,r] of [[0,0,7],[6,-2,5],[-5,-3,6],[1,-7,6],[-3,-8,4]]){
      ellipse(c,p[5],x,y+1,r,r*.8);
      ellipse(c,p[6],x-1,y-1,r-.5,r*.72);
      ellipse(c,p[7],x-2,y-2,r*.66,r*.38);
      for(let j=0;j<6;j++)box(c,rand()>.4?p[7]:p[5],x-3+rand()*6,y-3+rand()*5,2);
    }
    box(c,'#fdf39b',-5,-11,2);box(c,'#dcf694',-7,-7,3);
  }
}
function rock(c,flip){
  if(flip)c.scale(-1,1);
  area(c,'#394358',-11,3,-8,-5,-2,-10,7,-7,11,2,6,9,-5,9);
  area(c,'#65677b',-10,3,-7,-4,-2,-9,6,-6,5,5,-5,8);
  area(c,'#a29b94',-10,3,-6,-5,-2,-8,6,-6,0,0,-5,4);
  area(c,'#d9c9aa',-6,-4,-2,-9,6,-6,1,-4,-3,-5);
  stroke(c,'#424959',1,-4,8,-1,2,4,0,4,-4);
  box(c,'#bcb3a2',-8,5,4);box(c,'#414952',5,8,5);
  box(c,'#a59984',7,7,3);
}
function bush(c,fruit){
  ellipse(c,'#235746',0,4,10,5);
  for(const j of [-1,0,1]){
    const x=j*6,y=j?1:-3;
    ellipse(c,'#1b5344',x,y,5,6);ellipse(c,'#3f9254',x-1,y-1,4,5);
    box(c,'#a2cf56',x-2,y-4,4,2);box(c,'#85c347',x-3,y,2,3);
    if(fruit){
      box(c,'#8f2940',x-2,y-1,5,5);box(c,'#ff4939',x-2,y-2,5,4);
      box(c,'#ffe067',x-1,y-2,2,2);box(c,'#99313c',x+1,y-4,1,2);
    }else{
      for(let i=0;i<4;i++)box(c,'#9659c3',x-3+i,y-2-i,3,3);
      box(c,'#f8a8ff',x-1,y-6,3,3);box(c,'#fff1ee',x,y-7,2,2);
    }
  }
  if(!fruit){
    box(c,'#2c6742',-1,0,2,8);
    area(c,'#8add64',0,6,-7,1,-5,6,0,8,8,4,7,0);
  }
}
function reeds(c,rand){
  for(let i=0;i<7;i++){
    const x=3*i-9,h=Math.floor(rand()*7)+8,d=x*.27;
    stroke(c,'#476a39',1.6,x,8,x-d,2,x,-h+4);
    stroke(c,i%2?'#faca50':'#9cb441',1.4,x-1,7,x-1-d,2,x-1,-h+5);
    if(i%2){
      box(c,'#7d4829',x-1,3-h,3,6);box(c,'#f0a52b',x-1,2-h,2,5);
      box(c,'#ffed97',x,2-h,2,2);
    }
  }
  stroke(c,'#c9cc4d',2,-6,8,-10,0);stroke(c,'#406a42',2,6,8,11,-1);
}
function spring(c){
  ellipse(c,'#354e53',0,3,11,7);ellipse(c,'#2786a7',0,3,10,5);
  ellipse(c,'#66edf4',0,3,7,3);ellipse(c,'#238cbd',0,3,4,2);
  for(const [x,y] of [[-10,1],[-6,5],[7,5],[8,-1]]){
    box(c,'#585862',x-1,y,4,3);box(c,'#dbc298',x-1,y,3);
  }
  area(c,'#255975',0,-12,6,-4,6,0,3,3,-3,3,-6,0,-6,-4);
  area(c,'#60e8ff',0,-10,5,-3,3,1,-2,2,-5,-2);
  box(c,cream,-3,-4,2,4);box(c,cream,-1,-6);
}
function bridge(c){
  box(c,'#4d3e3c',-12,-9,24,19);
  for(let j=-12;j<12;j+=4){
    box(c,'#ac613a',j,-8,3,16);box(c,'#e3a24f',j,-8,3,13);
    box(c,'#ffdb83',j,-7,1,12);
  }
  for(const x of [-10,7])for(const y of [-9,5]){
    box(c,'#4e3441',x,y,3,6);box(c,'#ffe0a0',x,y,3,2);
  }
}
function wreck(c){
  box(c,'#3a2f3e',-2,-11,2,15);
  area(c,'#ffdd88',-3,-10,-11,-4,-7,-5,-9,-2,-3,-3);
  area(c,'#a55436',-3,-9,-3,-3,-7,-2);
  area(c,ink,-12,-1,-3,3,-1,-2,2,2,12,-3,9,7,4,9,-8,8);
  area(c,'#8a4837',-10,1,-4,4,0,2,3,4,10,0,7,6,-5,7);
  stroke(c,'#ffb75e',2,-10,0,-4,2,-2,0,1,3,10,-1);
  box(c,'#4a3440',3,-5,5,7);box(c,'#dd6c34',4,-4,3,5);box(c,cream,5,-3);
  box(c,'#ffe8ad',-9,7,4);box(c,'#e6aa58',2,6,6);
}
function dock(c){
  box(c,'#473846',-10,-1,20,11);
  for(let i=-9;i<10;i+=4){
    box(c,'#b8673d',i,0,3,9);box(c,'#ffcc70',i,0,2,8);
  }
  box(c,ink,-8,-12,3,21);box(c,cream,-7,-11,1,16);
  area(c,ink,-6,-12,11,-7,-6,-1);area(c,'#ec473b',-6,-11,9,-7,-6,-3);
  box(c,cream,-5,-10,2,7);
  for(const x of [-8,6]){
    box(c,'#4e3936',x,4,3,7);box(c,'#ffe09a',x,4,3,2);
  }
}
function camp(c){
  area(c,ink,-12,8,-4,-10,4,-8,12,9);
  area(c,'#e66833',-11,7,-4,-10,3,-8,11,8);
  area(c,'#ffba4a',-3,-8,4,-6,11,8,5,6);
  area(c,'#5c3735',-9,7,-4,-5,1,7);
  area(c,'#ffc850',-8,7,-4,2,0,7);
  stroke(c,'#ffe5a6',1,-11,7,-4,-9,4,7);
  stroke(c,'#784039',2,-6,-10,-3,-8,-1,-11);
}
function hearth(c){
  for(let i=0;i<8;i++){
    const x=Math.round(Math.sin(i*.7854)*7)-1,y=Math.round(Math.cos(i*.7854)*3)+5;
    box(c,'#473745',x,y,4,3);box(c,'#cdb895',x,y,3);
  }
  stroke(c,'#724534',2,-6,3,6,7);stroke(c,'#9e503c',2,-5,7,6,2);
}
function flames(c,t){
  const m=Math.sin(t*7)*2;
  area(c,'#f05422',-7,2,-5,-5,-3,-2,1+m,-11,4,-2,6,-5,7,2,3,5,-3,5);
  area(c,'#ffa11d',-5,1,-3,-3,-1,-1,m,-9,3,0,5,-2,4,3,-3,4);
  area(c,'#fff297',-3,4,1,-4,3,3,2,5,-1,5);
  box(c,'#ffe37b',-3-m,-8+m);box(c,cream,m+4,-10-m);
}
function survivor(c){
  box(c,'#423341',-5,3,4,6);box(c,'#423341',2,4,4,5);
  box(c,'#572b4a',-6,-3,12,9);
  box(c,'#dc4261',-5,-3,10,8);box(c,'#ff9590',-4,-2,2,7);
  ellipse(c,'#74384a',0,-5,7,6);ellipse(c,'#ec5172',0,-6,6,5);
  box(c,'#612f43',-5,-7,9,6);box(c,'#ffcb98',-4,-6,8,5);
  box(c,ink,-3,-5,1,2);box(c,ink,2,-5,1,2);
  box(c,cream,-5,0,10,2);
  stroke(c,'#593340',3,5,2,9,-1,9,-4);
  box(c,'#ffc192',8,-6,3,3);
}
function feature(c,s,i,p,r){
  const type=s.cells[i];
  if(['grass','mud','snow','water'].includes(type))return;
  c.save();c.translate(X(i%20),Z(Math.floor(i/20)));
  ellipse(c,'#14213747',1,7,10,3.5);
  switch(type){
    case 'bridge':bridge(c);break;
    case 'tree':{
      const frost=[3,6,8,9].includes(s.stage);
      if(frost||s.stage===7||r()>.61)pine(c,p,r,frost);
      else crown(c,p,r,s.stage===2||s.stage===5);
      break;
    }
    case 'rock':rock(c,r()>.5);break;
    case 'fruit':case 'herb':bush(c,type==='fruit');break;
    case 'reed':reeds(c,r);break;
    case 'spring':spring(c);break;
    case 'wreck':wreck(c);break;
    case 'survivor':survivor(c);break;
    case 'dock':dock(c);break;
    case 'shelter':camp(c);break;
    case 'fire':hearth(c);break;
  }
  c.restore();
}
function scenery(s){
  const a=sheet(),c=a.getContext('2d'),p=regions[s.stage];
  box(c,p[0],0,0,480,270);
  for(let i=0;i<220;i++)ground(c,s,i,p,seededRandom(s.seed+i*919));
  const r=seededRandom(s.seed+217);
  for(let i=0;i<25;i++){
    const x=r()*480,y=r()*270;
    c.globalAlpha=.17;
    haze(c,x,y,20+r()*37,i%2?'#ffe25b':'#21725e');
  }
  c.globalAlpha=1;
  for(let i=0;i<220;i++){
    const x=X(i%20),y=Z(Math.floor(i/20));
    if(s.cells[i]==='tree')area(c,'#0c344644',x-4,y+6,x+1,y,x+12,y+2,x+17,y+10,x+7,y+12);
    if(s.cells[i]==='rock')ellipse(c,'#1118363e',x+5,y+6,8,5);
  }
  for(let i=0;i<220;i++)feature(c,s,i,p,seededRandom(s.seed+i*601));
  return a;
}

// A separate chart texture for unexplored terrain. Its seed never depends
// on cell contents. Only the rescue, wreck and landing symbols show through.
function compass(c,x,y,r){
  c.save();c.translate(x,y);
  for(const u of [r*.16,r*.63,r*.68,r*.9,r]){
    c.beginPath();c.arc(0,0,u,0,Math.PI*2);c.lineWidth=.7;c.strokeStyle='#d5ce96ad';c.stroke();
  }
  for(let i=0;i<64;i++){
    c.rotate(Math.PI/32);
    stroke(c,'#efd4a2b3',.65,0,r*.9,0,r*(i%4?.94:.99));
  }
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4);
    const h=i%2?r*1.11:r*.7;
    area(c,'#27959c',0,-h,-r*.13,-r*.14,0,0);
    area(c,'#dbc588',0,-h,r*.13,-r*.14,0,0);
  }
  ellipse(c,ink,0,0,r*.16,r*.16);ellipse(c,'#edc77b',0,0,r*.095,r*.095);
  c.restore();
}
function paper(s){
  const out=sheet(),c=out.getContext('2d'),r=seededRandom(s.seed+515);
  box(c,ramp(c,0,0,270,'#12263d','#253f55','#304e5d','#192c44'),0,0,480,270);
  for(let i=0;i<32;i++){
    const x=r()*492,y=r()*284;
    haze(c,x,y,45+r()*43,i%2?'#23394d':'#2f4d61');
  }
  for(let z=0;z<11;z++)for(let x=0;x<20;x++){
    const a=X(x),b=Z(z);
    box(c,'#f0eec609',a-12,b-12,24,1);box(c,'#f0eec609',a-12,b-12,1,24);
    if(r()>.77)stroke(c,'#96cedb44',.8,a-5,b,a-2,b-1,a,b,a+3,b-1,a+6,b);
  }
  c.save();c.globalAlpha=.48;
  const cx=321,cy=67;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    stroke(c,'#e0cc8a42',.55,cx,cy,cx+540*Math.sin(a),cy+540*Math.cos(a));
  }
  compass(c,cx,cy,40);
  c.restore();
  for(let row=0;row<14;row++){
    const x=r()*540-100,y=r()*285;
    c.save();c.translate(x,y);c.scale(.45+r(),.45+r());
    const trace=[0,0,35,0,41,-4,59,-4,67,-11,77,-11,82,-8,86,-8,95,-2,115,-2,123,3,160,3];
    stroke(c,'#a1ced438',1,...trace);
    c.translate(10,3);stroke(c,'#a1ced425',1,...trace);
    box(c,'#a1ced430',26,3,42);box(c,'#b4d4d123',41,6,11);
    c.restore();
  }
  for(let i=0;i<2600;i++)box(c,i%2?'#fff2c411':'#06122619',r()*480,r()*270);
  // Long curls of sea mist inspired by engraved atlas borders.
  for(let i=0;i<8;i++){
    const x=i*97%492-31,y=i%2?231+r()*33:17+r()*28;
    c.save();c.translate(x,y);c.scale(.6+r()*.5,.55+r()*.35);
    c.lineWidth=.85;
    for(let j=0;j<3;j++){
      c.translate(3,2);c.strokeStyle=j?'#b4d6d025':'#dafaf13a';
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(24,-3,20,-16,41,-13);
      c.bezierCurveTo(50,-29,88,-29,83,-2);
      c.bezierCurveTo(86,-17,103,-15,117,-6);
      c.lineTo(144,-6);c.stroke();
    }
    c.restore();
  }
  return out;
}
function curtain(chart,seen){
  const out=sheet(),c=out.getContext('2d');
  c.drawImage(chart,0,0);
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<220;i++)if(seen[i])box(c,ink,X(i%20)-12,Z(Math.floor(i/20))-12,24,24);
  c.globalCompositeOperation='source-over';
  for(let i=0;i<220;i++){
    if(!seen[i])continue;
    for(let j=0;j<4;j++){
      const k=[i-20,i+1,i+20,i-1][j];
      if(k<0||k>219||seen[k]||j===1&&i%20===19||j===3&&i%20===0)continue;
      c.save();c.translate(X(i%20),Z(Math.floor(i/20)));c.rotate(j*Math.PI/2);
      box(c,ramp(c,0,-12,7,'#1c3957df','#38526370','#2d546100'),-12,-12,24,7);
      for(let m=-10;m<12;m+=5){
        const size=3+Math.sin(m+i*1.88);
        ellipse(c,'#45647ca1',m,-12,4,size);
      }
      c.restore();
    }
  }
  return out;
}
function same(a,b){
  if(a?.length!==b.length)return false;
  for(let i=0;i<b.length;i++)if(a[i]!==b[i])return false;
  return true;
}
let cache;
function images(s){
  if(cache?.seed!==s.seed||cache.stage!==s.stage)cache={seed:s.seed,stage:s.stage,paper:paper(s),frame:sheet()};
  if(!same(cache.cells,s.cells)){
    cache.map=scenery(s);
    cache.cells=s.cells.slice();
  }
  if(!same(cache.seen,s.seen)){
    cache.mist=curtain(cache.paper,s.seen);
    cache.seen=s.seen.slice();
  }
  return cache;
}

function traveler(c,s,t){
  const rear=s.face==='up',profile=s.face==='left'||s.face==='right';
  const here=s.cells[s.x+s.z*20],loaded=['tree','reed','fruit','herb','spring','wreck','dock','survivor','shelter','fire'].includes(here);
  const walk=s.path.length>0?Math.sin(t*14):0;
  c.save();c.translate(X(s.x),Z(s.z));
  ellipse(c,'#1e274683',1,8,10,3);
  for(const dx of [-1,1])for(const dz of [-1,1]){
    stroke(c,'#423c34',2.5,dx*6,dz*11,dx*11,dz*11,dx*11,dz*6);
    stroke(c,sun,1.6,dx*6,dz*11,dx*11,dz*11,dx*11,dz*6);
  }
  if(s.face==='left')c.scale(-1,1);
  c.translate(loaded?2:0,loaded?2:0);
  box(c,ink,-5,6-walk,4,4);box(c,ink,1,6+walk,4,4);
  box(c,'#99563c',-4,6-walk,3,2);box(c,'#99563c',2,6+walk,3,2);
  c.translate(0,Math.floor(Math.sin(t*3)*.6+Math.abs(walk)));
  // Heavy wool cape, rolled pack and copper clasps.
  area(c,ink,-5,-2,4,-3,8,6,2,8,-7,7,-9,4);
  area(c,s.coat?'#f3d5b0':'#287e85',-4,-2,3,-2,6,5,0,7,-7,5);
  box(c,'#184960',2,2,2,3);
  const bag=rear?-5:-9;
  box(c,ink,bag,-2,rear?10:6,9);
  box(c,'#e56830',bag+1,-1,rear?8:4,7);box(c,'#fead36',bag+1,0,rear?8:4,2);
  box(c,'#fff7ad',bag+2,2,2,2);
  box(c,'#db6336',-5,-1,12,3);box(c,'#ffbe40',0,0,6,2);
  if(!rear){
    box(c,ink,6,1,2,8);box(c,'#e8a565',6,2,2,4);
    box(c,ink,5,4,4,4);box(c,sun,6,5,2,2);
  }
  // Oversized pointed hood with the shadow of the brim across the eyes.
  area(c,ink,-9,-9,-2,-12,4,-10,7,-7,7,-1,4,1,-5,1,-7,-3);
  area(c,'#227078',-8,-8,-2,-11,3,-9,6,-7,5,-2,-5,-2,-6,-6);
  area(c,'#63c6ab',-8,-8,-2,-11,3,-9,4,-7,-2,-8,-6,-4);
  box(c,'#ffe181',-5,-9,3);box(c,'#ee772e',-8,-10,2,2);
  if(!rear){
    const a=profile?-1:-5;
    box(c,ink,a,-7,profile?8:11,7);
    box(c,'#ffd599',a+1,-6,profile?7:9,5);
    box(c,'#b3624a',a+1,-6,2,3);
    if(!profile)box(c,ink,-2,-5,1,3);
    box(c,ink,profile?5:3,-5,1,3);
    box(c,'#f18b6b',profile?3:2,-3);
  }else{
    box(c,'#ffb632',-4,0,8,5);box(c,'#ac452e',-4,3,8);
    box(c,'#fee393',-1,2,2,2);
  }
  c.restore();
  if(loaded){
    // A small drawing of the occupied tile keeps the gathering target
    // legible underneath the traveler, including on the opening tree.
    const sign=s.x===19?-1:1;
    c.save();c.translate(X(s.x)+sign*10,Z(s.z)+(s.z===0?0:-11));
    ellipse(c,ink,0,0,7.6,7.6);ellipse(c,'#ffe597',0,0,6.7,6.7);
    c.scale(.51,.51);c.translate(-X(s.x),-Z(s.z));
    feature(c,s,s.x+20*s.z,regions[s.stage],seededRandom(s.seed+(s.x+20*s.z)*601));
    if(here==='fire'){
      c.translate(X(s.x),Z(s.z));flames(c,t);
    }
    c.restore();
  }
}
function prowler(c,b,t,overlap){
  c.save();c.translate(X(b.x)+(overlap?-7:0),Z(b.z)+(overlap?-6:0));
  if(overlap)c.scale(.72,.72);
  haze(c,0,0,16,'#8157d8');ellipse(c,'#0719299a',0,7,10,3);
  const h=3+Math.sin(t*4)*2;
  stroke(c,'#3e216f',4,0,3,8,1,10,-4,7,-h-3);
  stroke(c,'#ba86ff',1.4,4,2,9,0,10,-4,7,-h-3);
  box(c,'#241e4d',-7,1,4,8);box(c,'#241e4d',1,1,4,8);
  area(c,'#241d52',-10,-10,-4,-7,1,-7,6,-11,6,-5,8,1,1,5,-5,5,-11,0);
  area(c,'#694194',-9,-8,-4,-5,2,-6,5,-9,4,-4,6,-1,-2,-3,-9,-1);
  area(c,'#47ffff',-9,-2,-4,-1,-4,1,-7,1);
  area(c,'#47ffff',0,-1,5,-2,3,1,0,1);
  box(c,'#d094fe',-4,2,4,2);c.restore();
}
function marker(c,kind,x,y,t,known){
  const tone=kind==='dock'?'#70f9ed':kind==='survivor'?'#ff92a4':'#ffd16c';
  c.save();c.translate(x,y);
  if(known){
    haze(c,0,0,16,tone);sparkle(c,8,-8+Math.sin(3*t),cream);
  }else{
    const pulse=1+Math.sin(t*3+x)*.1;
    c.globalAlpha=.48;haze(c,0,0,26*pulse,tone);c.globalAlpha=1;
    c.beginPath();c.arc(0,0,14*pulse,0,Math.PI*2);
    c.setLineDash([2,3]);c.strokeStyle=tone;c.lineWidth=.75;c.stroke();c.setLineDash([]);
    ellipse(c,'#19283c',0,0,12,12);
  }
  if(kind==='wreck')wreck(c);
  if(kind==='survivor')survivor(c);
  if(kind==='dock')dock(c);
  if(!known){
    c.globalAlpha=.15;ellipse(c,tone,0,0,12,12);c.globalAlpha=1;
    sparkle(c,10,-10+Math.sin(t*2),tone);
  }
  c.restore();
}
function light(c,s,t){
  const hour=(6+s.hour)%24;
  if(s.night){
    box(c,'#111e598f',0,0,480,270);
    if(s.stage===9){
      const a=Math.sin(t*.3)*25;
      area(c,'#67ffd528',-20,16+a,151,95,320,23+a,510,79,327,64+a,151,116);
      area(c,'#bb91fa2a',0,56,177,118+a,303,83,480,128+a,480,153,300,98,177,148+a);
    }
  }else if(hour<8||hour>=17){
    box(c,ramp(c,0,0,270,'#ffe4792c','#f0955315','#8946773e'),0,0,480,270);
    const center=hour<8?76:386;
    c.globalAlpha=.25;haze(c,center,0,115,'#ffe780');c.globalAlpha=1;
  }
  if(s.weather==='heat')box(c,'#ff782740',0,0,480,270);
  if(s.weather==='rain')box(c,'#28577958',0,0,480,270);
  if(s.weather==='frost')box(c,'#83baca43',0,0,480,270);
  for(let i=0;i<220;i++)if(s.seen[i]){
    const x=X(i%20),y=Z(Math.floor(i/20));
    const kind=s.cells[i];
    if(kind==='fire'||kind==='shelter'){
      c.globalAlpha=kind==='fire'?.71:.45;
      haze(c,x,y,(kind==='fire'?42:23)+Math.sin(t*8)*2,s.night?'#ff9c42':'#ffb13b');
      c.globalAlpha=1;
      if(kind==='fire'){
        c.save();c.translate(x,y);flames(c,t);c.restore();
      }else sparkle(c,x-4,y+4,'#ffdf6a');
    }
    if(kind==='water'){
      const wave=2+t*.85+i*.63;
      box(c,'#c2fff888',x-4+Math.cos(wave)*5,y+Math.sin(wave)*6,4);
    }
  }
  if(s.night){
    c.globalAlpha=.52;haze(c,X(s.x),Z(s.z),39+Math.sin(t*4),'#ffc755');c.globalAlpha=1;
  }
}
function weather(c,s,t){
  const kind=s.weather;
  if(kind==='gale'){
    for(let i=0;i<28;i++){
      const x=((i*47+t*63)%535)-42,y=i*93%275+Math.sin(i+t)*7;
      stroke(c,'#f9ffe284',.8,x,y,x+19,y,x+29,y-3,x+34,y-3);
      box(c,'#b2bc69',x+14,y+2,3);
    }
  }else if(kind==='rain'||kind==='frost'){
    const rain=kind==='rain';
    for(let i=0;i<142;i++){
      const x=((i*73+Math.floor(i*i*.72)+t*(rain?52:8))%491)-6,y=((i*71+t*(rain?113:15))%287)-9;
      if(rain)stroke(c,'#d2f4fd86',.65,x,y,x-2,y+5);
      else box(c,'#fcffffba',x+Math.sin(i+t)*3,y,i%4===0?2:1);
    }
  }else{
    for(let i=0;i<36;i++){
      const x=(i*491+5*t)%491,y=9+(i*147)%242+Math.sin(t+i)*5;
      box(c,kind==='heat'?'#fff79db3':'#ffec9d7a',x,y);
    }
  }
}
function route(c,s){
  if(!s.path.length)return;
  const path=[X(s.x),Z(s.z)];
  for(const [x,z] of s.path)path.push(X(x),Z(z));
  stroke(c,'#0f2939d4',3.2,...path);
  c.setLineDash([4,3]);stroke(c,'#fff3a8',1.8,...path);c.setLineDash([]);
  const x=path.at(-2),y=path.at(-1);
  area(c,ink,x-6,y,x,y-6,x+6,y,x,y+6);
  area(c,sun,x-4,y,x,y-4,x+4,y,x,y+4);
}
function border(c){
  for(const y of [0,267]){
    box(c,'#142738',0,y,480,3);
    box(c,'#b59864',0,y+1,480);
    for(let x=0;x<480;x+=24)box(c,'#f4d489',x,y,1,3);
  }
}
export function draw(ctx,s,time=0,reduced=false){
  const t=reduced?0:time,view=images(s),c=view.frame.getContext('2d');
  c.save();c.lineJoin='round';
  c.drawImage(view.map,0,0);light(c,s,t);
  c.drawImage(view.mist,0,0);
  weather(c,s,t);
  for(let i=0;i<220;i++){
    const kind=s.cells[i];
    if(kind==='wreck'||kind==='survivor'||kind==='dock'){
      marker(c,kind,X(i%20),Z(Math.floor(i/20)),t,s.seen[i]);
    }
  }
  route(c,s);
  if(s.night)for(const b of s.beasts)if(s.seen[b.x+20*b.z]&&(b.x!==s.x||b.z!==s.z))prowler(c,b,t,false);
  traveler(c,s,t);
  if(s.night)for(const b of s.beasts)if(b.x===s.x&&b.z===s.z)prowler(c,b,t,true);
  border(c);c.restore();
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(view.frame,0,0,960,540);ctx.restore();
}
