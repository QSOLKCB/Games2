// SPDX-License-Identifier: Apache-2.0
// Forge Frontier. All art is painted locally in logical 960 × 540 space.
import {seededRandom} from '../vendor/vanillajs/modules/math/index.js';

const W=27,H=9,RISE=16,OX=480,OY=236,TAU=Math.PI*2;
const white='#fffdea',ink='#1c2544',gold='#ffda64',light='#73fff5';
function turn(x,z,r){
  if(r===1)return [15-z,x];
  if(r===2)return [15-x,15-z];
  if(r===3)return [z,15-x];
  return [x,z];
}
function center(x,y,z,r){
  const [u,v]=turn(x,z,r);
  return [OX+(u-v)*W,OY+(u+v)*H-RISE*y];
}
// Invert the active top plane, independent of the animation, camera
// orientation and visibility of any blocks above or below that plane.
export function pick(s,px,py){
  if(!Number.isFinite(px)||!Number.isFinite(py))return null;
  const a=(px-OX)/W,b=(py-OY+s.y*RISE)/H;
  const u=Math.floor((b+a+1)/2),v=Math.floor((b-a+1)/2);
  if(u<0||u>15||v<0||v>15)return null;
  const [x,z]=turn(u,v,(4-s.rotation)%4);
  return {x,z};
}

const INDEX=(x,y,z)=>x+16*z+256*y;
function canvas(){
  const el=document.createElement('canvas');el.width=960;el.height=540;return el;
}
function poly(c,fill,...p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=fill;c.fill();
}
function line(c,color,w,...p){
  c.strokeStyle=color;c.lineWidth=w;
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.stroke();
}
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function circle(c,color,x,y,r){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.38,color+'86');g.addColorStop(1,color+'00');
  box(c,g,x-r,y-r,2*r,2*r);
}
function gradient(c,y1,y2,...colors){
  const g=c.createLinearGradient(0,y1,0,y2);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function diamond(c,x,y,w,h,color){
  poly(c,color,x,y-h,x+w,y,x,y+h,x-w,y);
}
function ring(c,x,y,w,h,color,n=1.5){
  line(c,color,n,x,y-h,x+w,y,x,y+h,x-w,y,x,y-h);
}
// Sky, horizon, distant rock, vapor, turf and two leaf colors.
const biomes=[
  ['#3286c3','#fff0b8','#54729a','#83dcdd','#91d454','#c4ee63','#2d9973'],
  ['#60509d','#ffc99c','#825576','#eeaed1','#e7b458','#ffe983','#ce6947'],
  ['#13788f','#ffedae','#3c7092','#8ad5bb','#5ddbae','#a8ffae','#28927e'],
  ['#32448e','#fbbbcf','#624789','#b7afec','#ce89c5','#ffd595','#a4488d'],
  ['#377fba','#ffefdc','#596698','#afe3f9','#bcf3ea','#fffadb','#4989a3'],
  ['#b44655','#ffd280','#764055','#ef8e6b','#f6874b','#ffbf44','#aa394e'],
  ['#17618c','#b7fecc','#33628a','#54c5d5','#81d053','#d8f075','#268063'],
  ['#382170','#ffb5a4','#473466','#9077c4','#957bbf','#f5aeed','#625091'],
  ['#2b5b86','#ffd597','#426680','#99bfad','#c5cc56','#ffee7a','#519574'],
  ['#241c61','#f684a3','#51417e','#6a71bc','#65ccb7','#cff982','#357ea4'],
];
function island(c,x,y,s,palette,rand){
  const [,horizon,rock,,grass,sprout,tree]=palette;
  c.save();c.translate(x,y);c.scale(s,s);
  const d=58+56*rand();
  poly(c,rock,-100,2,-71,45,-50,44,-18,d,5,d-14,14,d+6,44,53,59,53,101,2,0,-28);
  poly(c,'#21205470',-16,19,89,-1,62,37,40,40,14,d+6,8,d-26,-10,d);
  poly(c,'#e8ffe449',-96,4,-77,29,-58,34,-41,13);
  poly(c,'#ffffff34',-59,16,-42,18,-29,d-24,-51,47);
  poly(c,tree,-102,-4,-12,-27,87,-13,102,5,13,27,-66,14);
  poly(c,grass,-102,-8,-13,-29,87,-15,102,1,12,20,-59,9);
  poly(c,sprout,-93,-8,20,-19,77,-11,-35,5);
  for(let i=0;i<16;i++){
    const px=rand()*150-74,py=-10+rand()*11,h=12+rand()*46;
    poly(c,tree,px,py-h,px+7,py,px,py+3,px-9,py);
    poly(c,grass,px,py-h,px,py-3,px-9,py);
  }
  for(let i=0;i<5;i++){
    const u=rand()*130-65;
    poly(c,rock,u,d-18+i*9,u+7,d-16+i*9,u+2,d-7+i*9);
  }
  const drop=gradient(c,6,189,'#ddfff5','#5fe7efaa','#b9ffff00');
  box(c,drop,30,6,17,190);box(c,drop,54,4,4,145);
  poly(c,horizon,30,6,47,6,35,67);
  c.restore();
}
function cloud(c,x,y,r,palette,rand){
  c.save();c.translate(x,y);c.scale(r,r);
  c.fillStyle=palette[1]+'cc';c.beginPath();c.moveTo(-125,0);
  const h=31+rand()*34;
  c.bezierCurveTo(-98,-4,-93,-20,-71,-14);
  c.bezierCurveTo(-58,-32,-51,-33,-28,-29);
  c.bezierCurveTo(-12,-h*1.3,37,-h*1.3,51,-26);
  c.bezierCurveTo(80,-34,93,-18,95,-11);
  c.quadraticCurveTo(114,-9,135,1);c.fill();
  poly(c,palette[3]+'91',-127,0,-42,-4,-17,-18,2,-16,14,-4,102,-4,121,2,-2,8);
  box(c,'#fffae880',-72,9,123,2);
  c.restore();
}
function scenery(s){
  const out=canvas(),c=out.getContext('2d'),p=biomes[s.biome],rand=seededRandom(s.seed^398645);
  const [top,rim,rock,haze]=p;
  box(c,gradient(c,0,540,top,haze,rim,haze,rock),0,0,960,540);
  const sx=(s.biome%2?705:255)+rand()*54,sy=77+rand()*43;
  glow(c,sx,sy,223,'#fffab0');circle(c,'#fff7c9',sx,sy,43);
  for(let i=0;i<95;i++){
    const x=rand()*960,y=rand()*188;
    diamond(c,x,y,rand()+.4,rand()*2+.45,'#fffdd998');
  }
  for(let i=0;i<28;i++){
    const x=rand()*1180-150,y=160*rand();
    poly(c,'#fffdde4b',x,y,x+64,y-6,x+142,y-6,x+210,y-13,x+130,y-4);
  }
  for(const u of [0,100,120,690,730,886]){
    poly(c,'#fffadd1d',sx,sy,u,540,u+69,540);
  }
  for(let i=0;i<9;i++)cloud(c,rand()*1050,117+rand()*92,.25+rand()*.76,p,rand);
  for(let j=0;j<3;j++){
    const y=190+j*58,edge=[0,410];
    for(let x=-14;x<990;x+=18)edge.push(x,y-rand()*36-Math.sin(x*.04+j)*24);
    poly(c,rock+['35','57','7d'][j],...edge,960,410);
  }
  c.globalAlpha=.55;
  for(const x of [103,847,534])island(c,x,142+rand()*34,x===534?.33:.67,p,rand);
  c.globalAlpha=1;
  box(c,gradient(c,110,382,rim+'00',rim+'4f',haze),0,110,960,272);
  for(let i=0;i<15;i++)cloud(c,rand()*1100,282+rand()*184,.47+rand(),p,rand);
  island(c,-18,260,1,p,rand);island(c,945,297,.73,p,rand);
  for(const x of [92,230,770,861])island(c,x,375+rand()*91,.2+rand()*.26,p,rand);
  for(let i=0;i<9;i++)cloud(c,rand()*1010,503+rand()*70,.7+rand(),p,rand);
  return out;
}
function breeze(c,t,p){
  for(let i=0;i<6;i++){
    const x=((69*i+43*t+148)%1160)-100,y=56+Math.sin(i*.72+t*.4)*12+i*5;
    const flap=3.6*Math.sin(i*2+t*5);
    line(c,p[2],1.9,x-8,y-flap,x-3,y-2,x,y+1,x+4,y-2,x+10,y-flap);
  }
  for(let i=0;i<30;i++){
    const x=(i*143+15*t)%980-10,y=540-(i*89+i*i*71+5*t)%540;
    diamond(c,x,y,1.4,3.2,'#fffdeac7');
  }
}

// Top, sunward face, shadow, highlight and identifying color. Ore grows
// in the stone. Its exposed sides carry the same seam as its upper face.
const paint=[
  null,
  ['#354264','#333c60','#242641','#527289','#9dbccc'],
  ['#9add5e','#af764e','#81544d','#cded79','#619c4a'],
  ['#a4a3b8','#7d7996','#565a7e','#d3c6c3','#716b8c'],
  ['#aa7c64','#a76842','#734548','#fff5a1','#ffb51e'],
  ['#58899f','#496b8f','#394670','#bcfff2','#18e5ee'],
  ['#a6769e','#ac5080','#65376f','#ffdbed','#ff61a0'],
  ['#ffc065','#e48232','#b74d28','#fff0b2','#8b3e25'],
  ['#e6fffc','#9adbea','#5987c9','#ffffff','#557da8'],
  ['#60ded1','#1c968f','#176574','#e0ffbd','#0b5b62'],
  ['#ff84e5','#bc4194','#7a3687','#fff6c9','#882565'],
  ['#fff29f','#f99037','#ac4529','#fffac7','#ffe86d'],
  ['#8eacb9','#4e7084','#324969','#cef9ec','#324a68'],
];
function noise(seed,n){
  const i=Math.imul(n+seed,0x7feb352d);
  return Math.imul(i^(i>>>16),0x846ca68b)>>>0;
}
function cliff(c,x,y,n,p){
  const w=16+n%12,h=Math.min(6+n%29,536-y);
  poly(c,'#242341',x-w,y+1,x+w,y-4,x+w*.75,y+h*.6,x+3,y+h,x-w*.8,y+h*.64);
  poly(c,'#42405e',x-w,y,x-2,y+2,x+3,y+h,x-w*.74,y+h*.64);
  poly(c,'#514a6c',x-w*.78,y+4,x-w*.52,y+11,x-4,y+h*.91);
  if(n%4===0&&y+h<519){
    const k=8+n%10;
    poly(c,p[6],x-2,y+h-8,x+7,y+h-13,x+4,y+h+k);
    poly(c,p[5],x-2,y+h-8,x+2,y+h-9,x+4,y+h+k);
  }
}
function underside(c,seed,p){
  for(let i=0;i<16;i++){
    for(const sign of [-1,1]){
      const x=OX+sign*(15-i)*W,y=OY+(15+i)*H+RISE;
      cliff(c,x,y,noise(seed,997+i*sign),p);
    }
  }
}
function stoneSide(c,x,y,dx,id,n,p){
  const col=paint[id],fill=col[dx<0?1:2],side=x+dx,sign=Math.sign(dx),k=n%5;
  poly(c,fill,x,y+8,side,y-1,side,y+16,x,y+25);
  poly(c,'#1d1a442e',x,y+22,side,y+12,side,y+16,x,y+25);
  if(id===2){
    const green=dx<0?p[6]:'#205760a8';
    poly(c,green,x,y+9,side,y,side,y+5,x+sign*21,y+8,x+sign*17,y+7,x+sign*11,y+13,x+sign*6,y+10,x,y+15);
    line(c,p[4],2,x,y+9,side,y);
    if(n%4===0){
      for(let j=0;j<3;j++){
        const a=x+sign*(8+5*j),b=y+8-j;
        box(c,p[6],a,b,3,6+(k+1)*j);box(c,p[5],a,b,2,4);
      }
    }
  }else if(id<=3){
    if(k===0)line(c,'#14102f45',1.5,side,y+6,x+sign*12,y+11,x+sign*15,y+16,x+sign*8,y+22);
    else poly(c,k%2?'#ece0f81e':'#1d2b4d25',x+sign*k,y+14,side,y+k,side,y+11,x+sign*k,y+21);
    if(id===1&&n%3===0)line(c,'#4e99b0',1.5,x+sign*4,y+16,x+sign*17,y+11);
  }else if(id<=6){
    line(c,col[4],3,side,y+8,x+sign*21,y+7,x+sign*16,y+13,x+sign*9,y+12,x,y+18);
    diamond(c,x+sign*14,y+13,3.7,5,col[4]);diamond(c,x+sign*14,y+12,2,2.4,col[3]);
  }else{
    poly(c,'#15133264',x,y+10,side,y+1,side,y+4,x,y+13);
    if(id===8)poly(c,'#fffff491',side,y+4,x+sign*20,y+6,x+sign*6,y+21,x+sign*13,y+18);
    else if(id===9)for(let i=0;i<3;i++)line(c,col[3],1.5,x+sign*4,y+12+i*4,x+sign*22,y+6+i*4);
    else{
      line(c,col[3],1.7,x+sign*5,y+15,x+sign*19,y+10);
      box(c,ink,x+sign*21,y+9,2.6,3.6);
    }
  }
}
function sprig(c,x,y,h,p){
  diamond(c,x+2,y+1,6,2,'#11274a33');
  poly(c,p[6],x,y,x-4,y-h*.7,x,y-h*.25,x+2,y-h,x+3,y-2,x+6,y-h*.62,x+4,y);
  line(c,p[5],1.8,x-2,y-h*.53,x+1,y,x+2,y-h*.9);
}
function moss(c,x,y,n,p){
  if(n%7===0){
    const a=x+n%22-11;
    diamond(c,a+3,y,11,4,'#132f3b44');
    box(c,'#795040',a-1,y-10,3,10);
    for(let i=0;i<2;i++){
      const b=y-8-i*6,w=9-i*2;
      poly(c,p[6],a-w,b,a,b-w*1.24,a+w,b,a,b+4);
      poly(c,p[4],a-w,b,a,b-w*1.24,a,b+4);
      poly(c,p[5],a-w*.7,b-3,a,b-w*1.24,a-2,b-4);
    }
  }else if(n%4===1){
    for(let j=0;j<3;j++){
      const a=x-11+j*8,b=y+(j===1?1:-1),h=5+j*2;
      box(c,p[6],a,b-h,2,h);
      diamond(c,a+1,b-h,3.5,2.8,j===1?gold:'#fff9c4');
    }
  }else if(n%3!==0){
    sprig(c,x+n%22-11,y+1,4+n%7,p);
  }
  if(n%5===0)sprig(c,x+9,y+2,5,p);
}
function gem(c,x,y,id,h,w){
  const col=paint[id];
  poly(c,col[2],x-w,y-2,x-w,y-h*.6,x,y-h,x+w,y-h*.6,x+w,y-2,x,y+1);
  poly(c,col[4],x-w,y-2,x-w,y-h*.6,x,y-h*.46,x,y+1);
  poly(c,col[3],x-w,y-h*.6,x,y-h,x+w,y-h*.6,x,y-h*.46);
  line(c,col[4],1.5,x+w,y-h*.6,x+w,y-2,x,y+1);
  line(c,white,1.3,x-w,y-h*.55,x,y-h);
}
function ore(c,x,y,id,n){
  diamond(c,x,y+1,16,5,paint[id][2]);
  if(id===4){
    gem(c,x+6,y,4,10,5);gem(c,x-3,y+2,4,16+n%4,7);
    diamond(c,x-9,y-10,3,4,'#fff5b8');
  }else if(id===5){
    gem(c,x-6,y,5,15,5);gem(c,x+3,y+3,5,20,5);gem(c,x+11,y,5,9,3);
  }else{
    for(let i=-1;i<=1;i++)gem(c,x+9*i,y+(i?0:4),6,i?11:15,6);
  }
}
function glyph(c,x,y,id,fill){
  if(id===7){
    diamond(c,x,y,10,4.7,fill);diamond(c,x,y,4,2,paint[7][0]);
  }else if(id===8){
    line(c,fill,2.4,x-9,y+3,x,y-4,x+9,y+3,x-9,y+3);
  }else if(id===9){
    for(let i=-1;i<=1;i++)line(c,fill,2.3,x+i*6-4,y+3,x+i*6+4,y-3);
  }else if(id===10){
    diamond(c,x,y,12,2,fill);diamond(c,x,y,3.4,5.2,fill);
  }
}
function circuitry(c,x,y,id,lit){
  const col=paint[id];
  ring(c,x,y,21,6.8,col[4],1.3);
  if(id<=10)glyph(c,x,y,id,col[4]);
  else{
    diamond(c,x,y,19,6,ink);ring(c,x,y,15,5,lit?gold:light,2);
    if(id===11){
      glow(c,x,y-13,31,'#ffb135');circle(c,'#ef8835',x,y-12,12);
      circle(c,gold,x,y-14,10);circle(c,'#fffdc6',x-2,y-16,7);
      for(let j=0;j<7;j++){
        const a=j*TAU/7;
        line(c,'#fff6bd',2,x+Math.sin(a)*14,y-13+Math.cos(a)*14,x+Math.sin(a)*18,y-13+Math.cos(a)*18);
      }
    }else{
      for(const d of [-1,1]){
        poly(c,col[2],x+15*d,y-1,x+16*d,y-15,x+6*d,y-10,x+5*d,y+2);
        line(c,lit?gold:light,3,x+16*d,y-15,x+6*d,y-10);
      }
      diamond(c,x,y-11,6,6,lit?gold:ink);ring(c,x,y-11,6,6,lit?white:light);
    }
  }
  if(lit)ring(c,x,y,25,8.25,gold,2);
}
function cap(c,x,y,id,n,p,back,side,cut,lit){
  const col=paint[id],fill=id===2?p[4]:col[0];
  diamond(c,x,y,W+.45,H+.35,fill);
  if(id<=6){
    const v=n%7;
    if(v!==1)diamond(c,x,y,W,H,(v<4?'#fff1ad':'#24164c')+['27','00','17','36','0c','15','21'][v]);
    if(id===2){
      diamond(c,x+5,y+1,10,3,'#dbff694a');
      diamond(c,x-8,y-2,8,2.8,'#92bb5d52');
    }else{
      poly(c,'#13274220',x-W,y,x,y-9,x+6,y-7,x-8,y-2,x-1,y,x-11,y+5);
      diamond(c,x+n%23-11,y+1,4,1.5,'#ffecc75e');
    }
  }
  line(c,'#1a285638',1,x-W,y,x,y+H,x+W,y);
  line(c,'#fffce962',1.1,x-W+1,y,x,y-H,x+W-1,y);
  if(back)poly(c,'#1e214c4c',x-W,y,x,y-H,x+11,y-5,x-8,y+5);
  if(side)poly(c,'#121f4e43',x+W,y,x,y-H,x-11,y-5,x+9,y+5);
  if(id===2)moss(c,x,y,n,p);
  else if(id>=4&&id<=6)ore(c,x,y,id,n);
  else if(id>=7)circuitry(c,x,y,id,lit);
  if(cut)ring(c,x,y,25,8,'#5cf5eaad',1.45);
}

// Back-to-front orthographic columns. Within a column the higher cube
// always covers the lower one. Skip hidden panels, including undercuts
// revealed when the physical layer above is excluded from the view.
function terrain(s,limit){
  const out=canvas(),c=out.getContext('2d'),p=biomes[s.biome],lit=new Set(s.powered);
  const ids=new Uint8Array(3072),salt=new Uint16Array(256);
  for(let u=0;u<16;u++)for(let v=0;v<16;v++){
    const [x,z]=turn(u,v,(4-s.rotation)%4),j=u+v*16;
    salt[j]=x+z*16;
    for(let y=0;y<=11;y++)ids[j+y*256]=s.cells[INDEX(x,y,z)];
  }
  underside(c,s.seed,p);
  for(let d=0;d<=30;d++){
    for(let u=Math.max(d-15,0);u<=Math.min(d,15);u++){
      const v=d-u,j=u+v*16,x=OX+(u-v)*W;
      for(let y=0;y<=limit;y++){
        const i=j+y*256,id=ids[i];
        if(!id)continue;
        const a=v===15||!ids[i+16],b=u===15||!ids[i+1],top=y===limit||!ids[i+256];
        if(!a&&!b&&!top)continue;
        const sy=OY+d*H-y*RISE,k=salt[j]+256*y,n=noise(s.seed,k);
        if(a)stoneSide(c,x,sy,-W,id,n,p);
        if(b)stoneSide(c,x,sy,W,id,n>>1,p);
        if(top)cap(c,x,sy,id,n,p,y<limit&&u>0&&ids[i+255],y<limit&&v>0&&ids[i+240],
          y===limit&&ids[i+256],lit.has(k));
      }
    }
  }
  return out;
}

// Keep at most one sky, a full-height view and the current cutaway. Compare
// actual cells also for creative imports where the seed need not change.
let cache;
function same(a,b){
  if(a?.length!==b.length)return false;
  for(let i=0;i<b.length;i++)if(a[i]!==b[i])return false;
  return true;
}
function layers(s){
  if(cache?.biome!==s.biome||cache.seed!==s.seed)cache={biome:s.biome,seed:s.seed,sky:scenery(s)};
  if(cache.rotation!==s.rotation||!same(cache.cells,s.cells)||!same(cache.powered,s.powered)){
    cache.cells=Uint8Array.from(s.cells);
    cache.powered=Uint16Array.from(s.powered);
    cache.rotation=s.rotation;
    cache.cut=cache.world=null;
  }
  if(s.full)cache.world??=terrain(s,11);
  if(cache.y!==s.y||!cache.cut){
    cache.y=s.y;
    cache.cut=s.y===11&&cache.world?cache.world:terrain(s,s.y);
  }
  return cache;
}
function grid(c,y){
  const y0=OY-y*RISE-H;
  c.beginPath();
  for(let i=0;i<=16;i++){
    c.moveTo(OX+i*W,y0+i*H);c.lineTo(OX+(i-16)*W,y0+(i+16)*H);
    c.moveTo(OX-i*W,y0+i*H);c.lineTo(OX+(16-i)*W,y0+(i+16)*H);
  }
  c.lineWidth=1;c.strokeStyle='#e3fff651';c.stroke();
  ring(c,OX,y0+16*H,W*16,H*16,'#1a425b9c',3);
  ring(c,OX,y0+16*H,W*16,H*16,'#affff5',1.5);
}
function plan(c,s,t){
  for(const {x,y,z,id} of s.plan){
    if(!s.full&&y>s.y)continue;
    const key=INDEX(x,y,z);
    if(s.cells[key]===id)continue;
    const [a,b]=center(x,y,z,s.rotation),col=paint[id];
    c.globalAlpha=s.full||s.y===y?1:.68;
    const rim=s.cells[key]?'#ff727a':white;
    if(!s.cells[key]){
      poly(c,col[1]+'a6',a-W,b,a-W,b+RISE,a,b+RISE+H,a,b+H);
      poly(c,col[2]+'a6',a+W,b,a+W,b+RISE,a,b+RISE+H,a,b+H);
      line(c,rim,1.5,a-W,b,a-W,b+RISE,a,b+RISE+H,a+W,b+RISE,a+W,b);
      line(c,rim,1.5,a,b+H,a,b+RISE+H);
    }
    diamond(c,a,b,W,H,ink+'bb');
    ring(c,a,b,W,H,ink,3);
    c.setLineDash([5,3]);c.lineDashOffset=-t*6;
    ring(c,a,b,W,H,rim,2);
    c.setLineDash([]);c.lineDashOffset=0;
    glyph(c,a,b,id,col[0]);
    c.globalAlpha=1;
  }
}
function beacons(c,s,t){
  if(s.free)return;
  const occupied=s.plan.filter(o=>s.full||o.y<=s.y).map(o=>{
    const [x,y]=center(o.x,o.y,o.z,s.rotation);
    return [x,y+5,37,25];
  });
  if(s.phase!=='briefing'){
    const [x,y]=center(s.x,s.y,s.z,s.rotation);
    occupied.push([x,y-19,46,50]);
  }
  // Mark terminals even behind a ridge. Prefer the mast above the cell,
  // but route the leader out to the side if the probe covers that spot.
  for(let i=256;i<s.cells.length;i++){
    if(s.cells[i]<11)continue;
    const y=i>>8;
    if(!s.full&&y>s.y)continue;
    const [u,b]=center(i%16,y,(i>>4)%16,s.rotation);
    const side=u>OX?1:-1;
    const positions=[[0,-31],[side*24,-24],[side*35,-10],[0,32],[-side*33,-22],[side*40,30],[0,-55]];
    const [dx,dy]=positions.find(([dx,dy])=>occupied.every(([x,z,w,h])=>
      Math.abs(x-u-dx)>w||Math.abs(z-b-dy)>h))??positions[0];
    const x=u+dx,a=b+dy+1.6*Math.sin(t*2+i),charged=s.powered.includes(i);
    occupied.push([x,a,21,21]);
    const col=charged?gold:light;
    line(c,ink,3,x,a,u,b-4);line(c,col,1.7,x,a,u,b-4);
    if(s.cells[i]===11){
      glow(c,x,a,25,gold);
      circle(c,ink,x,a,11);circle(c,gold,x,a,8);circle(c,white,x-1,a-1,5);
      for(let j=0;j<8;j++){
        const u=Math.cos(j*TAU/8),v=Math.sin(j*TAU/8);
        line(c,gold,2.5,x+10*u,a+10*v,x+14*u,a+14*v);
      }
    }else{
      diamond(c,x,a,13,12,ink);ring(c,x,a,10,9,col,2.3);
      if(charged)diamond(c,x,a,6,5,col);
      else circle(c,col,x,a,2);
    }
  }
}
function drone(c,x,y,t){
  const h=38+Math.sin(t*3)*2;
  c.save();c.translate(x,y-h);
  // A floating ceramic furnace with outriggers and a furnace door.
  poly(c,'#fff9a655',-3,10,3,10,12,h-1,-12,h-1);
  line(c,white,1.3,0,10,0,h-3);
  for(const i of [-1,1]){
    line(c,ink,4,i*10,1,i*18,3,i*22,-3);
    box(c,ink,i*22-4,-5,8,11);box(c,'#ed6531',i*22-3,-3,6,7);
    box(c,light,i*22-2,6,4,3+Math.sin(t*13+i)*1.7);
    const dx=Math.cos(t*27)*9;
    line(c,'#fffbd5',2.1,i*22-dx,-7,i*22+dx,-7);
  }
  poly(c,ink,-16,-6,-9,-13,7,-13,16,-7,16,5,7,13,-8,13,-16,5);
  poly(c,'#df672f',-14,-3,-8,-10,7,-10,14,-4,14,5,7,11,-7,11,-14,5);
  poly(c,'#ffd457',-14,-4,-7,-11,7,-11,13,-6,6,-3,-10,-1);
  poly(c,white,-8,-10,6,-10,10,-6,-12,-4);
  poly(c,'#202541',-11,-2,10,-3,12,4,5,8,-6,8,-12,4);
  const blink=t%4>3.83;
  for(const i of [-1,1])box(c,light,-1.5+i*4,blink?3:0,3,blink?1:5);
  box(c,ink,-1,-18,2,5);
  diamond(c,0,-18,4,4,ink);diamond(c,0,-18,3,3,light);
  c.restore();
}
function cursor(c,s,x,y,t){
  const filled=s.cells[INDEX(s.x,s.y,s.z)];
  if(!filled){
    poly(c,'#fff6ae52',x-W,y,x,y+H,x+W,y,x+W,y+RISE,x,y+H+RISE,x-W,y+RISE);
    line(c,ink,3,x-W,y,x-W,y+RISE,x,y+RISE+H,x+W,y+RISE,x+W,y);
    line(c,gold,2,x-W,y,x-W,y+RISE,x,y+RISE+H,x+W,y+RISE,x+W,y);
    line(c,white,1.5,x,y+H,x,y+H+RISE);
  }
  for(const i of [-1,1]){
    const u=x+i*(34+Math.sin(t*4)*2);
    poly(c,ink,u,y,u+i*10,y-6,u+i*10,y+6);
    poly(c,gold,u+i*3,y,u+i*9,y-3,u+i*9,y+3);
  }
  ring(c,x,y,W+2,H+2,ink,5.4);
  ring(c,x,y,W+2,H+2,gold,3.2);
  ring(c,x,y,W-1,H+.2,white,1.5);
  diamond(c,x,y+H+4,4,3,ink);
  drone(c,x,y,t);
}
function compass(c,r){
  c.save();c.translate(65,54);
  diamond(c,0,0,50,24,'#15224891');
  for(let i=0;i<4;i++){
    const j=(i+r)%4;
    const x=j===1||j===2?-1:1,z=j<2?1:-1;
    const color=i===0?gold:i===1?light:'#bed5e599';
    line(c,color,2,0,0,x*27,z*12);
    if(i<2){
      c.textAlign='center';c.font='bold 17px monospace';
      c.lineWidth=4;c.strokeStyle=ink;c.fillStyle=color;
      const text=i===0?'X':'Z';
      c.strokeText(text,x*34,z*16+6);c.fillText(text,x*34,z*16+6);
    }
  }
  diamond(c,0,0,5,3,white);c.restore();
}

export function draw(c,s,time=0,reduced=false){
  const t=reduced?0:time,p=biomes[s.biome],view=layers(s);
  const [x,y]=center(s.x,s.y,s.z,s.rotation);
  c.save();c.lineJoin='round';
  c.drawImage(view.sky,0,0);breeze(c,t,p);
  c.drawImage(s.full?view.world:view.cut,0,0);
  if(!s.full)grid(c,s.y);
  else if(s.y<11&&s.phase!=='briefing'){
    // Peek into the active layer directly below the probe, leaving the
    // rest of the three-dimensional island intact for orientation.
    c.save();c.beginPath();c.ellipse(x,y,53,33,0,0,TAU);c.clip();
    c.globalAlpha=.85;c.drawImage(view.cut,0,0);c.restore();
  }
  beacons(c,s,t);plan(c,s,t);
  if(s.phase!=='briefing')cursor(c,s,x,y,t);
  compass(c,s.rotation);
  c.restore();
}
