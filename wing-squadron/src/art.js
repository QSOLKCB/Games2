// SPDX-License-Identifier: Apache-2.0
// Solstice Wing. Scene geometry lives in ship space, with a positive
// longitudinal station toward the nose. The camera looks down world −Z
// at rest. No camera, scenery or cutscene time is written into the flight.
import {add,subtract,scale,normalize,cross,rotate,seededRandom,clamp}
  from '../vendor/vanillajs/modules/math/index.js';

const tau=Math.PI*2, ice='#86efff', pale='#f4faff', gold='#ffb454', rose='#ff4884', voidBlue='#080c24';
const width=960,height=540,near=.8;
const right=[1,0,0],up=[0,1,0],ahead=[0,0,-1];
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function basis(forward) {
  const r=normalize(cross(forward,Math.abs(forward[1])>.998?[0,0,1]:up));
  return {r,u:cross(r,forward),f:forward};
}
function bank({r,u,f},angle){
  const a=Math.sin(angle),b=Math.cos(angle);
  return {r:subtract(scale(r,b),scale(u,a)),u:add(scale(u,b),scale(r,a)),f};
}
function orient(frame,p){
  return [dot(frame.r,p),dot(frame.u,p),dot(frame.f,p)];
}
function relative(camera,p){
  return orient(camera,subtract(p,camera.eye));
}
function project(camera,p) {
  const k=camera.focal/p[2];
  return [480+k*p[0],camera.cy-k*p[1]];
}
function cameraFor(ship,view,t,movie) {
  const q=ship.orientation,base={r:rotate(q,right),u:rotate(q,up),f:rotate(q,ahead)};
  if(movie) {
    const sweep=.54+.35*Math.sin(t*.41),d=36+4*Math.sin(t*.32);
    const from=add(scale(base.r,d*Math.sin(sweep)),scale(base.f,-d*Math.cos(sweep)));
    const eye=add(ship.position,add(from,scale(base.u,11+3*Math.sin(t*.44))));
    const aim=add(ship.position,add(scale(base.f,7),scale(base.u,3)));
    const f=normalize(subtract(aim,eye)),r=normalize(cross(f,base.u));
    return {eye,base,f,r,u:cross(r,f),cy:263,focal:577};
  }
  const cockpit=view==='cockpit';
  const eye=cockpit?ship.position:add(ship.position,subtract(scale(base.u,16.45),scale(base.f,53)));
  return {...base,eye,base,cy:cockpit?270:248,focal:cockpit?494:540};
}

function canvas(w,h){
  const image=document.createElement('canvas');
  image.width=w;image.height=h;
  return image;
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function stroke(c,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function line(c,x,y,X,Y,color,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);stroke(c,color,width);
}
function disk(c,x,y,r,fill,edge,w=1){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge)stroke(c,edge,w);
}
function arc(c,x,y,r,a,b,color,w){
  c.beginPath();c.arc(x,y,r,a,b);stroke(c,color,w);
}
function path(c,d,fill,edge,w=1){
  const shape=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(shape);}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(shape);}
}
function glow(c,x,y,r,color,intensity=1) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.31,color+'71');g.addColorStop(1,color+'00');
  const a=c.globalAlpha;c.globalAlpha*=intensity;
  rect(c,x-r,y-r,2*r,2*r,g);c.globalAlpha=a;
}
function ray(c,a,b,color,w) {
  line(c,...a,...b,color+'35',w*3.8);
  line(c,...a,...b,color,w*1.7);
  line(c,...a,...b,pale,w*.63);
}

// Per-sector art direction: cloud tones, atmosphere, surface minerals,
// position relative to the sortie heading, angular radius and ring tilt.
const skies=[
  ['#395698','#cf557a','#8af5ff','#207fae',-.55,.35,.34,-.32],
  ['#304697','#613684','#ffdf9b','#c05638',.65,-.41,.42,.3],
  ['#25476a','#258f96','#ffb6db','#a64e91',-.37,-.56,.44,0],
  ['#502c64','#b3415a','#a5e4ff','#4a65ad',.58,.23,.21,-.5],
  ['#28367b','#8a58bc','#8cffe3','#127890',-.78,.13,.42,.6],
  ['#65295c','#ec7139','#ffe698','#ac433c',.09,.67,.42,0],
  ['#224876','#476ade','#ddd9ff','#6041a7',.62,.12,.3,-.7],
  ['#1c6479','#46328d','#ffaaa9','#ac2979',-.44,.45,.26,.2],
  ['#722960','#4a3480','#99f2fa','#198b9c',.08,-.81,.54,0],
  ['#373c92','#dd4766','#ffdd92','#a34763',-.51,.42,.4,-.53]
];
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
function texture(random) {
  const data=Float32Array.from({length:65536},random);
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),a=i+256*j&65535;
    let u=x-i,v=y-j;
    u*=u*(3-2*u);v*=v*(3-2*v);
    return (data[a]*(1-u)+data[a+1&65535]*u)*(1-v)+
      (data[a+256&65535]*(1-u)+data[a+257&65535]*u)*v;
  };
}

// The six faces sample the same continuous direction field. Each pixel
// of the low-frequency cloud layer is addressed by a world ray, so roll,
// pitch and a full turn do not reveal a seam or a flat scrolling panel.
function clouds(stage,noise) {
  const a=rgb(skies[stage][0]),b=rgb(skies[stage][1]);
  const fields=[];
  for(let side=0;side<6;side++){
    const bytes=new Uint8ClampedArray(256*256*4);
    for(let row=0,k=0;row<256;row++){
      const u=(row+.5)/128-1;
      for(let col=0;col<256;col++){
        const v=(col+.5)/128-1;
        const face=side%2?-1:1,m=1/Math.sqrt(1+u*u+v*v);
        const x=(side<2?face:v)*m,y=(side<2?v:side<4?face:u)*m,z=(side<4?u:face)*m;
        const p=4.7*x+2.6*z,q=4.1*y-2.9*z;
        const w=noise(p,q)+.19*noise(p*4,q*4);
        const dust=noise(2*p+3*w,q*1.6)+.61*noise(p*7+1.9*w,q*7)+.33*noise(p*17,q*18);
        const bend=.72*y+(stage%2?.35:-.35)*x+.13*z+.51*(w-.52);
        const band=Math.max(0,1-Math.abs(bend)*2.6);
        const factor=.14+band*band*(.22+dust*dust*.25);
        const k1=noise(p*.47+1.36,q*.48)*factor,k2=factor-k1;
        const r=Math.min(255,3+k1*a[0]+k2*b[0]);
        const g=Math.min(255,5+k1*a[1]+k2*b[1]);
        const blue=Math.min(255,19+k1*a[2]+k2*b[2]);
        bytes[k++]=r;bytes[k++]=g;bytes[k++]=blue;bytes[k++]=255;
      }
    }
    fields.push(new Uint32Array(bytes.buffer));
  }
  return fields;
}

function paintClouds(c,camera,sky){
  const {fields,layer,pixels,target,layerCtx}=sky;
  const {focal,r,u,f,cy}=camera;
  const pose=[focal,cy,...f,...r,...u];
  if(sky.last?.every((v,i)=>v===pose[i])){
    c.drawImage(layer,0,0,width,height);
    return;
  }
  sky.last=pose;
  const w=layer.width,h=layer.height,dx=width/w,dy=height/h;
  const rx=r[0]*dx,ry=r[1]*dx,rz=r[2]*dx;
  const bx=f[0]*focal-r[0]*(480-.5*dx),by=f[1]*focal-r[1]*(480-.5*dx),bz=f[2]*focal-r[2]*(480-.5*dx);
  for(let j=0,k=0;j<h;j++){
    const a=cy-(j+.5)*dy;
    let x=bx+a*u[0],y=by+a*u[1],z=bz+a*u[2];
    for(let i=0;i<w;i++,x+=rx,y+=ry,z+=rz){
      const ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z);
      let face,p,q;
      if(ax>=ay&&ax>=az){face=x>0?0:1;p=y/ax;q=z/ax;}
      else if(ay>=az){face=y>0?2:3;p=x/ay;q=z/ay;}
      else{face=z>0?4:5;p=x/az;q=y/az;}
      const column=Math.min(255,128+128*p|0),row=Math.min(255,128+128*q|0);
      target[k++]=fields[face][column+256*row];
    }
  }
  layerCtx.putImageData(pixels,0,0);
  c.drawImage(layer,0,0,width,height);
}

function planet(stage,noise) {
  const [, ,atmosphere,stone,x,y,angle,tilt]=skies[stage];
  const body=rgb(stone),light=rgb(atmosphere);
  const map=canvas(928,680),c=map.getContext('2d'),r=230;
  const face=canvas(2*r,2*r),ctx=face.getContext('2d'),pixels=ctx.createImageData(2*r,2*r);
  const data=pixels.data,rot=.3*Math.cos(stage),sn=Math.sin(rot),cs=Math.cos(rot);
  const sun=x>0?-1:1;
  for(let j=0,k=0;j<r*2;j++){
    for(let i=0;i<r*2;i++,k+=4){
      const a=(i+.5)/r-1,b=(j+.5)/r-1,q=1-a*a-b*b;
      if(q<0)continue;
      const z=Math.sqrt(q),u=4*(a*cs+b*sn)+z*2,v=(b*cs-a*sn)*5;
      const flow=noise(u,v)+.31*noise(u*5,v*4)+.08*noise(u*16,v*14);
      const curl=stage%3===2?2*v+flow:6*v+flow*2.7;
      const cloud=noise(2*u,curl)+.4*noise(6*u,curl*3)+.19*noise(u*14,curl*6);
      const shade=.78*a*sun-.44*b-.34*z;
      const diffuse=.056+Math.max(0,shade);
      const edge=Math.exp(-z*7)*(.73+.88*Math.max(0,shade));
      const haze=clamp((cloud+.33*flow-.86)*1.65,0,.7);
      const glow=shade<-.15&&flow>.77&&noise(i,j)>.978?.64:0;
      for(let h=0;h<3;h++){
        const base=body[h]*(1-haze)+light[h]*haze;
        data[k+h]=[5,10,33][h]+base*diffuse*(.7+.54*flow)+light[h]*edge+glow*[255,190,96][h];
      }
      data[k+3]=q*28000;
    }
  }
  ctx.putImageData(pixels,0,0);
  c.translate(464,340);
  function rings(front){
    c.save();c.rotate(tilt);
    for(let k=0;k<56;k++){
      if(k>14&&k<19||k===41)continue;
      const size=r*(1.3+k*.011);
      c.beginPath();
      c.ellipse(0,0,size,size*.215,0,front?0:Math.PI,front?Math.PI:tau);
      stroke(c,(stage%2?gold:atmosphere)+(k%5?'55':'9b'),k<23?2.8:1.6);
    }
    c.restore();
  }
  if(tilt)rings(false);
  c.save();c.shadowColor=atmosphere;c.shadowBlur=35;
  c.drawImage(face,-r,-r);c.restore();
  glow(c,r*.86*sun,-r*.5,97,atmosphere,.33);
  if(tilt)rings(true);
  return {map,dir:normalize([x,y,-1]),size:Math.tan(angle)/r};
}

function scenery(stage){
  const random=seededRandom(stage*217+73049),noise=texture(random);
  const layer=canvas(320,180),layerCtx=layer.getContext('2d');
  const pixels=layerCtx.createImageData(layer.width,layer.height);
  const stars=[],dust=[],belt=[];
  for(let i=0;i<3500;i++){
    const y=random()*2-1,t=random()*tau,l=Math.sqrt(1-y*y);
    stars.push([l*Math.sin(t),y,l*Math.cos(t),random()]);
  }
  for(let i=0;i<330;i++)dust.push([random()*260,random()*260,random()*260]);
  for(let i=0;i<170;i++) {
    const x=(random()-.5)*3800,z=(random()-.5)*3500;
    const y=(stage%2?.32:-.32)*x+(random()-.5)*300;
    const size=2+random()**5*24;
    belt.push({p:[x,y,z],size,angle:random()*tau,spin:.03+random()*.09});
  }
  const sun=normalize([stage%2?-.68:.62,.18+.08*Math.sin(stage),-1]);
  return {stage,layer,layerCtx,pixels,target:new Uint32Array(pixels.data.buffer),stars,dust,belt,sun,
    fields:clouds(stage,noise),globe:planet(stage,noise)};
}

function sphere(c,cam,sky){
  paintClouds(c,cam,sky);
  for(const star of sky.stars){
    const z=dot(cam.f,star);
    if(z<.44)continue;
    const x=480+cam.focal*dot(cam.r,star)/z;
    if(x<-10||x>970)continue;
    const y=cam.cy-cam.focal*dot(cam.u,star)/z;
    if(y<-10||y>550)continue;
    const k=star[3],r=.55+k*k*1.5;
    const tint=k>.97?gold:k>.79?ice:pale;
    if(k>.947){
      glow(c,x,y,10,tint,.36);
      line(c,x-6,y,x+6,y,tint+'91');
      line(c,x,y-4,x,y+4,tint+'91');
    }
    rect(c,x,y,r,r,k<.6?'#c4eaff88':tint);
  }
  const sun=orient(cam,sky.sun);
  if(sun[2]>.42){
    const [x,y]=project(cam,sun),r=sky.stage%3===0?34:23;
    glow(c,x,y,218,'#ff743d',.78);
    glow(c,x,y,96,gold);
    const burst=c.createLinearGradient(x-225,y,x+225,y);
    burst.addColorStop(0,'#ff954800');burst.addColorStop(.5,'#fffec4');burst.addColorStop(1,'#ff954800');
    rect(c,x-225,y-2,450,4,burst);
    disk(c,x,y,r,'#fffbcf','#ffaa46',2);
    disk(c,x,y,r*.83,pale);
    for(let i=0;i<9;i++){
      const a=i*2.3;
      arc(c,x,y,r+3+i%4,a,a+.37,'#ffda6f',1.3);
    }
  }
  const {dir,size,map}=sky.globe,axis=orient(cam,dir);
  const [a,b,z]=axis;
  if(z>.2){
    const [x,y]=project(cam,axis),k=cam.focal*size/z;
    const pole=orient(cam,up);
    c.save();c.translate(x,y);
    c.rotate(Math.atan2(pole[0]*z-a*pole[2],pole[1]*z-b*pole[2]));
    c.scale(k,k);c.drawImage(map,-464,-340);c.restore();
  }
}

// Small particles repeat around the pilot. Larger fragments occupy
// distinct world coordinates. Fade them out before they obscure a ship.
function debris(c,cam,sky,t,velocity){
  c.save();
  for(const rock of sky.belt){
    const p=relative(cam,rock.p);
    if(p[2]<190)continue;
    const [x,y]=project(cam,p),size=cam.focal*rock.size/p[2];
    if(x<-size||x>960+size||y<-size||y>540+size)continue;
    c.save();c.translate(x,y);c.rotate(rock.angle+rock.spin*t);
    c.scale(size,size);c.globalAlpha=Math.min(.88,(p[2]-190)/270);
    path(c,'M-1-.2L-.6-.8L.1-.95L.85-.4L1 .34L.23 .78L-.8 .51Z','#13172e','#827ea6',.06);
    path(c,'M-1-.2L-.6-.8L.1-.95L.85-.4L.27-.16L-.23-.28Z','#778097');
    path(c,'M-1-.2L-.23-.28L.23 .78L-.8 .51Z','#33435b');
    path(c,'M.27-.16L.85-.4L1 .34L.65 .22Z','#54496a');
    c.restore();
  }
  c.globalAlpha=.55;
  const [lateral,vertical,forward]=orient(cam,velocity);
  c.beginPath();
  for(const d of sky.dust){
    const p=d.map((v,i)=>v-cam.eye[i]-260*Math.round((v-cam.eye[i])/260));
    const z=dot(cam.f,p);
    if(z<9||z>120)continue;
    const k=cam.focal/z,x=480+k*dot(cam.r,p),y=cam.cy-k*dot(cam.u,p);
    if(x<0||x>960||y<0||y>540)continue;
    const f=cam.focal/(z+Math.max(0,forward*.018));
    c.moveTo(x,y);
    c.lineTo(481+(dot(cam.r,p)+lateral*.018)*f,cam.cy-(dot(cam.u,p)+vertical*.018)*f);
  }
  stroke(c,'#c5fbff',1.3);c.restore();
}

// Hulls are built from hexagonal transverse frames, armour panels and
// fins. Keep the silhouette at distance and omit the small trim pieces.
const skins={
  alloy:['#b3c9ee','#f6fffb','#c0d5e7','#5b739f','#263962','#5e83ad'],
  orange:['#fa6732','#ffd568','#ff9130','#b23529','#6e263b','#f56a2c'],
  teal:['#36bfc9','#8fffec','#52dfe8','#167099','#0f426f','#197c9d'],
  slate:['#495575','#657898','#394263','#2b294b','#0a1029','#131f42'],
  metal:['#656aa2','#8783bc','#6c4178','#40345e','#221639','#352451'],
  red:['#ca2553','#ff8d95','#ff356b','#ac2055','#6b0f48','#e32d62'],
  canopy:['#175289','#72feff','#2c92b6','#18405d','#16172c','#202656']
};
function craft(kind,detail){
  const points=[],faces=[],jets=[];
  function vertex(v){return points.push(v)-1;}
  function polygon(vertices,color) {
    faces.push({ids:vertices.map(vertex),color});
  }
  // Sections use station, half-width, half-height and optional centre rise.
  function loft(x,y,color,frames) {
    const bands=skins[color];
    let prior;
    for(const [z,w,h,rise=0] of frames){
      const v=y+rise;
      const row=[[x-w,v,z],[x-w*.55,v+h,z],[x+w*.55,v+h,z],
        [x+w,v,z],[x+w*.55,v-h,z],[x-w*.55,v-h,z]].map(vertex);
      if(!prior)faces.push({ids:row,color:bands[5]});
      else for(let i=0;i<6;i++){
        const n=(i+1)%6;
        faces.push({ids:[prior[i],prior[n],row[n],row[i]],color:bands[i]});
      }
      prior=row;
    }
    faces.push({ids:prior,color:bands[1]});
  }
  function blade(side,shape,color,thick=.055){
    const top=shape.map(([x,y,z])=>[x*side,y,z]);
    const base=top.map(([x,y,z])=>[x,y-thick,z]);
    polygon(top,skins[color][2]);polygon(base,skins[color][4]);
    for(let i=0;i<top.length;i++){
      const n=(i+1)%top.length;
      polygon([top[i],top[n],base[n],base[i]],skins[color][i%3?0:1]);
    }
  }
  function jet(x,y,z,size,color){jets.push({p:[x,y,z],size,color});}
  if(kind==='player'||kind==='wing'){
    const stripe=kind==='player'?'orange':'teal';
    loft(0,0,'alloy',[[-.7,.24,.17],[-.1,.27,.2],[.72,.13,.1],[1.24,.024,.045]]);
    loft(0,.157,'canopy',[[-.32,.105,.073],[.06,.155,.155],[.57,.065,.04,-.056]]);
    for(const i of [-1,1]){
      blade(i,[[.12,.1,.64],[1.17,.04,-.52],[1.11,.035,-.7],[.23,.09,-.39]],'alloy',.114);
      blade(i,[[.73,.088,-.023],[1.16,.05,-.525],[1.1,.049,-.68],[.67,.086,-.24]],stripe,.038);
      blade(i,[[.36,.11,-.3],[.62,.52,-.95],[.61,.52,-1.11],[.34,.08,-.78]],stripe,.08);
      loft(.34*i,.015,stripe,[[-.82,.156,.145],[-.42,.165,.152],[.418,.054,.061]]);
      loft(.34*i,.015,'slate',[[-.98,.117,.108],[-.76,.145,.128]]);
      jet(.34*i,.015,-1,.123,ice);
      if(detail){
        loft(1.10*i,.037,'slate',[[-.83,.05,.065],[-.48,.066,.063],[-.21,.027,.034]]);
        loft(.34*i,.155,'alloy',[[-.66,.078,.03],[-.13,.071,.022],[.16,.03,.02,-.041]]);
        blade(i,[[.31,.13,-.33],[.425,.15,-.35],[.45,.37,-.83],[.385,.34,-.74]],'alloy',.018);
        for(let n=0;n<3;n++){
          const x=.34*i,z=-.66+n*.108;
          polygon([[x-.059,.19,z],[x+.059,.19,z],[x+.059,.19,z+.047],[x-.059,.19,z+.047]],'#293650');
        }
        // High contrast stripes on the tail, louvres and wing root.
        blade(i,[[.53,.401,-.856],[.571,.456,-.97],[.553,.46,-.883],[.504,.39,-.748]],'slate',.01);
        blade(i,[[.815,.075,-.177],[.915,.07,-.284],[.847,.07,-.456],[.771,.074,-.388]],'alloy',.014);
        for(const side of [-1,1]){
          const x=(.34+side*.078)*i;
          loft(x,.14,'slate',[[-.82,.023,.017],[-.59,.026,.018]]);
        }
        jet(i*1.1,.037,-.84,.033,gold);
      }
    }
    jet(0,.025,-.73,.095,'#ff8b39');
  }else if(kind==='ferry'){
    loft(0,0,'slate',[[-1,.33,.23],[.69,.32,.24],[1.17,.165,.12]]);
    loft(0,.23,'alloy',[[.3,.3,.085],[.71,.36,.21],[1.13,.132,.04,-.08]]);
    loft(0,.38,'canopy',[[.63,.27,.046],[.84,.18,.02,-.02]]);
    for(const i of [-1,1]){
      for(let n=0;n<4;n++){
        const z=-.83+n*.31;
        loft(i*.31,.02,n===2?'teal':'orange',[[z,.23,.27],[z+.264,.23,.26]]);
      }
      loft(i*.29,-.045,'alloy',[[-1.1,.17,.17],[-.83,.195,.19]]);
      jet(i*.29,-.045,-1.11,.155,'#89fbcc');
    }
  }else if(kind==='citadel'){
    loft(0,0,'metal',[[-.99,.43,.29],[-.28,.79,.43],[.68,.53,.36],[1.2,.16,.17]]);
    for(const i of [-1,1]){
      loft(.64*i,.04,'slate',[[-1.22,.19,.17],[-.32,.41,.32],[.65,.29,.24],[1,.083,.085]]);
      blade(i,[[.84,.16,.42],[1.25,.12,.08],[1.4,.15,-.76],[.84,.15,-.83]],'red',.32);
      jet(.64*i,.04,-1.23,.18,rose);
      for(let n=0;n<4;n++){
        const z=-.9+n*.39;
        loft(.59*i,.29,'metal',[[z,.24,.085],[z+.316,.24,.125]]);
        if(detail)loft(.57*i,.407,'red',[[z+.16,.17,.027],[z+.26,.17,.024]]);
      }
      for(const y of [-1,1]){
        blade(i,[[.33,.1*y,.45],[.22,.23*y,-.64],[.45,.58*y,-.5],[.4,.56*y,.26]],'metal',.075);
        loft(.43*i,y*.52,'red',[[-.52,.051,.056],[.22,.062,.064]]);
      }
    }
    loft(0,.04,'red',[[.95,.18,.16],[1.26,.065,.075]]);
    loft(0,.44,'slate',[[-.72,.22,.16],[-.54,.21,.36],[.18,.13,.072]]);
    jet(0,0,-1.03,.23,'#ff643d');
  }else{
    const ram=kind==='ram',sickle=kind==='sickle';
    loft(0,0,'metal',[[-.78,.3,.18],[-.2,ram?.64:.31,ram?.38:.23],[.83,.107,.13]]);
    loft(0,.066,'red',[[.22,ram?.36:.2,.14],[.9,.089,.053]]);
    for(const i of [-1,1]){
      if(sickle){
        blade(i,[[.1,.14,.1],[1.22,.08,.76],[.74,.21,-.29],[.29,.1,-.66]],'red',.18);
        blade(i,[[.86,.14,.44],[1.22,.08,.76],[.72,.21,-.29]],'metal',.05);
      }else if(ram){
        loft(i*.53,0,'red',[[-.76,.24,.22],[.43,.34,.32],[.71,.17,.2]]);
        blade(i,[[.22,.22,.21],[.49,.65,-.19],[.63,.71,-.82],[.47,.17,-.61]],'metal',.15);
      }else{
        blade(i,[[.13,.06,.64],[1.02,.49,-.97],[.21,.09,-.49]],'red',.15);
        blade(i,[[.1,-.05,.15],[.51,-.47,-.82],[.23,-.08,-.39]],'metal',.1);
      }
      jet((ram?.54:.18)*i,0,-.8,.121,rose);
    }
  }
  return {points,faces,jets};
}
const models=new Map();
function model(kind,detail){
  const id=kind+(detail?'+':'');
  if(!models.has(id))models.set(id,craft(kind,detail));
  return models.get(id);
}

function mixNear(a,b) {
  const t=(near-a[2])/(b[2]-a[2]);
  return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),near];
}
function clip(points) {
  const output=[];
  let a=points.at(-1);
  for(const b of points){
    if((a[2]<near)!==(b[2]<near))output.push(mixNear(a,b));
    if(b[2]>=near)output.push(b);
    a=b;
  }
  return output;
}
function beam(c,cam,a,b,tint,w){
  if(a[2]<near&&b[2]<near)return;
  const start=a[2]<near?mixNear(a,b):a;
  const end=b[2]<near?mixNear(b,a):b;
  ray(c,project(cam,start),project(cam,end),tint,w);
}
function vehicle(c,cam,actor,center,t,hero){
  const {radius,kind}=actor;
  if(center[2]+radius*1.6<=near)return;
  const apparent=cam.focal*radius/Math.max(near,center[2]);
  if(center[2]>radius*2){
    const [x,y]=project(cam,center);
    const margin=3*apparent;
    if(x<-margin||x>960+margin||y<-margin||y>540+margin)return;
  }
  const mesh=model(kind,apparent>27),frame=hero?bank(cam.base,actor.bank*.54):basis(actor.dir);
  const [r,u,f]=[frame.r,frame.u,frame.f].map(v=>scale(orient(cam,v),radius));
  const transform=([x,y,z])=>[
    center[0]+r[0]*x+u[0]*y+f[0]*z,
    center[1]+r[1]*x+u[1]*y+f[1]*z,
    center[2]+r[2]*x+u[2]*y+f[2]*z
  ];
  const jets=mesh.jets.map(jet=>({...jet,p:transform(jet.p)}));
  const tail=actor.boost?1.48:.53+.068*Math.sin(t*17+center[2]);
  for(const {p,size,color} of jets){
    const end=subtract(p,scale(f,tail*size*6));
    if(Math.min(p[2],end[2])<=near)continue;
    const [x,y]=project(cam,p),[X,Y]=project(cam,end);
    const w=clamp(apparent*size,1,28);
    const g=c.createLinearGradient(x,y,X,Y);
    g.addColorStop(0,pale);g.addColorStop(.26,color+'bb');g.addColorStop(1,color+'00');
    const length=Math.hypot(X-x,Y-y)||1;
    const u=w*(Y-y)/length,v=w*(x-X)/length;
    c.beginPath();c.moveTo(x-u,y-v);c.lineTo(X,Y);c.lineTo(x+u,y+v);
    c.fillStyle=g;c.fill();
    line(c,x,y,X,Y,g,w*.62);
  }
  const points=mesh.points.map(transform);
  const projected=points.map(p=>p[2]>=near?project(cam,p):null);
  const faces=[];
  for(const face of mesh.faces){
    let depth=0,clipped=false;
    for(const id of face.ids){
      depth+=points[id][2];
      if(!projected[id])clipped=true;
    }
    const screen=clipped?clip(face.ids.map(i=>points[i])).map(p=>project(cam,p)):face.ids.map(i=>projected[i]);
    if(screen.length>=3)faces.push({depth:depth/face.ids.length,screen,color:face.color});
  }
  faces.sort((a,b)=>b.depth-a.depth);
  for(const {screen,color} of faces){
    c.beginPath();c.moveTo(...screen[0]);
    for(let i=1;i<screen.length;i++)c.lineTo(...screen[i]);
    c.closePath();
    c.fillStyle=!hero&&actor.hit>2?'#ffd8cf':color;c.fill();
    stroke(c,apparent>22?'#080d2766':color,.7);
  }
  if(f[2]>0){
    for(const {p,size,color} of jets){
      if(p[2]<near)continue;
      const [x,y]=project(cam,p),w=clamp(cam.focal*radius*size/p[2],1,33);
      if(w>6){
        disk(c,x,y,w*1.05,'#0b1a33','#617090',1.5);
        for(let i=0;i<6;i++)arc(c,x,y,w*.9,i*tau/6,i*tau/6+.7,color,1.65);
      }
      glow(c,x,y,w*(actor.boost?4.6:2.5),color,.68);
      disk(c,x,y,w*.59,pale,color,1.5);
    }
  }
}

function beacon(c,cam,actor,v,t){
  const tint=actor.name==='Dawn'?gold:ice;
  const frame=basis(actor.dir);
  const r=scale(orient(cam,frame.r),actor.radius),u=scale(orient(cam,frame.u),actor.radius);
  const point=(a,radius)=>add(v,add(scale(r,radius*Math.cos(a)),scale(u,radius*Math.sin(a))));
  for(let i=0;i<24;i++) {
    const a=t*.29+i*tau/24;
    const ring=clip([point(a,.94),point(a,1.09),point(a+.23,1.09),point(a+.23,.94)]);
    if(ring.length<3)continue;
    c.beginPath();
    for(const p of ring)c.lineTo(...project(cam,p));
    c.closePath();
    c.fillStyle=i%3===0?tint:'#273763';
    c.fill();stroke(c,tint,1.5);
    beam(c,cam,point(a,.81),point(a+.14,.81),tint,1.3);
  }
}

function effects(c,cam,s,t){
  for(const b of s.bolts){
    const p=relative(cam,b.position);
    const tail=subtract(p,scale(orient(cam,b.dir),16));
    beam(c,cam,p,tail,rose,2.2);
    if(p[2]>near)glow(c,...project(cam,p),10,rose,.93);
  }
  for(const {kind,from,to,life,size} of s.effects){
    const a=relative(cam,from),b=relative(cam,to);
    c.save();c.globalAlpha=clamp(life,0,1);
    if(kind==='beam'||kind==='ally'||kind==='sting'){
      const color=kind==='beam'?gold:kind==='ally'?ice:rose;
      if(kind==='beam'&&a[2]<2){
        for(const x of [-1,1])beam(c,cam,[x*2,-1.4,3],b,color,2.9);
      }else beam(c,cam,a,b,color,kind==='beam'?3:1.5);
    }else if(a[2]>near||kind==='flare'||kind==='warp'){
      const inside=a[2]<=near;
      const [x,y]=inside?[480,270]:project(cam,a);
      const r=inside?48+400*(1-life):clamp(cam.focal*size/a[2]*(1.41-life),6,210);
      const tint=kind==='warp'?ice:kind==='flare'?pale:gold;
      if(inside)glow(c,x,y,r*1.8,tint,.24);
      else{
        glow(c,x,y,r*1.9,tint);
        disk(c,x,y,r*.35,pale);
      }
      disk(c,x,y,r*.95,null,tint,2);
      for(let i=0;i<10;i++){
        const k=1+(i*7%3)*.48,d=i*2.4+t*.14;
        const X=r*Math.cos(d),Y=r*Math.sin(d);
        line(c,x+.8*X,y+.8*Y,x+k*X,y+k*Y,tint,2);
      }
    }
    c.restore();
  }
}

let sky;
export function draw(c,s,view='chase',time=0){
  c.save();c.lineCap=c.lineJoin='round';
  const movie=['briefing','won','lost'].includes(s.phase);
  const cam=cameraFor(s.ship,view,time,movie);
  if(sky?.stage!==s.stage)sky=scenery(s.stage);
  sphere(c,cam,sky);
  debris(c,cam,sky,time,s.ship.velocity);
  const objects=[];
  for(const actor of [...s.friends,s.convoy,...s.foes,...s.gates]){
    if(actor.hp<=0)continue;
    objects.push({actor,p:relative(cam,actor.position)});
  }
  objects.sort((a,b)=>b.p[2]-a.p[2]);
  for(const {actor,p} of objects){
    if(actor.kind==='gate')beacon(c,cam,actor,p,time);
    else vehicle(c,cam,actor,p,time,false);
  }
  effects(c,cam,s,time);
  if(movie||view==='chase'){
    const hero={...s.ship,kind:'player',radius:11};
    vehicle(c,cam,hero,relative(cam,hero.position),time,true);
  }
  if(movie){
    rect(c,0,0,960,15,voidBlue);rect(c,0,525,960,15,voidBlue);
    rect(c,28,12,68,3,gold);rect(c,864,525,68,3,ice);
  }else instruments(c,cam,s,objects,view);
  c.restore();
}

function label(c,x,y,value,size,color,align='left'){
  c.font='700 '+size+'px system-ui,sans-serif';
  c.textAlign=align;c.textBaseline='middle';
  c.strokeStyle='#090e28';c.lineWidth=3.25;
  c.strokeText(value,x,y);c.fillStyle=color;c.fillText(value,x,y);
}
function cockpit(c){
  for(let sign of [-1,1]){
    c.save();c.translate(sign<0?960:0,0);c.scale(sign,1);
    path(c,'M0 0H428L367 13L247 24L80 72L0 241Z','#070e22');
    path(c,'M0 0H367L235 13L47 61L0 159Z','#253453');
    path(c,'M0 18L216 4L33 54L0 98Z','#131d34');
    path(c,'M0 249L82 73L265 21',null,'#6382a7',4);
    path(c,'M22 196L79 72L118 61',null,ice,2);
    path(c,'M0 197L36 290L64 390L282 492L384 500L438 540H0Z','#080f25','#6b8bb3',3);
    path(c,'M0 238L51 376L39 408L0 372ZM70 401L254 488L195 477Z','#374464');
    path(c,'M-9 375L192 475L336 512L364 550H-9Z','#263b5e');
    path(c,'M150 488L303 519L323 539H166Z','#09132a');
    path(c,'M200 510L281 526M197 520L250 530',null,'#68a6c7',3);
    path(c,'M68 397L135 427M255 488L279 497L375 506',null,ice,3.4);
    for(let k=0;k<8;k++)rect(c,24,246+k*9,6,3,k<2?gold:ice);
    c.restore();
  }
  path(c,'M365 540L423 505H537L595 540Z','#1d2947','#4c7395',2);
  path(c,'M408 537L434 515H526L552 537Z','#070d23');
  path(c,'M451 527H509',null,gold,3);
}

function radar(c,objects,cam,s){
  const r=62;
  c.save();c.translate(92,450);
  disk(c,0,0,r+6,'#060e25df','#263856',4);
  disk(c,0,0,r,'#0b203bd1','#69cfe5',1.3);
  disk(c,0,0,r*.55,null,'#5693aa83');
  path(c,'M-33 -51L0 0L33 -51Q0 -74 -33 -51Z','#72faff11','#6cb7d077');
  line(c,-r,0,r,0,'#568da655');line(c,0,-r,0,r,'#568da655');
  for(let i=0;i<32;i++){
    const a=i*tau/32,d=i%4?r-3:r-7;
    line(c,Math.cos(a)*r,Math.sin(a)*r,Math.cos(a)*d,Math.sin(a)*d,'#69cee5b9',1.5);
  }
  for(const {actor} of objects){
    const p=orient(cam,subtract(actor.position,s.ship.position));
    const k=56/Math.max(700,Math.hypot(...p)),x=p[0]*k,y=-p[2]*k;
    const z=y-p[1]*k*.28;
    const friend=actor.kind==='wing'||actor.kind==='ferry',gate=actor.kind==='gate';
    const color=gate?gold:friend?ice:rose;
    line(c,x,y,x,z,color,1.5);
    c.save();c.translate(x,z);
    if(s.target===actor.id)disk(c,0,0,8,null,gold,2.3);
    if(friend)disk(c,0,0,4,color);
    else if(gate)path(c,'M0-6L6 0L0 6L-6 0Z',color);
    else path(c,'M0-6L5 4L-5 4Z',color);
    c.restore();
  }
  path(c,'M0-8L6 7L0 4L-6 7Z',pale,voidBlue,1.8);
  c.restore();
}

function indicators(c,cam,s,objects){
  const selected=objects.find(({actor})=>actor.id===s.target);
  if(!selected)return;
  const {actor,p}=selected;
  const v=orient(cam,subtract(actor.position,s.ship.position)),range=Math.round(Math.hypot(...v));
  const gate=actor.kind==='gate',behind=v[2]<0;
  const status=behind?'BEHIND':gate?'GATE':s.lock?'LOCK':s.tracking?'TRACK':'TARGET';
  const tint=s.lock&&!gate?gold:ice;
  path(c,'M17 15H250L266 31V77H31L17 63Z','#060f25df','#6882a3',1.5);
  path(c,'M17 54V15H67',null,tint,3);
  label(c,33,34,actor.name,21,pale);
  label(c,33,59,status,17,tint);
  label(c,251,58,range+' m',19,pale,'right');
  if(!gate){
    rect(c,33,73,216,4,'#343450');
    rect(c,33,73,216*actor.hp/actor.max,4,rose);
  }
  const [x,y]=p[2]>near?project(cam,p):[-1,-1];
  if(behind||x<42||x>918||y<39||y>498){
    // For an aft contact, steer along its actual transverse bearing.
    // A perfectly antipodal target is an equal turn either way.
    const a=Math.hypot(v[0],v[1])<.001?Math.PI:Math.atan2(-v[1],v[0]);
    c.save();c.translate(480+Math.cos(a)*314,270+Math.sin(a)*175);c.rotate(a);
    path(c,'M17 0L-10-14L-4 0L-10 14Z',gold,voidBlue,3);
    if(behind)path(c,'M-17-10L-11 0L-17 10',null,gold,4);
    c.restore();
  }else{
    const r=clamp(cam.focal*actor.radius/p[2]*1.36,29,99);
    c.save();c.translate(x,y);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI*.5);
      const a=s.lock?.79:.48;
      arc(c,0,0,r,-a,a,'#130e29b5',5);
      arc(c,0,0,r,-a,a,s.lock?gold:ice,2.5);
      line(c,r-3,0,r+5,0,pale,2.2);
    }
    c.restore();
  }
}

function instruments(c,cam,s,objects,view){
  const p=s.ship;
  for(const {actor,p:v} of objects){
    if(v[2]<=near)continue;
    const [x,y]=project(cam,v);
    if(x<-20||x>980||y<-20||y>560)continue;
    const gate=actor.kind==='gate',friend=actor.kind==='wing'||actor.kind==='ferry';
    const tint=gate?gold:friend?ice:rose;
    const r=clamp(cam.focal*actor.radius/v[2]*1.2,13,92);
    c.save();c.translate(x,y);
    if(friend||gate){
      const d=gate?-r-27:-r-12;
      const nearAim=Math.abs(x-480)<75&&Math.abs(y+d-270)<48;
      if(nearAim)label(c,(x<480?-1:1)*(r+30),0,actor.name,16,tint,'center');
      else if(y+d>20)label(c,0,d,actor.name,16,tint,'center');
    }else{
      c.translate(0,actor.id===s.target?-clamp(cam.focal*actor.radius/v[2]*1.36,29,99)-13:-r-6);
      path(c,'M-9-6L0 1L9-6L0-3Z',rose,rose,2.1);
      if(actor.hp<actor.max){
        rect(c,-17,-13,34,4,voidBlue);rect(c,-17,-13,34*actor.hp/actor.max,4,tint);
      }
    }
    c.restore();
  }
  if(view==='cockpit')cockpit(c);
  if(p.hit){
    const flash=c.createRadialGradient(480,270,152,480,270,525);
    c.save();c.globalAlpha=clamp(p.hit/24,0,1);
    flash.addColorStop(0,'#ff545400');flash.addColorStop(1,'#ff346a9c');
    rect(c,0,0,960,540,flash);c.restore();
  }
  indicators(c,cam,s,objects);
  radar(c,objects,cam,s);
  // Speed repeater and capacitive heat strip.
  path(c,'M785 466H931L944 479V525H766V486Z','#060f25da','#62849e',1.6);
  const temp=p.heat>=85?rose:gold;
  label(c,781,487,p.boost?'BOOST':'VEL',16,p.boost?gold:ice);
  if(p.cutout)label(c,853,446,'COOLING',17,rose,'center');
  label(c,930,487,Math.round(Math.hypot(...p.velocity))+' m/s',19,pale,'right');
  for(let i=0;i<15;i++)rect(c,781+10*i,505,8,8,p.heat>100*i/15?temp:'#41536b');
  const bearing=(Math.atan2(cam.f[0],-cam.f[2])*360/tau+360)%360;
  c.save();c.translate(480,36);
  for(let i=-5;i<=5;i++){
    const degree=Math.round(bearing/5)*5+i*5;
    const x=(degree-bearing)*4.1;
    line(c,x,0,x,degree%15?6:11,ice,1.6);
    if(degree%30===0)label(c,x,23,String((degree+360)%360).padStart(3,'0'),14,pale,'center');
  }
  path(c,'M-8-9H8L0-1Z',gold);c.restore();
  c.save();c.translate(480,270);
  const color=s.lock?gold:pale;
  disk(c,0,0,2.7,color,voidBlue,1.5);
  for(let i=0;i<4;i++){
    c.rotate(Math.PI*.5);
    arc(c,0,0,18,.24,1.33,'#130e2988',4);
    arc(c,0,0,18,.24,1.33,color,1.7);
    line(c,11,0,i%2?31:24,0,'#09122f98',4);
    line(c,11,0,i%2?31:24,0,color,2);
  }
  c.restore();
}
