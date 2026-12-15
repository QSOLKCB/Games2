// SPDX-License-Identifier: Apache-2.0
// Chime Deep • glass, light and brass. All scenery and textures are painted
// locally. The optics read the deck, never the other way around.
import {seededRandom} from '../vendor/vanillajs/modules/math/index.js';
import {ray} from './world.js';
import {MISSIONS} from './missions.js';

const TAU=2*Math.PI, ice='#79fff6', gold='#ffbd52', red='#ff5955', navy='#05101d', paper='#e2fff8';
const inks=['#35e5ef','#f89c49','#91fd80','#db86ff','#f5db6e',
  '#fb7476','#55fbb6','#87b0ff','#ff8fbe','#eafdf3'];
function box(c,ink,x,y,w,h){c.fillStyle=ink;c.fillRect(x,y,w,h);}
function disk(c,ink,x,y,r){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function ring(c,ink,w,x,y,r,a=0,b=TAU){
  c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.arc(x,y,r,a,b);c.stroke();
}
function path(c,p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
}
function line(c,ink,w,...p){path(c,p);c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
function poly(c,ink,...p){path(c,p);c.fillStyle=ink;c.closePath();c.fill();}
function shade(c,x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'c8');g.addColorStop(.32,color+'4c');g.addColorStop(1,color+'00');
  box(c,g,x-r,y-r,r*2,r*2);
}
function text(c,msg,x,y,size,ink=paper,align='center',width=960){
  c.fillStyle=ink;c.textAlign=align;c.font='bold '+size+'px monospace';c.fillText(msg,x,y,width);
}
function panel(c,ink,x,y,w,h,r=8){
  poly(c,ink,x+r,y,x+w-r,y,x+w,y+r,x+w,y+h-r,x+w-r,y+h,x+r,y+h,x,y+h-r,x,y+r);
}
function sheet(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}
function brass(c,x,y,u,v){return shade(c,x,y,u,v,'#693224','#ca6f33','#ffde8a','#ef9345','#7f402b','#41232a');}
function steel(c,x,y,u,v){return shade(c,x,y,u,v,'#102132','#527480','#88a8b4','#335467','#1b3348','#020e1d');}

// Tableaux through the pressure glass. Shafts of surface light, shoals
// moving between kelp fronds and the distant legs of the station.
function sea(c,rng,ink,whale){
  panel(c,'#7eafbc',19,31,218,177,25);panel(c,navy,18,29,220,176,25);
  panel(c,shade(c,0,34,0,201,ink,'#168ca6','#0e526b','#042239'),25,36,206,162,23);
  c.save();c.clip();
  for(let i=0;i<15;i++){
    const x=rng()*280;
    poly(c,'#d2fff514',x,33,x+rng()*65,33,x-85,185,x-95,185);
  }
  for(const x of [52,177,186]){
    poly(c,'#0837508a',x,10,x+8,10,x,206,x-13,206);
    box(c,'#0e5161',x-7,108,21,5);disk(c,gold,x,106,1);
  }
  for(let i=0;i<23;i++){
    const x=78+rng()*127,y=67+rng()*58+Math.sin(x*.065)*12,w=2+rng()*5;
    poly(c,'#063653',x-w,y,x,y-w*.35,x+w,y,x+w*1.7,y-w*.45,x+w*1.6,y+w*.45,x+w,y,x,y+w*.26);
  }
  if(whale){
    c.fillStyle='#06283d';
    c.beginPath();c.moveTo(142,132);
    c.bezierCurveTo(182,113,95,86,63,106);
    c.quadraticCurveTo(54,116,91,127);
    c.quadraticCurveTo(122,138,146,131);
    c.fill();
    poly(c,'#06283d',98,111,168,121,209,104,203,110,218,114,202,115,166,133,132,132);
    poly(c,'#052135',97,121,127,148,122,123);
    line(c,'#418391',1,66,109,82,103,111,101);
    disk(c,ice,85,113,1);
  }
  for(let i=0;i<33;i++){
    const x=18+rng()*220,y=204-rng()*76;
    poly(c,i%2?'#042133':'#073148',x,208,x+2,y+32,x-2,y,x+6,y+22,x+5,y+42,x+10,204);
    if(i%4===0){glow(c,x,y,10,ice);disk(c,ice,x,y,1.6);}
  }
  for(let i=0;i<42;i++)disk(c,'#eeffff88',20+rng()*210,42+rng()*145,rng());
  for(const x of [72,183])box(c,'#071827',x,30,6,173);
  poly(c,'#9dedff1c',14,84,226,58,236,93,22,122);
  c.restore();
}
function machine(c,kind,rng,ink,stage){
  if(kind===0||kind===1){
    sea(c,rng,ink,stage>=4&&kind===1);
  }else if(kind===2){
    // Racks of memory ampoules.
    for(let x=33;x<=213;x+=26){
      box(c,steel(c,x,0,x+18,0),x,33,18,166);
      for(let i=0;i<5;i++){
        const y=42+i*30,tint=rng()>.12?ink:gold;
        box(c,navy,x+2,y,14,24);
        box(c,tint+'91',x+4,y+2,10,19);
        box(c,paper,x+6,y+3,2,16);
        glow(c,x+9,y+10,17,tint);
      }
    }
  }else if(kind===3){
    for(const x of [37,58,175,194]){
      box(c,brass(c,x,0,x+18,0),x,21,18,182);
      for(const y of [52,158])box(c,steel(c,0,y,0,y+13),x-4,y,25,13);
    }
    disk(c,steel(c,64,45,137,190),126,119,71);
    disk(c,navy,126,119,61);
    for(let i=0;i<14;i++){
      c.save();c.translate(126,119);c.rotate(i*TAU/14);
      poly(c,'#355465',6,-6,54,-20,57,-5,11,7);
      line(c,'#85a3aa',1,6,-6,54,-20);
      c.restore();
    }
    ring(c,ink,3,126,119,62);ring(c,navy,4,126,119,47);
    disk(c,brass(c,111,104,142,134),126,119,22);
  }else{
    const warning=kind===5;
    panel(c,warning?'#7f3528':'#153544',34,50,188,128);
    text(c,warning?'DEEP WATER':'DECK',128,79,20,warning?gold:ink);
    text(c,warning?'↓ ↓ ↓':String(stage+1).padStart(2,'0'),128,150,82,warning?gold:paper);
    for(let x=36;x<202;x+=17)poly(c,warning?gold:ink,x,189,x+9,182,x+17,182,x+8,189);
  }
}
function seal(c,kind,target){
  const lift=kind==='X',ink=lift?ice:kind==='D'?red:gold;
  for(const x of [24,132]){
    panel(c,shade(c,0,25,0,233,'#345869','#081c30','#366279','#173446'),x,25,100,205);
    for(const y of [64,172])box(c,navy,x,y,100,5);
    for(let y=49;y<209;y+=29)box(c,ink,x===24?12:237,y,7,17);
  }
  glow(c,128,128,132,ink);
  disk(c,navy,128,128,59);ring(c,ink,4,128,128,55);
  text(c,lift?'LIFT':kind==='D'?'SEAL':'TRAM',128,125,28,ink);
  text(c,lift?'↑':kind==='D'?target:'KEY',128,152,20,paper);
}
function wall(c,kind,rng,ink,stage){
  box(c,navy,0,0,256,256);
  panel(c,shade(c,0,0,0,246,'#13283c','#43738a','#123448','#030e20'),6,5,244,238,14);
  if(typeof kind==='string')seal(c,kind,MISSIONS[stage].target);
  else machine(c,kind,rng,ink,stage);
  for(const x of [2,242]){
    box(c,steel(c,x,0,x+12,0),x,0,12,256);
    for(const y of [9,33,197,235]){
      box(c,'#071725',x,y,12,12);disk(c,'#79939e',x+6,y+6,3);
    }
  }
  for(const y of [4,216]){
    box(c,steel(c,0,y,0,y+26),14,y,228,26);
    panel(c,navy,36,y+3,184,19);
    box(c,ink,49,y+9,158,6);box(c,paper,51,y+10,154,3);
    for(let x=50;x<218;x+=39)glow(c,x,y+11,44,ink);
  }
}
function deck(c,ceiling,ink){
  box(c,navy,0,0,256,256);panel(c,ceiling?'#203955':'#204158',2,2,252,252,12);
  panel(c,ceiling?'#0b172a':'#112739',5,5,246,246,12);
  for(let x=26;x<230;x+=13){
    box(c,'#072033',x,36,7,184);box(c,'#234052',x,36,2,184);
  }
  for(const x of [13,218]){
    box(c,steel(c,x,0,x+25,0),x,15,25,226);
    box(c,navy,x+4,21,17,214);box(c,ink,x+8,39,7,178);
    if(ceiling)box(c,paper,x+10,40,3,176);
    for(let y=44;y<217;y+=40)glow(c,x+11,y,ceiling?76:32,ink);
  }
  for(const y of [13,222]){
    box(c,'#051223',39,y,178,21);
    for(let x=50;x<210;x+=18)box(c,'#345467',x,y+5,12,10);
  }
  if(ceiling){
    for(let x=52;x<199;x+=32)box(c,steel(c,x,0,x+26,0),x,0,26,256);
    for(const y of [50,181])box(c,steel(c,0,y,0,y+22),42,y,172,22);
  }
}
function texture(paint,rng){
  const c=sheet(256,256).getContext('2d',{willReadFrequently:true});
  paint(c);
  // Fine stipple and accumulated salt trails break up broad surfaces.
  for(let i=0;i<540;i++)box(c,i%3?'#060b132b':'#faffff15',rng()*256,rng()*256,1,rng()*23+1);
  const pixels=c.getImageData(0,0,256,256).data;
  for(let i=0;i<pixels.length;i+=4){
    const light=(rng()-.5)*12;
    pixels[i]+=light;pixels[i+1]+=light;pixels[i+2]+=light;
  }
  return pixels;
}

// A pinhole lens. World axes are +x east and +y south. Using depth along
// the optical axis (not distance along a unit ray) keeps walls straight.
const W=768,H=432,F=358,SCALE=960/W;
let cache;
function prepare(stage){
  if(cache?.stage===stage)return cache;
  const ink=inks[stage],rng=seededRandom(4139+stage);
  const walls={};
  for(const kind of [0,1,2,3,4,5,'D','L']){
    walls[kind]=texture(c=>wall(c,kind,rng,ink,stage),rng);
  }
  const c=sheet(W,H).getContext('2d',{alpha:false});
  cache={stage,walls,c,frame:c.createImageData(W,H),depth:new Float32Array(W),
    ceiling:texture(c=>deck(c,true,ink),rng),floor:texture(c=>deck(c,false,ink),rng)};
  return cache;
}
function eye(s,reduced){
  const t=reduced||s.phase!=='playing'?1:Math.min(1,s.since/3),f=1-t*t*(3-2*t);
  const x=s.x+.5+(s.prev.x-s.x)*f,y=s.y+.5+(s.prev.y-s.y)*f;
  const a=(s.dir+((s.prev.dir-s.dir+6)%4-2)*f)*TAU/4;
  return {x,y,dx:Math.sin(a),dy:-Math.cos(a)};
}
function corridor(s,cam,assets){
  const {x,y,dx,dy}=cam,{depth,walls,floor,ceiling,frame}=assets,p=frame.data;
  const key=[x,y,dx,dy,...s.grid].join('/');
  if(assets.key===key)return;
  assets.key=key;
  // At most 21 column and 15 row crossings per ray, with room for
  // exterior faces. Each opaque pixel is written once.
  for(let i=0;i<W;i++){
    const u=(i+.5-W/2)/F,rx=dx-dy*u,ry=dy+dx*u;
    const sx=rx<0?-1:1,sy=ry<0?-1:1;
    const tx=Math.abs(1/rx),ty=Math.abs(1/ry);
    let col=Math.floor(x),row=Math.floor(y);
    let ax=rx===0?Infinity:((sx>0?1:0)+col-x)/rx;
    let ay=ry===0?Infinity:((sy>0?1:0)+row-y)/ry;
    let side=false,d=0,tile;
    for(let j=0;j<38;j++){
      side=ax<ay;
      if(side){col+=sx;d=ax;ax+=tx;}
      else{row+=sy;d=ay;ay+=ty;}
      tile=s.grid[row]?.[col]??'#';
      if(tile==='#'||tile==='D'||tile==='L')break;
    }
    depth[i]=d;
    const pick=tile==='#'?(row*19+col*7+s.stage*5+Number(side)*3)%6:tile;
    const source=walls[pick];
    const frac=side?(y+ry*d)*sx:-(x+rx*d)*sy;
    const index=(Math.floor(frac*256)&255)*4;
    const height=F*1.1/d,top=(H-height)*.5,end=Math.floor((H+height+1)*.5);
    const light=(side?1:.8)/(1+.063*d),mist=Math.min(1,d*.068);
    for(let j=Math.max(0,H-end);j<Math.min(H,end);j++){
      const offset=(j*W+i)*4,v=index+Math.floor((j+.5-top)*256/height)*1024;
      p[offset]=source[v]*light+mist*6;
      p[offset+1]=source[v+1]*light+mist*54;
      p[offset+2]=source[v+2]*light+mist*76;
      p[offset+3]=255;
    }
  }
  // Planar floor casting paired with the corresponding ceiling span.
  // The reverse ray below the water film samples the wall it reflects.
  for(let j=H/2-1;j>=0;j--){
    const d=F*.55/(H/2-j-.5),step=d/F,u=(.5-W/2)*step;
    let xx=x+dx*d-dy*u,yy=y+dy*d+dx*u;
    const light=.8/(1+.12*d),fog=Math.min(1,d*.09);
    for(let i=0;i<W;i++,xx-=dy*step,yy+=dx*step){
      const z=depth[i];
      if(d<z){
        const uv=((xx*256&255)+(yy*256&255)*256)*4;
        const top=(j*W+i)*4,bottom=((H-1-j)*W+i)*4;
        const mirror=Math.max(j,Math.min(H-1,Math.floor(j+F*1.1/z)));
        const r=(mirror*W+i)*4;
        const gloss=(.17+Math.min(.28,.06*d))*(.58+.42*(uv%32)/32);
        p[top]=ceiling[uv]*light+fog*6;
        p[top+1]=ceiling[uv+1]*light+fog*54;
        p[top+2]=ceiling[uv+2]*light+fog*76;
        p[top+3]=p[bottom+3]=255;
        p[bottom]=floor[uv]*light+p[r]*gloss;
        p[bottom+1]=floor[uv+1]*light+p[r+1]*gloss;
        p[bottom+2]=floor[uv+2]*light+p[r+2]*gloss;
      }
    }
  }
  assets.c.putImageData(frame,0,0);
}

const mark={k:'K',p:'P',m:'+',t:'♪',n:'N',X:'X',v:'V','~':'~',A:'A',B:'B',C:'C',D:'D',L:'L'};
function color(tile){
  if('kmptL'.includes(tile))return tile==='m'?'#96ff84':tile==='p'?'#e497ff':gold;
  return 'D~'.includes(tile)?red:tile==='X'?paper:ice;
}
function drone(c,e,t,hit){
  const {kind}=e,bulky=kind==='warden',bell=kind==='bell',choir=kind==='choir';
  const light=hit?paper:e.charge===1?'#ff9930':red;
  const shell=steel(c,0,-45,0,31);
  glow(c,0,0,60,light);
  // Thin pick-up vanes, curved bells and nested carrier shells.
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    if(bulky||choir){
      for(let i=0;i<3;i++){
        const y=i*20-36;
        poly(c,navy,15,y+8,47,y-8,42,y+10,22,y+23);
        poly(c,shell,19,y+9,45,y-5,38,y+10,24,y+19);
        line(c,light,3,21,y+11,37,y+3);
      }
    }else{
      const flap=Math.sin(t*6)*6;
      line(c,navy,7,11,-5,37,-22+flap,44,10+flap);
      line(c,'#b3cede',2,11,-6,37,-24+flap,44,7+flap);
      for(let i=0;i<3;i++){
        c.save();c.translate(17,2);c.rotate(i*.49);
        poly(c,navy,0,1,26,-5,29,13,18,6,0,10);
        line(c,light,2,3,3,21,1);c.restore();
      }
    }
    c.restore();
  }
  if(bell){
    poly(c,brass(c,-33,0,33,0),-17,-28,17,-28,35,24,-35,24);
    box(c,gold,-36,22,72,4);disk(c,red,0,30,5);
  }
  if(bulky){
    disk(c,navy,0,0,39);ring(c,gold,4,0,0,36);
    for(let i=0;i<6;i++)ring(c,paper,3,0,0,32,i*TAU/6+t,i*TAU/6+t+.46);
  }
  disk(c,navy,0,0,28);disk(c,shell,0,0,25);
  if(choir){
    for(const [x,y] of [[-14,-21],[14,-21],[0,28]]){
      disk(c,navy,x,y,11);disk(c,'#fd76f6',x,y,6);
    }
  }
  disk(c,'#3f131e',0,0,21);ring(c,light,3,0,0,20);
  ring(c,paper,2,0,0,26,3.5,5.3);disk(c,light,0,0,13);
  glow(c,0,0,32,light);disk(c,paper,0,0,7);disk(c,navy,1,1,3);
  if(hit)glow(c,0,0,68,paper);
}
function prop(c,tile,s,t){
  const ink=color(tile);
  if(tile==='~'){
    for(let i=0;i<14;i++){
      const y=48-(i*13+t*47)%92;
      glow(c,32*Math.sin(i*3.42+y*.09),y,21,i%3?red:paper);
    }
  }else if(tile==='X'){
    panel(c,navy,-45,-54,90,110);
    c.save();c.translate(-49,-52);c.scale(.38,.4);seal(c,'X');c.restore();
  }else if(tile==='v'||'ABC'.includes(tile)){
    panel(c,steel(c,-29,0,28,0),-22,5,44,49);
    panel(c,navy,-20,23,40,28,4);
    panel(c,brass(c,-34,-31,29,17),-34,-39,68,65);
    disk(c,navy,0,-7,31);ring(c,ink,2,0,-7,28);
    for(let i=0;i<12;i++)ring(c,gold,3,0,-7,24,i*TAU/12+.06,i*TAU/12+.22);
    text(c,tile==='v'?'V':tile,0,2,27,ink);
    if(tile!=='v'){
      const k='ABC'.indexOf(tile);
      text(c,s.pitches[k]+'→'+s.target[k],0,45,17,paper);
    }
  }else{
    glow(c,0,1,40,ink);
    c.save();c.translate(0,6*Math.sin(2*t));
    if(tile==='t'){
      ring(c,ink,1.5,0,0,30);
      for(const x of [-13,0,13]){
        const y=x===0?8:0;
        box(c,brass(c,x-5,0,x+6,0),x-5,-19+y,10,31);
        box(c,paper,x-3,-16+y,2,24);disk(c,gold,x,17+y,3);
      }
      line(c,paper,2,-12,-19,0,-31,12,-19);
    }else if(tile==='k'){
      c.rotate(.66);ring(c,ink,6,0,-19,12);line(c,ink,7,0,-7,0,33);
      box(c,ink,0,14,15,5);box(c,ink,0,24,15,6);
    }else{
      panel(c,ink,-23,-23,46,46);panel(c,navy,-20,-20,40,40);
      text(c,mark[tile],0,10,32,ink);
    }
    c.restore();
  }
}

// Project sprites back to front, clipping each against every visible
// span of wall. The same silhouette controls illumination on the floor.
function objects(c,s,cam,assets,t,flash){
  const visible=[];
  function visit(x,y,tile,enemy){
    const a=x+.5-cam.x,b=y+.5-cam.y,d=a*cam.dx+b*cam.dy,u=b*cam.dx-a*cam.dy;
    if(d<.26||Math.abs(u)>W*.5*d/F+.75)return;
    visible.push({x,y,tile,enemy,d,u});
  }
  for(const e of s.enemies)visit(e.x,e.y,null,e);
  for(let y=0;y<s.grid.length;y++){
    const row=s.grid[y];
    for(let x=0;x<row.length;x++)if(mark[row[x]]&&!'DL'.includes(row[x]))visit(x,y,row[x]);
  }
  let threat=null;
  for(const o of visible.sort((a,b)=>b.d-a.d)){
    const {x,y,u,d,tile,enemy}=o;
    const scale=F/d,sx=W/2+scale*u;
    const left=Math.max(0,Math.floor(sx-.64*scale)),right=Math.min(W,Math.ceil(sx+.64*scale));
    let clear=false;
    c.beginPath();
    for(let i=left;i<right;){
      if(assets.depth[i]+.001<d){i++;continue;}
      const start=i++;
      while(i<right&&assets.depth[i]+.001>=d)i++;
      c.rect(start*SCALE,0,(i-start)*SCALE,540);clear=true;
    }
    if(!clear)continue;
    c.save();c.clip();c.translate(sx*SCALE,270);c.scale(scale*SCALE/100,scale*SCALE/100);
    c.save();c.translate(0,54);c.scale(1,.23);
    disk(c,'#01091699',0,0,44);glow(c,0,0,42,enemy?red:color(tile));c.restore();
    if(enemy){
      c.translate(0,4*Math.sin(t*2+y));
      drone(c,enemy,t,flash&&s.hit?.x===x&&s.hit?.y===y);
      if(Math.abs(u)<.02)threat={enemy,top:270-scale*SCALE*.5};
    }else{
      // Float small pickups low in the lane, keeping the aim line
      // visible. Larger stations fold down if a machine is behind them.
      if('kpmtn'.includes(tile)){c.translate(0,31);c.scale(.55,.55);}
      else if(threat&&Math.abs(u)<.02){c.translate(0,32);c.scale(.4,.4);}
      else if(tile!=='~'){c.translate(0,15);c.scale(.74,.74);}
      prop(c,tile,s,t);
    }
    c.restore();
  }
  return threat;
}

// The diver's resonator • two steel tines above a brass voice coil.
function resonator(c,s,t,flash){
  const pulse=flash&&s.fired,ink=pulse&&s.blast?'#ffa6ff':ice;
  const lift=3*Math.sin(t*2);
  c.save();c.translate(666,402+lift+(pulse?13:0));c.rotate(-.54);
  for(const x of [-48,24]){
    const tint=steel(c,x,0,x+24,0);
    panel(c,navy,x-3,-96,30,136);
    panel(c,tint,x,-94,24,130);
    box(c,brass(c,x,0,x+24,0),x,-85,24,14);
    box(c,navy,x+4,-58,14,76);box(c,ink,x+7,-55,8,69);
    line(c,paper,2,x+10,-55,x+10,9);
  }
  glow(c,0,-39,63,ink);ring(c,ink,2,0,-39,20);
  disk(c,paper,0,-39,6+Math.sin(t*6)*2);
  panel(c,navy,-63,10,126,100);
  panel(c,brass(c,-60,0,60,0),-60,13,120,98);
  for(let i=0;i<5;i++){
    box(c,navy,-61,25+i*8,122,4);box(c,ink,-57,25+i*8,114,2);
  }
  panel(c,navy,-77,70,154,180,22);
  panel(c,steel(c,-78,0,78,0),-72,73,144,188,19);
  for(const x of [-71,48])box(c,brass(c,x,0,x+23,0),x,94,23,161);
  panel(c,'#061425',-46,82,92,175);
  ring(c,gold,2,0,127,38);ring(c,ice,3,0,127,27);
  for(let i=0;i<6;i++)ring(c,paper,4,0,127,30,i*TAU/6+.12,i*TAU/6+.27);
  for(const x of [-10,0,10])box(c,gold,x-2,x?119:112,4,x?16:30);
  // Ridged fingers on the coil cradle.
  for(let i=0;i<4;i++){
    const y=i*26+122;
    panel(c,navy,-100,y,89,32,10);
    panel(c,shade(c,0,y,0,y+25,'#1c3c51','#558293','#152338'),-94,y+2,79,25);
    line(c,'#091323',3,-56,y+3,-70,y+23);
  }
  c.restore();
  if(pulse){
    if(s.blast){
      for(let i=0;i<3;i++)ring(c,ink,3,480,270,90*i+29+s.since*22);
    }
    line(c,ink+'44',32,652,376,480,270);line(c,ink,8,652,376,480,270);
    line(c,paper,3,652,376,480,270);glow(c,480,270,74,ink);
  }
}
function gauge(c,hp){
  const center=86,base=453,tint=hp<=30?red:ice;
  disk(c,navy,center,base,74);
  ring(c,brass(c,30,378,141,513),7,center,base,69);
  ring(c,'#28424c',9,center,base,54,.68*Math.PI,2.32*Math.PI);
  ring(c,tint,9,center,base,54,.68*Math.PI,(.68+1.64*hp/100)*Math.PI);
  for(let i=0;i<=20;i++){
    const a=(.68+1.64*i/20)*Math.PI;
    ring(c,i%5?navy:paper,10,center,base,54,a,a+.033);
  }
  text(c,String(hp),center,base+9,36,tint);
  text(c,'HP',center,base+31,17);
}
function map(c,s,full){
  const rows=s.grid.length,cols=s.grid[0].length;
  const size=full?Math.floor(Math.min(600/cols,417/rows)):10;
  const ox=full?330-size*cols/2:936-size*cols,oy=full?280-size*rows/2:24;
  if(full){
    panel(c,'#031623f7',8,8,944,524,24);
    text(c,'STATION PLAN   /   '+MISSIONS[s.stage].name.toUpperCase(),35,53,23,ice,'left',580);
    text(c,'N ↑',626,52,20,gold,'right');
    line(c,'#356477',2,643,28,643,510);
    text(c,'FIELD KEY',670,50,21,gold,'left');
    const labels={ABC:'Pitch dials',D:'Harmonic seal',L:'Tram door',k:'Brass key',
      t:'Chime',n:'Shift log',m:'Patch',p:'Surge cell',v:'Valve','~':'Steam',X:'Lift'};
    let index=0;
    for(const [tile,name] of Object.entries(labels)){
      const y=88+31*index++;
      text(c,mark[tile]??tile,672,y,21,color(tile),'left');
      text(c,name,734,y,21,paper,'left');
    }
    disk(c,red,679,425,8);text(c,'Machine',734,432,21,paper,'left');
    box(c,'#246772',670,447,18,18);text(c,'Visited',734,464,21,paper,'left');
    text(c,'Map to close',670,508,18,ice,'left');
  }else{
    panel(c,'#011320d9',ox-11,oy-11,size*cols+22,size*rows+22);
  }
  c.save();c.translate(ox,oy);
  for(let y=0;y<rows;y++){
    for(let x=0;x<cols;x++){
      const tile=s.grid[y][x],cx=x*size,cy=y*size;
      if(tile==='#'){box(c,'#446476',cx,cy,size-1,size-1);continue;}
      const visited=s.seen[x+cols*y];
      box(c,visited?'#246772':'#08121e',cx,cy,size-1,size-1);
      if(mark[tile]){
        if(full)text(c,mark[tile],cx+size*.5,cy+size*.77,size*.76,color(tile));
        else box(c,color(tile),cx+2,cy+2,size-4,size-4);
      }
    }
  }
  for(const e of s.enemies)disk(c,red,(e.x+.5)*size,(e.y+.5)*size,size*.35);
  c.translate((s.x+.5)*size,(s.y+.5)*size);c.rotate(s.dir*TAU/4);
  const k=full?size*.6:9;
  poly(c,navy,0,-k*1.3,k,k,0,k*.5,-k,k);
  poly(c,paper,0,-k,.75*k,.75*k,0,k*.3,-.75*k,.75*k);
  c.restore();
}
function hud(c,s,threat){
  const mission=MISSIONS[s.stage];
  panel(c,'#041526e8',13,13,268,72);
  box(c,gold,13,31,4,37);
  text(c,'DECK '+String(s.stage+1).padStart(2,'0')+'   /   '+mission.depth+' m',32,40,19,gold,'left');
  text(c,mission.name,32,69,23,paper,'left',232);
  panel(c,'#03111dbe',369,13,222,46);
  const card=['N','E','S','W'];
  for(let i=-1;i<=1;i++){
    const x=480+i*86;
    text(c,card[(s.dir+i+4)%4],x,44,i?17:23,i?'#8ab9c9':ice);
    if(i<1)for(let j=1;j<6;j++)box(c,'#51818f',x+j*14,33,2,j===3?10:5);
  }
  poly(c,gold,474,55,486,55,480,63);
  gauge(c,s.hp);
  panel(c,'#041526e8',164,445,165,74);
  text(c,'♪ '+s.chimes+' / '+s.quota,247,478,26,gold);
  text(c,'Beat '+s.turn+'/'+s.limit,247,504,18,paper);
  map(c,s,false);
  const enemies=[0,1,2,3].map(i=>ray(s,(s.dir+i)%4));
  const choir=enemies.some(e=>e?.kind==='choir');
  for(const [i,e] of enemies.entries()){
    if(!e)continue;
    const count=Math.ceil(e.charge/(choir&&e.kind!=='choir'?2:1));
    const ink=count===1?red:gold;
    if(i===0){
      const y=Math.max(86,(threat?.top??176)-48);
      panel(c,'#100f1bec',340,y,280,49);
      text(c,e.kind.toUpperCase()+'   ·   '+count+' BEAT'+(count===1?'':'S'),480,y+24,19,ink);
      const w=248/e.max;
      for(let j=0;j<e.max;j++)box(c,j<e.hp?red:'#622033',358+j*w,y+32,w-4,8);
    }else{
      const x=[0,876,480,84][i],y=i===2?490:270;
      panel(c,'#101120ed',x-69,y-19,138,38);
      text(c,['','RIGHT','REAR','LEFT'][i]+' · '+count,x,y+7,20,ink);
    }
  }
}

export function draw(c,s,time,reduced=false){
  const assets=prepare(s.stage),cam=eye(s,reduced),t=reduced?0:time;
  const flash=s.since<4&&!reduced;
  corridor(s,cam,assets);
  c.save();
  c.drawImage(assets.c.canvas,0,0,960,540);
  const threat=objects(c,s,cam,assets,t,flash);
  const edge=c.createRadialGradient(480,270,190,480,270,550);
  edge.addColorStop(0,'#07162700');
  edge.addColorStop(1,s.hurt&&s.since<5&&!reduced?'#fa2121ac':'#010b1e9c');
  box(c,edge,0,0,960,540);
  if(s.phase!=='briefing'){
    resonator(c,s,t,flash);
    if(threat){
      ring(c,navy,4,480,270,16);ring(c,paper,2,480,270,16);
      disk(c,paper,480,270,2);
    }else ring(c,paper,1,480,270,4);
    hud(c,s,threat);
    if(s.map)map(c,s,true);
  }
  c.restore();
}
