// SPDX-License-Identifier: Apache-2.0
// Rift Blast • The Ash Crown. A half-resolution pixel world and native HUD.
// Column projection and sprite spans adapted from Entry Protocol.
import {seededRandom,clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,HZ} from './missions.js';
import {project,focal,ray} from './world.js';
import {sight,preview} from './game.js';

const W=480,H=270,U=W/2,V=139,F=focal/2,EYE=1.08,SKY=Math.round(Math.PI*2*F);
const black='#130e26',bone='#fff2c5',gold='#ffcb47',red='#ff4141',mint='#62ffb9';
const schools=['SHARD','BRIAR','WINTER'],magic=['#5ffff6','#ff973d','#e3a0ff'];
const days=[
  ['#240e37','#b51c43','#ff6526','#ffc64d'],
  ['#120e37','#5b2858','#d24d63','#fcb960'],
  ['#181942','#2c4487','#a36692','#ff9269'],
  ['#2e1337','#ac253b','#ff8221','#ffed77'],
  ['#071629','#00505c','#00abb0','#96ffc7'],
  ['#331d35','#a7433e','#fa783a','#ffae57'],
  ['#1d0a41','#611d89','#ed5388','#ffab73'],
  ['#140c24','#7b0e30','#ec3926','#f89246'],
  ['#160f2e','#303369','#476fb2','#75e8cf'],
  ['#201028','#b5113d','#ff331c','#ffbc33'],
];
function sheet(w,h,alpha=true){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d',{alpha,willReadFrequently:true});
  c.imageSmoothingEnabled=false;
  return c;
}
function box(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
function path(c,p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
}
function poly(c,col,...p){path(c,p);c.fillStyle=col;c.fill();}
function line(c,col,w,...p){path(c,p);c.lineWidth=w;c.strokeStyle=col;c.stroke();}
function oval(c,col,x,y,w,h=w){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill();
}
function shade(c,y,h,...cols){
  const g=c.createLinearGradient(0,y,0,y+h);
  cols.forEach((color,i)=>g.addColorStop(i/(cols.length-1),color));
  return g;
}
function halo(c,col,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'ca');g.addColorStop(.38,col+'64');g.addColorStop(1,col+'00');
  box(c,g,x-r,y-r,r*2,r*2);
}
function diamond(c,col,x,y,w,h=w){poly(c,col,x-w,y,x,y-h,x+w,y,x,y+h);}
function mirror(c,f){
  for(const i of [-1,1]){c.save();c.scale(i,1);f(i);c.restore();}
}

// One seeded, wrapping panorama per keep. The DDA rays look up bearing,
// not screen position, so towers stay fixed when the player turns.
function horizon(day,rng){
  const c=sheet(SKY,V,false),[night,dusk,flame,light]=day;
  box(c,shade(c,0,V,night,dusk,flame,light,light),0,0,SKY,V);
  const sun=SKY/2+93;
  halo(c,light,sun,47,129);
  for(let i=0;i<167;i++){
    const x=rng()*SKY,y=rng()*98,h=3+rng()*17,w=h*(3+rng()*5);
    for(const j of [x,x+(x<SKY/2?SKY:-SKY)]){
      poly(c,(y<47?night:dusk)+'82',j-w,y+h,j-w*.4,y+h*.5,j,y,j+w*.5,y+1,j+w,y-h*.2,j+w*.29,y+h*.52);
      line(c,flame+'af',1,j-w*.51,y+h*.7,j-w*.38,y+h*.63,j,y+1);
    }
  }
  for(let i=0;i<418;i++)box(c,i%5?bone+'6a':light,rng()*SKY,rng()*77,1,1);
  halo(c,light,sun,48,65);
  oval(c,light,sun,47,26);oval(c,bone,sun,47,24);oval(c,night,sun-1,45,22);
  line(c,bone,1,sun-89,64,sun-22,58,sun+41,50,sun+72,49);
  for(let layer=0;layer<3;layer++){
    const col=[dusk+'9e',dusk,night][layer];
    const base=90+layer*16;
    for(let i=0;i<SKY;i+=10){
      const peak=base-rng()*23;
      poly(c,col,i-36,V,i,peak,i+6,peak+8,i+9,peak+5,i+47,V);
      if(i%40===0){
        box(c,col,i+7,peak-14,6,26);box(c,col,i+8,peak-20,2,10);
        box(c,flame,i+10,peak-11,1,3);
      }
    }
  }
  // Broken viaducts and the slanted obsidian needles above the ash.
  for(let i=0;i<7;i++){
    c.save();c.translate(Math.floor(SKY/2)-116+(i-3)*245,84+Math.floor(rng()*19));
    for(let j=-2;j<=1;j++){
      if(j===0&&i%2===1)continue;
      const x=j*39,y=11-(j+2)*3;
      poly(c,night,x,y,x+39,y-3,x+38,y+40,x+31,y+39,x+30,y+12,x+22,y+6,x+12,y+7,x+6,y+14,x+5,y+41,x,y+41);
      box(c,dusk,x+1,y,2,32);
    }
    c.rotate(i%2?.2:-.28);
    poly(c,night,-15,53,-14,-36,-10,-43,-6,-37,-2,-68,2,-75,5,-39,12,-53,19,50);
    poly(c,dusk,-13,-34,-10,-42,-7,-36,-6,8);
    poly(c,night,-21,-24,-14,-23,17,-23,22,-28,17,-15,-16,-15);
    for(let y=-31;y<16;y+=7)box(c,flame,2,y,2,4);
    c.restore();
  }
  return c.getImageData(0,0,SKY,V).data;
}

// Stones are painted at a fixed texel density with chips along the top,
// a dark mortar gap, mineral flecks and narrow edging on the buttresses.
function stones(c,rng,n){
  box(c,'#15102a',0,0,64,n);
  for(let y=0;y<n;y+=16){
    for(let x=y%32?-16:0;x<64;x+=32){
      const tint=['#373044','#39344f','#433550','#37384b','#2f283e'][Math.floor(rng()*5)];
      box(c,tint,x+1,y+1,31,14);
      box(c,'#64556b',x+3,y+1,28,1);box(c,'#524c60',x+1,y+2,1,10);
      box(c,'#211e35',x+2,y+14,29,1);
      for(let j=0;j<15;j++){
        const a=Math.floor(rng()*29)+x,b=Math.floor(rng()*11)+y;
        box(c,j%4?'#17163039':'#bda6cd25',a+1,b+1,2,1);
      }
      if(rng()<.45)line(c,'#221d35',1,x+17,y+1,x+21,y+6,x+19,y+6,x+22,y+10);
    }
  }
}
function glyph(c,col,x,y,u){
  diamond(c,col,x,y,11*u,19*u);diamond(c,black,x,y,8*u,13*u);
  diamond(c,col,x,y,3*u,8*u);
  for(const i of [-1,1])line(c,col,u*2,x+15*i*u,y-13*u,x+15*i*u,y+1*u,x+7*i*u,y+16*u);
}
function wall(c,rng,type){
  stones(c,rng,192);
  if(type==='shaft'||type==='rune'||type==='torch'){
    box(c,'#17142a',7,5,50,184);
    for(const x of [0,51]){
      box(c,'#574664',x,0,13,192);box(c,'#795c72',x+1,0,3,192);box(c,'#282339',x+9,0,3,192);
      for(const y of [24,158]){
        box(c,'#211831',x-3,y-2,18,15);box(c,'#826063',x-2,y,17,9);
        box(c,'#ee9861',x-2,y+1,16,1);box(c,'#44203c',x-2,y+7,16,3);
      }
    }
    for(const x of [19,29,39]){
      box(c,'#34344d',x,15,6,147);box(c,'#454863',x,18,2,129);
    }
    poly(c,black,12,71,12,52,32,19,52,52,52,71,32,37);
    line(c,'#a56a50',2,13,55,32,25,51,55);
    if(type==='rune'){
      poly(c,'#701534',15,59,49,59,49,137,42,130,32,161,22,128,15,142);
      glyph(c,'#ffb33f',32,92,.94);
    }else if(type==='torch'){
      halo(c,'#ff670c',32,115,68);
      poly(c,black,17,117,47,117,37,130,31,153);
      box(c,'#ed9657',16,115,31,3);
      poly(c,'#ff4509',20,113,16,88,24,96,33,64,37,92,47,83,43,114);
      poly(c,'#ffae20',21,114,32,80,35,100,43,95,39,114);
      poly(c,bone,25,114,32,96,39,114);
    }else{
      box(c,'#1b132c',17,69,30,69);
      glyph(c,'#34ecdc',32,103,.8);halo(c,'#19acb6',32,103,36);
    }
  }
  for(const y of [0,13,174,185]){
    box(c,black,0,y,64,9);box(c,'#63465a',0,y+1,64,5);
    box(c,y<30?'#da7855':'#996669',0,y,64,1);
  }
  if(type==='R'){
    const points=[7,8,18,43,11,61,42,83,24,112,45,131,24,165,33,192];
    line(c,black,10,...points);line(c,'#c153ff',5,...points);line(c,bone,1,...points);
    line(c,'#ffbaff',2,0,107,14,115,28,110,44,108,57,96,63,102);
    halo(c,'#da49ff',32,107,51);glyph(c,bone,32,114,.61);
  }
}
function magma(c,rng){
  box(c,'#ff7c12',0,0,64,64);
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
    const x=i*13,y=j*13,h=3+rng()*6;
    poly(c,j%2?'#ff4116':'#ff6111',x,y,x+8,y+1,x+14,y+h,x+9,y+13,x-1,y+11);
    if(rng()<.6)poly(c,'#982038',x+2,y+1,x+6,y+3,x+13,y+h,x+6,y+10,x-2,y+7);
    line(c,'#ffce36',2,x-2,y,x+7,y+1,x+14,y+h);
  }
}
function texture(height,paint){
  const c=sheet(64,height,false);paint(c);
  return c.getImageData(0,0,64,height).data;
}
let atlas;
function prepare(s){
  if(atlas?.stage===s.stage)return atlas;
  const rng=seededRandom(3172+s.stage*391);
  const walls={};
  for(const key of ['stone','shaft','rune','torch','R'])walls[key]=texture(192,c=>wall(c,rng,key));
  const deck=texture(64,c=>stones(c,rng,64)),lava=texture(64,c=>magma(c,rng));
  const c=sheet(W,H,false);
  const bearings=Float32Array.from({length:W},(_,i)=>Math.atan((i+.5-U)/F)*SKY/(Math.PI*2));
  atlas={stage:s.stage,c,frame:c.createImageData(W,H),depth:new Float32Array(W),
    walls,deck,lava,bearings,sky:horizon(days[s.stage],rng),heat:new Float32Array((s.width+1)*(s.depth+1))};
  heatMap(s,atlas);
  return atlas;
}

// Heat at the corners of the basalt pavers. Lava is authored per stage;
// the only dynamic walls reveal dry rock.
function heatMap(s,a){
  const w=s.width+1;
  for(let z=0;z<s.depth;z++)for(let x=0;x<s.width;x++){
    if(s.grid[z][x]!=='~')continue;
    for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++){
      const k=(z+j)*w+x+i;
      const v=1.62-Math.hypot(i-.5,j-.5)*.88;
      if(v>a.heat[k])a.heat[k]=v;
    }
  }
}
const fronts=['stone','torch','rune','stone','shaft','stone','torch','shaft'];
function fortress(s,a,t){
  const {x,z,yaw}=s,dx=Math.sin(yaw),dz=Math.cos(yaw);
  const {frame,depth,bearings,sky,heat}=a,p=frame.data;
  const shift=SKY*(.5+yaw/(Math.PI*2)),flare=1+Math.sin(t*10)*.06;
  const fog=days[s.stage][1];
  const fr=parseInt(fog.slice(1,3),16),fg=parseInt(fog.slice(3,5),16),fb=parseInt(fog.slice(5),16);
  for(let i=0;i<W;i++){
    const u=(i+.5-U)/F,rx=dx+dz*u,rz=dz-dx*u;
    const hit=ray(s,rx,rz),d=hit.t,side=hit.axis==='x';
    depth[i]=d;
    const code=(hit.x*3+hit.z*5+3*s.stage)&7;
    const type=hit.wall==='R'?'R':fronts[code],wall=a.walls[type];
    const frac=side?-(z+rz*d)*Math.sign(rx):(x+rx*d)*Math.sign(rz);
    const column=Math.floor(frac*64)&63;
    const height=type==='shaft'?3.72:type==='rune'?3.14:2.54;
    const top=V-F*(height-EYE)/d,base=V+F*EYE/d;
    const start=Math.max(0,Math.ceil(top-.5)),end=Math.min(H,Math.ceil(base-.5));
    const light=(side?.8:1.1)/(1+.025*d),mist=Math.min(.76,d*.029);
    const skyX=((Math.floor(shift+bearings[i])%SKY)+SKY)%SKY;
    for(let j=0;j<start;j++){
      const k=(j*W+i)*4,v=(j*SKY+skyX)*4;
      p[k]=sky[v];p[k+1]=sky[v+1];p[k+2]=sky[v+2];p[k+3]=255;
    }
    const scale=192*d/(F*height);
    for(let j=start;j<end;j++){
      const v=(column+Math.min(191,Math.floor((j+.5-top)*scale))*64)*4,k=(j*W+i)*4;
      const ambient=light*(.77+.39*(base-j)/(base-top));
      const brightness=wall[v]>190||wall[v+1]>185?(type==='torch'?flare:1):ambient;
      p[k]=wall[v]*brightness+mist*fr;p[k+1]=wall[v+1]*brightness+mist*fg;
      p[k+2]=wall[v+2]*brightness+mist*fb;p[k+3]=255;
    }
  }
  const w=s.width+1,wave=Math.floor(t*12);
  for(let j=V;j<H;j++){
    const d=F*EYE/(j+.5-V),step=d/F,off=(.5-U)*step;
    let xx=x+dx*d+dz*off,zz=z+dz*d-dx*off;
    const far=Math.min(.6,d*.034);
    for(let i=0;i<W;i++,xx+=dz*step,zz-=dx*step){
      const gap=depth[i]-d;
      if(gap<0)continue;
      const k=(j*W+i)*4,ix=xx|0,iz=zz|0,molten=s.grid[iz][ix]==='~';
      const src=molten?a.lava:a.deck;
      const v=(((xx*64+(molten?wave:0))&63)+((zz*64)&63)*64)*4;
      const q=iz*w+ix,b=xx-ix,h=zz-iz;
      const glow=molten?0:(heat[q]*(1-b)+heat[q+1]*b)*(1-h)+(heat[q+w]*(1-b)+heat[q+w+1]*b)*h;
      const light=molten?flare:(.61+Math.min(1,gap)*.46)*(1-far);
      p[k]=src[v]*light+far*fr+glow*117;p[k+1]=src[v+1]*light+far*fg+glow*28;
      p[k+2]=src[v+2]*light+far*fb;p[k+3]=255;
    }
  }
  a.c.putImageData(frame,0,0);
}

// Creature parts use a small local coordinate system. Large poses are
// scaled here, before the final nearest-neighbour pass.
function horn(c,i,boss){
  const green=boss?'#578394':'#755870';
  poly(c,black,18,-15,37,-26,43,-44,49,-23,44,-6,29,4);
  poly(c,green,20,-13,38,-23,43,-40,46,-22,41,-7,28,0);
  poly(c,bone,27,-14,39,-23,43,-39,42,-19,32,-9);
  poly(c,'#251c35',39,-12,46,-17,42,-8,36,-5);
  if(i>0)line(c,gold,2,37,-22,47,-19);
}
function mask(c,e,t){
  const boss=e.kind==='titan',phase=boss?3-Math.ceil(e.hp/14):0;
  const cold=e.frost,fire=cold?magic[0]:phase===2?'#ff275a':boss?'#fc7e19':'#ff581b';
  const plate=cold?'#79d4ff':boss?'#68738a':'#a14c56',y=Math.sin(t*3+e.id)*1.1;
  c.translate(0,y);
  halo(c,fire,0,0,56);
  if(boss){
    for(let i=-2;i<=2;i++){
      const x=i*14,k=46-i*i*1.2+2*Math.cos(i+4*t);
      poly(c,black,x-11,-19,x,-k-8,x+9,-19);
      poly(c,gold,x-7,-20,x,-k,x+5,-20);diamond(c,fire,x,-k,2,4);
    }
  }
  poly(c,black,-20,-26,0,-32,20,-26,32,-5,21,23,0,39,-21,23,-32,-5);
  mirror(c,i=>{
    horn(c,i,boss);
    poly(c,plate,0,-28,21,-22,26,-5,19,18,0,35);
    poly(c,'#3d243c',0,1,24,-5,17,18,0,29);
    poly(c,'#662340',0,17,26,2,24,23,8,35);
    poly(c,black,4,0,15,-11,29,-10,19,10,7,11);
    poly(c,gold,2,-4,10,-19,24,-21,15,-15,7,-3);
    poly(c,fire,7,3,15,-6,24,-7,17,5,7,7);
    poly(c,bone,11,2,20,-5,16,2,10,4);
    poly(c,black,2,13,13,11,18,21,10,33,0,37);
    poly(c,bone,6,18,14,12,12,20,9,26);
    poly(c,plate,15,11,28,-1,24,19,18,22);
    poly(c,gold,24,6,34,0,32,16,21,29,25,16);
    if(boss){
      const lift=7*Math.sin(4*t+i);
      c.translate(38,lift+19);
      poly(c,black,-13,-10,11,-11,16,3,1,23,-15,6);
      poly(c,plate,-9,-7,10,-9,12,3,-3,12,-10,5);
      for(let k=-1;k<=1;k++)diamond(c,k?gold:fire,k*8,8,3,8);
    }
  });
  diamond(c,black,0,-14,9,16);diamond(c,gold,0,-14,6,12);diamond(c,fire,0,-14,3,6);
  if(!boss||!phase)diamond(c,bone,0,-14,1,4);
  else line(c,red,2,-5,-20,4,-17,-3,-9,4,-5);
  poly(c,fire,-6,17,0,16,6,17,0,31);diamond(c,gold,0,20,3,5);
  if(e.cool<14&&!cold)halo(c,gold,0,18,14);
}
function wisp(c,e,t){
  const flap=Math.sin(t*10+e.id)*.38,fire=e.frost?magic[0]:'#ff4841';
  c.translate(0,Math.floor(Math.cos(5*t)*4));
  mirror(c,()=>{
    c.save();c.rotate(flap);
    poly(c,black,12,-6,23,-25,31,-16,51,-34,46,-6,32,13,31,2,16,18);
    poly(c,'#9d48b2',14,3,24,-18,28,-11,46,-25,35,-4,31,-5);
    line(c,'#fc9fee',2,28,-7,45,-24);
    c.restore();
    poly(c,black,0,-25,23,-10,18,12,0,28);
    poly(c,'#702168',0,-21,20,-9,16,11,0,23);
  });
  oval(c,black,0,-1,18);oval(c,bone,0,-1,15,12);
  oval(c,fire,0,-1,e.cool<12?11:8,11);diamond(c,black,0,-1,4,10);
  box(c,bone,3,-7,4,4);
  for(let j=0;j<4;j++)diamond(c,fire,j*7-11,23+Math.sin(t*3+j)*8,2,3);
}
function hound(c,e,t){
  const run=Math.sin(11*t+e.id),blue=e.frost?magic[0]:'#6875aa';
  c.translate(0,Math.floor(2*Math.abs(run)));
  poly(c,black,-22,13,-25,-14,0,-28,25,-14,22,13,0,31);
  mirror(c,i=>{
    const p=i*run;
    poly(c,black,5,-13,32,-38,27,1,12,12);
    poly(c,blue,12,-14,29,-31,23,-2);
    poly(c,'#bc347c',16,-12,26,-26,22,-6);
    poly(c,black,3,-6,34,-4,27,9,36,16,6,20);
    poly(c,blue,0,-16,14,-12,28,-2,16,-1,31,9,19,7,25,15,5,8);
    poly(c,'#381e4c',0,-8,21,-3,14,8,0,15);
    line(c,'#ff422e',4,6,3,17,-1);
    box(c,gold,10,-1,4,4);
    poly(c,bone,7,15,15,12,10,23);
    c.translate(23,p*5);
    poly(c,black,-9,11,6,6,15,27,-6,28);
    poly(c,blue,3,11,10,22,4,20);
    for(let k=0;k<3;k++)diamond(c,bone,-2+k*5,26,2,3);
  });
  diamond(c,'#272347',0,10,12,7);diamond(c,black,0,9,7,4);
  poly(c,'#e21a36',-6,16,6,16,0,24);
}

const colours={heart:red,well:'#489aff',key:gold,relic:'#e389ff',exit:mint};
function prize(c,kind,t){
  const col=colours[kind];
  halo(c,col,0,0,39);
  c.translate(0,Math.round(4*Math.sin(t*4)));
  if(kind==='exit'){
    for(let i=3;i>=0;i--){
      c.save();c.rotate(i*.05*Math.sin(t*2));
      diamond(c,i%2?col:black,0,0,16+i*4,28+i*5);c.restore();
    }
    poly(c,col,-10,-5,1,-5,1,-12,12,0,1,12,1,5,-10,5);
  }else if(kind==='heart'){
    poly(c,black,-21,-6,-13,-17,0,-12,13,-17,21,-6,0,20);
    poly(c,red,-16,-5,-12,-13,0,-7,12,-13,16,-5,0,14);
    box(c,bone,-8,-3,16,5);box(c,bone,-2,-9,5,16);
  }else if(kind==='well'){
    poly(c,black,-10,-18,10,-18,10,-6,17,3,12,18,-12,18,-17,3,-10,-6);
    poly(c,col,-13,2,12,-1,9,14,-9,14);
    box(c,magic[0],-8,-15,16,5);box(c,bone,-9,4,3,6);
  }else if(kind==='key'){
    c.rotate(.54);
    box(c,black,-7,-3,14,32);box(c,black,2,10,10,19);
    diamond(c,black,0,-10,17);diamond(c,gold,0,-10,13);
    diamond(c,black,0,-11,6);
    box(c,col,-4,0,8,26);box(c,col,0,12,9,5);box(c,col,0,21,10,5);
    line(c,bone,2,-9,-11,0,-21,6,-16);
  }else{
    diamond(c,black,0,0,17,25);glyph(c,col,0,0,1);
    line(c,bone,2,-6,-9,0,-18,3,-12);
  }
}
function clip(c,a,p,r){
  const end=Math.min(W,Math.ceil(p.x+r));
  let any=false,i=Math.max(0,Math.floor(p.x-r));
  c.beginPath();
  while(i<end){
    if(a.depth[i]<p.d){i++;continue;}
    const from=i++;
    while(i<end&&a.depth[i]>=p.d)i++;
    c.rect(from,0,i-from,H);any=true;
  }
  if(any)c.clip();
  return any;
}
function burst(c,b,t){
  const m=1-b.life/9,col=b.kind==='shatter'?gold:b.kind==='break'?magic[2]:magic[0];
  halo(c,col,0,0,53*(1-m));
  for(let i=0;i<18;i++){
    const u=i*2.4+t*.3,r=m*(21+(i%4)*12);
    diamond(c,i%2?col:bone,r*Math.cos(u),r*Math.sin(u)+m*9,3-2*m,6-4*m);
  }
}
function swarm(s,a,t){
  const c=a.c,planes=[];
  function add(kind,o){
    const p=project(s,o);if(!p)return;
    const x=U+p.offset/2,k=p.k/2;
    if(x< -k*1.9||x>W+k*1.9)return;
    planes.push({kind,o,x,k,d:p.d});
  }
  add('exit',s.exit);
  for(const b of s.bolts)add('orb',b);
  for(const b of s.bursts)add('burst',b);
  for(const e of s.enemies)add('enemy',e);
  for(const i of s.items)add(i.kind,i);
  planes.sort((a,b)=>b.d-a.d);
  for(const p of planes){
    const {kind,o,x,k}=p;
    const boss=o.kind==='titan',fixed=boss||o.kind==='idol',enemy=kind==='enemy';
    const q=enemy?Math.min(2.72,k/(boss?33:fixed?43:66)):Math.min(2.3,k/(kind==='exit'?40:74));
    c.save();
    if(!clip(c,a,p,Math.max(12,q*74))){c.restore();continue;}
    if(kind==='orb'){
      const r=clamp(.117*k,2,29);
      halo(c,red,x,V,r*2.83);
      oval(c,black,x,V,r+1);oval(c,red,x,V,r);diamond(c,gold,x,V,r*.77);oval(c,bone,x,V,r*.3);
    }else{
      const rise=kind==='burst'?0:enemy?(o.kind==='hound'?23:fixed?-2:-7):kind==='exit'?0:34;
      const y=V+rise*q;
      if(kind!=='burst')oval(c,'#110719ba',x,V+EYE*k,q*(fixed?38:21),q*4);
      c.translate(Math.round(x),Math.round(y));c.scale(q,q);
      if(kind==='burst')burst(c,o,t);
      else if(enemy){
        const time=o.frost?0:t;
        if(fixed)mask(c,o,time);
        else if(o.kind==='wisp')wisp(c,o,time);
        else hound(c,o,time);
        if(o.frost)for(let j=-2;j<=2;j++)diamond(c,magic[0],j*13,23,5,14-Math.abs(j)*2);
        if(o.flash)halo(c,bone,0,0,47);
      }else prize(c,kind,t);
    }
    c.restore();
  }
}

// Faceted obsidian gloves with articulated fingers, lit from the palms.
function glove(c,col,t,reach){
  const flex=Math.floor(Math.sin(t*3)*1.7+reach*7);
  poly(c,black,-1,21,18,14,49,67,30,99,-37,97,-35,43);
  poly(c,'#372747',-16,27,10,20,39,76,3,89,-26,71,-27,41);
  for(let i=0;i<4;i++){
    const x=-21+i*9,y=-13-i*6+(i>2?10:0);
    const a=x+i*2+flex,b=y-16+Math.abs(i-2)*4;
    poly(c,black,x-6,16,x-7,y+5,a-4,b,a+7,b-4,x+8,y+2,x+8,15);
    poly(c,'#483351',x-4,5,x-4,y+3,a-2,b+2,a+4,b,x+4,y+1,x+3,9);
    poly(c,col,a-3,b+5,a+7,b-4,x+4,y-1,a+1,b+3);
    line(c,'#a56364',1,x-3,y+5,x+4,y+1);
  }
  poly(c,black,-28,4,-9,-6,12,-5,17,5,27,-12,39,-14,30,10,15,30,-6,38,-29,22);
  poly(c,'#4b3b59',-26,4,-12,-2,7,-3,17,12,29,-8,34,-10,27,9,13,25,-8,32,-21,23);
  poly(c,'#1c1934',-22,0,1,4,14,20,26,9,14,25,-7,31,-17,15);
  poly(c,col,6,-3,17,9,27,-12,39,-14,28,-7,16,16);
  line(c,col,1,-8,29,-4,16,8,10,3,4);
  poly(c,black,-39,26,-14,35,18,24,29,44,6,65,-35,61);
  poly(c,'#905060',-33,32,-17,39,15,29,23,43,6,59,-31,54);
  poly(c,gold,-34,30,-15,36,16,25,17,31,-14,42);
  poly(c,'#211d39',-33,42,-6,48,17,38,21,43,5,57,-29,53);
  diamond(c,black,-7,46,12,13);diamond(c,col,-7,46,7,9);
  diamond(c,bone,-8,45,2,5);halo(c,col,3,-6,31);
}
function sigil(c,spell,t){
  const col=magic[spell];
  halo(c,col,0,0,38);
  if(spell===0){
    diamond(c,col,0,0,11,20);poly(c,'#18699e',0,-19,9,1,0,18);
    poly(c,bone,0,-18,-8,1,-1,6);
  }else if(spell===1){
    poly(c,'#ff2b0a',0,15,-17,-2,-13,-18,-7,-9,1,-27,8,-6,18,-14,14,4);
    poly(c,gold,0,12,-10,-5,-4,-4,3,-16,7,-1,12,-6);
    diamond(c,bone,1,0,3,9);
  }else for(let j=0;j<6;j++){
    c.rotate(Math.PI/3);
    line(c,col,3,0,0,0,20);line(c,bone,2,-5,14,0,9,5,14);
  }
  for(let j=0;j<9;j++){
    const r=t*3+j*.698;
    diamond(c,bone,21*Math.cos(r),18*Math.sin(r),1,2);
  }
}
function hands(c,s,t){
  const shot=s.shot,spell=shot?.spell??preview(s),col=magic[spell];
  const reach=shot?shot.life/4:0;
  const bob=Math.round(2*Math.cos(t*3)),x=81+reach*22,y=222+bob-20*reach;
  if(shot){
    const hit=project(s,shot),target=hit?U+hit.offset/2:U;
    const ink=magic[shot.spell];
    const total=shot.spell===1?5:1;
    for(let i=0;i<total;i++){
      const dx=total===1?target:U+(i-2)*80;
      const from=i%2?x:W-x;
      poly(c,ink+'54',from-20,y-25,dx-7,V-6,dx+5,V+5,from+18,y-23);
      line(c,ink,3,from,y-24,dx,V);line(c,bone,1,from,y-25,dx,V-1);
    }
    halo(c,ink,target,V,shot.hit?38:14);
  }
  for(const side of [-1,1]){
    c.save();c.translate(side>0?x:W-x,y+(side>0?8:-4));c.scale(side,1);
    c.rotate(.27);glove(c,col,t,reach);
    c.translate(12,-36+bob);
    if(side<0)sigil(c,spell,t);
    else for(let i=0;i<9;i++){
      const a=t*2+i*.7;
      diamond(c,i%2?col:bone,16*Math.cos(a),7*Math.sin(a),2,4);
    }
    c.restore();
  }
}
function ash(c,s,t){
  for(let j=0;j<57;j++){
    const x=((j*137+t*7-s.yaw*F)%W+W)%W,y=H-(j*83+t*(4+j%9))%H;
    box(c,j%3?'#ff9548bc':'#ffd68ac5',Math.floor(x),Math.floor(y),1,j%2?1:2);
  }
  if(s.dash)for(let j=0;j<29;j++){
    const a=j*2.4,d=Math.cos(a),e=Math.sin(a)*.55;
    line(c,magic[0]+'90',2,U+224*d,V+224*e,U+286*d,V+286*e);
  }
  const vignette=c.createRadialGradient(U,V,64,U,V,277);
  vignette.addColorStop(0,black+'00');
  vignette.addColorStop(1,s.hurt?'#ff2017ad':s.flash?gold+'64':s.dash?magic[0]+'55':'#10081ca1');
  box(c,vignette,0,0,W,H);
}

function text(c,words,x,y,size,col=bone,align='center',max=480){
  c.font='bold '+size+'px monospace';c.fillStyle=col;c.textAlign=align;c.fillText(words,x,y,max);
}
function frame(c,x,y,w,h,accent='#be7761'){
  box(c,black+'e9',x,y,w,h);box(c,accent,x,y,w,3);box(c,'#6c4652',x,y+h-2,w,2);
  for(const i of [x,x+w-6])box(c,accent,i,y,6,8);
}
const keeper=e=>e.kind==='idol'||e.kind==='titan';
// Only draw connected floor on the map. The simulation replaces the
// grid when breaking a wall, so sealed vaults appear on the next draw.
function connected(s){
  if(atlas.grid===s.grid)return atlas.floor;
  const first=Math.floor(s.z)*s.width+Math.floor(s.x);
  const floor=new Uint8Array(s.width*s.depth),queue=[first];
  floor[first]=1;
  for(let i=0;i<queue.length;i++){
    const k=queue[i];
    for(const p of [k-1,k+1,k-s.width,k+s.width]){
      const tile=s.grid[Math.floor(p/s.width)]?.[p%s.width];
      if(!floor[p]&&(tile==='.'||tile==='~')){
        floor[p]=1;queue.push(p);
      }
    }
  }
  atlas.grid=s.grid;atlas.floor=floor;
  return floor;
}
function chart(c,s,large){
  const floor=connected(s);
  const size=large?Math.min(713/s.width,413/s.depth):9;
  const w=large?s.width*size:157,h=large?s.depth*size:157;
  const l=large?390-w/2:779,b=large?270+h/2:179;
  if(large){
    box(c,'#130d21ee',0,0,960,540);frame(c,10,10,940,520);
    text(c,MISSIONS[s.stage].name.toUpperCase(),390,44,23,gold);
    text(c,'HOLD MAP   /   TIME RUNS',390,514,18);
    text(c,'N ↑',782,65,21,bone,'left');
    for(const [i,[col,tag]] of [
      [gold,'Keeper'],[red,'Spirit'],[gold,'Key'],[mint,'Rift'],
      ['#ff7419','Lava'],[colours.well,'Well'],[red,'Heart'],
    ].entries()){
      const y=107+i*45;
      if(i<2)diamond(c,col,791,y,i?5:9);
      else if(i===6){box(c,col,784,y-2,14,5);box(c,col,789,y-7,5,14);}
      else box(c,col,785,y-6,12,12);
      text(c,tag,815,y+7,20,bone,'left');
    }
    text(c,'RELICS '+s.secrets+'/2',773,452,19,magic[2],'left');
    text(c,'KEYS   '+s.keys+'/'+s.quota,773,479,19,gold,'left');
  }else frame(c,l-4,b-h-4,w+8,h+8,gold);
  c.save();c.beginPath();c.rect(l,b-h,w,h);c.clip();
  box(c,black,l,b-h,w,h);
  const left=large?l:l+w/2-s.x*size,base=large?b:b-h/2+s.z*size;
  const range=large?s.width+s.depth:10,ix=Math.floor(s.x),iz=Math.floor(s.z);
  for(let z=Math.max(iz-range,0);z<=Math.min(iz+range,s.depth-1);z++){
    for(let x=Math.max(ix-range,0);x<=Math.min(ix+range,s.width-1);x++){
      const tile=s.grid[z][x];
      if(!floor[z*s.width+x])continue;
      box(c,tile==='~'?'#ff7419':'#544961',left+x*size,base-(z+1)*size,size+.3,size+.3);
    }
  }
  const point=o=>[left+o.x*size,base-o.z*size];
  const r=clamp(size*.56,4,7);
  for(const e of s.enemies)diamond(c,keeper(e)?gold:red,...point(e),keeper(e)?r:r*.69);
  for(const o of [...s.items,{...s.exit,kind:'exit'}]){
    if(o.kind==='relic')continue;
    const [x,y]=point(o);
    if(o.kind==='heart'){
      box(c,red,x-r,y-1.5,2*r,3);box(c,red,x-1.5,y-r,3,2*r);
    }else{
      const k=o.kind==='well'?r*.68:r;
      box(c,colours[o.kind],x-k,y-k,k*2,k*2);
    }
  }
  c.translate(...point(s));c.rotate(s.yaw);
  poly(c,black,0,-14,11,10,0,7,-11,10);
  poly(c,bone,0,-11,8,8,0,4,-8,8);
  c.restore();
}
function hud(c,s){
  const {target,wall}=sight(s),spell=preview(s),col=magic[spell];
  frame(c,18,18,244,67,gold);
  text(c,MISSIONS[s.stage].name.toUpperCase(),31,48,22,bone,'left',218);
  text(c,'KEYS '+s.keys+'/'+s.quota,31,73,18,gold,'left');
  const sec=Math.ceil((s.limit-s.tick)/HZ);
  text(c,sec+'s',247,73,19,sec<=15?red:bone,'right');
  if(target){
    const boss=target.kind==='titan',tint=target.frost?magic[0]:red;
    frame(c,363,17,234,55,tint);
    text(c,target.kind.toUpperCase()+(boss?' '+(4-Math.ceil(target.hp/14))+'/3':''),375,44,19,bone,'left');
    text(c,target.hp+'/'+target.max,583,44,18,bone,'right');
    box(c,'#42213a',375,53,210,9);box(c,tint,375,53,210*target.hp/target.max,9);
    const x=480+project(s,target).offset;
    if(Math.abs(x-480)>32)diamond(c,gold,x,252,5,8);
  }else if(wall?.wall==='R'||s.keys===s.quota){
    frame(c,375,17,210,42,mint);
    text(c,wall?.wall==='R'?'CAST TO BREAK':'ENTER THE RIFT',480,45,19,mint);
  }
  const v=2*V;
  for(const i of [-1,1]){
    const x=480+i*19;
    box(c,black,x-6,v-4,14,8);box(c,target?gold:col,x-4,v-2,10,4);
    box(c,black,477,v+i*17-6,7,13);box(c,target?gold:col,479,v+i*17-4,3,9);
  }
  box(c,black,475,v-5,10,10);box(c,bone,478,v-2,4,4);
  if(s.combo>1){
    frame(c,18,96,144,39,red);text(c,'CHAIN ×'+s.combo,90,122,18);
    box(c,gold,18,132,s.chain*2.4,3);
  }
  frame(c,246,460,468,65,col);
  text(c,schools[spell],480,491,24,col);
  text(c,s.dash?'PHASE':s.cool?'DASH '+(Math.ceil(s.cool*10/HZ)/10).toFixed(1):'DASH READY',480,514,15,s.cool&&!s.dash?bone:mint);
  for(const [x,name,value,colour] of [[260,'HP',s.hp,red],[561,'MP',s.mana,'#58aaff']]){
    text(c,name,x,490,21,colour,'left');text(c,String(value),x+138,490,23,bone,'right');
    for(let i=0;i<10;i++)box(c,10*i<value?colour:'#403047',x+i*14,500,12,12);
  }
  if(spell!==s.spell){
    frame(c,389,415,182,33,gold);text(c,'LOW MANA',480,439,18,gold);
  }
  chart(c,s,false);
  if(s.map)chart(c,s,true);
}
export function draw(c,s,time=0,reduced=false){
  const a=prepare(s),t=reduced?0:time;
  fortress(s,a,t);swarm(s,a,t);ash(a.c,s,t);
  const active=s.phase!=='briefing';
  if(active)hands(a.c,s,t);
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(a.c.canvas,0,0,W*2,H*2);
  if(active)hud(c,s);
  c.restore();
}
