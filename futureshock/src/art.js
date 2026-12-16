// SPDX-License-Identifier: Apache-2.0
// Sentinel Wastes • skimmer optics. Metres, +Y up, +X east and +Z north.
// The simulation supplies every contact and aim decision. Only pixels,
// projected depth and one authored basin's scenery live here.
import {clamp,seededRandom} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,HZ} from './missions.js';
import {terrain,ground,distance} from './world.js';
import {sight,sheltered,weather} from './game.js';

const W=960,H=540,U=480,V=242,F=526,TAU=2*Math.PI,NEAR=.24;
const ink='#09242b',ice='#6bfff9',warm='#ffc650',red='#ff5a39',paper='#fffae1';
const dark=0x142932,iron=0x2e4951,rust=0xaa4b31,pearl=0xfff4d5,steel=0x6e8580,
  aqua=0x47ffff,flame=0xff4c21,gold=0xffbf34;
// Zenith, haze, horizon, cloud base, distant escarpment, land shadow, land sun.
const basins=[
  [0x084458,0x68acb2,0xffd894,0x324e62,0xa1624c,0x783a31,0xffb858],
  [0x303460,0xb66f76,0xffcc8f,0x532f47,0xa04848,0x61283a,0xef8644],
  [0x224960,0x529d98,0xd7f6d1,0x304359,0x506772,0x50433e,0xd2a46b],
  [0x40244e,0xb14f67,0xff9d54,0x481d48,0x6c3942,0x371a36,0xfa6a32],
  [0x244865,0x729cbd,0xffeed1,0x495970,0x6b5d4f,0x864c35,0xf9bd86],
  [0x106674,0x86b999,0xffee9f,0x1a5258,0x576156,0x6c3329,0xf1a533],
  [0x272546,0x68496f,0xff9972,0x2f2841,0x423453,0x371e37,0xe37c62],
  [0x172a44,0x41616e,0x83dcd1,0x1e374d,0x273c56,0x2b2e3d,0xc98351],
  [0x541e30,0xca543d,0xffbc54,0x622536,0x7d3b36,0x512133,0xf79028],
  [0x0c4050,0x2796aa,0xffdf91,0x1c4766,0x61526a,0x613f42,0xecab57],
];
function mix(a,b,f){
  const k=1-f;
  return (((a>>16)*k+(b>>16)*f)<<16)|((((a>>8)&255)*k+((b>>8)&255)*f)<<8)|
    (((a&255)*k+(b&255)*f)|0);
}
const css=n=>'#'+n.toString(16).padStart(6,'0');
function canvas(w,h){
  const node=document.createElement('canvas');node.width=w;node.height=h;return node;
}
function rect(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
function path(c,p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
}
function plane(c,col,...p){path(c,p);c.closePath();c.fillStyle=col;c.fill();}
function line(c,col,w,...p){path(c,p);c.lineWidth=w;c.strokeStyle=col;c.stroke();}
function disc(c,col,x,y,r){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();
}
function ring(c,col,w,x,y,r,a=0,b=TAU){
  c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function wash(c,col,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'f1');g.addColorStop(.36,col+'61');g.addColorStop(1,col+'00');
  rect(c,g,x-r,y-r,r*2,r*2);
}
function tint(c,y0,y1,...colors){
  const g=c.createLinearGradient(0,y0,0,y1);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function type(c,msg,x,y,size,color=paper,align='center',width=960){
  c.fillStyle=color;c.textAlign=align;c.font='bold '+size+'px monospace';c.fillText(msg,x,y,width);
}

// Cache one panorama. The lens samples equal screen intervals at their
// true angular endpoints so the skyline tracks the ground through turns.
const ARC=4096;
function backdrop(stage,p,rng){
  const sky=canvas(ARC,342),c=sky.getContext('2d');
  const [zenith,air,haze,cloud,ridge]=p.map(css);
  rect(c,tint(c,0,244,zenith,air,haze),0,0,ARC,342);
  for(let i=0;i<220;i++){
    const x=rng()*ARC,y=rng()*100;
    rect(c,paper+(i%3?'75':'e6'),x,y,1+rng()*1.5,1);
  }
  const sx=ARC/2+188*Math.cos(stage*1.74),sy=101+30*Math.sin(stage*2);
  wash(c,'#ffbe65',sx,sy,214);
  disc(c,paper,sx,sy,49);
  ring(c,paper+'6e',1.5,sx,sy,64);
  // Salt moon, faint orbital scratches and tired anvils of cloud.
  disc(c,ice+'4d',sx-437,55,26);
  disc(c,zenith+'70',sx-428,48,23);
  for(let i=0;i<2;i++)ring(c,paper+'6e',i+1,sx-465,2210,2040+i*9,-1.95,-1.08);
  for(let i=0;i<39;i++){
    const x=rng()*ARC,y=15+rng()*166,r=.25+rng()*1.5;
    const w=34+rng()*92;
    for(const a of [x,x<500?x+ARC:x-ARC]){
      c.save();c.translate(a,y);c.scale(r,r);
      plane(c,haze+'8c',-w,1,-30,-3,1,-21,50,-7,2*w,0);
      plane(c,(y<114?cloud:air)+'c0',-w,-1,-38,-6,-19,-19,4,-25,33,-17,52,-9,2*w,-2);
      plane(c,cloud+'7f',-66,-5,-2,-16,30,-17,57,-9,137,-6);
      plane(c,haze+'c1',-1,-25,21,-28,52,-18,73,-9,30,-16);
      line(c,paper+'95',1,-49,4,w,4);c.restore();
    }
  }
  for(let band=0;band<3;band++){
    const col=mix(p[2],p[4],.33+band*.29),n=42+29*band,d=ARC/n;
    for(let i=0;i<n;i++){
      const x=i*d,w=1.5*d,y=137+band*32+rng()*63;
      const cut=rng()*w*.35;
      for(const a of [x,x<ARC/2?x+ARC:x-ARC]){
        plane(c,css(col),a-w,273,a-.24*w,y+30,a-cut,y,a+.12*w,y,a+.22*w,y+8,a+.29*w,y+43,a+w,271);
        plane(c,css(mix(col,p[2],.18)),a-cut,y,a+.12*w,y,a+.22*w,y+8,a+.29*w,y+43,a+.15*w,y+27,a,y+4);
      }
    }
  }
  // The inaccessible flooded megastructure behind the ridges.
  for(let i=0;i<13;i++){
    const x=i*315+74+rng()*88,h=130+rng()*72;
    const color=css(mix(p[4],p[3],.28));
    c.save();c.translate(x,h);c.rotate((rng()-.5)*.27);
    plane(c,color,-14,131,-10,0,8,-9,19,128);
    rect(c,color,-15,6,49,6);
    line(c,color,2,7,4,12,-19,18,6);
    if(i%2){
      ring(c,color,9,3,-6,39,-2.5,2.8);
      ring(c,color,2,3,-6,46,-2.5,2.2);
      line(c,color,2,-17,-38,0,4,38,-19);
    }else{
      rect(c,color,45,38,13,92);rect(c,color,7,58,70,9);
      line(c,color,2,-120,13,-42,31,24,7,55,39);
    }
    for(let j=0;j<3;j++)rect(c,haze,-8,14+j*5,8,2);
    c.restore();
  }
  rect(c,tint(c,194,282,haze+'00',haze+'8e',ridge),0,194,ARC,148);
  return sky;
}
function sky(c,s,img){
  const dir=(s.yaw/TAU+.5)*ARC;
  for(let i=0;i<48;i++){
    const x=i*20,l=dir+Math.atan((x-U)/F)*ARC/TAU;
    const w=dir+Math.atan((x+20-U)/F)*ARC/TAU-l;
    const left=(l+ARC)%ARC;
    if(left+w>ARC){
      const cut=20*(ARC-left)/w;
      c.drawImage(img,left,0,ARC-left,342,x,0,cut+.5,342);
      c.drawImage(img,0,0,w+left-ARC,342,x+cut,0,20-cut,342);
    }else c.drawImage(img,left,0,w,342,x,0,20,342);
  }
}

// Filled triangles at native resolution. Clip at the near plane, then
// interpolate reciprocal depth against pixel centres on half-open spans.
const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
const rgba=n=>little?0xff000000|((n&255)<<16)|(n&0xff00)|(n>>16):(n<<8)|255;
function raster(frame,x,y,q,bx,by,bq,cx,cy,cq,color){
  if(y>by){let t=x;x=bx;bx=t;t=y;y=by;by=t;t=q;q=bq;bq=t;}
  if(by>cy){let t=bx;bx=cx;cx=t;t=by;by=cy;cy=t;t=bq;bq=cq;cq=t;}
  if(y>by){let t=x;x=bx;bx=t;t=y;y=by;by=t;t=q;q=bq;bq=t;}
  const from=Math.max(0,Math.ceil(y-.5)),end=Math.min(H,Math.ceil(cy-.5));
  if(end<=from)return;
  const slope=(cx-x)/(cy-y),dq=(cq-q)/(cy-y),width=bx-x-slope*(by-y);
  if(Math.abs(width)<1e-7)return;
  const delta=(bq-q-dq*(by-y))/width;
  const first=by>y?(bx-x)/(by-y):0,second=cy>by?(cx-bx)/(cy-by):0;
  const {z,pixels}=frame;
  for(let j=from;j<end;j++){
    const row=j+.5;
    const a=x+slope*(row-y);
    const b=row<by?x+first*(row-y):bx+second*(row-by);
    const l=Math.max(0,Math.ceil(Math.min(a,b)-.5));
    const r=Math.min(W,Math.ceil(Math.max(a,b)-.5));
    let d=q+dq*(row-y)+delta*(l+.5-a);
    for(let i=j*W+l,last=j*W+r;i<last;i++,d+=delta){
      if(d>z[i]){z[i]=d;pixels[i]=color;}
    }
  }
}
function clip(frame,color,points){
  const out=[];
  let [x,y,z]=points[2];
  for(const [u,v,d] of points){
    if((z<NEAR)!==(d<NEAR)){
      const k=(NEAR-z)/(d-z);
      out.push([U+(x+(u-x)*k)*F/NEAR,V-(y+(v-y)*k)*F/NEAR,1/NEAR]);
    }
    if(d>=NEAR)out.push([U+u*F/d,V-v*F/d,1/d]);
    x=u;y=v;z=d;
  }
  for(let i=2;i<out.length;i++)raster(frame,...out[0],...out[i-1],...out[i],color);
}
// Mesh records store a flat RGB material and three XYZ vertices. A model
// may yaw about its local origin. No simulation arrays are transformed.
function submit(frame,mesh,x=0,y=0,z=0,yaw=0){
  const {s,sin,cos,fog}=frame;
  const left=(x-s.x)*cos-(z-s.z)*sin,forward=(x-s.x)*sin+(z-s.z)*cos;
  const high=y-s.y,angle=s.yaw-yaw,c=Math.cos(angle),k=Math.sin(angle);
  for(let i=0;i<mesh.length;i+=10){
    const ad=forward+mesh[i+1]*k+mesh[i+3]*c;
    const bd=forward+mesh[i+4]*k+mesh[i+6]*c;
    const cd=forward+mesh[i+7]*k+mesh[i+9]*c;
    if(ad<NEAR&&bd<NEAR&&cd<NEAR)continue;
    const ax=left+mesh[i+1]*c-mesh[i+3]*k;
    const bx=left+mesh[i+4]*c-mesh[i+6]*k;
    const cx=left+mesh[i+7]*c-mesh[i+9]*k;
    const edge=Math.max(ad,bd,cd)*U/F;
    if(ax>edge&&bx>edge&&cx>edge||ax< -edge&&bx< -edge&&cx< -edge)continue;
    const ay=high+mesh[i+2],by=high+mesh[i+5],cy=high+mesh[i+8];
    const color=rgba(mix(mesh[i],fog,clamp((ad+bd+cd-24)*.00116,0,.84)));
    if(ad<NEAR||bd<NEAR||cd<NEAR){
      clip(frame,color,[[ax,ay,ad],[bx,by,bd],[cx,cy,cd]]);continue;
    }
    raster(frame,U+ax*F/ad,V-ay*F/ad,1/ad,U+bx*F/bd,V-by*F/bd,1/bd,
      U+cx*F/cd,V-cy*F/cd,1/cd,color);
  }
}
function project(f,x,y,z){
  const dx=x-f.s.x,dz=z-f.s.z,d=dx*f.sin+dz*f.cos;
  if(d<NEAR)return null;
  const k=F/d;
  return {x:U+(dx*f.cos-dz*f.sin)*k,y:V-(y-f.s.y)*k,d,k};
}
function clear(f,p,gap=0){
  if(!p||p.x<0||p.x>=W||p.y<0||p.y>=H)return false;
  return f.z[(p.y|0)*W+(p.x|0)]*(p.d-gap)<=1.00001;
}

// Simple swept forms give the sandstone fins and moving machines facets.
// The width vector runs along X except on a nearly horizontal strut.
function tri(m,color,a,b,c){
  m.push(color,a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
}
function quad(m,color,a,b,c,d){tri(m,color,a,b,c);tri(m,color,a,c,d);}
function box(m,color,x,y,z,w,h,d,shade=.32){
  const l=x-w/2,r=x+w/2,f=z-d/2,b=z+d/2;
  const p=[l,y,f],q=[r,y,f],u=[l,y,b],v=[r,y,b];
  const P=[l,y+h,f],Q=[r,y+h,f],C=[l,y+h,b],D=[r,y+h,b];
  quad(m,color,p,q,Q,P);
  quad(m,mix(color,dark,shade),u,p,P,C);
  quad(m,mix(color,pearl,shade*.7),q,v,D,Q);
  quad(m,mix(color,dark,.6*shade),v,u,C,D);
  quad(m,mix(color,pearl,shade),P,Q,D,C);
  quad(m,mix(color,dark,shade*1.4),p,q,v,u);
}
function beam(m,color,a,b,width,tip=width){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const f=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz);
  if(f<1e-5)return;
  const x=h?dz/h:1,z=h?-dx/h:0;
  const l=dy*z/f,t=(dz*x-dx*z)/f,r=-dy*x/f;
  const edge=([u,v,w],size)=>{
    const d=size/2;
    return [[u+(x+l)*d,v+t*d,w+(z+r)*d],[u+(l-x)*d,v+t*d,w+(r-z)*d],
      [u-(x+l)*d,v-t*d,w-(z+r)*d],[u+(x-l)*d,v-t*d,w+(z-r)*d]];
  };
  const A=edge(a,width),B=edge(b,tip);
  quad(m,color,A[0],A[1],B[1],B[0]);
  quad(m,mix(color,dark,.38),A[1],A[2],B[2],B[1]);
  quad(m,mix(color,dark,.15),A[2],A[3],B[3],B[2]);
  quad(m,mix(color,pearl,.22),A[3],A[0],B[0],B[3]);
  quad(m,color,...A);quad(m,color,...B);
}

function ruin(m,w,y,index){
  const x=w.x+w.w/2,z=w.z+w.d/2,h=w.h,top=y+h;
  const sand=index%3?0x9d6748:0xba8663,shade=0x503c39;
  box(m,sand,x,y-11,z,w.w,h+11,w.d,.53);
  const broken=index%3===1;
  // Exterior cooling fins, broken cisterns and painted flood gauges.
  for(const sign of [-1,1]){
    const face=z+sign*(w.d/2+.045),side=x+sign*(w.w/2+.045);
    box(m,shade,x,y-3,face,w.w*.78,h*.78+3,.1);
    box(m,iron,side,y-3,z,.14,h*.91+3,w.d*.68);
    for(let i=-2;i<=2;i++){
      const p=x+i*w.w*.152,q=z+i*w.d*.124;
      const height=h*(.91-(broken?(i+3)*.072:0));
      box(m,i%2?steel:sand,p,y-2,face,w.w*.069,height+2,.42);
      box(m,shade,side,y-3,q,.5,h*.76+3,w.d*.085);
      if(i!==2)box(m,i<0?gold:rust,p+w.w*.07,y+h*.66,face,w.w*.085,.42,.22);
    }
    for(const t of [.14,.45,.82]){
      box(m,shade,x,y+t*h,face,w.w,.4,.64);
      box(m,shade,side,y+t*h,z,.58,.45,w.d);
    }
    box(m,flame,side,y+h*.82+.52,z,.2,.22,w.d*.96);
    box(m,iron,x,y+h*.81,face,w.w*.82,h*.14,.2);
    for(let j=0;j<3;j++){
      const q=x+w.w*(.09*j-.35),b=face+sign*.16;
      quad(m,j===2?gold:pearl,[q,y+h*.839,b],[q+w.w*.055,y+h*.839,b],
        [q+w.w*.102,y+h*.93,b],[q+w.w*.047,y+h*.93,b]);
    }
    box(m,flame,x+w.w*.24,y+h*.868,face,w.w*.23,.23,.36);
  }
  box(m,iron,x,top-.55,z,w.w+.32,.55,w.d+.32);
  const span=Math.min(w.w,w.d);
  box(m,shade,x,top,z,w.w*.82,.6,w.d*.82);
  for(let j=-1;j<2;j++){
    const p=x+j*w.w*.31,k=span*(broken?(j+2)*.22:.21);
    box(m,sand,p,top,z,span*.14,k,span*.24);
    box(m,iron,p,top+k,z,span*.17,.54,span*.26);
    beam(m,dark,[p,top+k,z],[p-.5*j,top+k+3+j,z],.18,.08);
  }
  if(index%2===0){
    const left=x-w.w*.43;
    beam(m,dark,[left,top,z],[left-1,top+span*.92,z],.5,.19);
    beam(m,iron,[left-.72,top+span*.71,z],[x+span*.34,top+span*.64,z],.52,.34);
    beam(m,dark,[left-1,top+span*.92,z],[x+span*.34,top+span*.64,z],.12);
    for(let i=0;i<3;i++)box(m,i===2?gold:rust,left+1+i,top+span*.42,z,.83,span*.26,.27);
  }
}

function basinMesh(s,p,rng){
  const m=[],land=[],t=terrain(s.stage),u=s.width,v=s.depth;
  const floor=(x,z)=>ground(s.stage,x,z);
  const [shade,sun]=p.slice(5);
  const dull=mix(shade,iron,.48),light=mix(sun,pearl,.42);
  for(let j=0;j<t.cellsZ;j++)for(let i=0;i<t.cellsX;i++){
    // Keep both of VANILLAJS's actual face diagonals. The smaller marks
    // below sit slightly above the sampled face and have no collision.
    const faces=t.triangleAt(i,j);
    for(const [a,b,c] of faces){
      const {normal:n}=t.sample((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3);
      const tone=clamp(.5+.33*rng()+n[0]*.73+n[2]*.42+n[1]*.015,0,1);
      tri(land,mix(shade,sun,tone),a,b,c);
    }
    const x=(i+.15+.7*rng())*t.cellSize,z=(j+.15+.7*rng())*t.cellSize;
    const y=floor(x,z),r=.16+rng()*.69;
    const a=[x-r,y-.08,z],b=[x,y+.54*r,z],c=[x+r,y-.08,z],d=[x+.1,y-.1,z+r*.8];
    tri(m,dull,a,b,c);tri(m,light,b,c,d);tri(m,shade,d,b,a);
    if(r>.5){
      for(let k=0;k<4;k++){
        const q=x-.5-rng()*.64,w=z+rng()*.63,h=floor(q,w);
        tri(m,k%2?light:rust,[q,h-.1,w],[q+.28,h-.1,w+.09],[q+.5*rng(),h+rng()*.81+.17,w-.1]);
      }
    }
    const col=mix(shade,sun,rng());
    for(let k=0;k<3;k++){
      const f=x+.9-rng()*1.38,g=z+1-rng()*2;
      tri(m,col,[f-1,floor(f-1,g)+.04,g],[f+.49,floor(f+.49,g-.08)+.05,g-.08],
        [f+.15,floor(f+.15,g+.16)+.03,g+.16]);
    }
  }
  // Low boundary lights border a visual skirt beyond the flying area.
  const edge=(x,z,dx,dz,ox,oz,count)=>{
    for(let i=0;i<count;i++){
      const a=x+i*dx,b=z+i*dz,c=a+dx,d=b+dz,y=floor(a,b),w=floor(c,d);
      const A=[a,y,b],B=[c,w,d],C=[c+ox,w-3,d+oz],D=[a+ox,y-3,b+oz];
      quad(m,mix(shade,sun,.5+.32*rng()),A,B,C,D);
      box(m,dark,a,y-.55,b,.46,2.22,.46);
      box(m,gold,a,y+1.52,b,.52,.44,.52);
      quad(m,gold,[a,y+.72,b],[a,y+.81,b],[c,w+.81,d],[c,w+.72,d]);
    }
  };
  const e=t.cellSize;
  edge(0,0,e,0,0,-70,t.cellsX);edge(0,v,e,0,0,70,t.cellsX);
  edge(0,0,0,e,-70,0,t.cellsZ);edge(u,0,0,e,70,0,t.cellsZ);
  for(const x of [0,u])for(const z of [0,v]){
    const a=x?x+70:-70,b=z?z+70:-70,y=floor(x,z);
    quad(m,mix(shade,sun,.64),[x,y,z],[a,y-3,z],[a,y-3,b],[x,y-3,b]);
  }
  for(const [i,o] of s.ruins.entries())ruin(m,o,floor(o.x+o.w/2,o.z+o.d/2),i+s.stage);
  return {mesh:Float32Array.from(m),land:Float32Array.from(land)};
}
// Tile of wind-carved sand. Apply the fine striations to the terrain
// before structures and instruments, fading out before subpixel aliasing.
function sand(rng){
  const grain=new Uint8Array(512*512);
  for(let x=0;x<512;x++){
    const gust=11*Math.sin(x*TAU/128)+19*Math.cos(x*TAU/512);
    for(let z=0;z<512;z++){
      const ridge=(z+gust)&63;
      grain[(z<<9)|x]=Math.min(22,9*rng()+.1*ridge+(ridge>57?7:0));
    }
  }
  return grain;
}
function texture(f){
  const {s,grain,z,pixels,sin,cos}=f;
  const u=s.x*32,v=s.z*32;
  const x0=32*(sin-U/F*cos),z0=32*(cos+U/F*sin),stepX=32*cos/F,stepZ=-32*sin/F;
  for(let i=W*96;i<pixels.length;){
    for(let x=0;x<W;x++,i++){
      if(z[i]<.035)continue;
      const d=1/z[i],gx=(u+d*(x0+x*stepX))&511,gz=(v+d*(z0+x*stepZ))&511;
      const change=(grain[(gz<<9)|gx]*Math.min(1,1.72-.06*d))|0;
      // Sand palette and fog channels are all brighter than the
      // maximum darkening, so subtraction cannot borrow across bytes.
      pixels[i]-=change*(little?0x010101:0x01010100);
    }
  }
}
function fieldRing(m,s,site,r,color,count){
  function point(a,d){
    const x=clamp(site.x+d*Math.cos(a),0,s.width),z=clamp(site.z+d*Math.sin(a),0,s.depth);
    return [x,ground(s.stage,x,z)+.094,z];
  }
  for(let i=0;i<count;i++){
    const a=TAU*i/count,b=a+.85*TAU/count;
    quad(m,i%3?color:pearl,point(a,r),point(a,r-.53),point(b,r-.53),point(b,r));
  }
}
function rotor(m,color){
  for(let i=0;i<24;i++){
    const a=TAU*i/24,b=a+.23;
    const point=(angle,r,z=0)=>[Math.cos(angle)*r,Math.sin(angle)*r,z];
    quad(m,iron,point(a,10,-.5),point(a,8,-.5),point(b,8,-.5),point(b,10,-.5));
    quad(m,dark,point(a,10,-.5),point(a,10,.5),point(b,10,.5),point(b,10,-.5));
    quad(m,steel,point(a,8,-.5),point(a,8,.5),point(b,8,.5),point(b,8,-.5));
    quad(m,dark,point(a,10,.5),point(a,8,.5),point(b,8,.5),point(b,10,.5));
    for(const z of [-.6,.6]){
      quad(m,color,point(a,9.6,z),point(a,8.8,z),point(b,8.8,z),point(b,9.6,z));
    }
    if(i%2===0){
      quad(m,i%4?color:pearl,point(a,8),point(a+.51,3.2),point(a+.9,3.2),point(b,8));
      quad(m,iron,point(a+.51,3.2),point(a+.51,2.2),point(a+1.04,2.2),point(a+1.04,3.2));
    }
  }
}
function engine(m,color){
  for(const k of [-1,1]){
    beam(m,dark,[k*6,-3,0],[k*7,11,0],1.42,.82);
    beam(m,steel,[k*6,2,-.45],[k*7,10,-.35],.54,.27);
    box(m,color,k*6,3,0,1.55,.48,1.55);
    beam(m,dark,[k*9,17,0],[k*9,29,0],.57,.24);
    box(m,color,k*9,28.7,0,.65,.65,.65);
    box(m,iron,k*6.8,8,0,2,.72,2);
  }
  box(m,color,0,14,0,2,2,2);
}
function portal(m,color){
  for(const k of [-1,1]){
    beam(m,iron,[k*8,-4,0],[k*8,11,0],2.8,2.4);
    beam(m,dark,[k*8,11,0],[k*5,16,0],2.4,2.7);
    box(m,color,k*7,0,0,1.1,11,2.75);
    for(let i=1;i<4;i++)box(m,color,k*8,i*3,0,3,.48,3);
  }
  box(m,dark,0,14,0,12,3,3);
  box(m,color,0,13.5,0,11,.88,3.1);
}

function seed(m,mirror){
  const color=mirror?0xebeede:aqua;
  for(let i=0;i<8;i++){
    const a=TAU*i/8,b=TAU*(i+1)/8,A=[1.44*Math.cos(a),0,1.44*Math.sin(a)],
      B=[1.44*Math.cos(b),0,1.44*Math.sin(b)];
    tri(m,i%2?color:pearl,A,B,[0,2,0]);
    tri(m,i%2?iron:steel,A,B,[0,-1.45,0]);
    if(i%2===0)beam(m,color,A,[A[0]*1.27,1.44,A[2]*1.27],.32,.04);
  }
  if(mirror)box(m,flame,0,.09,0,2.86,.16,1.8);
  else{
    box(m,color,0,-.19,0,3.4,.42,.56);
    box(m,color,0,-.19,0,.56,.42,3.4);
  }
}
function machine(m,e,t,scan){
  if(e.kind==='mirror'&&!scan){seed(m,true);return;}
  const titan=e.kind==='titan',kite=e.kind==='kite',scale=titan?1.87:1;
  const color=e.flash?pearl:e.cool<7?gold:flame;
  const shell=e.flash?pearl:e.kind==='mirror'?steel:0xa43920;
  box(m,dark,0,-1,0,3.1,1.75,2.6);
  box(m,shell,0,.3,0,3.68,.68,2.36);
  box(m,dark,0,.88,0,1.88,.51,1.94);
  for(const k of [-1,1]){
    box(m,color,0,-.24,1.36*k,2.48,.54,.18,0);
    box(m,pearl,0,-.09,1.5*k,1.24,.21,.14,0);
    box(m,shell,1.68*k,-.61,0,.48,.84,1.78);
    if(kite){
      const rise=.81+.48*Math.sin(t*4);
      beam(m,shell,[1.6*k,.55,.42],[3.04*k,rise,-1.3],.84,.35);
      beam(m,dark,[2.84*k,rise,-1.3],[2.51*k,rise+1.6,-1.9],.53,.1);
      box(m,color,2.74*k,rise-.26,-1.31,.52,.3,.84);
      beam(m,steel,[1.13*k,-.47,.55],[2.24*k,-1.84,1.3],.59,.13);
    }else{
      const spread=titan?.44*Math.sin(t*3):0;
      for(const j of [-1,1]){
        const knee=[k*2.05,-.39,.98*j],foot=[k*(2.65+j*spread),-3.42,1.77*j];
        beam(m,iron,[k,-.58,1.02*j],knee,.75,.85);
        beam(m,steel,knee,foot,.66,.2);
        box(m,color,knee[0],-.42,knee[2],.74,.34,.82);
      }
      if(titan){
        beam(m,dark,[k,0,0],[k*2.4,2.61,0],.86,.28);
        box(m,shell,k*1.9,1.52,0,.86,1.2,.88);
        box(m,color,k*1.9,2.34,0,.92,.29,.93);
      }else beam(m,iron,[k,.76,.1],[k*1.6,2.2,.4],.19,.06);
    }
  }
  if(scale!==1)for(let i=0;i<m.length;i+=10)for(let j=1;j<10;j++)m[i+j]*=scale;
}

// One chart and sky are retained across frames. Terrain faces and dressing
// are cached independently from transient marker, player and weather data.
let cache,buffer;
function prepare(s){
  if(!buffer){
    const target=canvas(W,H),ctx=target.getContext('2d'),img=ctx.createImageData(W,H);
    buffer={target,ctx,img,pixels:new Uint32Array(img.data.buffer),z:new Float32Array(W*H)};
  }
  if(cache?.stage!==s.stage){
    const p=basins[s.stage],rng=seededRandom(29367+s.stage*599);
    const meshes=[];
    for(const lamp of [gold,aqua]){
      const hub=[],disc=[],gate=[];
      engine(hub,lamp);rotor(disc,lamp);portal(gate,lamp);
      meshes.push({hub,disc,gate});
    }
    const fields=s.sites.map(site=>[gold,aqua].map((col,index)=>{
      const m=[];
      fieldRing(m,s,site,7,col,28);
      if(index)fieldRing(m,s,site,14,col,36);
      return m;
    }));
    const seedModel=[],exit=[];
    seed(seedModel,false);fieldRing(exit,s,s.exit,6,aqua,18);
    cache={stage:s.stage,sky:backdrop(s.stage,p,rng),...basinMesh(s,p,rng),grain:sand(rng),meshes,
      fields,seedModel,exit,chart:chart(s,p)};
  }
  return {...buffer,...cache,s,cos:Math.cos(s.yaw),sin:Math.sin(s.yaw),fog:basins[s.stage][2]};
}
function terrainScene(c,f,t){
  const {s,meshes}=f;
  f.z.fill(0);f.pixels.fill(0);
  submit(f,f.land);texture(f);submit(f,f.mesh);
  const rotating=[];
  for(const a of s.sites){
    const index=Number(a.online),{hub,disc}=meshes[index];
    const y=ground(s.stage,a.x,a.z),yaw=a.id*.88;
    submit(f,f.fields[a.id][index]);
    submit(f,hub,a.x,y,a.z,yaw);
    const angle=t*(a.online?1.46:.12),co=Math.cos(angle),si=Math.sin(angle);
    for(let i=0;i<disc.length;i+=10){
      rotating[i]=disc[i];
      for(let j=i+1;j<i+10;j+=3){
        rotating[j]=disc[j]*co-disc[j+1]*si;
        rotating[j+1]=disc[j]*si+disc[j+1]*co;
        rotating[j+2]=disc[j+2];
      }
    }
    submit(f,rotating,a.x,y+16.7,a.z,yaw);
  }
  const gate=s.exit,unlocked=s.restored===s.sites.length;
  submit(f,meshes[Number(unlocked)].gate,gate.x,ground(s.stage,gate.x,gate.z),gate.z);
  if(unlocked)submit(f,f.exit);
  for(const a of s.pads)submit(f,f.seedModel,a.x,ground(s.stage,a.x,a.z)+2.5,a.z,t);
  const m=[];
  for(const e of s.enemies){
    m.length=0;machine(m,e,t,s.scan);submit(f,m,e.x,e.y,e.z,e.yaw);
  }
  f.ctx.putImageData(f.img,0,0);
  c.drawImage(f.target,0,0);
}

function chart(s,p){
  const n=220,g=canvas(n,n),c=g.getContext('2d'),side=Math.max(s.width,s.depth);
  rect(c,'#082530',0,0,n,n);
  const u=n/side;
  for(let j=0;j<Math.ceil(s.depth*u);j+=2)for(let i=0;i<Math.ceil(s.width*u);i+=2){
    const h=ground(s.stage,i/u,s.depth-j/u);
    const base=mix(0x12333a,p[6],clamp((h+6)*.026,0,.58));
    rect(c,css(h%2>=0&&h%2<.23?mix(base,0x91cdc5,.21):base),i,j,2,2);
  }
  for(let d=0;d<=side;d+=40){
    rect(c,'#c7ede338',u*d,0,.5,n);rect(c,'#c7ede338',0,u*(s.depth-d),n,.5);
  }
  for(const o of s.ruins){
    rect(c,'#09192a',o.x*u,(s.depth-o.z-o.d)*u,o.w*u,o.d*u);
    rect(c,'#bcb2a6',o.x*u,(s.depth-o.z-o.d)*u,o.w*u,1.6);
  }
  return g;
}
function markers(c,f,t,aim){
  const s=f.s,labels=[];
  for(const p of s.sites){
    const y=ground(s.stage,p.x,p.z),a=project(f,p.x,y+16.7,p.z);
    if(clear(f,a,1.8)){
      const color=p.online?ice:warm;
      wash(c,color,a.x,a.y,clamp(a.k*5,7,64));
      if(!p.online&&s.phase!=='briefing'&&a.y>103&&a.x<792){
        const w=clamp(a.k*6,23,56);
        rect(c,ink+'df',a.x-w*.5,a.y-10,w,20);
        labels.push(a);
        type(c,String(p.id+1).padStart(2,'0'),a.x,a.y+6,17,warm);
      }
    }
  }
  // Reserve the current lock first, then move other labels to a free
  // line. Keep markers out of the heading, radar and controls.
  const targets=aim?[aim,...s.enemies.filter(e=>e!==aim)]:s.enemies;
  for(const e of targets){
    const p=project(f,e.x,e.y,e.z);
    const lock=e===aim,size=e.kind==='titan'?5:2.3;
    if(!clear(f,p,size)&&(!s.scan||!p||p.x<0||p.x>=W||p.y<0||p.y>=H))continue;
    const r=clamp(p.k*size,12,88);
    const mirror=e.kind==='mirror'&&!s.scan,glint=mirror?paper:e.cool<7?warm:red;
    wash(c,glint,p.x,p.y,.98*r);disc(c,paper,p.x,p.y,Math.max(1,r*.09));
    if(s.phase==='briefing'||!lock&&!s.scan&&p.d>110)continue;
    if(p.y<98||p.y>448)continue;
    const x=clamp(p.x,54,906);
    let y=clamp(p.y-r-27,116,410);
    while(y>=116&&labels.some(a=>Math.abs(a.x-x)<93&&Math.abs(a.y-y)<32))y-=32;
    if(y<116||x>748&&y<182||x<205&&y<132)continue;
    labels.push({x,y});
    const label=mirror?'SILVER':e.kind.toUpperCase();
    rect(c,ink+'ed',x-43,y-15,86,24);
    type(c,label+' '+e.hp,x,y+2,15,glint,'center',78);
    rect(c,'#4a3330',x-42,y+9,84,4);
    rect(c,glint,x-42,y+9,84*e.hp/e.max,4);
    if(lock){
      for(const k of [-1,1])line(c,paper,2,p.x+k*r*.64,p.y+r,p.x+k*r,p.y+r,p.x+k*r,p.y+r*.48);
    }
  }
  for(const q of s.pads){
    const p=project(f,q.x,ground(s.stage,q.x,q.z)+2.5,q.z);
    if(!clear(f,p,1.7))continue;
    const r=clamp(p.k*1.4,5,44);
    wash(c,ice,p.x,p.y,2*r);
    line(c,paper,3,p.x-r*.5,p.y,p.x+r*.5,p.y);line(c,paper,3,p.x,p.y-r*.5,p.x,p.y+r*.5);
  }
  for(const b of s.bolts){
    const p=project(f,b.x,b.y,b.z);
    if(!clear(f,p,.07))continue;
    const r=clamp(p.k*.22,3,42);
    const a=project(f,b.x-b.vx,b.y-b.vy,b.z-b.vz);
    if(a)line(c,red,r*.91,a.x,a.y,p.x,p.y);
    wash(c,red,p.x,p.y,4*r);disc(c,'#ff3218',p.x,p.y,r*1.4);disc(c,paper,p.x,p.y,r*.69);
  }
  if(s.shot){
    const b=s.shot,p=project(f,b.x,b.y,b.z);
    const x=p?p.x:U,y=p?p.y:V;
    for(const k of [-1,1]){
      const a=U+k*217;
      plane(c,ice+'a8',a-8,427,x,y,a+8,427);
      line(c,paper,2.4,a,427,x,y);
    }
    wash(c,b.hit?warm:ice,x,y,37);
    if(b.hit)for(let i=0;i<9;i++){
      const a=i*TAU/9+.5*t;
      line(c,warm,3,x+10*Math.sin(a),y+10*Math.cos(a),x+27*Math.sin(a),y+27*Math.cos(a));
    }
  }
}

function instruments(c,s,expanded){
  const size=expanded?424:137,side=Math.max(s.width,s.depth),k=size/side;
  const w=s.width*k,h=s.depth*k,x=expanded?54+(size-w)/2:940-w,y=expanded?58+(size-h)/2:22;
  const scale=expanded?2.4:1;
  if(expanded){
    rect(c,'#031822ef',0,0,W,H);
    type(c,'BASIN '+String(s.stage+1).padStart(2,'0')+'   /   LIVE CHART',54,37,19,ice,'left');
    type(c,'N  ↑',473,37,18,paper,'right');
    type(c,MISSIONS[s.stage].name.toUpperCase(),539,84,26,paper,'left',377);
    for(const [i,[name,color]] of [
      ['◎    Engine • clear linked guards',warm],['◎    Rain • shelter within 14 m',ice],
      ['◆    Arch • exit after all engines',ice],['+    Seed • repair and recharge',paper],
      ['●    Hostile • scan silver mirrors',red],['■    Ruin • blocks flight','#beb4a5'],
    ].entries())type(c,name,539,145+i*38,18,color,'left',365);
    line(c,'#569088',2,539,367,907,367);
    type(c,'Flight continues while the map is open.',539,412,17,paper,'left');
    type(c,'Release Map to return.',539,449,17,ice,'left');
  }
  rect(c,ink+'ee',x-5,y-5,w+10,h+10);
  c.drawImage(cache.chart,0,0,220*s.width/side,220*s.depth/side,x,y,w,h);
  const locate=o=>[x+o.x*k,y+(s.depth-o.z)*k];
  const [a,b]=locate(s),[u,v]=locate(s.exit);
  const color=s.quota===s.restored?ice:'#6a9599';
  plane(c,color,u,v-5*scale,u+5*scale,v,u,v+5*scale,u-5*scale,v);
  for(const p of s.pads){
    const [x,y]=locate(p);
    rect(c,paper,x-3.5*scale,y-scale,7*scale,2*scale);
    rect(c,paper,x-scale,y-3.5*scale,2*scale,7*scale);
  }
  for(const p of s.sites){
    const [x,y]=locate(p),col=p.online?ice:warm;
    if(expanded&&p.online)ring(c,ice+'88',1,x,y,14*k);
    ring(c,col,2,x,y,4*scale);
    if(expanded)type(c,p.id+1,x,y+5,15,col);
    else disc(c,col,x,y,1.5);
  }
  for(const e of s.enemies){
    const [x,y]=locate(e),closed=e.kind==='mirror'&&!s.scan;
    if(expanded&&e.site>=0){
      const [j,l]=locate(s.sites[e.site]);
      line(c,red+'a8',1.4,j,l,x,y);
    }
    disc(c,closed?'#cedfe1':red,x,y,(e.kind==='titan'?3.75:2.32)*scale);
  }
  c.save();c.translate(a,b);c.rotate(s.yaw);
  c.scale(expanded?1.6:1,expanded?1.6:1);
  plane(c,ice+'55',0,0,-18,-19,18,-19);
  plane(c,ink,0,-11,8,8,0,5,-8,8);
  plane(c,paper,0,-8,5,5,0,2,-5,5);c.restore();
}
function wind(c,s,t,reduced){
  const {active,until}=weather(s);
  if(active||until<60){
    rect(c,active?'#123d537d':'#123d5339',0,0,W,H);
    if(active&&!reduced){
      const x=(s.tick*351%710)+100;
      if(s.tick%20<2)line(c,'#cbfff3aa',3,x,0,x-74,77,x-55,76,x-123,166);
    }
  }
  const rain=active||sheltered(s);
  for(let i=0;i<(rain?117:27);i++){
    const x=(((i*317-t*(rain?254:59)-s.yaw*33)%1024)+1024)%1024;
    const y=(i*113+t*(rain?436:7))%520;
    if(rain)line(c,'#d2ffffa1',1.45,x,y,x-7,y+15);
    else if(y>185)line(c,'#fff1ad9c',i%2+1,x,y,x+3+i%5,y);
  }
  if(s.scan){
    rect(c,'#38ffe912',0,0,W,H);
    for(let i=0;i<3;i++){
      const r=reduced?170+i*90:(t*263+i*58)%580;
      ring(c,ice+'55',1.4,U,V,r);
    }
  }
  if(s.shield){
    ring(c,ice+'6a',12,U,V,441);
    ring(c,ice+'56',2,U,V,420);
  }
  if(s.boosted&&!reduced){
    for(let i=0;i<36;i++){
      const a=i*TAU/36,d=218+(i*173+t*650)%288,k=Math.sin(a),q=Math.cos(a);
      line(c,paper+'93',1.5,U+d*k,V+d*q,U+(d+47)*k,V+(d+47)*q);
    }
  }
  if(s.hurt){
    const g=c.createRadialGradient(U,V,144,U,V,492);
    g.addColorStop(0,'#ff382200');g.addColorStop(1,'#ff382291');rect(c,g,0,0,W,H);
  }
}
function skimmer(c,s,t){
  c.save();c.translate(U,Math.sin(4*t)*1.8);
  for(const k of [-1,1]){
    c.save();c.scale(k,1);
    // Split ceramic coil shrouds, intake vanes and instrument recesses.
    plane(c,'#081a25',124,548,174,461,212,415,231,411,271,422,315,461,421,444,489,381,495,548);
    plane(c,'#355059',193,450,211,411,225,403,248,415,253,439);
    plane(c,'#101d29',208,425,210,401,232,398,252,412,257,436);
    plane(c,s.hot?red:ice,213,403,232,401,244,411,218,414);
    plane(c,tint(c,423,535,'#ffd9ab','#af5534','#5f2a28'),158,493,201,426,256,423,349,498,313,549,224,533);
    plane(c,'#7f3729',190,501,211,444,249,443,309,501);
    plane(c,'#442629',238,448,255,444,312,493,301,496);
    line(c,paper,4,185,455,203,429,255,426,271,439);
    for(let i=0;i<4;i++)line(c,ink,4,206+i*9,455,195+i*9,470);
    plane(c,'#324752',249,539,365,476,490,395,496,548);
    plane(c,'#152833',297,543,361,488,487,409,490,547);
    plane(c,'#dab588',372,465,483,382,486,402,374,476);
    line(c,ice,4,399,472,489,411);
    plane(c,'#132630',133,501,202,480,294,506,337,546,101,546);
    if(s.shot)wash(c,ice,222,405,54);
    c.restore();
  }
  plane(c,'#102a32',-229,547,-181,484,-133,459,133,459,181,484,229,547);
  line(c,'#928468',5,-217,525,-177,483,-131,463,131,463,177,483,217,525);
  plane(c,'#041b26',-170,545,-155,488,-126,473,126,473,155,488,170,545);
  const heat=s.hot?red:s.heat>72?warm:ice;
  type(c,s.hot?'VENT':'COIL',0,496,16,heat);
  type(c,'HULL',-133,496,16,paper,'left');
  type(c,'CELL',133,496,16,paper,'right');
  for(const [x,value,col] of [[-114,s.hp,s.hp<31?red:paper],[0,s.heat,heat],[114,s.energy,ice]]){
    type(c,value,x,522,25,col);
    for(let i=0;i<10;i++)rect(c,value>i*10?col:'#254555',x-40+i*8,528,6,7);
  }
  c.restore();
}
function hud(c,s,target){
  const {active,until}=weather(s);
  const secs=Math.ceil((s.limit-s.tick)/HZ),safe=sheltered(s);
  const forecast=active?'SQUALL':'SQUALL '+Math.ceil(until/HZ)+'s';
  plane(c,ink+'ec',0,17,280,17,255,79,0,79);
  rect(c,warm,0,17,6,62);
  type(c,MISSIONS[s.stage].name.toUpperCase(),19,42,21,paper,'left',226);
  type(c,'ENGINES '+s.restored+'/'+s.quota+'   '+secs+'s',19,67,18,secs<20?red:warm,'left');
  const warn=active||until<=60;
  rect(c,warn?'#852e25ec':ink+'dc',0,85,159,30);
  type(c,forecast,18,106,17,warn?paper:ice,'left');
  const goal=s.sites.filter(a=>!a.online).sort((a,b)=>distance(s,a)-distance(s,b))[0]??s.exit;
  const name=goal===s.exit?'ARCH':'ENGINE '+(goal.id+1),col=goal===s.exit?ice:warm;
  const angle=Math.atan2(goal.x-s.x,goal.z-s.z)-s.yaw;
  const gap=Math.ceil(distance(s,goal));
  plane(c,ink+'d8',373,17,587,17,568,54,392,54);
  type(c,name+'  '+gap+' m',U,42,18,col);
  c.save();c.translate(U,73);c.rotate(angle);
  plane(c,ink,0,-17,14,13,0,8,-14,13);
  plane(c,col,0,-12,9,9,0,4,-9,9);c.restore();
  if(goal.progress){
    rect(c,ink,U-98,342,196,34);
    type(c,'RESTORING '+Math.ceil(goal.progress*2.5)+'%',U,365,19,ice);
    rect(c,ice,U-98,377,196*goal.progress/40,5);
  }
  for(const k of [-1,1]){
    line(c,ink,5,U+k*28,V,U+k*14,V);
    line(c,target?red:paper,3,U+k*28,V,U+k*14,V);
  }
  disc(c,ink,U,V,3);disc(c,paper,U,V,1.8);
  if(target)ring(c,red,2,U,V,20);
  const seconds=n=>(n/HZ).toFixed(1)+'s';
  const indicators=[s.scan?'SCAN ×2 '+seconds(s.scan):s.pulseWait?'SCAN '+seconds(s.pulseWait):'SCAN READY',
    s.shield?'GUARD '+seconds(s.shield):safe?'SHELTER':s.boosted?'BOOST':''];
  for(const [i,text] of indicators.entries()){
    if(!text)continue;
    const x=i?853:106;
    rect(c,ink+'db',x-87,360,174,28);
    type(c,text,x,380,17,i?ice:paper);
  }
  instruments(c,s,false);
  if(s.map)instruments(c,s,true);
}
export function draw(c,s,time=0,reduced=false){
  const t=reduced?0:time,f=prepare(s);
  c.save();
  rect(c,css(basins[s.stage][5]),0,0,W,H);
  sky(c,s,f.sky);
  terrainScene(c,f,t);
  const lock=s.phase==='briefing'?null:sight(s).target;
  markers(c,f,t,lock);
  wind(c,s,t,reduced);
  if(s.phase!=='briefing'){
    skimmer(c,s,t);
    hud(c,s,lock);
  }
  c.restore();
}
