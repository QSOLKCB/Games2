// SPDX-License-Identifier: Apache-2.0
import {COURTS, WIDTH, HEIGHT} from './league.js';
import {pixels} from './actors.js';

const warm='#ffbb57', ice='#4ff9ee', rose='#ff5486', pale='#ffefd4';
const backdrops=new Map();
function skyline(id) {
  const canvas=document.createElement('canvas');
  canvas.width=WIDTH;canvas.height=HEIGHT;
  const g=canvas.getContext('2d');
  const {box,stroke,oval,arc}=pixels(g);
  const [night,dusk,haze,far,mid,near]=COURTS[id].colors;
  let state=7723+id*1423;
  const dice=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state>>>12)%n;};
  const fade=(a,b,n=162)=>{
    const gradient=g.createLinearGradient(0,0,0,n);
    gradient.addColorStop(0,a);gradient.addColorStop(.59,b);gradient.addColorStop(1,haze);
    box(gradient,0,0,480,n);
  };
  fade(night,dusk,157);
  box(haze,0,157,480,95);
  for(let i=0;i<126;i++) {
    const x=dice(480),y=1+dice(91);
    g.globalAlpha=.24+dice(64)/100;
    box(pale,x,y);
    if(!(i%11)){box(pale,x-1,y,3);box(pale,x,y-1,1,3);}
  }
  g.globalAlpha=1;
  const sx=[258,335,188,303,299,187,304,155,222,240][id],sy=id===9?75:96;
  const sun=[0,3,6,8].includes(id), radius=id===9?44:sun?43:29;
  for(let r=radius+22;r>radius;r-=6) {
    g.globalAlpha=.06;oval(haze,sx,sy,r);
  }
  g.globalAlpha=1;
  if(sun) {
    for(let i=-radius;i<=radius;i++) {
      const w=Math.floor(Math.sqrt(radius*radius-i*i));
      if(i>3&&[0,1].includes(i%7))continue;
      box(i<0?'#fff9be':i<16?'#ffe774':warm,sx-w,sy+i,2*w+1);
    }
  } else {
    oval(id===9?'#fe77b4':'#e2ffe1',sx,sy,radius);
    if(id===9) {oval(night,sx+1,sy-2,radius-5);arc(pale,sx,sy,radius,-.1,1.7,2);}
    else {
      g.globalAlpha=.21;
      for(let i=0;i<17;i++)oval(far,sx+dice(29)-15,sy+dice(33)-15,dice(5)+1);
      g.globalAlpha=1;
    }
  }
  // Low cloud banks and long wisps over the horizon.
  for(let i=0;i<30;i++) {
    const x=dice(506)-26,y=51+dice(75),w=17+dice(64);
    g.globalAlpha=.32;
    box(night,x,y,w,2);box(night,x+5,y-2,Math.floor(w*.45),2);
    g.globalAlpha=.69;box(haze,x-7,y+2,w+3);
    box(pale,x+6,y+5,w*.38);
  }
  g.globalAlpha=1;
  function peak(x,y,h,c) {
    for(let j=0;j<h;j++){
      const w=j*.88;
      box(c,x-w,y+j,w*2+1);
      box(j<h*.12?pale:far,x-w,y+j,w*.45+1);
    }
  }
  function tower(x,y,w,c,base,accent) {
    const h=base-y;
    box(c,x,y,w,h);box(c,x+3,y-4,w/2,6);
    if(w>16) {
      box(c,x+4,y-17,2,14);box(rose,x+4,y-17,2,2);
      box(c,x+w-6,y-8,3,10);
    }
    g.globalAlpha=.32;box(haze,x,y,2,h);g.globalAlpha=1;
    const lit=accent||[haze,warm,ice,rose][dice(4)];
    for(let j=3;j<h-1;j+=4)for(let k=4;k<w-2;k+=4) {
      if(dice(10)>4)continue;
      g.globalAlpha=.33+dice(54)/100;box(lit,x+k,y+j,2,2);
    }
    g.globalAlpha=1;
    if(w>17)box(lit,x+w-3,y+2,1,h/2);
  }
  function mast(x,y,base) {
    box(mid,x-5,y+9,10,base-y);box(mid,x-2,y-27,3,36);
    box(rose,x-1,y-29,2,2);
    for(let n=0;n<4;n++) {
      oval(mid,x,y+n*7,14+n*2,4);box(n%2?haze:ice,x-12-n*2,y+n*7,25+n*4);
    }
    box(warm,x-4,y+16,1,base-y-16);
  }
  function arch(x,y,rad,c) {
    for(let r=rad;r>rad-6;r--)arc(c,x,y,r,Math.PI,Math.PI*2);
    for(let n=-rad+8;n<rad-5;n+=9) {
      const h=Math.sqrt(rad*rad-n*n);
      box(c,x+n,y-h,2,h);
    }
  }
  function crane(x,y,d) {
    const x2=x+d*84;
    stroke(mid,x-d*5,y,x-d*5,162,6);stroke(mid,x+5*d,y,x+5*d,162,5);
    stroke(mid,x-d*24,y,x2,y,5);stroke(mid,x-d*24,y,x,y-19,2);
    stroke(mid,x,y-19,x2,y,2);box(mid,x-4,y-21,8,13);
    box(rose,x-1,y-22,2,2);box(mid,x2,y+1,1,29);box(mid,x2-5,y+27,11,6);
    box(mid,x-4,y+3,16,11);box(warm,x-1,y+5,10,3);
  }
  function beacon(x,y,c) {
    for(let n=0;n<69;n++) {
      const w=3+Math.floor(n/9);
      box(Math.floor(n/11)%2?mid:c,x-w,y+n,w*2);
    }
    box(near,x-9,y-2,18,4);box(near,x-7,y-13,14,11);
    box(pale,x-5,y-11,10,8);box(near,x-9,y-15,18,3);stroke(near,x-8,y-15,x,y-21,3);
    stroke(near,x+8,y-15,x,y-21,3);
  }
  const lake=[1,5].includes(id);
  if(lake||id===8) for(let x=-40;x<500;x+=53)peak(x,64+dice(56),105,mid);
  for(let layer=0;layer<2;layer++) {
    for(let x=-4;x<480;) {
      const w=7+dice(18)+layer*5, y=lake?130+dice(22):93+layer*23+dice(40);
      tower(x,y,w,layer?mid:far,161);
      x+=w+dice(8);
    }
  }
  if(id===0) {mast(103,69,164);arch(335,159,78,mid);arch(456,159,48,near);}
  if(id===1) {crane(44,76,1);beacon(379,98,'#ffd38e');}
  if(id===2) {
    // Open-air cinema screen with a rocket and its contrail.
    box(near,307,53,121,88);box(mid,310,56,115,81);box(night,312,58,111,77);
    for(let n=0;n<42;n++)box(pale,314+dice(106),61+dice(69));
    oval(rose,342,100,21);stroke(warm,313,116,372,85,2);
    stroke(ice,341,134,390,86,3);stroke(pale,374,104,400,78,8);
    stroke(rose,396,81,404,74,5);box(night,390,82,5,4);
    for(let x=309;x<428;x+=9)box(haze,x,55,3,2);
    mast(90,99,157);
  }
  if(id===3) {
    crane(410,75,-1);
    for(let i=0;i<4;i++) {
      const x=56+i*27,y=60+(i%2)*35;
      box(mid,x,y,15,97);box(near,x-1,y,17,5);
      for(let j=0;j<3;j++)box(warm,x,y+7+j*9,15,2);
      for(let j=0;j<7;j++)oval(mid,x+6-j*6,y-j*7-8,5+j);
    }
  }
  if(id===4||id===8) {
    for(const x of id===4?[78,378]:[87,413]) {
      for(let j=0;j<4;j++) {
        const y=62+j*23,w=13+6*j;
        box(mid,x-w,y,w*2,24);box(warm,x-w+2,y+5,w*2-4,6);
        for(let i=-w;i<w;i+=6)box(near,x+i,y+5,2,7);
        for(let i=0;i<6;i++)box(near,x-w-9+i*3,y-i,2*w+18-i*6);
        box(rose,x-w-8,y+1,w*2+16,2);
      }
      box(near,x-1,40,3,21);box(haze,x-1,41,2,3);
    }
    if(id===8)arch(240,161,95,mid);
  }
  if(id===5) {beacon(86,108,ice);arch(366,160,97,mid);}
  if(id===6) {
    for(const x of [77,154,373]) {
      const y=x===154?132:89;
      for(let i=0;i<5;i++)arc(mid,x,y+22,41-i,Math.PI,Math.PI*2);
      box(mid,x-41,y+20,83,51);
      for(let i=0;i<6;i++)box(rose,x-35+13*i,y+21,2,23);
    }
  }
  if(id===7) {
    mast(388,71,161);box(near,0,137,480,21);box(haze,0,141,480,2);
    for(let x=0;x<480;x+=62){box(mid,x,132,6,7);box(near,x,59,3,78);box(near,x-6,62,18,3);}
    box(near,0,67,480);
  }
  if(id===9) {
    for(const x of [91,389]) {
      tower(x-18,68,36,near,164,rose);tower(x-12,53,24,mid,106,ice);
      mast(x,51,164);
    }
    arch(240,156,97,near);arc(rose,240,156,98,Math.PI,Math.PI*2,2);
  }
  // Ripples sampled from the actual skyline. Waterfront spans the whole playfield.
  box(mid,0,159,480,39);
  for(let y=159;y<=197;y++) {
    const x=dice(11)-5;
    g.globalAlpha=.66-(y-159)*.009;
    g.drawImage(canvas,0,158-(y-159)*2,480,1,x,y,480,1);
    if(y%3===0)box(haze,sx-18+dice(20),y,dice(39)+8);
    for(let i=0;i<14;i++)box(dice(4)?near:pale,dice(480),y,1+dice(15));
  }
  g.globalAlpha=1;
  return canvas;
}

function foreground(id) {
  const canvas=document.createElement('canvas');
  canvas.width=WIDTH;canvas.height=HEIGHT;
  const {box,stroke,oval,arc}=pixels(canvas.getContext('2d'));
  const [,dusk,haze,far,mid,near]=COURTS[id].colors;
  const lamp=[rose,ice,warm,haze,rose,ice,rose,ice,warm,rose][id];
  const flower=(x,y,n)=>{
    box(near,x-3,y,7,192-y);
    for(let k=0;k<6;k++) {
      const a=k*Math.PI/3;
      oval(n%2?mid:far,x+Math.cos(a)*n,y+Math.sin(a)*n,n*.8);
    }
    oval(lamp,x,y,n);oval(haze,x,y,n/2);
  };
  function palm(x,y,d) {
    stroke(near,x-d*18,196,x,y,9);stroke(mid,x-d*15,192,x+3,y,2);
    for(let n=0;n<12;n++) {
      const a=(n%6)*.4-1.14,side=n<6?-1:1;
      for(let i=0;i<39;i++) {
        const v=y+Math.sin(a)*i+i*i/49;
        const u=x+side*Math.cos(a)*i*1.3;
        const w=1+Math.round(8*Math.sin(i*Math.PI/39));
        if(i%6)box(near,u,v,w,w+2);
        if(i<24)box(mid,u,v,3);
      }
    }
  }
  if([0,1,8].includes(id)) {palm(35,85,1);palm(454,95,-1);}
  if([2,3,7,9].includes(id))for(const x of [0,441]){
    box(near,x,97,39,97);box(near,x+4,61,26,49);
    for(let y=65;y<127;y+=8)box(mid,x+7,y,18,4);
    for(let y=67;y<115;y+=11)box(lamp,x+7,y,14,2);
    box(near,x-2,100,43,7);box(lamp,x-2,101,43,2);
    stroke(far,x+17,60,x+17,41,2);box(ice,x+16,40,3,3);
  }
  if([4,6].includes(id)) {
    for(let x=0;x<=480;x++) {
      const y=42+Math.sin(x*Math.PI/240)*16;
      box(near,x,y,1,2);
      if(x%34)continue;
      box(near,x,y+1,1,7);oval(near,x,y+11,7,10);
      oval(id===4?rose:ice,x,y+11,6,8);box(pale,x-2,y+6,2,11);
      box(warm,x-2,y+19,4,3);
    }
  }
  if([5,6].includes(id)) {
    for(let i=0;i<10;i++)flower(i<5?i*9:440+(i-5)*9,149-((i*13)%43),9+i%5);
  }
  // Fences, lamps and a bank of advertising chevrons behind the couriers.
  box(near,0,180,480,4);box(mid,0,190,480,10);
  for(let x=-8;x<490;x+=34) {
    box(near,x,174,6,24);box(haze,x+1,175,4,2);
    for(let j=0;j<2;j++) {
      stroke(near,x+6+14*j,186,x+12+14*j,190,2);
      stroke(near,x+12+14*j,190,x+6+14*j,194,2);
    }
  }
  box(near,0,196,480,56);box(lamp,0,197,480,2);
  for(let row=0;row<4;row++){
    const y=[200,207,217,231][row],h=[6,9,13,20][row];
    box(row===2?mid:near,0,y,480,h);
    for(let x=-144;x<=384;x+=48) {
      const u=x+(x-240)*(y-200)/130;
      stroke(mid,u,y,u+(x-240)*h/130,y+h,2);
      if(row===2)box(far,u+3,y+3,23,2);
    }
    box(mid,0,y+h-1,480);
  }
  box(far,0,207,480,2);box(dusk,0,209,480,1);
  for(let x=8;x<=480;x+=32)box(haze,x,207,12);
  if(id===6) {
    box(ice,198,209,84,3);arc(ice,240,210,13,Math.PI,Math.PI*2);
    box(ice,235,202,11,2);box(ice,239,198,3,10);
  }
  return canvas;
}

export function backdrop(ctx,id,tick) {
  if(!backdrops.has(id))backdrops.set(id,[skyline(id),foreground(id)]);
  const [town,front]=backdrops.get(id),{box,stroke}=pixels(ctx);
  const [,dusk,haze,,mid,near]=COURTS[id].colors;
  ctx.drawImage(town,0,0);
  if(id===7) {
    const x=Math.floor(tick*1.7%855)-350;
    for(let i=0;i<4;i++) {
      const u=x+i*80;
      box(mid,u,111,78,26);box(ice,u,113,76,2);box(pale,u,116,76,10);box(rose,u,128,76,3);
      for(let n=0;n<8;n++)box(near,u+n*10,115,3,12);
    }
  } else if([0,1,5].includes(id)) {
    const x=417-Math.floor(tick/6)%570;
    box(near,x,160,58,6);box(near,x+7,155,44,5);box(near,x+22,151,18,5);
    for(let i=0;i<8;i++)box(warm,x+11+5*i,156,3,2);
    box(near,x+26,141,2,10);box(rose,x+26,141,2);
    stroke(near,x+57,164,x+62,160,3);
  }
  ctx.drawImage(front,0,0);
  for(let i=0;i<20;i++) {
    const x=Math.floor((i*237+tick*(.22+i%3*.16))%482);
    const y=Math.floor(64+(i*69+tick*.21)%122);
    if(id===3||id===4||id===6)box(i%3?haze:dusk,x,y,2,2);
    else box(i%2?haze:pale,x,162+y%16,2+y%9);
  }
}
