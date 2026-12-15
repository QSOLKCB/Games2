// SPDX-License-Identifier: Apache-2.0
// Hand-built skyline layers, baked only when the ring changes.
import {STAGES, SCALE} from './league.js';
import {floor} from './world.js';

export const GROUND = 432;
const W=1024, H=540, deep='#18192d', ivory='#ffebb8';

function rect(c,x,y,w,h,color) {c.fillStyle=color;c.fillRect(x,y,w,h);}
function disc(c,x,y,r,color) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function line(c,x,y,u,v,w,color) {
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function poly(c,color,...pts) {
  c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fill();
}
function ramp(c,y,z,colors) {
  const g=c.createLinearGradient(0,y,0,z);
  colors.forEach((value,i)=>g.addColorStop(i/(colors.length-1),value));
  return g;
}
function crane(c,x,y,k,steel,lit) {
  c.save();c.translate(x,y);c.scale(k,Math.abs(k));
  poly(c,steel,-30,230,-12,0,20,0,34,230,16,230,0,60,-15,230);
  rect(c,-25,-24,54,26,steel);rect(c,-2,-20,22,9,lit);
  line(c,-46,-24,185,15,11,steel);
  line(c,-35,-30,4,-88,5,steel);
  line(c,3,-88,29,-16,8,steel);
  line(c,4,-88,184,12,3,steel);
  line(c,4,-88,100,-1,3,steel);
  for(let i=0;i<9;i++) line(c,16+i*16,-8+i*2.6,22+i*16,-19+i*2.6,2,steel);
  rect(c,137,4,2.5,75,steel);rect(c,157,7,2.5,72,steel);
  rect(c,110,79,78,31,steel);
  for(let i=0;i<8;i++)rect(c,113+i*9,82,4,24,lit+'72');
  c.restore();
}
function factory(c,x,y,k,dark,light) {
  c.save();c.translate(x,y);c.scale(k,k);
  rect(c,-42,26,84,178,dark);
  poly(c,dark,-46,31,-18,4,15,4,44,31);
  poly(c,dark,-20,12,-11,-81,11,-81,20,12);
  for (let j=0;j<3;j++) rect(c,-15,-70+22*j,30,7,light+'aa');
  rect(c,-19,-85,38,8,dark);
  for(let j=0;j<5;j++)rect(c,-33+j*14,62,6,39,light);
  c.restore();
}
function propeller(c,x,y,k,spin,color,bright) {
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(spin);
  for(let j=0;j<3;j++) {
    c.rotate(Math.PI*2/3);
    poly(c,color,-3,4,-13,-37,1,-114,7,-118,10,-46,5,2);
    poly(c,bright,-2,-94,2,-115,6,-116,7,-95);
  }
  disc(c,0,0,14,color);disc(c,0,0,6,bright);c.restore();
}
function skyline(c,stage) {
  const [sky,mid,sun,far,near]=STAGES[stage].colors;
  rect(c,0,0,W,390,ramp(c,0,335,[sky,mid,sun]));
  const sx=[529,663,317,542,696,400,624,407,520,512][stage],sy=175;
  disc(c,sx,sy,127,sun+'22');disc(c,sx,sy,112,sun+'55');
  disc(c,sx,sy,95,ramp(c,86,260,['#fffad5',sun]));
  for(let j=0;j<7;j++)rect(c,sx-100,sy+20+j*10,200,j*.6,mid+'8a');
  for(let j=0;j<15;j++) {
    const x=(j*193+stage*109)%1193-120,y=84+(j*43)%174;
    poly(c,sun+'58',x-68,y,x+2,y-4,x+34,y-18,x+94,y-18,x+119,y-9,x+203,y-7,x+239,y);
    rect(c,x,y+6,81+j,2,sun+'a0');
  }
  // A soft halftone fades out of the sky.
  for(let y=1;y<170;y+=6) for(let x=y%4;x<W;x+=6) disc(c,x,y,(172-y)/92,deep+'29');
  const icy=stage===2, city=stage===1||stage===5||stage===8;
  for(let j=0;j<19;j++) {
    const x=j*67-50, y=(icy?102:214)+(j*j*17+23*stage)%92;
    const tint=far+'80';
    if(city) {
      rect(c,x,y-60,51,215,tint);
      rect(c,x+8,y-79,22,27,tint);
      line(c,x+14,y-120,x+14,y-66,2,far);
      for(let i=0;i<16;i++)rect(c,x+26,y-45+i*9,16,3,sun+'80');
    } else {
      poly(c,tint,x-140,328,x,y,x+47,y+41,x+156,330);
      poly(c,far+'70',x, y,x+46,y+41,x+127,328,x-15,328,x+28,y+65);
      if(icy)poly(c,'#e0fffeaa',x-29,y+44,x,y,x+33,y+32,x+10,y+24,x+12,y+48,x-10,y+25);
    }
  }
  rect(c,0,306,W,80,ramp(c,306,381,[mid,far]));
  for(let i=0;i<120;i++) rect(c,(i*137)%1060,306+(i*17)%65,18+i%44,2,i%2?sun+'85':near+'55');

  switch (stage) {
    case 0: // Copper Quay. Two banks of cranes across the inlet.
      crane(c,248,217,.64,far,sun);crane(c,780,231,-.51,far,sun);
      crane(c,858,228,-.69,far,sun);
      crane(c,80,180,1.16,near,sun);crane(c,960,157,-1.21,near,sun);
      for (let j=0;j<4;j++) {
        rect(c,475+j*24,268-j%2*7,21,11,far);
        rect(c,474+j*24,280,22,12,near);
      }
      poly(c,near,444,292,593,292,569,309,463,309);
      rect(c,450,249,23,46,near);rect(c,452,256,14,7,sun);
      break;
    case 1: // Parcel Run. Elevated sorting lines.
      for(let i=0;i<4;i++) {
        line(c,-20,124+i*43,1050,243+i*26,6,near);
        for(let j=0;j<7;j++){
          const x=(i*93+j*185)%1117;
          const y=129+i*43+x*(119-i*17)/1070;
          rect(c,x,y,4,12,near);rect(c,x-19,y+12,43,25,far);
          rect(c,x-14,y+16,23,5,sun);
        }
      }
      for(const x of [88,924]) {
        rect(c,x,103,25,269,near);rect(c,x-30,127,86,11,near);
        for(let j=0;j<7;j++)line(c,x+3,143+j*30,x+21,151+j*30,6,mid);
      }
      break;
    case 2:
      for(let j=0;j<12;j++) {
        const x=(j*319)%1033,y=186+(j*127)%117;
        poly(c,near,x-52,380,x,y,x+27,y+24,x+55,380);
        poly(c,far,x-50,373,x,y,x+10,340);
        poly(c,sun,x-11,y+50,x,y,x+24,y+26,x+6,y+19);
      }
      break;
    case 3:
      for(let j=0;j<7;j++) factory(c,j*167+13,221+j%3*22,.6,far,sun);
      factory(c,110,180,1.35,near,sun); factory(c,920,198,1.6,near,sun);
      for(let i=0;i<4;i++)rect(c,0,328+i*13,W,7,sun);
      break;
    case 4:
      for(let j=0;j<6;j++){
        const x=j*188+24,y=230+(j*37)%45,k=70+j*6;
        rect(c,x-9,y,18,132,near);
        disc(c,x,y,k,far);disc(c,x,y-14,k*.86,'#82b660');
        for(let i=0;i<24;i++) disc(c,x+Math.sin(i*4)*k*.67,y-10+Math.cos(i*7)*k*.65,6+i%3, i%2?sun:mid);
        line(c,x,y+77,x-44,y-25,6,near);line(c,x,y+67,x+56,y-6,6,near);
      }
      break;
    case 5:
      for(let i=0;i<9;i++) {
        const x=i*128,y=151+Math.sin(i*2.4)*58;
        poly(c,near,x-48,365,x-36,y,x,y-39,x+42,y,x+47,365);
        poly(c,far,x,y-36,x+36,y,x+43,365,x+6,365);
        for(let j=0;j<10;j++)line(c,x+8,y+j*16,x+35,y+11+j*16,3,j%3?mid:sun);
        line(c,x-30,y,x,y-32,2,sun);
      }
      break;
    case 6:
      for(const x of [110,855]) {
        rect(c,x-63,75,186,309,near);
        for (let i=0;i<8;i++) line(c,x-44,89+i*34,x+105,131+i*34,11,far);
        rect(c,x,110,54,233,deep);rect(c,x+33,124,14,200,sun);
        for(let j=0;j<3;j++) {
          line(c,x-45,198+j*24,x+210,230+j*28,14,deep);
          line(c,x-45,195+j*24,x+210,227+j*28,4,mid);
        }
      }
      break;
    case 7:
      for (const [x,y,k] of [[126,163,1.2],[825,199,.86],[561,226,.67],[950,153,1.16]]) {
        poly(c,near,x-16*k,372,x-4*k,y,x+4*k,y,x+16*k,372);
      }
      for(let i=0;i<13;i++) {
        const x=i*86;
        line(c,x,310,x+86,355,9,near);
        line(c,x,355,x+86,310,9,near);
      }
      break;
    case 8:
      for(let j=0;j<11;j++) {
        const x=j*104,y=248+37*Math.sin(j*2.54);
        rect(c,x-38,y,75,131,near);
        rect(c,x-32,y+4,67,7,sun);
        for(let i=0;i<11;i++) rect(c,x-24,y+22+i*9,44,4,mid);
      }
      line(c,-1,312,1027,252,16,deep);line(c,-1,310,1027,250,3,sun);
      break;
    case 9:
      for(let j=0;j<12;j++){
        const x=38+j*86,y=98+150*Math.sin(j*Math.PI/11);
        rect(c,x-29,y,58,318,near);
        poly(c,near,x-29,y,x,y-66,x+29,y);
        rect(c,x-12,y,7,121,mid);
        rect(c,x+4,y,7,121,sun);
      }
      break;
  }
  // A balcony packed with little brass spectators.
  rect(c,0,357,W,32,near);
  for(let j=0;j<82;j++) {
    const x=j*13,y=341+(j*37)%13;
    rect(c,x-4,y,11,17,deep);
    disc(c,x+1,y,6,deep);
    if (j%3)rect(c,x-2,y-1,6,2,j%2?sun:mid);
    if (j%4===0)line(c,x,y+12,x+10,y-8,4,deep);
  }
  rect(c,0,360,W,17,deep);
  for (let i=0;i<25;i++)rect(c,i*42,362,36,5,i%3?mid:sun);
  // Rails and trapezoidal deck plates.
  rect(c,0,377,W,163,ramp(c,377,H,[far,near,deep]));
  for (let j=-9;j<=9;j++) {
    line(c,512+j*73,378,512+j*168,H,3,deep+'bf');
    line(c,514+j*73,378,515+j*168,H,1,sun+'44');
  }
  for (const y of [379,390,413,456,513]) {
    rect(c,0,y,W,3,deep+'aa');
    rect(c,0,y+3,W,2,sun+'4f');
  }
  for(let i=0;i<48;i++){
    const x=i*23;
    poly(c,ivory+'99',x,383,x+13,383,x+6,390,x-7,390);
    poly(c,mid+'9c',x,502,x+15,502,x+26,513,x+11,513);
  }
  for (let i=0;i<295;i++) rect(c,i*113%1024,393+i*i*7%143,i%17+3,1,i%3?deep+'65':sun+'60');
  c.save();c.translate(W/2,433);c.scale(1,.22);
  for (const r of [139,156]) {c.beginPath();c.arc(0,0,r,0,7);c.strokeStyle=sun+'98';c.lineWidth=5;c.stroke();}
  poly(c,sun+'66',-49,10,13,-93,-1,-17,48,-17,-8,95,3,10);
  c.restore();
  // Darken corners for the on-deck characters.
  const shade=c.createLinearGradient(0,0,W,0);
  for (const [stop,opacity] of [[0,'89'],[.24,'00'],[.77,'00'],[1,'89']]) shade.addColorStop(stop,deep+opacity);
  rect(c,0,0,W,H,shade);
}

function rail(c,x,dir,hot) {
  c.save();c.translate(x,GROUND);c.scale(dir,1);
  rect(c,-61,-106,51,141,deep);
  rect(c,-55,-101,39,114,'#42415a');
  for(let j=0;j<5;j++) {
    const y=j*21-91;
    poly(c,hot,-54,y+10,-36,y-2,-17,y+10,-17,y+18,-36,y+6,-54,y+18);
  }
  rect(c,-14,-111,7,139,hot);
  rect(c,-55,-114,49,7,ivory);
  c.restore();
}

export function makeArena() {
  const layer=document.createElement('canvas');
  layer.width=W;layer.height=H;
  let cached=-1;
  return (c,s,tick) => {
    const stage=s.stage;
    if (cached!==stage) {
      skyline(layer.getContext('2d'),stage);
      cached=stage;
    }
    c.drawImage(layer,0,0);
    const surface=floor(s);
    const [,mid,sun,,near]=STAGES[stage].colors;
    if (stage===7) {
      for (const [x,y,k] of [[126,163,1.2],[825,199,.86],[561,226,.67],[950,153,1.16]]) {
        propeller(c,x,y,k,tick*.021/k,near,sun);
      }
    }
    if (stage===9) {
      c.save();c.translate(512,182);c.rotate(tick*.004);
      for(let j=0;j<24;j++) {
        c.rotate(Math.PI/12);
        rect(c,-7,-116,14,31,near);rect(c,-4,-110,8,20,sun);
      }
      disc(c,0,0,95,deep);disc(c,0,0,86,sun);disc(c,0,0,78,near);
      for(let i=0;i<6;i++){c.rotate(Math.PI/3);poly(c,sun,-8,-64,12,-67,38,-8,-10,-30);}
      disc(c,0,0,31,sun);disc(c,0,0,26,deep);
      c.restore();
    }
    const wind=surface.gust || surface.belt;
    if (wind) {
      for(let j=0;j<13;j++) {
        const phase=(tick*wind+2000000)%1024;
        const x=(j*91+phase)%1024, y=surface.belt?400:98+(j*43)%265;
        const w=Math.sign(wind);
        poly(c,sun+'a0',x-9*w,y-5,x+6*w,y,x-9*w,y+5,x-4*w,y);
        line(c,x-5*w,y,x-43*w,y,2,sun+'75');
      }
    }
    if (surface.rule==='spring') {
      rect(c,400,390,224,72,'#a3ff9038');
      rect(c,400,455,224,5,'#a3ff90');
    }
    if (surface.rule==='coil') {
      for(let i=0;i<9;i++)line(c,i*125,377,(i-4)*198+512,506,3,'#8ddfff99');
    }
    const hot=surface.rush||surface.rule==='hot';
    const color=hot?'#ff6339':stage===2?'#90ebff':'#ffbb49';
    rail(c,surface.minX/SCALE,1,color);
    rail(c,surface.maxX/SCALE,-1,color);
    for(let i=0;i<29;i++) {
      const x=(i*173+tick*.73)%W;
      const y=(i*97+(stage===2?1:-1)*tick*.66+500000)%376;
      rect(c,x,y,i%4+2,i%3+1,(i%3?sun:mid)+'bd');
    }
  };
}
