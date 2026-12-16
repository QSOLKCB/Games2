// SPDX-License-Identifier: Apache-2.0
// Entry Protocol • painted wings, carved arches and a box of stars.
// Chime Deep's column optics adapted to the Lantern Trials.
import {clamp,seededRandom} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,HZ} from './missions.js';
import {ray,distance,project,focal as F} from './world.js';
import {sight} from './game.js';

const TAU=2*Math.PI,dark='#1c1228',night='#11212d',paper='#fff8d1',gold='#ffcf60',
  brass='#be7838',ice='#82eaff',mint='#6dffd0',rose='#ff6677',plum='#46132e';
const fabrics=[
  ['#421835','#95214b','#ee5055','#0e494a','#55caaa'],
  ['#270f39','#773080','#d96099','#164462','#68f3ed'],
  ['#0d2430','#106555','#68cc9d','#673146','#ed9079'],
  ['#341830','#9a343c','#fe7345','#1a2f60','#74bcfa'],
  ['#192448','#31388a','#9070ed','#014955','#67ffbc'],
  ['#361131','#8b1c5d','#ed6877','#513373','#c87bda'],
  ['#25162e','#4e1851','#a94b92','#70333a','#ffada3'],
  ['#0a2737','#145467','#37c4bb','#2a3378','#d8a1f4'],
  ['#371129','#8d363c','#dd623b','#152654','#cd88f1'],
  ['#3f092e','#a01839','#ff4e31','#00515e','#55ffce'],
];
function sheet(w,h){const b=document.createElement('canvas');b.width=w;b.height=h;return b;}
function rect(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
function path(c,p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
}
function stroke(c,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function fill(c,col){c.fillStyle=col;c.fill();}
function line(c,col,w,...p){path(c,p);stroke(c,col,w);}
function poly(c,col,...p){path(c,p);c.closePath();fill(c,col);}
function disk(c,col,x,y,r,h=r){
  c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);fill(c,col);
}
function ring(c,col,w,x,y,r,a=0,b=TAU){
  c.beginPath();c.arc(x,y,r,a,b);stroke(c,col,w);
}
function shade(c,x,y,a,b,...cols){
  const g=c.createLinearGradient(x,y,a,b);
  cols.forEach((color,i)=>g.addColorStop(i/(cols.length-1),color));return g;
}
function metal(c,x,y,a,b){return shade(c,x,y,a,b,'#412035','#bd6933','#f2ad48','#fff5a2','#c37932','#552333');}
function glow(c,col,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'d9');g.addColorStop(.35,col+'53');g.addColorStop(1,col+'00');
  rect(c,g,x-r,y-r,r*2,r*2);
}
function label(c,msg,x,y,size,col=paper,align='center',w=940,serif=false){
  c.font='bold '+size+(serif?'px Georgia,serif':'px monospace');
  c.fillStyle=col;c.textAlign=align;c.fillText(msg,x,y,w);
}
function gem(c,col,x,y,w,h=w){poly(c,col,x-w,y,x,y-h,x+w,y,x,y+h);}
function star(c,col,x,y,r,k=5){
  c.beginPath();
  for(let i=0;i<k*2;i++){
    const q=r*(i%2?.42:1),a=i*Math.PI/k-Math.PI/2;
    c.lineTo(x+q*Math.cos(a),y+q*Math.sin(a));
  }
  c.closePath();fill(c,col);
}
function moon(c,col,x,y,r){
  c.beginPath();c.arc(x,y,r,-1.02,1.51,true);
  c.bezierCurveTo(x-.49*r,y+r*.3,x-.27*r,y-.72*r,x+r*Math.cos(-1.02),y+r*Math.sin(-1.02));
  fill(c,col);
}
function symbol(c,kind,x,y,r,col){
  if(kind==='moon')moon(c,col,x,y,r);
  else star(c,col,x,y,r);
}
function leaf(c,col,x,y,r,a){
  c.save();c.translate(x,y);c.rotate(a);
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.53,-r*.54,0,-r);
  c.quadraticCurveTo(-r*.38,-r*.36,0,0);fill(c,col);
  line(c,dark+'70',r*.025,0,0,0,-r*.81);
  c.restore();
}
function arch(c,x,y,w,h){
  c.beginPath();c.moveTo(x-w,y+h);c.lineTo(x-w,y+w);
  c.bezierCurveTo(x-w,y+w*.28,x-w*.3,y+w*.29,x,y);
  c.bezierCurveTo(x+w*.3,y+w*.29,x+w,y+w*.28,x+w,y+w);
  c.lineTo(x+w,y+h);c.closePath();
}
function lancet(c,rng,colors,kind){
  const glass=colors[4];
  arch(c,256,27,166,357);fill(c,metal(c,91,40,374,310));
  arch(c,256,37,157,338);fill(c,night);
  arch(c,256,48,147,324);fill(c,shade(c,70,57,170,352,'#39205a','#174b7c',colors[3],glass));
  c.save();c.clip();
  for(let i=0;i<66;i++){
    const x=104+rng()*298,y=rng()*369;
    disk(c,i%2?paper:glass,x,y,1+rng()*2);
  }
  for(let k=0;k<16;k++){
    const a=TAU*k/16;
    c.save();c.translate(256,224);c.rotate(a);
    poly(c,[glass+'6c','#172e7dbf','#b3439999',glass+'a1'][k%4],0,49,-86,230,3,234);
    line(c,night,6,0,39,0,224);line(c,gold,1.35,0,39,0,224);
    c.restore();
  }
  for(const r of [139,123,89,78]){
    ring(c,night,9,256,224,r);ring(c,gold,2,256,224,r);
  }
  for(let i=0;i<16;i++)gem(c,i%2?paper:glass,256+Math.cos(i*TAU/16)*108,224+Math.sin(i*TAU/16)*108,7,10);
  disk(c,'#111839',256,224,75);
  glow(c,kind==='moon'?ice:gold,256,224,128);
  symbol(c,kind,262,224,58,paper);
  for(const k of [-1,1]){
    c.save();c.translate(256,224);c.scale(k,1);
    for(let i=0;i<5;i++)leaf(c,i%2?glass:paper,39+i*18,147,33+i*11,.24);
    c.restore();
  }
  c.restore();
}
// One folded curtain. Quadratic swags and gold piping follow the same
// curve. The cord ends in a bright metal tassel.
function curtain(c,colors,w){
  const [shadow,velvet,sheen]=colors;
  for(let i=0;i<6;i++){
    const x=68+i*w/6,u=x+w/5,m=.26*(x-68)+70;
    c.beginPath();c.moveTo(x,40);c.lineTo(u,40);
    c.bezierCurveTo(u-5,180,m+17,257,m+15,302);c.lineTo(74+(u-68)*.84,381);
    c.lineTo(66+(x-68)*.84,381);c.lineTo(m,304);c.closePath();
    fill(c,shade(c,x-6,50,u+6,88,shadow,velvet,sheen,velvet,shadow));
  }
  c.beginPath();c.moveTo(69+w,44);c.quadraticCurveTo(64+w,209,70+.26*w,298);
  c.quadraticCurveTo(94+.36*w,358,74+.84*w,381);stroke(c,gold,5);
  line(c,brass,14,70,300,81+.24*w,299,108+.24*w,318);
  line(c,gold,4,70,295,81+.24*w,294,108+.24*w,313);
  poly(c,metal(c,86,0,124+.24*w,0),98+.24*w,312,118+.24*w,312,128+.24*w,362,94+.24*w,366);
  disk(c,gold,109+.24*w,316,8);
}
function sconce(c,x,y,col){
  disk(c,dark,x,y+17,22,48);
  ring(c,gold,4,x,y+42,15);
  line(c,brass,8,x,y+43,x,y-28);
  gem(c,metal(c,x-20,y,x+20,y),x,y,30,56);
  gem(c,paper,x,y-2,18,37);
  glow(c,col,x,y-3,102);glow(c,col,x,y-3,67);
  disk(c,paper,x,y-4,8,18);
}
function gilding(c,colors){
  for(const k of [-1,1]){
    c.save();c.translate(k===1?0:512,0);c.scale(k,1);
    rect(c,dark,0,0,69,413);
    rect(c,metal(c,9,0,64,0),8,22,56,402);
    rect(c,colors[3],18,74,34,292);
    for(const x of [22,34,46])rect(c,colors[4]+'6e',x,74,4,298);
    for(const y of [54,74,362,383])rect(c,metal(c,0,y,0,y+21),0,y,80,21);
    for(let i=0;i<4;i++)leaf(c,i%2?gold:brass,44,139,63,-.7+i*.44);
    c.restore();
  }
  rect(c,metal(c,0,386,0,406),0,386,512,20);
  rect(c,'#401a20',0,406,512,106);
  for(let i=0;i<4;i++){
    const x=128*i;
    rect(c,shade(c,0,416,0,496,'#391326','#7a3924','#4c1718'),x+8,414,112,76);
    rect(c,colors[0],x+14,419,100,65);
    rect(c,'#5c2722',x+18,422,92,59);
    for(const k of [-1,1]){
      leaf(c,brass,x+64,452,38,k*1.27);
      leaf(c,'#d59046',x+64,452,29,k*1.92);
    }
    gem(c,gold,x+64,452,8,14);
  }
  rect(c,metal(c,0,492,0,505),0,492,512,13);rect(c,dark,0,505,512,7);
  rect(c,colors[0],0,0,512,42);
  for(let i=0;i<16;i++){
    leaf(c,brass,16+i*32,37,38,.01);
    gem(c,gold,16+i*32,29,6,10);
  }
  rect(c,metal(c,0,38,0,53),0,38,512,15);
}

function wall(c,rng,colors,kind){
  const [shadow,velvet,sheen,back,trim]=colors;
  rect(c,shade(c,0,0,0,512,dark,back,night,shadow),0,0,512,512);
  if(kind==='D'){
    rect(c,shade(c,0,0,512,0,dark,'#b10333',plum,'#ce274d',shadow),0,0,512,512);
    for(let i=0;i<10;i++)
      rect(c,shade(c,i*52,0,i*52+55,0,'#6a142e','#ce2953','#98203d',plum),i*52,0,53,512);
    for(const k of [-1,1]){
      c.save();c.translate(256,0);c.scale(k,1);
      rect(c,metal(c,0,0,13,0),0,0,14,512);
      line(c,brass,16,0,281,244,301);
      line(c,paper,3,0,278,236,298);
      for(let i=0;i<8;i++)gem(c,gold,22+i*30,304+i*2.5,10,9);
      c.restore();
    }
    for(let i=0;i<5;i++){
      disk(c,metal(c,0,54,0,132),i*128,49,93,81);
      disk(c,shade(c,0,17,0,124,velvet,'#fb3653',shadow),i*128,44,94,80);
    }
    disk(c,metal(c,178,241,341,341),256,285,106,69);
    disk(c,dark,256,285,94,61);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      disk(c,gold,256+43*Math.cos(a),285+27*Math.sin(a),15,9);
    }
    disk(c,paper,256,285,11,7);glow(c,gold,256,285,96);
    return;
  }
  if(kind==='moon'||kind==='star'){
    lancet(c,rng,colors,kind);
  }else if(kind==='wings'){
    // Theatre posters made with the same set of carved ornaments.
    arch(c,256,47,163,327);fill(c,metal(c,73,211,348,207));
    arch(c,256,55,152,311);fill(c,shade(c,125,96,277,341,plum,sheen,velvet,shadow,dark));
    for(let i=0;i<14;i++)gem(c,gold,139+rng()*234,149+rng()*161,4,9);
    disk(c,shade(c,204,159,297,300,paper,gold,brass),256,225,95,74);
    for(const sign of [-1,1]){
      c.save();c.translate(256,225);c.scale(sign,1);
      poly(c,dark,3,18,18,-24,81,-16,37,17);disk(c,mint,33,-4,10);
      leaf(c,trim,27,79,94,.74);
      c.restore();
    }
    gem(c,plum,256,263,15,9);star(c,dark,256,177,19);
  }else{
    for(let i=0;i<5;i++){
      const x=i*96+64;
      line(c,trim+'99',3,x,27,x,396);
      for(let j=0;j<5;j++){
        const y=98+j*61;
        gem(c,shadow,x+48,y,37,28);gem(c,brass,x+48,y,8,8);
      }
    }
    arch(c,256,46,91,329);fill(c,shadow);stroke(c,brass,6);
    for(let i=0;i<4;i++){
      for(const k of [-1,1])leaf(c,i%2?trim:brass,256,362-i*31,103,k*.65);
    }
    if(kind==='lamp')sconce(c,256,209,paper);
    else{
      ring(c,gold,4,256,218,73);ring(c,brass,8,256,218,61);
      star(c,trim,256,218,50,8);disk(c,paper,256,218,12);
    }
  }
  if(kind==='lamp'||kind==='wings')for(const k of [-1,1]){
    c.save();c.translate(k===1?0:512,0);c.scale(k,1);
    curtain(c,colors,kind==='lamp'?168:117);
    c.restore();
  }
  gilding(c,colors);
  // The leading follows the sunburst down to a carved plinth.
  for(let x=22;x<512;x+=51)disk(c,paper,x,393,2.75);
  const vignette=shade(c,0,0,0,512,'#130923aa','#180d2200','#15082a00','#10041655');
  rect(c,vignette,0,0,512,512);
}
function boards(c,rng,colors){
  // Herringbone floorboards inside the brass run of each stage square.
  rect(c,'#381626',0,0,512,512);
  const varnish=['#512126','#65262c','#792f31','#4a1d23','#72302c'];
  for(let i=0;i<8;i++)for(let j=-1;j<5;j++){
    const x=i*64,y=j*128,a=i%2?-32:32;
    poly(c,varnish[(varnish.length*rng())|0],x,y-a,x+63,y+a,x+63,y+a+126,x,y-a+126);
    for(let k=0;k<17;k++){
      const b=y-a+rng()*116;
      line(c,k%3?'#260f1a44':'#f9987333',1,x,b,x+63,b+2*a);
    }
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(256,256);c.rotate(i*TAU/4);
    rect(c,'#280e20',-256,-256,512,21);
    for(const y of [-253,-244,-230])rect(c,brass,-253,y,512,3);
    gem(c,gold,0,-239,19,11);
    gem(c,gold,-228,-228,13);
    c.restore();
  }
}
function mark(c,kind,col){
  disk(c,night,256,256,207);ring(c,metal(c,105,160,401,414),19,256,256,206);
  ring(c,col,11,256,256,173);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    ring(c,paper,7,256,256,191,a,a+.19);
  }
  if(kind==='film'){
    disk(c,col,256,256,127);
    for(let i=0;i<6;i++)disk(c,night,256+81*Math.cos(i*TAU/6),256+81*Math.sin(i*TAU/6),30);
    disk(c,dark,256,256,18);
  }else if(kind==='exit'){
    for(let j=0;j<3;j++)line(c,col,19,164,244+j*51,256,153+j*51,347,244+j*51);
  }else symbol(c,kind,kind==='moon'?287:256,256,143,col);
  glow(c,col,256,256,198);
}
function vault(c,colors){
  const [shadow,velvet,,back,trim]=colors;
  rect(c,shade(c,172,49,232,418,dark,shadow,velvet,shadow,dark),0,0,512,512);
  for(let j=0;j<4;j++){
    c.save();c.translate(256,256);c.rotate(j*TAU/4);
    poly(c,back,0,-205,256,-256,211,0);
    for(let i=0;i<3;i++)ring(c,brass,5,256,-256,190+i*73,Math.PI*.5,Math.PI);
    line(c,gold,5,-240,-242,240,-242);
    gem(c,gold,-192,-192,19);
    c.restore();
  }
  disk(c,dark,256,256,170);ring(c,metal(c,113,114,316,385),12,256,256,166);
  for(let i=0;i<16;i++)leaf(c,i%2?brass:trim,256,256,154,i*Math.PI/8);
  disk(c,shadow,256,256,74);ring(c,gold,8,256,256,71);
  star(c,paper,256,256,53,8);glow(c,gold,256,256,131);
}
const W=960,H=540,U=W/2,V=272,EYE=.65,HEIGHT=2.1;
let cache;
function texture(paint,rng){
  const surface=sheet(512,512),c=surface.getContext('2d',{alpha:false,willReadFrequently:true});
  paint(c);
  const data=c.getImageData(0,0,512,512).data;
  for(let i=0;i<data.length;i+=4){
    const n=(rng()-.5)*11;
    data[i]+=n;data[i+1]+=n;data[i+2]+=n;
  }
  return data;
}
// The long axis of a wall stays legible down the hall. Filter once at
// the stage change rather than sampling tiny highlights on every turn.
function smaller(source,height=128){
  const c=sheet(512,512).getContext('2d',{willReadFrequently:true});
  c.putImageData(new ImageData(source,512,512),0,0);
  const b=sheet(128,height).getContext('2d',{willReadFrequently:true});
  b.imageSmoothingQuality='high';
  b.drawImage(c.canvas,0,0,128,height);
  return b.getImageData(0,0,128,height).data;
}
function prepare(s){
  if(cache?.stage===s.stage)return cache;
  const colors=fabrics[s.stage],rng=seededRandom(8719+s.stage*619),walls={};
  for(const k of ['wings','lamp','moon','star','carved','D'])
    walls[k]=texture(c=>wall(c,rng,colors,k),rng);
  const ceiling=texture(c=>vault(c,colors),rng);
  const floor=texture(c=>boards(c,rng,colors),rng),ground=[floor];
  for(const [kind,col] of [['star',gold],['moon',ice],['film',paper],['exit',mint]]){
    ground.push(texture(c=>{
      c.putImageData(new ImageData(floor,512,512),0,0);mark(c,kind,col);
    },rng));
  }
  const layer=sheet(W,H),ctx=layer.getContext('2d',{alpha:false});
  const farWalls=Object.fromEntries(Object.entries(walls).map(([key,wall])=>[key,smaller(wall,256)]));
  cache={stage:s.stage,colors,ground,ceiling,walls,farWalls,farGround:ground.map(src=>smaller(src)),
    farCeiling:smaller(ceiling),layer,ctx,frame:ctx.createImageData(W,H),
    depth:new Float32Array(W),tiles:new Uint8Array(s.width*s.depth)};
  return cache;
}

// Bearing zero looks along +Z. Sample pixel centres on a pinhole lens.
// Wall depth is measured along the view axis so a flat stays straight.
const motifs=['carved','lamp','moon','wings','carved','star','lamp','carved'];
function scenery(s,a){
  const {depth,walls,ceiling,ground,tiles,ctx,frame}=a,p=frame.data;
  const {x,z,yaw,films}=s,dx=Math.sin(yaw),dz=Math.cos(yaw);
  if(a.x===x&&a.z===z&&a.yaw===yaw&&a.films===films)return;
  a.x=x;a.z=z;a.yaw=yaw;a.films=films;
  tiles.fill(0);
  const cell=o=>Math.floor(o.z)*s.width+Math.floor(o.x),room=s.rooms[films];
  if(room){
    tiles[cell(room.marks[0])]=1;tiles[cell(room.marks[1])]=2;tiles[cell(room.seal)]=3;
  }else tiles[cell(s.exit)]=4;
  for(let i=0;i<W;i++){
    const u=(i+.5-U)/F,rx=dx+dz*u,rz=dz-dx*u;
    const hit=ray(s,rx,rz),d=Math.max(.01,hit.t),side=hit.axis==='x';
    depth[i]=d;
    const choice=(hit.x*3+hit.z*5+Number(side)*2+5*s.stage)&7;
    const far=d>3.65,rows=far?256:512,cols=far?128:512;
    const src=(far?a.farWalls:walls)[hit.wall==='D'?'D':motifs[choice]];
    const frac=side?-(z+rz*d)*Math.sign(rx):(x+rx*d)*Math.sign(rz);
    const column=(Math.floor(frac*cols)&(cols-1))*4;
    const top=V-F*(HEIGHT-EYE)/d,base=V+F*EYE/d;
    const start=Math.max(0,Math.ceil(top-.5)),end=Math.min(H,Math.ceil(base-.5));
    const light=(side?.86:1.07)/(1+.038*d),mist=Math.min(1,d*.049);
    const scale=rows*d/(F*HEIGHT);
    for(let j=start;j<end;j++){
      const v=column+Math.min(rows-1,Math.floor((j+.5-top)*scale))*cols*4;
      const k=(j*W+i)*4;
      p[k]=src[v]*light+mist*63;p[k+1]=src[v+1]*light+mist*31;p[k+2]=src[v+2]*light+mist*75;
      p[k+3]=255;
    }
  }
  // Two horizontal planes. Reflect the projected wall column through the
  // varnish, leaving painted crew marks and seals clear of the reflection.
  for(let j=0;j<H;j++){
    const deck=j>=V;
    const d=F*(deck?EYE:HEIGHT-EYE)/Math.abs(V-j-.5),step=d/F,off=(.5-U)*step;
    const light=(deck?1.18:.46)/(1+.069*d),fog=Math.min(1,d*.038);
    const far=d>2.48,map=far?a.farGround:ground,roof=far?a.farCeiling:ceiling;
    const n=far?128:512,mask=n-1;
    let xx=x+dx*d+dz*off,zz=z+dz*d-dx*off;
    for(let i=0;i<W;i++,xx+=dz*step,zz-=dx*step){
      const wallDepth=depth[i];
      if(d>wallDepth)continue;
      const v=(((xx*n)&mask)+((zz*n)&mask)*n)*4,k=(j*W+i)*4;
      if(deck){
        const tile=tiles[(zz|0)*s.width+(xx|0)],src=map[tile??0];
        const mirror=Math.floor(2*V-j-1+2*F*EYE/wallDepth);
        const r=(Math.min(H-1,mirror)*W+i)*4;
        const gloss=tile?.06:.19+((v>>2)&7)*.009;
        p[k]=src[v]*light+p[r]*gloss;p[k+1]=src[v+1]*light+p[r+1]*gloss;
        p[k+2]=src[v+2]*light+p[r+2]*gloss;
      }else{
        p[k]=roof[v]*light+fog*34;p[k+1]=roof[v+1]*light+fog*19;
        p[k+2]=roof[v+2]*light+fog*56;
      }
      p[k+3]=255;
    }
  }
  ctx.putImageData(frame,0,0);
}

const tone=i=>i?ice:gold,motif=i=>i?'moon':'star';
function medallion(c,i,x,y,r){
  const col=tone(i);
  disk(c,dark,x,y,r);ring(c,col,r*.08,x,y,r);
  symbol(c,motif(i),x+(i?r*.1:0),y,r*.81,col);
}
function face(c,mask,col,blink){
  // A pair of independent enamel cheek pieces under the pearl mask.
  c.beginPath();c.moveTo(-28,-8);
  c.bezierCurveTo(-28,-34,28,-34,28,-8);
  c.bezierCurveTo(28,14,12,24,0,23);c.bezierCurveTo(-11,24,-28,14,-28,-8);
  fill(c,mask);stroke(c,night,2);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    disk(c,'#ee8274',17,8,5,2.6);
    c.beginPath();c.moveTo(1,1);c.quadraticCurveTo(6,-12,25,-9);
    c.quadraticCurveTo(14,12,1,1);fill(c,dark);
    if(blink)line(c,col,2,6,1,17,-2);
    else{disk(c,col,11,-1,3.5,5);disk(c,paper,10,-3,1.4);}
    line(c,brass,2,6,-10,20,-14);
    c.restore();
  }
  gem(c,dark,0,-13,4,7);
  c.beginPath();c.moveTo(-6,11);c.quadraticCurveTo(0,16,6,10);stroke(c,plum,1.8);
}
function puppet(c,e,t){
  const {kind}=e,col=tone(e.tone),blink=t>0&&Math.cos(t*4+e.id)>.955;
  const big=kind==='maestro',spin=kind==='whirl',duet=kind==='duet';
  const cape=big?'#712f91':spin?'#015977':duet?'#256957':'#aa1848';
  const satin=shade(c,-27,0,28,0,dark,cape,col,cape,dark),alloy=metal(c,0,-19,17,19);
  const sway=Math.sin(t*3+e.id),floating=-2*Math.cos(t*4+e.id);
  c.translate(0,floating);c.rotate((spin?.13:.042)*sway);
  for(const k of [-1,1]){
    const handY=-2+16*k*sway,shoe=50+7*k*sway;
    c.save();c.scale(k,1);
    line(c,'#fff5c15e',.8,40,-164,39,handY);
    line(c,dark,9,11,21,12,40,16,shoe);
    line(c,gold,4,11,21,12,40,16,shoe);
    disk(c,night,18,shoe,11,6);line(c,col,3,14,shoe-2,24,shoe-2);
    line(c,night,12,13,3,29,13,39,handY);
    line(c,cape,8,13,3,29,13,39,handY);
    disk(c,alloy,29,13,6);disk(c,paper,39,handY,7);
    if(big)line(c,gold,2,39,handY,52,handY-32);
    if(spin)for(let i=0;i<3;i++)leaf(c,i%2?col:cape,16,13,44,.6+.7*i);
    c.restore();
  }
  poly(c,dark,-17,-1,17,-1,29,32,0,40,-29,32);
  poly(c,satin,-14,-2,14,-2,25,29,0,36,-25,29);
  gem(c,night,0,19,10,14);gem(c,col,0,18,6,9);
  for(let i=-3;i<=3;i++)disk(c,i%2?paper:col,i*7,2-.4*i*i,7,8);
  c.save();c.translate(0,-24);c.rotate(sway*.05);
  disk(c,dark,0,-2,35,32);disk(c,cape,0,-4,32,28);
  for(const k of [-1,1]){
    c.save();c.scale(k,1);
    if(big){
      poly(c,alloy,0,-25,0,-51,13,-38,27,-48,22,-19);
      gem(c,col,9,-31,4,7);
    }else if(duet){
      leaf(c,col,26,-5,43,.62);leaf(c,gold,25,0,33,1.08);
    }else{
      const lift=spin?-44:-17+5*k*sway;
      c.beginPath();c.moveTo(1,-19);c.bezierCurveTo(10,-47,38,-46,44,lift);
      c.quadraticCurveTo(36,-26,25,-4);c.closePath();fill(c,k===1?cape:col);stroke(c,dark,2.5);
      disk(c,alloy,44,lift,5.5);
    }
    c.restore();
  }
  face(c,shade(c,-24,-7,29,4,'#b76561',paper,paper,'#cb9382'),col,blink);
  if(duet){
    c.save();c.translate(23,-25);c.scale(.52,.52);c.rotate(.44);
    face(c,paper,tone(1-e.tone),!blink);c.restore();
  }
  c.restore();
  if(e.flash)glow(c,paper,0,-12,71);
  else if(e.cool<=15)ring(c,rose,2,0,-4,52);
}
function porter(c,a,t){
  const k=a.id,col=tone(k),body=k?'#168278':'#d77525';
  const plate=metal(c,-23,-17,29,11);
  c.translate(0,Math.cos(t*5+4*k)*3);
  glow(c,col,0,19,31);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    const v=Math.sin(t*5+k)*4*d;
    line(c,night,6,13,2,22,13,24,v+16);
    disk(c,plate,23,v+15,6);
    line(c,gold,3,10,18,10,24);
    disk(c,dark,10,25,7,4);
    c.restore();
  }
  disk(c,dark,0,10,17,15);
  disk(c,body,0,8,15,14);
  medallion(c,k,0,12,9);
  line(c,night,3,0,-24,0,-37);
  disk(c,col,0,-36,5);
  for(const d of [-1,1]){
    disk(c,plate,d*23,-11,6,10);
    disk(c,col,d*23,-12,4);
  }
  disk(c,night,0,-11,24,19);
  disk(c,plate,0,-12,23,18);
  disk(c,body,0,-12,20,16);
  disk(c,dark,0,-10,19,12);
  for(const d of [-1,1]){
    disk(c,col,d*8,-11,4,6);disk(c,paper,d*8+1,-13,1.4);
  }
  line(c,col,1.5,-3,-5,0,-4,3,-5);
  if(a.posted)ring(c,col,2,0,-6,34,-2.8,-.34);
}

function screen(s,p){
  const q=project(s,p);
  return q&&{x:U+q.offset,y:V+EYE*q.k,d:q.d,k:q.k};
}
// Construct the visible spans of one upright plane. Clip a puppet's
// moving hands, its strings and its shadow with the same depth samples.
function clip(c,a,p,r){
  const l=Math.max(0,Math.floor(p.x-r)),end=Math.min(W,Math.ceil(p.x+r));
  let any=false,i=l;
  c.beginPath();
  while(i<end){
    if(a.depth[i]<p.d){i++;continue;}
    const start=i++;
    while(i<end&&a.depth[i]>=p.d)i++;
    c.rect(start,0,i-start,H);any=true;
  }
  c.clip();return any;
}
function pendulum(c,t,colors){
  const sway=.04*Math.sin(t*2);
  c.rotate(sway);
  line(c,brass,1.6,0,0,0,37);
  disk(c,night,0,48,12,16);ring(c,brass,2,0,48,14);
  gem(c,colors[4],0,48,11,17);
  gem(c,paper,0,48,8,14);
  disk(c,metal(c,-11,32,11,38),0,32,11,4);
  disk(c,gold,0,65,5,2.5);
  glow(c,gold,0,48,42);
}
function place(c,p,t,aim){
  const col=p.type==='exit'?mint:p.type==='seal'?paper:tone(p.actor.id);
  const x=p.x,y=p.y;
  if(p.type==='exit'||p.type==='seal'){
    if(y<513){
      const r=Math.min(98,p.k*.4);
      glow(c,col,x,y,1.15*r);
      const y0=y-r*.32-7;
      if(!aim||Math.abs(x-U)>134||y0<371){
        disk(c,dark+'e2',x,y0,41,14);
        label(c,p.type==='exit'?'EXIT':'SEAL',x,y0+5,16,col);
      }
    }
    for(let i=0;i<7;i++){
      const phase=(i*.317+t*.52)%1;
      gem(c,col,x+.32*p.k*Math.sin(i+3*t),y-phase*.42*p.k,2,3);
    }
  }else if(p.type==='mark'&&y<526){
    const raised=y-clamp(.28*p.k,18,53);
    glow(c,col,x,y,.4*p.k);
    if(!p.actor.posted){
      disk(c,dark+'bc',x,raised,34,13);
      label(c,p.actor.id?'LUNE':'PIP',x,raised+5,16,col);
    }
  }
}
function troupe(c,s,a,t,aim){
  const planes=[],tags=[];
  function placeAt(type,o,actor=o){
    const p=screen(s,o);
    if(!p||p.x< -p.k||p.x>W+p.k)return;
    planes.push({...p,type,actor});
  }
  for(const room of s.rooms){
    if(room.id===s.films){
      for(const [i,mark] of room.marks.entries())placeAt('mark',mark,s.crew[i]);
      placeAt('seal',room.seal);
    }
    for(const x of [-2.5,2.5])for(const z of [-2.5,2.5])
      placeAt('lamp',{x:room.x+x,z:room.z+z});
  }
  if(s.films===s.quota)placeAt('exit',s.exit);
  for(const e of s.cast)if(e.room===s.films)placeAt('actor',e);
  for(const a of s.crew)placeAt('crew',a);
  planes.sort((a,b)=>b.d-a.d);
  for(const p of planes){
    const {x,y,d,k,type,actor:o}=p;
    if(type==='lamp'&&y-k*(HEIGHT-.87)<0)continue;
    c.save();
    if(!clip(c,a,p,k*.91+58)){c.restore();continue;}
    if(type==='lamp'){
      c.translate(x,y-HEIGHT*k);c.scale(k*.01,k*.01);
      pendulum(c,t+d,a.colors);
    }else if(type==='actor'||type==='crew'){
      const member=type==='crew',q=Math.min(member?3:5,k/100);
      if(d<.42&&member){c.restore();continue;}
      const dy=member?Math.min(y-43*q,412):V;
      disk(c,'#130c1aa9',x,y,35*q,6*q);
      if(member&&d<1.32)c.globalAlpha=clamp((d-.42)/.9,.22,1);
      if(member&&aim&&Math.abs(x-U)<k*.29)c.globalAlpha*=.43;
      c.translate(x,dy);c.scale(q,q);
      if(member)porter(c,o,t);
      else{
        glow(c,tone(o.tone),0,-5,64);
        puppet(c,o,t);
        if(x>=0&&x<W&&a.depth[Math.floor(x)]>=d)
          tags.push({x,y:clamp(dy-88*q,118,244),o});
      }
    }else place(c,p,t,aim);
    c.restore();
  }
  for(const {x,y,o} of tags){
    const aimed=o===aim,col=tone(o.tone);
    const r=aimed?24:20;
    if(aimed)ring(c,paper,2.5,x,y,r+4);
    medallion(c,o.tone,x,y,r);
    if(s.phase==='briefing')continue;
    const labelY=y-r-19,w=46;
    rect(c,dark+'ea',x-w,labelY-13,w*2,23);
    label(c,o.kind.toUpperCase(),x,labelY+4,15,aimed?paper:col);
    const left=x-w+2,span=(w*2-4)/o.max;
    for(let i=0;i<o.max;i++)rect(c,i<o.hp?col:'#725254',left+span*i,labelY+9,span-2,4);
  }
  for(let i=0;i<49;i++){
    const x=((i*317+17*t+W-s.yaw*143)%W+W)%W,y=(i*209+7.6*t)%H;
    const r=.59+.47*Math.sin(i+t*4);
    gem(c,(i%3?gold:paper)+'a8',x,y,r*1.5,r*2.6);
  }
}
function lantern(c,s,t){
  const x=747+Math.sin(t*1.7)*5,y=451+4*Math.cos(2*t),col=tone(s.tone);
  if(s.shot){
    const q=screen(s,s.shot),tx=q?q.x:U,ty=V-5;
    const lamp=tone(s.shot.tone),beam=shade(c,x,y,tx,ty,lamp+'c3',lamp+'61',lamp+'22');
    poly(c,beam,x-26,y+8,x+18,y-26,tx+28,ty-31,tx-28,ty+35);
    for(let i=0;i<3;i++){
      const r=Math.sin(7*t+i*TAU/3)*45;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+tx)/2+r,(y+ty)/2-r,tx,ty);
      stroke(c,i?lamp:paper,i?4:2);
    }
    if(s.shot.hit){
      glow(c,lamp,tx,ty,73);
      for(let i=0;i<11;i++){
        const a=i*TAU/11+t,d=20+17*(i%3)+s.shot.life*2;
        gem(c,i%2?paper:lamp,tx+d*Math.cos(a),ty+d*Math.sin(a),4,9);
      }
    }
  }
  c.save();c.translate(x,y);c.rotate(-.115+.018*Math.sin(1.5*t));
  // The lantern hangs in a polished yoke. Cut glass vanes around the
  // live sign catch the colour of the selected light.
  const frame=metal(c,-72,-37,71,18),steel=shade(c,-77,0,58,0,night,'#356066','#328484','#153449',dark);
  disk(c,dark,0,92,98,24);disk(c,frame,0,89,90,19);
  for(const k of [-1,1]){
    c.save();c.scale(k,1);
    c.beginPath();c.moveTo(58,-36);c.bezierCurveTo(122,-51,72,37,89,82);
    stroke(c,dark,18);stroke(c,frame,10);
    leaf(c,steel,74,24,58,.56);leaf(c,brass,67,35,51,1.1);
    gem(c,gold,84,-14,6,11);
    c.restore();
  }
  ring(c,dark,12,0,-97,19);ring(c,frame,6,0,-97,19);
  poly(c,dark,-65,-41,-62,55,-33,85,33,85,62,55,65,-41,0,-97);
  poly(c,shade(c,-52,0,55,0,night,col,night),-58,-43,-50,58,0,76,50,58,58,-43,0,-84);
  for(const k of [-1,1]){
    c.save();c.scale(k,1);
    poly(c,frame,42,-46,53,-46,48,64,37,67);
    line(c,paper,2,50,-32,46,18);
    c.restore();
  }
  disk(c,steel,0,63,66,18);
  disk(c,frame,0,57,67,15);disk(c,night,0,54,61,12);
  disk(c,col,0,54,43,6);
  poly(c,steel,-77,-41,-31,-72,0,-91,31,-72,77,-41,0,-27);
  for(let i=-2;i<=2;i++){
    line(c,brass,3,0,-88,28*i,-42);
    gem(c,i%2?col:gold,i*19,-55,3,7);
  }
  disk(c,frame,0,-86,18,6);disk(c,gold,0,-91,10,5);
  disk(c,dark,0,-35,76,12);disk(c,frame,0,-41,78,10);
  for(let i=0;i<7;i++)disk(c,paper,(i-3)*21,-40,2.5);
  disk(c,dark,0,8,49);ring(c,frame,9,0,8,45);
  symbol(c,motif(s.tone),s.tone?5:0,8,34,col);
  glow(c,col,0,8,s.shot?113:51);
  c.restore();
}
function scroll(c,x,y,w,h){
  c.save();
  c.beginPath();c.roundRect(x,y,w,h,12);
  fill(c,'#18102bf2');stroke(c,brass,2);
  c.beginPath();c.roundRect(x+4,y+4,w-8,h-8,9);stroke(c,'#ffc76162',1);
  for(const k of [x,x+w])gem(c,gold,k,y+h*.5,4,9);
  c.restore();
}
function focus(c,s){
  const x=84,y=455,col=s.hp<28?rose:mint;
  disk(c,dark,x,y,69);ring(c,metal(c,19,410,147,499),8,x,y,67);
  ring(c,'#583443',9,x,y,52,.74*Math.PI,2.26*Math.PI);
  ring(c,col,9,x,y,52,.74*Math.PI,(.74+1.52*s.hp/100)*Math.PI);
  for(let i=0;i<=20;i++){
    const a=(.74+1.52*i/20)*Math.PI;
    ring(c,i%5?dark:paper,11,x,y,52,a,a+.03);
  }
  label(c,String(s.hp),x,y+9,36,paper);
  label(c,'FOCUS',x,y+32,15,col);
  for(const d of [-1,1]){
    leaf(c,brass,x+43*d,y+58,47,d*.63);leaf(c,gold,x+46*d,y+54,40,d*.31);
  }
}

function chart(c,s,large){
  const size=large?Math.floor(Math.min(529/s.width,414/s.depth)):Math.min(13,131/Math.max(s.width,s.depth));
  const w=size*s.width,h=size*s.depth,r=large?Math.max(5,.34*size):Math.max(1.6,.27*size);
  const left=(large?307:863)-w*.5,top=(large?287:98)-h*.5;
  if(large){
    scroll(c,16,12,928,516);
    label(c,MISSIONS[s.stage].name.toUpperCase(),51,58,27,paper,'left',479,true);
    label(c,'N ↑',564,56,19,ice,'right');
    line(c,brass,2,589,38,589,505);
    label(c,'THE PLAYBILL',615,62,24,gold,'left',286,true);
    const entries=[['◆','Recording seal',paper],['★','Pip’s mark',gold],['☾','Lune’s mark',ice],
      ['●','Puppet',rose],['■','Closed curtain','#ef5277'],['►','Green exit',mint]];
    for(const [i,[icon,msg,col]] of entries.entries()){
      const y=121+i*44;
      label(c,icon,631,y,24,col);
      label(c,msg,667,y,21,paper,'left');
    }
    line(c,brass,1,614,374,904,374);
    label(c,'Time keeps moving.',622,422,21,gold,'left');
    label(c,'Release Map to close.',622,461,20,paper,'left');
  }else scroll(c,left-10,top-10,w+20,h+20);
  const point=p=>[left+p.x*size,top+(s.depth-p.z)*size];
  rect(c,'#100e1d',left,top,w,h);
  for(const room of s.rooms){
    const [x,y]=point(room);
    rect(c,room.done?'#153d3e':room.id===s.films?'#594536':'#262838',x-4.5*size,y-4.5*size,size*9,size*9);
    if(large)label(c,room.id+1,x,y+size*1.6,size*2.5,'#ffffff26');
  }
  for(let z=0;z<s.depth;z++)for(let x=0;x<s.width;x++){
    const tile=s.grid[z][x];
    if(tile==='.')continue;
    rect(c,tile==='D'?'#fc5074':'#0c0c18',left+x*size,top+(s.depth-z-1)*size,size+.2,size+.2);
  }
  const room=s.rooms[s.films];
  if(room){
    for(const [i,p] of room.marks.entries()){
      const [x,y]=point(p);
      if(large)symbol(c,motif(i),x,y,r*1.47,tone(i));
      else ring(c,tone(i),1.5,x,y,r);
    }
    gem(c,paper,...point(room.seal),r*1.3);
    for(const e of s.cast)if(e.room===s.films)disk(c,rose,...point(e),r*.87);
  }
  const [x,y]=point(s.exit);
  poly(c,mint,x-r,y-r,x+r,y,x-r,y+r);
  for(const o of s.crew){
    const [x,y]=point(o);
    if(large&&o.path.length)line(c,tone(o.id),1.8,x,y,...o.path.flatMap(point));
    disk(c,tone(o.id),x,y,r*.59);
  }
  c.save();c.translate(...point(s));c.rotate(s.yaw);c.scale(r,r);
  poly(c,dark,0,-2.76,1.91,2,0,1.56,-1.91,2);
  poly(c,paper,0,-2.2,1.44,1.38,0,.8,-1.44,1.38);
  c.restore();
}
function hud(c,s,aim){
  const col=tone(s.tone),seconds=Math.ceil((s.limit-s.tick)/HZ);
  const room=s.rooms[s.films],marks=s.crew.filter(o=>o.posted).length;
  const matching=aim&&aim.tone===s.tone&&(aim.kind!=='maestro'||marks===2);
  scroll(c,19,17,280,73);
  label(c,MISSIONS[s.stage].name.toUpperCase(),35,49,23,paper,'left',243,true);
  label(c,'FILMS '+s.films+'/'+s.quota,35,75,18,gold,'left');
  label(c,seconds+' s',280,75,18,seconds<=15?rose:ice,'right');
  const goal=room?.seal??s.exit,angle=Math.atan2(goal.x-s.x,goal.z-s.z)-s.yaw;
  const far=distance(s,goal)>.65;
  if(far){
    scroll(c,363,17,234,43);
    label(c,(room?'SEAL '+(room.id+1):'EXIT')+'   '+distance(s,goal).toFixed(1),497,45,17,room?paper:mint);
    c.save();c.translate(392,39);c.rotate(angle);
    poly(c,room?paper:mint,0,-13,10,11,0,6,-10,11);c.restore();
  }else if(room){
    scroll(c,355,17,250,44);
    label(c,room.progress?'RECORDING '+room.progress*5+'%':'ON THE SEAL',U,45,18,mint);
  }
  for(const k of [-1,1]){
    const x=U+k*24;
    gem(c,dark,x,V,9,13);gem(c,aim?matching?mint:rose:col,x,V,6,10);
  }
  if(aim)ring(c,matching?mint:rose,2,U,V,24);
  disk(c,dark,U,V,4);disk(c,paper,U,V,2);
  if(aim&&!matching){
    const msg=aim.tone!==s.tone?'SWAP LIGHT':'CALL BOTH';
    scroll(c,U-83,411,166,37);
    label(c,msg,U,436,17,rose);
  }
  focus(c,s);
  for(const o of s.crew){
    const y=441+o.id*47,x=167;
    scroll(c,x,y,203,43);
    medallion(c,o.id,x+23,y+21,13);
    const name=o.id?'LUNE':'PIP';
    label(c,name,x+45,y+27,17,tone(o.id),'left');
    const duty=o.posted?'MARK ×2':o.order==='post'?'MOVING':'FOLLOW';
    label(c,duty,x+188,y+27,17,o.posted?mint:paper,'right');
  }
  scroll(c,403,477,155,47);
  medallion(c,s.tone,429,500,14);
  label(c,s.tone?'MOON':'STAR',502,507,22,col,'center',90,true);
  chart(c,s,false);
  if(s.map)chart(c,s,true);
}
export function draw(c,s,time=0,reduced=false){
  const a=prepare(s),t=reduced?0:time;
  const aim=s.phase==='briefing'?null:sight(s).target;
  c.save();
  scenery(s,a);c.drawImage(a.layer,0,0);
  const shade=c.createRadialGradient(U,V,152,U,V,576);
  shade.addColorStop(0,'#240d2200');shade.addColorStop(1,s.hurt?'#f12956a6':'#140722b7');
  rect(c,shade,0,0,W,H);
  troupe(c,s,a,t,aim);
  if(s.phase!=='briefing'){
    lantern(c,s,t);
    hud(c,s,aim);
  }
  c.restore();
}
