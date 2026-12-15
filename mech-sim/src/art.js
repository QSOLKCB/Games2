// SPDX-License-Identifier: Apache-2.0
// Titan Relay • Tidelock Array field optics. World +x east, +z south, y up.
import {clamp,seededRandom} from '../vendor/vanillajs/modules/math/index.js';
import {CELL,KITS} from './missions.js';

const TAU=2*Math.PI, F=492, WIDTH=Math.round(F*TAU), NEAR=.8;
const lime='#c6ff73', amber='#ffc05c', red='#ff5160', ice='#83fff4', paper='#ecf6df', steel='#17232c';
const skies=[ // zenith, sky, haze, sun, shadow, seawall, concrete, salt
  ['#265b88','#5cb9ce','#ffe0a4','#fff8bb','#243850','#547582','#d4c6a9','#bdb8a6'],
  ['#263353','#497e9b','#a8c6bf','#ffedad','#303855','#586782','#9eb2b1','#91a7ac'],
  ['#96404b','#ed764f','#ffd779','#ffffa4','#412936','#824543','#e4a572','#c08865'],
  ['#482f62','#ad6079','#ffbc6e','#fff5a2','#302740','#64435d','#cea07b','#ab887a'],
  ['#123946','#21838c','#fdd195','#ffc767','#192f3c','#466579','#c7b290','#a8a196'],
  ['#526b85','#adb5bb','#f0dfc9','#fff2bf','#445268','#76859a','#bcc7cd','#9baaae'],
  ['#582242','#c64e50','#ffbb59','#fffca3','#382439','#714354','#d6885d','#b6816c'],
  ['#181a4e','#56508b','#ff9c77','#ffecae','#241f44','#4d496d','#af8691','#82778f'],
  ['#123349','#247094','#9df5cb','#d6ffd9','#1b2742','#33597b','#87aeb2','#749a9f'],
  ['#2a2550','#824275','#ffb774','#fff3c0','#291e3c','#61466a','#c38675','#a27176'],
];
function rect(c,ink,x,y,w,h){c.fillStyle=ink;c.fillRect(x,y,w,h);}
function disc(c,ink,x,y,r){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function path(c,pts){
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
}
function shape(c,ink,...pts){path(c,pts);c.closePath();c.fillStyle=ink;c.fill();}
function line(c,ink,w,...pts){path(c,pts);c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
function gradient(c,y,b,...colors){
  const g=c.createLinearGradient(0,y,0,b);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function label(c,text,x,y,ink=lime,size=18,align='center'){
  c.fillStyle=ink;c.font='bold '+size+'px monospace';c.textAlign=align;c.fillText(text,x,y);
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.3,color+'85');g.addColorStop(1,color+'00');
  rect(c,g,x-r,y-r,r*2,r*2);
}
function layer(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;}

// One cylindrical background per district. The silhouettes are continuous
// across north and use the same angular scale as the centre of the glass.
function harbour(stage){
  const canvas=layer(WIDTH,320), c=canvas.getContext('2d'), rand=seededRandom(7137+stage);
  const [top,sky,haze,sun,dark,mid]=skies[stage];
  rect(c,gradient(c,0,310,top,top,sky,haze),0,0,WIDTH,320);
  const sx=WIDTH/2+(stage%2?-1:1)*(135+rand()*95),sy=169+rand()*54;
  glow(c,sx,sy,280,sun);disc(c,sun,sx,sy,46);
  for(let j=0;j<105;j++){
    const x=rand()*WIDTH,y=rand()*245+15,w=55+rand()*265,h=(1-y/300)*rand()*90;
    for(const left of [x,x-WIDTH]){
      c.save();c.translate(left,y);
      const fill=j%3===1?top+'36':haze+'6c';
      shape(c,fill,0,0,w*.29,-h*.3,w*.4,-h*.8,w*.58,-h,w*.62,-h*.64,w*.7,-h*.58,w*.8,-h*.19,w,0);
      shape(c,sun+'5c',w*.07,0,w*.49,-h*.19,w*.56,-h*.4,w*.73,-h*.07,w*.9,0);
      rect(c,sun+'6b',w*.24,2,w*.6,2);c.restore();
    }
  }
  for(let i=0;i<50;i++){
    const x=rand()*WIDTH,y=rand()*285;
    shape(c,'#ffffff2a',x,y,x+170,y-9,x+106,y-2);
  }
  for(let i=0;i<2;i++){
    const ridge=[0,320,0,272];
    for(let x=15;x<WIDTH;x+=15)ridge.push(x,262+20*i-25*Math.sin(x*.021)-rand()*23);
    shape(c,i?mid+'a0':dark+'51',...ridge,WIDTH,272,WIDTH,320);
  }
  // Distant wave plants, cableways and gantries beyond the seawall.
  for(let x=4;x<WIDTH-24;x+=rand()*29+9){
    const y=222+rand()*79;
    rect(c,mid,x,y,rand()*24+8,320-y);
    rect(c,dark+'aa',x,y,7,320-y);rect(c,sun,x+8,y+4,5,2);
    if(rand()>.75){rect(c,mid,x+4,y-27,3,28);rect(c,red,x+4,y-27,3,3);}
  }
  for(let i=0;i<11;i++){
    const x=95+i*(WIDTH-190)/10,y=125+rand()*84;
    shape(c,mid,x-12,320,x-3,y,x+4,y,x+12,320);
    if(i%3===0){
      line(c,mid,4,x-45,y+8,x,y-31,x+74,y+8);
      rect(c,dark,x-45,y+7,136,10);rect(c,amber,x-42,y+7,124,2);
      rect(c,dark,x+71,y+14,2,52);rect(c,mid,x+66,y+66,11,8);
    }else{
      for(let b=0;b<3;b++){
        c.save();c.translate(x,y);c.rotate(i+b*TAU/3);
        shape(c,mid,0,0,15,-7,76,-5,15,2);rect(c,sun,58,-5,7,2);c.restore();
      }
      disc(c,dark,x,y,6);disc(c,amber,x,y,3);
    }
  }
  rect(c,gradient(c,148,318,haze+'00',haze+'b0'),0,148,WIDTH,172);
  return canvas;
}

let district;
function prepare(s){
  if(district?.stage!==s.stage)district={stage:s.stage,sky:harbour(s.stage)};
  return district;
}
function camera(x,z,eye,yaw,horizon){
  return {x,z,eye,yaw,horizon,cos:Math.cos(yaw),sin:Math.sin(yaw)};
}
function local(cam,x,z){
  x-=cam.x;z-=cam.z;
  return {u:x*cam.cos+z*cam.sin,d:x*cam.sin-z*cam.cos};
}
const screenX=p=>480+p.u*F/p.d;
const screenY=(cam,p,h)=>cam.horizon+(cam.eye-h)*F/p.d;
function cut(a,b){
  const f=(NEAR-a.d)/(b.d-a.d);
  return {d:NEAR,u:a.u+(b.u-a.u)*f};
}
function land(c,cam,ink,points){
  let a=points.at(-1);
  c.beginPath();
  for(const b of points){
    if((a.d<NEAR)!==(b.d<NEAR)){
      const p=cut(a,b);c.lineTo(screenX(p),screenY(cam,p,0));
    }
    if(b.d>=NEAR)c.lineTo(screenX(b),screenY(cam,b,0));
    a=b;
  }
  c.fillStyle=ink;c.fill();
}
function ground(c,cam,ink,x,z,w,d){
  land(c,cam,ink,[local(cam,x,z),local(cam,x+w,z),local(cam,x+w,z+d),local(cam,x,z+d)]);
}
function distance(a,b){return Math.hypot(b.x-a.x,b.z-a.z);}
function strip(c,cam,ink,x,z,tx,tz,w){
  let a=local(cam,x,z),b=local(cam,tx,tz);
  if(a.d<NEAR&&b.d<NEAR)return;
  if(a.d<NEAR)a=cut(a,b);
  if(b.d<NEAR)b=cut(a,b);
  const ax=screenX(a),ay=screenY(cam,a,0),bx=screenX(b),by=screenY(cam,b,0);
  const angle=Math.atan2(by-ay,bx-ax),dx=Math.sin(angle)*F*w/2,dy=Math.cos(angle)*F*w/2;
  shape(c,ink,ax+dx/a.d,ay-dy/a.d,bx+dx/b.d,by-dy/b.d,bx-dx/b.d,by+dy/b.d,ax-dx/a.d,ay+dy/a.d);
}
function sky(c,cam,s){
  const sky=prepare(s).sky, palette=skies[s.stage],y=cam.horizon;
  const left=(480-WIDTH/2-cam.yaw*WIDTH/TAU)%WIDTH;
  for(let x=left>0?left-WIDTH:left;x<960;x+=WIDTH)c.drawImage(sky,Math.round(x),Math.round(y-319));
  rect(c,palette[0],0,0,960,Math.max(0,y-318));
  rect(c,gradient(c,y,540,palette[2],palette[7],palette[5]),0,y,960,540-y);
}
function yard(c,cam,s){
  const dark=skies[s.stage][4];
  for(let i=24;i<360;i+=24){
    ground(c,cam,dark+'6c',i-.07,24,.14,312);
    ground(c,cam,dark+'6c',24,i-.07,312,.14);
    ground(c,cam,'#fff4c75c',i+.18,24,.13,312);
    ground(c,cam,'#fff4c75c',24,i+.18,312,.13);
    if(i%48)ground(c,cam,dark+'0c',i,24,24,312);
  }
  for(const p of s.terrain){
    const x=p.x-p.w/2,z=p.z-p.d/2,hot=p.kind==='slag';
    ground(c,cam,hot?'#8f302c':'#2c7f91',x,z,p.w,p.d);
    ground(c,cam,hot?'#df5726':'#46b7bb',x+1,z+1,p.w-2,p.d-2);
    for(let i=0;i<20;i++){
      const u=x+((i*61)%83)/100*p.w,v=z+((i*47)%91)/100*p.d;
      ground(c,cam,i%2?hot?'#ffc755':'#b7f5ef':dark+'4a',u,v,p.w*.15,.5);
    }
  }
  for(const b of s.blocks)if(b.kind!=='wall'){
    const x=b.x-b.w/2,z=b.z-b.d/2,d=b.h*.23;
    land(c,cam,dark+'65',[local(cam,x,z),local(cam,x+b.w,z),local(cam,x+b.w,z+b.d),
      local(cam,x+b.w-d,z+b.d+d),local(cam,x-d,z+b.d+d),local(cam,x-d,z+d)]);
    ground(c,cam,dark+'67',x-1,z-1,b.w+2,b.d+2);
    ground(c,cam,'#ffdf80',x-1,z-1,b.w+2,.18);ground(c,cam,'#ffdf80',x-1,z-1,.18,b.d+2);
    ground(c,cam,'#ffdf80',x-1,z+b.d+1,b.w+2,.18);ground(c,cam,'#ffdf80',x+b.w+1,z-1,.18,b.d+2);
  }
  let x=cam.x,z=cam.z;
  for(const [tx,tz] of s.path){
    const n=Math.ceil(Math.hypot(tx-x,tz-z)/5);
    for(let i=0;i<n;i++){
      const dx=(tx-x)/n,dz=(tz-z)/n;
      strip(c,cam,'#3c5a30',x+i*dx,z+i*dz,x+(i+.7)*dx,z+(i+.7)*dz,1.05);
      strip(c,cam,lime,x+i*dx,z+i*dz,x+(i+.7)*dx,z+(i+.7)*dz,.65);
    }
    x=tx;z=tz;
  }
}

// Split long faces at grid boundaries. A ray crosses cells in increasing
// Manhattan order, including at an acute view along a seawall. Clip both
// ends before dividing by depth, retaining the original panel coordinates.
function walls(queue,cam,b){
  const x=b.x-b.w/2,z=b.z-b.d/2;
  function edge(x1,z1,x2,z2,x,z){
    const a=local(cam,x1,z1),q=local(cam,x2,z2);
    if(Math.max(a.d,q.d)<NEAR||Math.min(a.u-a.d,q.u-q.d)>0||Math.max(a.u+a.d,q.u+q.d)<0)return;
    const lo=a.d<NEAR?(NEAR-a.d)/(q.d-a.d):0,hi=q.d<NEAR?(NEAR-a.d)/(q.d-a.d):1;
    queue.push({x,z,b,a,q,lo,hi,side:z1!==z2});
  }
  const farZ=z+b.d,farX=x+b.w;
  for(let i=x;i<farX;i+=CELL){
    if(cam.z>farZ)edge(i,farZ,i+CELL,farZ,i+12,farZ-12);
    if(cam.z<z)edge(i+CELL,z,i,z,i+12,z+12);
  }
  for(let j=z;j<farZ;j+=CELL){
    if(cam.x>farX)edge(farX,j+CELL,farX,j,farX-12,j+12);
    if(cam.x<x)edge(x,j,x,j+CELL,x+12,j+12);
  }
}
function facade(c,cam,s,{a,q,lo,hi,b,side,x,z}){
  const {h,kind}=b;
  const [, ,haze,,dark,mid,light]=skies[s.stage];
  const span=q.d-a.d,u=q.u-a.u,lit=side?mid:light,shade=side?dark:mid;
  const rim=side?'#abb8ae':'#fff2c4',signal=side?'#e26836':'#fd9140';
  const fine=a.d+q.d<275,close=a.d+q.d<145;
  const n=(x+z)/24;
  function plate(col,l,r,y,t,slant=0){
    if(l>=hi||r<=lo)return;
    const l1=Math.max(lo,l),r1=Math.min(hi,r);
    const m=F/(a.d+l1*span),k=F/(a.d+r1*span);
    const X=480+(a.u+u*l1)*m,Y=480+(a.u+u*r1)*k;
    if(Y<0||X>960)return;
    const base=cam.horizon+(cam.eye-y-slant*l1)*m,end=cam.horizon+(cam.eye-y-slant*r1)*k;
    shape(c,col,X,base,Y,end,Y,end-(t-y)*k,X,base-(t-y)*m);
  }
  plate(lit,0,1,0,h);
  if(kind==='cliff'){
    plate(shade,.59,1,0,h);plate(dark,.83,1,0,h);plate(rim,0,.055,0,h);
    for(let i=0;i<6;i++){
      plate(i%2?shade:dark+'92',0,1,i*8,1+i*8,4);
      plate(rim+'83',.1,.42,i*8+1,i*8+2.1,4);
    }
  }else if(kind==='tower'){
    plate(shade,0,.23,0,h);plate(dark,.7,.9,0,h);
    plate(side?mid:shade,.27,.69,0,h-2);
    plate(signal,.25,.66,h-10,h-5);plate(dark,0,1,h-4,h-2);
    plate(rim,0,1,h-2,h-1.5);
    if(fine){
      plate(mid,.78,.82,0,h-5);
      plate(rim,.24,.27,0,h);
      for(let i=6;i<h-10;i+=5){
        plate(dark,.29,.69,i,i+2.3);
        plate((i+n)%3?ice:amber,.31,.5,i+1,i+1.7);
        if(close)plate(rim,.1,.23,i+2.5,i+3.1);
      }
      for(let i=0;i<3;i++)plate(dark,.32+i*.1,.37+i*.1,h-9,h-6);
    }
  }else if(kind==='tank'){
    plate(shade,0,.16,0,h);plate(shade,.8,1,0,h);
    plate(signal,0,1,h-8,h-5);
    plate(rim,.23,.3,0,h);
    plate(dark,0,1,h-3,h-1);
    if(fine){
      for(let i=0;i<4;i++)plate(shade,0,1,2+i*4,2.35+i*4);
      plate(dark,.8,.87,0,h);
      plate(rim,.8,.815,0,h);
      plate(amber,.04,.16,h-2.4,h-1.7);
      if(close){
        for(let i=0;i<10;i++)plate(dark,.43,.71,4+i*.68,4.4+i*.68);
        plate(rim,.69,.71,3,12);
      }
    }
  }else{
    plate(shade,0,1,0,13);plate(signal,0,1,10,12);plate(dark,.8,1,0,15);
    if(fine){
      plate(rim,.8,.84,0,14);plate(dark,0,.8,1,2,8);
      plate(dark,0,.8,7.4,8.4,-8);plate(amber,.12,.26,13,14);
    }
  }
  plate(dark,0,1,0,2.8);plate('#15182c8a',0,.045,0,h);plate('#14182e77',0,1,2.8,4);
  if(close){
    plate('#152438',0,1,1.5,2.8);
    for(let i=0;i<8;i++)plate(amber,i/8,i/8+.062,1.7,2.4);
    plate(signal,.05,.1,4,8);plate(rim,.05,.1,6.2,7);
  }
  const fog=Math.min(.75,(a.d+q.d)/(s.weather==='fog'?395:1250));
  plate(haze+Math.round(fog*255).toString(16).padStart(2,'0'),0,1,0,h);
}

// Each part is a convex loft between two clipped rectangles. Work in the
// rig's own frame for gait and bevels, then transform once into eye space.
const suits=[
  ['#283337','#946329','#e79932','#ffd567','#fff1bb'],
  ['#1d3839','#22726a','#3caba0','#78e1ba','#c1fce0'],
  ['#31252a','#8b392b','#d95f36','#fb9a50','#ffddad'],
];
const joint=['#111521','#192334','#2f3544','#515968','#748290'];
const bone=['#323641','#586574','#92a2a2','#dedcc9','#fff8e6'];
const hostile=['#251731','#592040','#a32954','#f04857','#ff9972'];
const legion=['#191930','#341e4d','#553566','#865295','#c880ab'];
function rig(c,cam,unit,scale){
  const p=local(cam,unit.x,unit.z);
  const yaw=unit.yaw-cam.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw);
  const eyeX=(p.d*sn-p.u*cs)/scale,eyeY=cam.eye/scale,eyeZ=(-p.d*cs-p.u*sn)/scale;
  const parts=[];
  function panel(ink,pts){
    let a=pts.at(-1);
    c.beginPath();
    for(const b of pts){
      if((a.d<NEAR)!==(b.d<NEAR)){
        const q=cut(a,b),y=a.y+(b.y-a.y)*(NEAR-a.d)/(b.d-a.d);
        c.lineTo(screenX(q),screenY(cam,q,y));
      }
      if(b.d>=NEAR)c.lineTo(b.x,b.v);
      a=b;
    }
    c.fillStyle=ink;c.fill();
  }
  function point(x,y,z){
    const d=p.d+scale*(z*cs-x*sn),u=p.u+scale*(x*cs+z*sn);
    return {d,u,y:y*scale,x:480+F*u/d,v:cam.horizon+F*(cam.eye-y*scale)/d};
  }
  function part(paint,x,y,z,w,h,length,bevel=.14,lean=0){
    const depth=(z+.5*lean)*cs-x*sn;
    if(p.d+scale*(depth+w+length)<NEAR)return;
    parts.push({paint,x,y,z,w:w/2,h,length:length/2,bevel,lean,depth});
  }
  function render(){
    parts.sort((a,b)=>b.depth-a.depth);
    for(const {paint,x,y,z,w,h,length:l,bevel,lean} of parts){
      const px=Math.min(w,l)*bevel,pz=px;
      const coordinates=bevel?[[-w+pz,-l],[w-pz,-l],[w,-l+px],[w,l-px],[w-pz,l],[-w+pz,l],[-w,l-px],[-w,-l+px]]:
        [[-w,-l],[w,-l],[w,l],[-w,l]];
      const bottom=[],top=[];
      for(const [dx,dz] of coordinates){
        bottom.push(point(x+dx,y,z+dz));top.push(point(x+dx,y+h,z+dz+lean));
      }
      for(let i=0;i<bottom.length;i++){
        const j=(i+1)%bottom.length;
        const [ax,az]=coordinates[i],[bx,bz]=coordinates[j];
        const dz=bz-az,dx=bx-ax;
        if(dz*(eyeX-x-ax)-dx*(eyeZ-z-az-lean*(eyeY-y)/h)<=0)continue;
        const face=dx===0?dz>0?1:2:dz===0?3:dx*dz<0?4:2;
        panel(typeof paint==='string'?paint:paint[face],[bottom[i],bottom[j],top[j],top[i]]);
      }
      if(eyeY>y+h||eyeY<y)panel(typeof paint==='string'?paint:paint[eyeY>y+h?4:0],eyeY>y+h?top:bottom);
    }
  }
  return {part,render};
}
function shadow(c,cam,x,z,r){
  const ring=[];
  for(let i=0;i<12;i++)ring.push(local(cam,x+Math.cos(i*TAU/12)*r,z+Math.sin(i*TAU/12)*r));
  land(c,cam,'#14172761',ring);
}
function machine(c,cam,f,kit,t){
  const hero=kit!==null,boss=f.kind==='colossus',drone=f.kind==='skimmer',post=f.kind==='warden';
  const paint=f.hit>0?bone:hero?suits[kit]:hostile,trim=hero?bone:legion,lamp=hero?ice:'#ff2e66';
  const scale=boss?1.42:1;
  const {part,render}=rig(c,cam,f,scale);
  const far=distance(cam,f)>108;
  shadow(c,cam,f.x,f.z,drone?3:5*scale);
  if(drone){
    const y=8.75+.44*Math.sin(t*3+f.id);
    part(trim,0,y-1.1,0,3.8,2.15,4,.66);
    part(paint,0,y+.35,0,3.1,1.3,4.4,.5);
    part(lamp,0,y-.33,0,2.1,.5,4.65);
    for(const i of [-1,1]){
      part(paint,3.5*i,y-.5,0,1.8,1.35,3,.7);
      part(joint,3.55*i,y-1.25,0,1.6,.78,2.6,.7);
      part(amber,3.55*i,y-1.45,0,1.24,.31,2);
      part(trim,2.35*i,y-.5,0,2.8,.85,1.6);
      part(lamp,4.32*i,y-.25,0,.34,.45,1.55);
    }
  }else if(post){
    part(joint,0,0,0,9,2,9,.6);
    part(trim,0,2,0,5,9,5,.6);
    for(const i of [-1,1])for(const j of [-1,1])
      part(paint,2.6*i,1,3*j,1.5,7,1.5,.3,-1.8*j);
    part(joint,0,9,0,7.5,1.2,7.5,.5);
    part(paint,0,10,0,6.2,3,6.2,.6);
    part(joint,0,11,0,6.3,1.2,6.3,.6);
    part(lamp,0,11.3,0,6.6,.55,6.6,.6);
    part(trim,0,13,0,5,1.65,5,.6);
    for(const i of [-1,1])part(paint,2.7*i,12.8,0,1,3,2);
  }else{
    const sway=Math.sin(f.gait),lift=Math.cos(f.gait);
    const y=7.2+.23*Math.abs(sway),bulk=boss||kit===2,slim=kit===1;
    for(const i of [-1,1]){
      const x=i*(bulk?2.35:1.78),step=i*sway*1.48,foot=Math.max(0,i*lift)*.74;
      part(joint,x,foot*.25,step,2.37,1.11,4.3,.5);
      part(trim,x,.6+foot*.25,step+.6,2.4,.75,3.3,.4);
      part(paint,x,1+foot*.25,step-.57,1.92,2.85,2.15,.47,.9-step*.6);
      part(joint,x,3.73,.31+step*.4,2.12,1.25,2.4,.49);
      part(trim,x,4.5,.33+step*.4,1.86,2.5,2,.4,-.6-step*.4);
      if(!far){
        part(joint,x,1+foot*.25,step-1.75,.8,2.6,.72,.2,.88-step*.6);
        part(amber,x,1.68,step+.8,1.12,.42,.28);
        part(paint,x,3.3,1.31+step*.4,1.6,1.62,.62,.4);
        part(joint,x,3.6,1.62+step*.4,.94,.36,.2);
      }
    }
    part(joint,0,y-.85,0,5,1.5,3.35,.51);
    part(trim,0,y+.45,0,4.6,2.6,4.7,.62);
    part(paint,0,y+1.76,.2,slim?4.7:6.15,2.7,5,.48);
    part(trim,0,y+3.7,.43,3.4,1.75,3.6,.63);
    part(joint,0,y+2.3,2.47,3.58,1.82,1.9,.53);
    part(lamp,0,y+3,3.35,2.48,.67,.3);
    part('#fff3be',0,y+3.11,3.5,1.6,.23,.12);
    part(joint,0,y+2.37,-2.42,3.1,1.74,.58,.17);
    part(lamp,0,y+2.97,-2.74,2.4,.45,.18);
    for(const i of [-1,1]){
      const arm=i*(bulk?4.92:4.22),reach=-sway*i*.72;
      part(joint,arm,y-.95,-.3,1.92,4.24,2.12,.31);
      part(paint,arm,y+1.76,-.26,bulk?4.24:slim?2.6:3.23,bulk?3.75:2.63,4.5,.5);
      part(trim,arm,y+1.3,-.2,bulk?4.4:slim?2.7:3.35,.68,4.73,.45);
      part(trim,arm,y-1.65,1+reach,2.24,2.72,5.27,.39);
      part(joint,arm,y-1.21,3.75+reach,1.9,1.99,1.3,.6);
      part(lamp,arm,y-.65,4.42+reach,1.14,.85,.28,.45);
      if(!far){
        part(joint,arm,y+2.62,1.82,1.93,.8,.65);
        part(amber,arm,y+2.96,2.14,1.27,.25,.12);
        part(paint,arm,y+.16,2.36+reach,2.42,.7,2.9,.26);
        part(trim,i*2.04,y+.6,-2.64,1.65,4.82,1.51,.24);
        part(joint,i*2.04,y+5,-2.64,.97,.88,1);
        part(joint,i*1.35,y+4.4,-.32,.18,i>0?2.5:1.74,.18);
        part(lamp,i*1.35,y+(i>0?6.9:6.14),-.32,.23,.2,.23);
      }
    }
  }
  render();
}
function site(c,cam,o,t,done){
  const cache=o.kind===undefined,active=done===0,ink=cache?ice:active?lime:done>0?amber:'#79ba9a';
  // Retract pass-through aerials near the cab so they cannot hide a guard.
  const scale=cache?1:clamp((distance(cam,o)-6)/14,.25,1);
  const {part,render}=rig(c,cam,{...o,yaw:t*.28},scale);
  if(!cache){
    const r=o.radius;
    for(let i=0;i<24;i++){
      const a=i*TAU/24,b=a+.226;
      strip(c,cam,ink,o.x+Math.sin(a)*r,o.z+Math.cos(a)*r,o.x+Math.sin(b)*r,o.z+Math.cos(b)*r,.86);
    }
  }
  shadow(c,cam,o.x,o.z,cache?3:4);
  part(joint,0,0,0,6,1.38,6,.6);
  part(ink,0,1.36,0,5.8,.62,5.8,.6);
  part(bone,0,2,0,4.7,1.6,4.7,.65);
  if(!cache){
    const h=o.kind==='relay'?14:o.kind==='core'?11:7;
    part(joint,0,3,0,2,h,2);
    part(ink,0,h,0,3,1.45,3,.55);
    for(const i of [-1,1]){
      part(bone,i*2,2.9,0,1.1,h-4,1.1);
      part(suits[0],i*2,h-1,0,1.5,3,1.4);
      part(ink,i*2,h+2,0,1.5,1,1.4);
    }
    if(o.kind==='rescue'){
      part(ice,0,10,0,1.6,4.8,1.65);part(ice,0,11.6,0,4.8,1.6,4.8);
    }
  }
  render();
  if(cache){
    const p=local(cam,o.x,o.z);
    if(p.d<NEAR)return;
    const x=screenX(p),y=screenY(cam,p,6+.5*Math.sin(3*t)),r=clamp(F*2/p.d,5,30);
    shape(c,steel,x-r,y,x,y-r,x+r,y,x,y+r);line(c,ice,3,x-r,y,x,y-r,x+r,y,x,y+r,x-r,y);
  }
}

function bolt(c,cam,b){
  const p=local(cam,b.x,b.z);
  if(p.d<NEAR)return;
  const x=screenX(p),y=screenY(cam,p,8),r=clamp(520/p.d,5,42);
  glow(c,x,y,r*3,red);disc(c,red,x,y,r);disc(c,'#ffe998',x,y,r*.66);
}
function scene(c,cam,s,t){
  const queue=[];
  sky(c,cam,s);yard(c,cam,s);
  for(const b of s.blocks)walls(queue,cam,b);
  const add=(o,kind,n)=>{
    const p=local(cam,o.x,o.z);
    if(p.d>-14&&Math.abs(p.u)<p.d+23)queue.push({x:o.x,z:o.z,o,kind,n});
  };
  for(const f of s.foes)if(f.hp>0)add(f,'unit');
  for(const [i,g] of s.goals.entries())add(g,'site',i-s.done);
  for(const box of s.salvage)if(!box.used)add(box,'site',0);
  for(const b of s.bolts)add(b,'bolt');
  const cx=Math.floor(cam.x/CELL),cz=Math.floor(cam.z/CELL);
  for(const item of queue){
    item.key=Math.abs(Math.floor(item.x/CELL)-cx)+Math.abs(Math.floor(item.z/CELL)-cz);
    item.depth=distance(cam,item);
  }
  queue.sort((a,b)=>b.key-a.key||b.depth-a.depth);
  for(const item of queue){
    if(item.b)facade(c,cam,s,item);
    else if(item.kind==='unit')machine(c,cam,item.o,null,t);
    else if(item.kind==='site')site(c,cam,item.o,t,item.n);
    else bolt(c,cam,item.o);
  }
}
function briefing(c,s,t){
  const yaw=.15*Math.sin(t*.24),cam=camera(0,0,4.7,yaw,333);
  sky(c,cam,s);
  const deck={x:18*Math.sin(yaw),z:-18*Math.cos(yaw),yaw:yaw+2.56+.17*Math.cos(t*.33),gait:0};
  for(let i=-45;i<46;i+=5)ground(c,cam,'#21263983',i,-80,.05,80);
  for(let i=-75;i<0;i+=4)ground(c,cam,'#21263977',-50,i,100,.1);
  for(const i of [-1,1]){
    machine(c,cam,{...deck,x:deck.x+i*20,z:-35,yaw:deck.yaw+i*.42},(s.kit+(i>0?1:2))%3,t);
    machine(c,cam,{...deck,x:deck.x+i*53,z:-61,kind:'warden'},null,t);
  }
  ground(c,cam,'#18233577',-7,-25,15,15);
  for(let i=0;i<20;i++){
    const a=i*TAU/20;
    strip(c,cam,amber,deck.x+7*Math.sin(a),deck.z+7*Math.cos(a),deck.x+7*Math.sin(a+.24),deck.z+7*Math.cos(a+.24),.45);
  }
  machine(c,cam,deck,s.kit,t);
}

function effects(c,cam,s){
  for(const fx of s.effects){
    const alpha=fx.life;
    c.globalAlpha=alpha;
    const [x,h,z]=fx.to,p=local(cam,x,z);
    if(fx.kind==='vent'){
      for(const i of [-1,1]){
        const dx=i*365;
        for(let j=0;j<5;j++)disc(c,'#d4ffff63',480+dx+i*24*Math.sin(j+alpha*6),360-(1-alpha)*200+j*8,55-alpha*32);
      }
    }
    if(p.d<NEAR)continue;
    const bx=screenX(p),by=screenY(cam,p,h);
    if(fx.kind==='pulse'||fx.kind==='link'){
      const ink=fx.kind==='link'?lime:ice;
      for(const origin of [214,746]){
        line(c,ink+'57',14,origin,363,bx,by);line(c,ink,6,origin,363,bx,by);line(c,'#ffffec',2,origin,363,bx,by);
      }
      glow(c,bx,by,47,ink);
    }else if(fx.kind==='burst'){
      const r=clamp(F*8/p.d,16,108),y=screenY(cam,p,10);
      glow(c,bx,y,2*r,amber);disc(c,'#ff8845',bx,y,r*.77);disc(c,'#fff2bf',bx,y,r*alpha);
      for(let j=0;j<12;j++){
        const dx=r*Math.sin(j*4.19+j*.6),dy=r*Math.cos(j*4.79),k=2-alpha;
        line(c,j%2?amber:paper,4,bx+dx*k,y+dy*k,bx+dx*(k+.4),y+dy*(k+.4));
      }
    }
  }
  c.globalAlpha=1;
  if(s.weather==='storm'||s.weather==='flood'||s.weather==='surge'){
    c.beginPath();
    for(let i=0;i<65;i++){
      const y=(i*149+s.tick*26)%555,x=(((i*379-s.tick*9)%1000)+1000)%1000;
      c.moveTo(x,y);c.lineTo(x-7,y+21);
    }
    c.strokeStyle='#d5f5ff54';c.lineWidth=1.6;c.stroke();
  }
}

// Screen-space forearms use the same trim and gait as the full-scale rig.
function arm(c,kit){
  const [,dark,body,shine,edge]=suits[kit];
  const width=[0,-12,20][kit];
  shape(c,'#111927',5,237,39,98,79,83,181,2,239+width,14,256+width,50,174,227);
  shape(c,'#3f5362',30,240,83,87,181,6,232+width,16,159+width,119);
  shape(c,'#101b29',60,129,186,16,237+width,21,252+width,52,141,216);
  for(let i=0;i<4;i++){
    const dx=178-i*12,dy=19+i*11;
    shape(c,'#405163',dx,dy,dx+55+width,dy+5,dx+71+width,dy+32,dx+67+width,dy+42,dx+50+width,dy+9,dx-4,dy+7);
    line(c,ice,3,dx+9,dy+3,dx+49+width,dy+7);
  }
  shape(c,dark,53,175,147,46,202+width,53,224+width,95,139+width,226);
  shape(c,shine,57,147,141,45,206+width,53,146+width,134);
  shape(c,body,64,142,87,103,173+width,112,142+width,141);
  shape(c,edge,146,47,202+width,54,196+width,60,141,52);
  shape(c,'#232d39',151,75,183+width,79,168+width,100,132,96);
  for(let i=0;i<3;i++)line(c,'#658690',2,148-i*5,79+i*6,176+width-i*5,82+i*6);
  shape(c,steel,87,175,145+width,132,211+width,64,221+width,95,132+width,219);
  line(c,ice,4,156+width,141,200+width,90);
  shape(c,'#263347',41,97,85,69,125,79,142,125,82,193,0,171);
  shape(c,body,40,83,86,66,125,76,106,98);
  shape(c,shine,8,111,43,84,104,100,51,146);
  shape(c,edge,40,84,55,82,114,96,104,102);
  shape(c,dark,104,102,128,79,138,121,86,167);
  line(c,amber,4,99,136,115,119);
}
function cockpitFrame(){
  const canvas=layer(960,540),c=canvas.getContext('2d');
  for(const side of [-1,1]){
    c.save();c.translate(side===1?0:960,0);c.scale(side,1);
    shape(c,'#c7f2f017',3,155,83,60,254,26,96,80,34,325);
    shape(c,'#17222e',0,0,481,0,481,16,227,19,89,42,35,124,11,282,0,283);
    shape(c,'#4b6272',0,0,217,0,187,16,75,34,26,101,9,192,0,226);
    shape(c,'#2a3743',7,0,188,0,62,28,18,91,0,110);
    shape(c,'#0c1422',0,0,110,0,41,17,0,79);
    line(c,'#97acad',3,12,273,34,125,89,43,240,17);
    line(c,amber,4,46,89,77,43,145,31);
    for(const [x,y] of [[30,34],[59,16],[15,113],[110,16]]){
      disc(c,'#040b11',x,y,5);disc(c,'#637a8d',x,y,3);
    }
    for(let j=0;j<6;j++)line(c,'#aeb878',3,14+j,192-j*7,22+j,195-j*7);
    shape(c,'#121d2a',0,540,0,355,47,338,161,344,213,406,302,432,481,447,481,540);
    shape(c,'#4c6471',0,404,113,351,160,357,206,405,295,438,262,450,180,436);
    shape(c,'#283344',92,424,139,361,171,373,192,411,233,450);
    line(c,'#a1b2b0',3,13,347,50,337,163,346,216,404,304,430,480,444);
    shape(c,'#3e4e60',0,540,0,492,208,426,295,460,322,528,459,541);
    shape(c,'#0e1925',160,458,192,415,248,430,288,512,254,541,192,541);
    for(let i=0;i<5;i++){
      shape(c,'#39495c',195+i*7,432+i*16,232+i*7,443+i*16,237+i*7,453+i*16,192+i*7,442+i*16);
      line(c,'#758896',2,195+i*7,432+i*16,232+i*7,443+i*16);
    }
    line(c,amber,4,198,428,246,443,278,516);
    for(const [x,y] of [[187,400],[46,346],[160,363],[280,455],[260,519]]){
      disc(c,'#101728',x,y,7);disc(c,'#65818b',x,y,4);line(c,'#233942',1.5,x-2,y-2,x+2,y+2);
    }
    c.restore();
  }
  shape(c,'#0e1724',275,471,312,428,648,428,685,471,655,540,305,540);
  shape(c,'#445764',285,471,315,435,645,435,675,471,650,540,310,540);
  shape(c,'#0f2129',294,474,319,444,641,444,666,474,642,531,318,531);
  line(c,'#92a599',2,294,474,319,444,641,444,666,474);
  for(let i=0;i<6;i++){
    rect(c,'#000817',339+i*49,534,35,6);
    rect(c,i<4?lime:amber,342+i*49,535,29,4);
  }
  return canvas;
}
function trim(c,s){
  const store=prepare(s),p=s.p;
  store.cockpit??=cockpitFrame();
  if(store.kit!==s.kit){
    store.arm=layer(290,240);arm(store.arm.getContext('2d'),s.kit);store.kit=s.kit;
  }
  const strength=Math.min(1,Math.abs(p.speed)/7);
  for(const i of [-1,1]){
    const wave=Math.sin(p.gait)*i*strength;
    c.save();c.translate(i===1?0:960,0);c.scale(i,1);
    c.drawImage(store.arm,Math.round(wave*9),Math.round(291+wave*15+p.reload*2));
    const integrity=i===1?p.left:p.right;
    if(integrity<=25)glow(c,138,376,85,red);
    if(p.reload>=7)glow(c,211,325,65,ice);
    c.restore();
  }
  if(p.ward||p.hit>0){
    const ink=p.hit>0?red:ice;
    const g=c.createRadialGradient(480,250,140,480,250,498);
    g.addColorStop(0,ink+'00');g.addColorStop(1,ink+'ad');
    c.globalAlpha=p.hit?p.hit/16:.63;rect(c,g,0,0,960,540);c.globalAlpha=1;
  }
  c.drawImage(store.cockpit,0,0);
}

function pointer(c,x,y,a,r,ink){
  c.save();c.translate(x,y);c.rotate(a);
  shape(c,steel,-r*.85,r*.82,0,-r*1.4,r*.85,r*.82,0,r*.47);
  shape(c,ink,-r*.55,r*.57,0,-r,r*.55,r*.57,0,r*.19);c.restore();
}
function diamond(c,x,y,r,ink){
  shape(c,steel,x-r-2,y,x,y-r-2,x+r+2,y,x,y+r+2);
  line(c,ink,3,x-r,y,x,y-r,x+r,y,x,y+r,x-r,y);
}
function radar(c,s,big){
  const side=big?480:165,size=side/360,ox=big?40:20,oy=big?30:360;
  const X=x=>ox+x*size,Z=z=>oy+z*size,p=s.p;
  rect(c,'#0b151d',ox-7,oy-7,side+14,side+14);
  rect(c,'#163533',ox,oy,side,side);
  for(const b of s.terrain)rect(c,b.kind==='slag'?'#c65c25':'#286896',X(b.x-b.w/2),Z(b.z-b.d/2),b.w*size,b.d*size);
  for(const b of s.blocks){
    const x=X(b.x-b.w/2),z=Z(b.z-b.d/2),w=b.w*size,d=b.d*size;
    rect(c,b.kind==='wall'?'#3b5156':'#779495',x,z,w,d);
    rect(c,'#b6c6bb80',x,z,w,big?3:1);
  }
  for(let i=0;i<=360;i+=24){
    line(c,'#68eab82c',1,X(i),oy,X(i),oy+side);line(c,'#68eab82c',1,ox,Z(i),ox+side,Z(i));
  }
  const yaw=p.yaw+p.twist;
  c.save();c.beginPath();c.rect(ox,oy,side,side);c.clip();
  c.beginPath();c.moveTo(X(p.x),Z(p.z));
  c.arc(X(p.x),Z(p.z),size*(s.weather==='fog'?101:152),yaw-2.34,yaw-.8);
  c.fillStyle='#f1ffc11b';c.fill();
  line(c,amber,big?4:2,X(p.x),Z(p.z),X(p.x+Math.sin(p.yaw)*34),Z(p.z-Math.cos(p.yaw)*34));
  c.setLineDash(big?[9,4]:[4,2]);c.beginPath();c.moveTo(X(p.x),Z(p.z));
  for(const [x,z] of s.path)c.lineTo(X(x),Z(z));
  c.strokeStyle=lime;c.lineWidth=big?4:2;c.stroke();c.restore();
  for(const g of s.salvage)if(!g.used)diamond(c,X(g.x),Z(g.z),big?7:3.5,ice);
  for(const [i,g] of s.goals.entries()){
    const ink=i===s.done?lime:i<s.done?'#83a08d':amber;
    const x=X(g.x),z=Z(g.z),r=big?14:i===s.done?6:4;
    disc(c,steel,x,z,r+1);
    c.beginPath();c.arc(x,z,r,0,TAU);c.strokeStyle=ink;c.lineWidth=2;c.stroke();
    if(big)label(c,i+1,x,z+6,ink);
  }
  for(const f of s.foes)if(f.hp>0){
    const r=big?8:3.8,x=X(f.x),z=Z(f.z);
    disc(c,'#411733',x,z,r+1);disc(c,red,x,z,r-.5);
    if(f.id===s.target)line(c,paper,2,x-r,z-r-2,x+r,z-r-2);
  }
  pointer(c,X(p.x),Z(p.z),yaw,big?17:10,paper);
  label(c,'N',ox+side/2,oy+(big?23:11),paper,big?21:13);
}
const degrees=a=>((Math.round(a*360/TAU)%360+360)%360).toString().padStart(3,'0')+'°';
function chart(c,s){
  rect(c,'#081321ed',0,0,960,540);radar(c,s,true);
  const p=s.p;
  label(c,'DISTRICT '+String(s.stage+1).padStart(2,'0'),555,63,amber,25,'left');
  label(c,'NORTH UP  /  24 m GRID',555,95,paper,20,'left');
  for(const [i,g] of s.goals.entries()){
    const ink=i===s.done?lime:i<s.done?'#879f90':amber;
    const y=145+i*39;
    label(c,(i+1)+'  '+g.name,555,y,ink,22,'left');
    label(c,i<s.done?'✓':Math.round(distance(g,p))+' m',926,y,ink,20,'right');
  }
  line(c,'#576f80',2,555,330,925,330);
  const keys=[[lime,'Route'],[red,'Machine'],[ice,'Cache'],[amber,'Legs'],['#65aff8','Water'],['#ff7e38','Slag']];
  for(const [i,[ink,title]] of keys.entries()){
    const x=558+i%2*185,y=367+Math.floor(i/2)*38;
    rect(c,ink,x,y-15,17,17);label(c,title,x+28,y,paper,21,'left');
  }
  label(c,'CAB '+degrees(p.yaw+p.twist)+'   LEGS '+degrees(p.yaw),555,496,amber,22,'left');
}
function instruments(c,s){
  const p=s.p,face=p.yaw+p.twist,x=849,y=444;
  radar(c,s,false);
  disc(c,'#0c151e',x,y,91);disc(c,'#5b6970',x,y,85);disc(c,'#152b31',x,y,80);
  for(let i=0;i<=30;i++){
    c.save();c.translate(x,y);c.rotate(-2.34+i*.156);
    rect(c,i>25?amber:'#b6cfb4',-1.4,-74,3,i%5?7:14);c.restore();
  }
  c.save();c.translate(x,y);c.rotate(-2.34+clamp(Math.abs(p.speed)/22,0,1)*4.68);
  shape(c,amber,-4,-42,0,-74,4,-42);c.restore();
  label(c,Math.round(p.speed),x,y+9,ice,40);label(c,'m/s',x,y+33,paper);
  label(c,p.sprint?'RUN':KITS[s.kit].name.toUpperCase(),x,y+68,amber,17);
  label(c,'LEGS '+degrees(p.yaw),400,475,amber,21);
  label(c,'CAB '+degrees(face),562,475,paper,21);
  line(c,'#516b70',2,343,496,617,496);
  for(let i=-6;i<=6;i++)rect(c,i?'#8aa2a5':amber,479+i*21.5,487,2,i%3?10:17);
  pointer(c,480+p.twist*67,496,0,11,ice);
  label(c,p.hot?'OVERHEAT':p.ward?'WARD':p.twist<-.08?'◀ TWIST':p.twist>.08?'TWIST ▶':'CENTRED',480,524,p.hot?red:lime,17);
  // A scrolling compass gives the current cab bearing and the feet marker.
  shape(c,'#071621dd',206,0,754,0,724,44,236,44);
  for(let i=-6;i<=6;i++){
    const bearing=Math.round(face*24/TAU)+i;
    const k=(bearing*TAU/24-face)*155;
    if(Math.abs(k)>231)continue;
    rect(c,paper,479+k,29,2,9);
    if(bearing%3===0){
      const name=['N','NE','E','SE','S','SW','W','NW'][((bearing/3)%8+8)%8];
      label(c,name,480+k,23,paper,17);
    }
  }
  pointer(c,480,40,Math.PI,9,ice);
  pointer(c,480+clamp(-p.twist*155,-226,226),39,0,8,amber);
}
function nav(c,cam,s){
  const target=s.foes.find(f=>f.hp>0&&f.id===s.target),g=s.goals[s.done];
  if(g){
    const next=s.path[0]??[g.x,g.z],q=local(cam,...next);
    const error=Math.atan2(q.u,q.d),dir=Math.sign(error);
    const metres=Math.round(distance(g,s.p)),within=distance(g,s.p)<=g.radius;
    const x=within?480:clamp(480+error*F,148,812),y=100;
    rect(c,'#0d2127e8',x-58,y-36,116,28);
    const guarded=g.guard>=0&&s.foes[g.guard]?.hp>0;
    const hint=guarded?'GUARDED':Math.abs(s.p.speed)>1?'BRAKE':s.p.hot?'COOL':s.p.energy<1?'CHARGE':'LINK';
    label(c,within?hint:metres+' m',x,y-15,within&&hint!=='LINK'?amber:lime,21);
    if(Math.abs(error)>.66&&!within)pointer(c,x,y+9,dir*TAU/4,16,lime);
    else pointer(c,x,y+8,Math.PI,14,lime);
    if(g.progress||within){
      rect(c,steel,390,359,180,15);rect(c,lime,393,362,g.progress/g.need*174,9);
    }
  }
  if(target){
    const p=local(cam,target.x,target.z);
    const ink=s.lock?amber:red;
    const x=p.d>NEAR?screenX(p):p.u>0?1020:-60;
    if(x<50||x>910)pointer(c,x<50?60:900,235,x<50?-TAU/4:TAU/4,21,red);
    else{
      const r=clamp(6*F/p.d,22,76),y=clamp(screenY(cam,p,8),195,282);
      for(const i of [-1,1]){
        line(c,steel,6,x+i*r*.65,y-r,x+i*r,y-r,x+i*r,y+r,x+i*r*.65,y+r);
        line(c,ink,3,x+i*r*.65,y-r,x+i*r,y-r,x+i*r,y+r,x+i*r*.65,y+r);
      }
      rect(c,steel,x-37,y+r+6,74,10);rect(c,red,x-35,y+r+8,70*target.hp/target.max,6);
      const note=s.lock?'LOCK':Math.round(distance(target,cam))+' m';
      rect(c,steel,x-38,y-r-31,76,25);label(c,note,x,y-r-12,ink,18);
    }
  }
  for(const color of [steel,s.lock?amber:paper]){
    const w=color===steel?6:2;
    for(const i of [-1,1]){
      line(c,color,w,480+i*41,249,480+i*18,249,480+i*12,255);
      line(c,color,w,480,249+i*23,480,249+i*12);
    }
    disc(c,color,480,249,w);
  }
}
export function draw(c,s,view='cockpit',time=0){
  c.save();
  const p=s.p,step=Math.min(1,Math.abs(p.speed)/7);
  const cam=camera(p.x,p.z,9+step*Math.sin(p.gait*2)*.23,p.yaw+p.twist,241);
  if(view==='chart'){
    sky(c,cam,s);chart(c,s);
  }else if(s.phase==='briefing')briefing(c,s,time);
  else{
    scene(c,cam,s,time);effects(c,cam,s);trim(c,s);instruments(c,s);nav(c,cam,s);
  }
  c.restore();
}
