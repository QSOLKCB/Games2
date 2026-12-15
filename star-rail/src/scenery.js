// SPDX-License-Identifier: Apache-2.0
import {project} from './game.js';
import {MISSIONS, track} from './missions.js';

const TAU=Math.PI*2;
export function path(c, fill, pts, width=0) {
  c.beginPath();
  for (let i=0;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
  if (width) {
    c.lineWidth=width;
    c.strokeStyle=fill;
    c.stroke();
  } else {
    c.closePath();
    c.fillStyle=fill;
    c.fill();
  }
}
export function circle(c,x,y,r,fill,width=0) {
  c.beginPath();
  c.arc(x,y,r,0,TAU);
  if (width) {
    c.strokeStyle=fill;
    c.lineWidth=width;
    c.stroke();
  } else {
    c.fillStyle=fill;
    c.fill();
  }
}
export function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);
  g.addColorStop(1,color.slice(0,7)+'00');
  circle(c,x,y,r,g);
}

function generator(seed) {
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}
const random=generator(599);
const grid=Float32Array.from({length:65536},random);
function sample(x,y) {
  const u=Math.floor(x), v=Math.floor(y);
  const dx=x-u,dy=y-v;
  const a=dx*dx*(3-2*dx), b=dy*dy*(3-2*dy);
  const i=(u+(v<<8))&65535;
  return (grid[i]*(1-a)+grid[(i+1)&65535]*a)*(1-b)+
    (grid[(i+256)&65535]*(1-a)+grid[(i+257)&65535]*a)*b;
}
function noise(x,y) {
  return sample(x,y)*.53+sample(2*x,2*y)*.25+sample(4*x,4*y)*.13+
    sample(8*x,8*y)*.06+sample(16*x,16*y)*.03;
}

// Bake a density field on a sphere and the distant star plate only when
// changing worlds. Neither consumes simulation randomness or frame time.
function sky(stage) {
  const plate=document.createElement('canvas');
  plate.width=1080;
  plate.height=620;
  const c=plate.getContext('2d'), rng=generator(152+stage);
  const m=MISSIONS[stage], tint=m.color.match(/\w\w/g).map(s=>parseInt(s,16));
  const map=c.createImageData(1080,620), data=map.data;
  for (let y=0;y<620;y++) for (let x=0;x<1080;x++) {
    const i=(1080*y+x)*4;
    const dust=noise(x*.006+stage*8,y*.008+x*.002);
    const band=Math.max(0,1-Math.abs(y-442+x*.256+135*(dust-.5))/330);
    const mass=band*band*(noise(x*.013+stage*12,y*.019+dust*5)+.2)*dust;
    const haze=mass*mass, grain=rng()*3;
    data[i]=5+mass*12+tint[0]*haze*.56+grain;
    data[i+1]=11+mass*51+tint[1]*haze*.55+grain;
    data[i+2]=27+mass*105+tint[2]*haze*.55+grain;
    data[i+3]=255;
  }
  c.putImageData(map,0,0);
  for (let i=0;i<1850;i++) {
    const x=rng()*1080,y=rng()*620,r=rng();
    c.fillStyle=['#b4dbff','#fafaff','#ffe4bd'][i%3];
    c.globalAlpha=.15+.85*r;
    c.fillRect(x,y,r+.55,r+.55);
    if (i%64===0) {
      glow(c,x,y,12,'#72ceff7a');
      c.fillRect(x-4,y,9,.8);
      c.fillRect(x,y-4,.8,9);
    }
  }
  c.globalAlpha=1;
  const px=stage%3===1 ? 257 : 751, py=stage%4===2 ? 295 : 178;
  const r=[144,213,116,184,148][stage%5], tilt=-.26-stage%3*.13;
  glow(c,px,py,r*1.82,m.color+'9a');
  function rings(start) {
    c.save();
    c.translate(px,py);
    c.rotate(tilt);
    for (let j=0;j<52;j++) {
      if ((j>=15&&j<20)||j===38) continue;
      const size=r*(1.28+j*.013);
      c.beginPath();
      c.ellipse(0,0,size,size*.175,0,start,start+Math.PI);
      c.lineWidth=r*.004;
      c.globalAlpha=.15+.5*rng();
      c.strokeStyle=j%5 ? m.color : '#ffefdc';
      c.stroke();
    }
    c.restore();
  }
  const ringed=stage%3!==1;
  if (ringed) rings(Math.PI);
  const disk=c.getImageData(px-r,py-r,2*r,2*r);
  const l=Math.sin(tilt),h=Math.cos(tilt);
  for (let y=-r;y<r;y++) for (let x=-r;x<r;x++) {
    const u=(x*h+y*l)/r, v=(y*h-x*l)/r;
    if (u*u+v*v>=1) continue;
    const w=Math.sqrt(1-u*u-v*v);
    const i=((y+r)*2*r+x+r)*4;
    const a=Math.atan2(u,w), b=Math.asin(v);
    const terrain=noise(a*2+stage,b*4);
    const swirls=noise(a*4+terrain*3,b*(ringed ? 29 : 6)+terrain*1.5);
    const clouds=noise(a*8,b*17+swirls);
    const sun=Math.max(0,.14-u*.82-v*.58+w*.21);
    const rim=(1-w)**3;
    for (let k=0;k<3;k++) {
      const grain=terrain*.54+swirls*.77+clouds*.24;
      const tone=tint[k]*(grain*.9+rim*.55)+Math.max(0,clouds-.56)*275;
      disk.data[i+k]=[10,15,39][k]+sun*tone+rim*(42+sun*125)+rng()*3;
    }
  }
  c.putImageData(disk,px-r,py-r);
  if (ringed) rings(0);
  const sx=px-r*.87,sy=py-r*.49;
  glow(c,sx,sy,96,'#ffd09e7a');
  glow(c,sx,sy,25,'#ffede1fa');
  circle(c,sx,sy,4,'#fff8dc');
  const star=c.createLinearGradient(sx-124,0,sx+124,0);
  star.addColorStop(0,'#ffddaa00'); star.addColorStop(.5,'#fffbea'); star.addColorStop(1,'#ffddaa00');
  c.fillStyle=star;
  c.fillRect(sx-124,sy,248,1.5);
  return plate;
}

const dust=Array.from({length:110},()=>[random()*1300-650,random()*780-390,random()*1570]);
const rocks=Array.from({length:17},()=>Array.from({length:9},()=>.71+random()*.37));
function asteroid(c,cam,x,y,z,r,index,angle) {
  const p=project(cam,x,y,z);
  const size=r*620/z;
  if (p.x < -size || p.x > 960+size || p.y < -size || p.y > 540+size) return;
  const shape=rocks[index%rocks.length];
  const points=shape.map((k,i)=>[p.x+Math.cos(i*TAU/9+angle)*k*size,p.y+Math.sin(i*TAU/9+angle)*k*size]);
  path(c,'#151b31',points.flat());
  const center=[p.x-size*.17,p.y-size*.25];
  for (let i=0;i<9;i++) {
    const [a,b]=points[i], next=points[(i+1)%9];
    const n=(a-p.x+b-p.y)/size;
    const tone=n<-.75 ? '#998586' : n<-.12 ? '#5f596a' : n<.4 ? '#3d3c52' : '#22273b';
    path(c,tone,[a,b,...next,...center]);
    if (n<-.38) path(c,'#edba90ac',[a,b,...next],Math.max(1,size*.032));
  }
}

// A row of buildings is drawn back to front. Draw only the inward faces
// and front bulkhead of each building, with depth-scaled running lights.
function block(c,cam,x,y,z,width,height,depth,accent,code) {
  const near=project(cam,x,y,z), far=project(cam,x,y,z+depth);
  const a=310*width/z, b=310*height/z, u=310*width/(z+depth), v=310*height/(z+depth);
  const k=x<0 ? 1 : -1, l=y<0 ? 1 : -1;
  const x1=near.x+k*a, y1=near.y+l*b, x2=far.x+k*u, y2=far.y+l*v;
  const light=code%3 ? '#455474' : '#62748a';
  path(c,y>0 ? light : '#26304a',[x1,y1,x1-2*k*a,y1,x2-2*k*u,y2,x2,y2]);
  path(c,x<0 ? '#303c59' : '#202b47',[x1,y1,x2,y2,x2,y2-2*l*v,x1,y1-2*l*b]);
  path(c,'#8397ac',[x1,y1,x2,y2],Math.min(3,1000/z));
  if (a>14 && b>8) {
    for (const n of [.22,.42,1.45]) {
      path(c,n===.42 ? accent : '#101829',[x1,y1-l*b*n,x2,y2-l*v*n],Math.min(5,1800/z));
    }
  }
  // Recessed braces and windows pick out nearby walls. The spillway
  // runner projects all the way from the vanishing point to the cockpit.
  if (height>430 && z<1420) {
    const rib=Math.max(1,4700/z);
    path(c,'#0c1528',[x1,y1-l*b*.5,x1,y1-l*b*1.38,x2,y2-l*v*1.38],rib);
    path(c,'#445776',[x1,y1-l*b*1.32,x2,y2-l*v*.55],rib);
    path(c,'#101a30',[x1,y1-l*b*.91,x2,y2-l*v*.91],rib*1.3);
    for (let j=0;j<4;j++) {
      const f=.12+j*.2;
      const sx=x1+(x2-x1)*f, sy=y1+(y2-y1)*f-l*(b+(v-b)*f)*.92;
      path(c,accent,[sx,sy,sx+(x2-x1)*.08,sy],rib*.38);
    }
  }
  if (width>800 && y>0) for (const lane of [-.27,.27]) {
    path(c,'#192436',[near.x+lane*a,y1,far.x+lane*u,y2],8);
    path(c,accent,[near.x+lane*a,y1,far.x+lane*u,y2],1.5);
  }
  c.fillStyle='#121a31';
  c.fillRect(near.x-a,near.y-b,a*2,b*2);
  c.fillStyle=light;
  c.fillRect(near.x-a,y1-l*b*.08,a*2,l*b*.09);
  c.fillRect(x1-k*a*.1,near.y-b,k*a*.1,b*2);
  if (a>7 && b>7) {
    c.fillStyle='#26304a';
    c.fillRect(near.x-a*.76,near.y-b*.73,a*1.53,b*1.46);
    c.fillStyle=code%2 ? '#0c1223' : '#414e62';
    c.fillRect(near.x-a*.54,near.y-b*.5,a*1.12,b*.83);
    if (a>24 && b>24) {
      c.fillStyle='#131c32';
      for (let j=-1;j<=1;j++) c.fillRect(near.x-a*.42,near.y-b*.08+j*b*.22,a*.83,b*.13);
      c.fillStyle='#7c9aad';
      c.fillRect(near.x-a*.72,near.y+b*.53,a*.31,b*.055);
      c.fillRect(near.x+a*.3,near.y+b*.53,a*.31,b*.055);
    }
    c.fillStyle=accent;
    c.fillRect(x1-k*a*.26,y1-l*b*.33,-k*a*.52,-l*Math.max(1,b*.11));
  }
}

function arch(c,cam,z,index,accent) {
  const p=project(cam,0,0,z), r=620/z;
  const pts=[];
  for (let i=0;i<=12;i++) {
    const a=(i+.5)*TAU/12+index*.021;
    pts.push(p.x+Math.cos(a)*r*416,p.y+Math.sin(a)*r*318);
  }
  path(c,'#111931',pts,r*48);
  path(c,'#536583',pts,r*35);
  path(c,'#253353',pts,r*28);
  for (let i=0;i<24;i+=2) {
    const [x,y,a,b]=pts.slice(i,i+4);
    path(c,i%6 ? accent : '#e8fafb',[x,y,x+(a-x)*.28,y+(b-y)*.28],r*6);
  }
}

export function scenery(c,s,cam,plate,reduced) {
  if (plate.stage!==s.stage) {
    plate.image=sky(s.stage);
    plate.stage=s.stage;
  }
  c.drawImage(plate.image,-60+cam.yaw*.24,-40+(cam.y-255)*.38);
  const scene=track(s).scene;
  const speed=reduced ? 5 : s.jump ? 210 : 23;
  c.lineWidth=1.2;
  c.strokeStyle=s.jump ? '#b3fcff99' : '#d2f6ff68';
  c.beginPath();
  for (const [x,y,offset] of dust) {
    const z=80+(offset+1580-s.distance%1580)%1580;
    const a=project(cam,x,y,z), b=project(cam,x,y,z+speed);
    c.moveTo(a.x,a.y);
    c.lineTo(b.x,b.y);
  }
  c.stroke();
  const separation=scene==='cut' ? 235 : 305;
  const row=Math.floor(s.distance/separation), phase=s.distance%separation;
  for (let i=7;i>=1;i--) {
    const z=i*separation-phase, n=i+row+s.stage*41;
    if (z<60) continue;
    c.globalAlpha=Math.min(1,Math.max(.12,(2280-z)/1140));
    const side=n%2 ? 1 : -1;
    const accent=n%3 ? '#61e2ff' : '#ffc072';
    if (scene==='belt') {
      for (let j=0;j<5;j++) {
        const angle=n*7.32+j*TAU/5;
        const dist=323+(n+j*17)%7*35;
        asteroid(c,cam,Math.cos(angle)*dist*1.25, Math.sin(angle)*dist*.8,
          z+j*36,37+(n+j*79)%66,n+j,s.tick*.005+j);
      }
    } else if (scene==='orbit') {
      if (n%4===0 && z>250) arch(c,cam,z,n%7,accent);
      else if (n%4) {
        block(c,cam,side*510,233,z,195,272,220,accent,n);
        block(c,cam,side*445,45,z,106,114,186,accent,n);
        asteroid(c,cam,-side*396,n%7*67-209,z,67,n,n+s.tick*.004);
      }
    } else if (scene==='cut') {
      block(c,cam,0,375,z,865,148,separation,'#f59461',n);
      for (const k of [-1,1]) {
        block(c,cam,k*464,71,z,178,510+n%3*115,separation,'#ff945b',n);
        block(c,cam,k*353,180,z,133,142,168,accent,n);
      }
    } else if (scene==='spire') {
      block(c,cam,side*340,140,z,65,820,90,accent,n);
      for (const y of [-203,-104,227]) block(c,cam,side*340,y,z-16,185,55,125,accent,n);
      if (n%3===1) block(c,cam,0,-295,z,846,96,60,accent,n);
    } else {
      for (const k of [-1,1]) {
        block(c,cam,k*475,side*193,z,273,412,245,'#ee624b',n);
        block(c,cam,k*373,side*208,z-17,163,133,90,'#ffcb63',n);
      }
      if (n%3===0) block(c,cam,0,side*249,z,966,112,183,'#ffad4e',n);
    }
  }
  c.globalAlpha=1;
}
