// SPDX-License-Identifier: Apache-2.0
// Prism Debt • roof glass, the overhead line and a city that sells daylight.
// The entire lens is local to the game. +X east, +Z north, +Y elevation.
import {clamp,seededRandom} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS} from './missions.js';
import {sight,distance,visible} from './world.js';

const TAU=Math.PI*2,F=492,EYE=1.55,CX=480,CY=270,NEAR=.12;
const mint='#3affc7',gold='#ffb125',exit='#ca7eff',pink='#ff508c',paper='#f8fffe',night='#090922';
const colors={mint,gold,lock:pink,block:'#7850e9'};
const sunlight=[
  ['#36157f','#f953b6','#ffcb83'],['#431488','#fb4c80','#ffab55'],
  ['#0e337f','#aa59ff','#fd59af'],['#380c68','#b92995','#ff6159'],
  ['#2449b5','#6bc9ff','#ffacfa'],['#401580','#ef4796','#ffc94f'],
  ['#1a1d61','#494ae6','#fd92bf'],['#49168b','#ee426f','#ffd77b'],
  ['#0b1b54','#7448fa','#fc4ec8'],['#2e1e86','#ff599b','#fffcb4'],
];
const signs=['SOL','GLARE','LUX','DAY','NOON','FLUX','LOAN','DAWN','PAY','DEBT'];
function panel(c,ink,x,y,w,h){c.fillStyle=ink;c.fillRect(x,y,w,h);}
function path(c,p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
}
function plane(c,ink,...p){path(c,p);c.closePath();c.fillStyle=ink;c.fill();}
function line(c,ink,w,...p){path(c,p);c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
function disk(c,ink,x,y,r){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function ring(c,ink,w,x,y,r,a=0,b=TAU){
  c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.arc(x,y,r,a,b);c.stroke();
}
function gradient(c,x,y,u,v,...stops){
  const g=c.createLinearGradient(x,y,u,v);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
}
function wash(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'d1');g.addColorStop(.3,color+'65');g.addColorStop(1,color+'00');
  panel(c,g,x-r,y-r,2*r,2*r);
}
function title(c,msg,x,y,size,color=paper,align='center',max=960){
  c.textAlign=align;c.font='900 italic '+size+'px system-ui,sans-serif';
  c.fillStyle=color;c.fillText(msg,x,y,max);
}
function glyph(c,msg,x,y,size,color=paper,align='center',max=960){
  c.textAlign=align;c.font='bold '+size+'px monospace';
  c.fillStyle=color;c.fillText(msg,x,y,max);
}
function sheet(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el;
}

// Distant silhouettes are a cylindrical light field. Partition into small
// angular spans at projection time to follow the same perspective as the roof.
const WIDTH=4096;
function city(stage){
  const rng=seededRandom(7411+stage*997);
  const out=sheet(WIDTH,300),c=out.getContext('2d');
  const [zenith,dusk,haze]=sunlight[stage];
  panel(c,gradient(c,0,0,0,CY,zenith,dusk,haze),0,0,WIDTH,300);
  const sun=WIDTH/2+[-141,175,-56,-218,93,252,-203,94,0,-87][stage],sy=122;
  wash(c,sun,sy,377,haze);
  for(let i=0;i<490;i++){
    const x=rng()*WIDTH,y=rng()*209,w=15+rng()*203;
    plane(c,i%4?'#ffdfa420':'#7631b530',x,y,x+w*.63,y-5,x+w*.58,y-2,x+w,y,x+w*.47,y+3);
  }
  for(let i=0;i<490;i++)disk(c,'#fffaff99',rng()*WIDTH,rng()*110,rng()+.2);
  const light=gradient(c,sun,sy-84,sun,sy+84,'#fffde6','#fff898','#ff8859');
  disk(c,light,sun,sy,81);
  for(let i=0;i<8;i++)panel(c,dusk,sun-84,sy+6+i*10,168,1+i*.64);
  ring(c,'#fff8e691',1,sun,sy,93);
  for(let layer=0;layer<3;layer++){
    let x=0;
    while(x<WIDTH){
      const w=Math.ceil(4+rng()*(14+layer*12)),y=246-rng()*(68+layer*14);
      const h=276-y,tint=['#aa459f','#602e90','#231354'][layer];
      panel(c,tint,x,y,w,h);
      panel(c,'#f5aabb4d',x,y,w*.22,h);
      if(rng()>.62){
        panel(c,tint,x+w*.27,y-13,w*.4,16);panel(c,tint,x+w*.54,y-37,1,37);
        disk(c,pink,x+w*.54,y-37,1.5);
      }
      if(layer===2)for(let j=6;j<h;j+=6){
        if(rng()>.4)panel(c,j%4?'#f2a2ff9c':'#6e8efa',x+2,y+j,w*(.2+rng()*.6),1.3);
      }
      x+=w;
    }
  }
  // Towers, heliostat crowns and signs on the elevated district.
  for(let i=0;i<39;i++){
    const x=64+i*105+Math.round(rng()*19),w=43+Math.round(rng()*51);
    if(Math.abs(x-sun)<138)continue;
    const y=22+Math.round(rng()*128),ink=[pink,'#58eafa','#ffbe74','#bd92ff'][i%4];
    panel(c,'#120c39',x-w*.5,y,w,282-y);
    panel(c,gradient(c,x-w*.22,y,x+w*.55,y,'#2f1c65','#110c35'),x-w*.22,y,w*.72,282-y);
    panel(c,'#150f40',x-w*.3,y-11,w*.7,11);
    panel(c,ink,x-w*.31,y-8,w*.72,2);
    for(let j=0;j<5;j++){
      const sx=x+(rng()-.5)*w*.41,h=8+rng()*39;
      panel(c,'#241048',sx,y-h,1,h);disk(c,ink,sx,y-h,1);
    }
    for(let j=10;j<267-y;j+=7){
      panel(c,j%3?'#513393':'#3976a8',x-w*.43,y+j,w*.14,2);
      for(let k=0;k<6;k++)if(rng()>.25)
        panel(c,rng()>.9?ink:'#6640ad',x+w*(k-2)*.097,y+j,w*.065,2);
    }
    panel(c,ink,x-w*.48,y+5,2,250-y);
    if(i%2){
      panel(c,ink,x-w*.25,y+25,w*.61,88);
      panel(c,'#1a1042',x-w*.22,y+27,w*.56,84);
      c.save();c.translate(x,y+68);c.rotate(-TAU*.25);
      title(c,signs[(i+stage)%10],0,13,34,ink,'center',74);c.restore();
    }else{
      panel(c,ink,x-w*.54,y+23,w*1.08,w*.75);
      title(c,signs[(i+stage)%10],x,y+26+w*.47,w*.45,'#171034','center',w*.93);
      panel(c,'#100731',x-w*.44,y+26+w*.52,w*.88,2);
    }
    wash(c,x,y+40,69,ink);
  }
  panel(c,gradient(c,0,176,0,294,dusk+'00',dusk+'49','#1b133e'),0,176,WIDTH,124);
  return out;
}
function panorama(c,yaw,sky){
  for(let i=0;i<40;i++){
    const x=i*24;
    const a=yaw+Math.atan((x-CX)/F),b=yaw+Math.atan((x+24-CX)/F);
    const left=((.5+a/TAU)%1+1)%1*WIDTH,span=(b-a)*WIDTH/TAU;
    c.drawImage(sky,left,0,span,300,x,0,24,300);
    if(left+span>WIDTH){
      const rem=left+span-WIDTH,w=rem*24/span;
      c.drawImage(sky,0,0,rem,300,x+24-w,0,w,300);
    }
  }
}
function transit(c,yaw,t){
  for(let i=0;i<10;i++){
    const heading=i%2?1:-1;
    const arc=heading*((i+1)*.67+t*(.09+.014*(i%4)))-yaw;
    const d=Math.cos(arc);
    if(d<.55)continue;
    const x=CX+Math.sin(arc)*F/d,y=CY-(35+i%4*23)/d;
    c.save();c.translate(x,y);c.scale(heading*(.25+.19*(i%3))/d,.57/d);
    plane(c,'#b4f5ff85',-193,0,-24,-5,-20,2);
    plane(c,'#ffe9e4',-39,-7,9,-9,39,2,-42,0);
    plane(c,'#22184d',-46,-4,16,-4,42,2,32,6,-24,7);
    for(let j=0;j<7;j++)panel(c,'#5de4ef',-30+j*7,-1,5,3);
    panel(c,pink,-39,-2,6,4);wash(c,-36,-2,18,pink);c.restore();
  }
}

// World-to-eye and near-plane clipping. Faces can extend behind the
// viewer, so preserve the original material coordinates when cutting.
const view=(cam,x,z)=>({
  u:(x-cam.x)*cam.cs-(z-cam.z)*cam.sn,
  d:(x-cam.x)*cam.sn+(z-cam.z)*cam.cs,
});
function face(list,cam,b,x,z,X,Z){
  const a=view(cam,x,z),p=view(cam,X,Z);
  let lo=0,hi=1;
  function clip(l,r){
    if(l<0&&r<0)return false;
    if(l<0)lo=Math.max(lo,l/(l-r));
    if(r<0)hi=Math.min(hi,l/(l-r));
    return hi>lo;
  }
  if(!clip(a.d-NEAR,p.d-NEAR)||!clip(CX*a.d+F*a.u,CX*p.d+F*p.u)||
    !clip(CX*a.d-F*a.u,CX*p.d-F*p.u))return;
  const du=p.u-a.u,dd=p.d-a.d;
  const left=F/(a.d+lo*dd),right=F/(a.d+hi*dd);
  const x0=CX+(a.u+lo*du)*left,x1=CX+(a.u+hi*du)*right;
  if(x1-x0<.025)return;
  list.push({x0,x1,left,right,lo,hi,a,du,dd,b,side:x===X,length:Math.abs(x-X)+Math.abs(z-Z)});
}
function block(list,cam,b){
  const {x,z,w,d}=b,X=x+w,Z=z+d;
  if(z>cam.z)face(list,cam,b,x,z,X,z);
  if(Z<cam.z)face(list,cam,b,X,Z,x,Z);
  if(x>cam.x)face(list,cam,b,x,Z,x,z);
  if(X<cam.x)face(list,cam,b,X,z,X,Z);
}
function add(list,cam,kind,item,r){
  const p=view(cam,item.x,item.z);
  if(p.d<NEAR||Math.abs(p.u)-r>p.d*CX/F)return;
  const q=F/p.d,x=CX+p.u*q;
  list.push({kind,item,x0:x-r*q,x1:x+r*q,x,left:q,right:q});
}
function scene(s,cam){
  const list=[];
  const b={kind:'edge',h:.49};
  face(list,cam,b,0,0,0,s.depth);
  face(list,cam,b,0,s.depth,s.width,s.depth);
  face(list,cam,b,s.width,s.depth,s.width,0);
  face(list,cam,b,s.width,0,0,0);
  for(const w of s.walls)block(list,cam,w);
  for(const n of s.nodes)add(list,cam,'node',n,.89);
  for(const p of s.packs)add(list,cam,'pack',p,.56);
  add(list,cam,'exit',s.exit,1.58);
  if(s.decoy)add(list,cam,'echo',s.decoy,.72);
  for(const e of s.enemies)add(list,cam,'drone',e,e.kind==='crown'?1.05:.77);
  for(const bolt of s.bolts)add(list,cam,'bolt',bolt,.23);
  return ordered(list);
}

// Reciprocal depth is affine in screen X. Compare only pairs that share
// screen columns, where their relative depth actually matters. Resolve
// crossing particle spans by midpoint and break ties by stable draw index.
function ordered(parts){
  const count=parts.length,behind=new Uint16Array(count);
  const next=Array.from({length:count},()=>[]),result=[];
  function q(a,x){return a.left+(a.right-a.left)*(x-a.x0)/(a.x1-a.x0);}
  for(let i=0;i<count;i++){
    const a=parts[i];
    for(let j=0;j<i;j++){
      const b=parts[j],lo=Math.max(a.x0,b.x0),hi=Math.min(a.x1,b.x1);
      if(hi<=lo)continue;
      const x=(lo+hi)*.5,far=q(a,x)<q(b,x)?i:j,near=far===i?j:i;
      next[far].push(near);behind[near]++;
    }
  }
  while(result.length<count){
    let k=-1;
    for(let i=0;i<count;i++){
      if(behind[i]===65535)continue;
      if(k===-1||behind[i]<behind[k])k=i;
      if(!behind[k])break;
    }
    behind[k]=65535;result.push(parts[k]);
    for(const i of next[k])if(behind[i]!==65535)behind[i]--;
  }
  return result;
}
function glass(c,f,s,mirror){
  const {x0,x1,left,right,lo,hi,a,du,dd,b,length,side}=f;
  const {h,kind}=b,angle=mirror?-1:1,smoke=kind==='block';
  const span=x1-x0,ink=colors[kind],pass=kind===s.channel;
  if(mirror&&Math.min(left,right)*EYE>CY)return;
  function pane(tint,l,r,base,top,slope=0){
    if(l>=hi||r<=lo)return;
    l=Math.max(lo,l);r=Math.min(hi,r);
    const L=F/(a.d+l*dd),R=F/(a.d+r*dd);
    const x=CX+(a.u+du*l)*L,y=CX+(a.u+du*r)*R;
    plane(c,tint,x,CY+(EYE-(base+slope*l)*angle)*L,y,CY+(EYE-(base+slope*r)*angle)*R,
      y,CY+(EYE-(top+slope*r)*angle)*R,x,CY+(EYE-(top+slope*l)*angle)*L);
  }
  if(kind==='edge'){
    pane('#151030',0,1,0,.46);pane('#9c76ec',0,1,.08,.18);
    pane('#ffbcea',0,1,.36,.49);
    if(!mirror)for(let i=0;i<18;i++)pane(night,i/18,i/18+.012,0,.5);
    return;
  }
  if(mirror){
    pane(smoke?'#200e4d':ink+'a1',0,1,0,h);
    pane(smoke?'#8f66ff':ink,0,1,.06,.18);pane(paper,0,1,h-.17,h-.07);
    return;
  }
  const top=CY+(EYE-h)*(left+right)/2,base=CY+EYE*(left+right)/2;
  if(smoke){
    const tint=side?gradient(c,0,top,0,base,'#462f8b','#20144a','#100e30'):
      gradient(c,0,top,0,base,'#eb6bcb','#50358b','#120e3f','#151332');
    pane(tint,0,1,0,h);
    pane('#25194094',0,.16,0,h);
    pane('#ea95ff5c',.58,.71,0,h);
    pane('#ffdcff47',.74,.76,0,h);
    pane('#190c33',0,1,h-.4,h-.22);
    pane('#0d0b21',0,1,.17,.57);
    pane('#5135ac',0,1,.31,.36);
    pane(side?'#20cdd9':'#ff74bf',0,1,h-.13,h);
    const count=Math.ceil(length/2.7);
    for(let i=0;i<count;i++){
      const l=i/count,r=(i+1)/count;
      pane(night,l,l+.1/length,0,h);
      pane('#efddff8a',l+.1/length,l+.14/length,0,h);
      if(span<40||length<1.2)continue;
      for(let j=1;j<h-1;j+=.68){
        pane('#090d26ad',l+.17/count,r-.07/count,j,j+.21);
        pane((j+i)%3<1?'#ff91cb':'#837cef',l+.21/count,l+.47/count,j+.02,j+.09);
      }
    }
    pane('#9859ff',0,1,.05,.18);
    if(length>3&&span>55){
      // Enamel district murals. Project the lettering and the translucent
      // fins in the very same surface coordinates as the building face.
      const hue=[pink,'#acf843','#fca171','#5adaff','#ffaec6','#fe6049',
        '#989bff','#f47ed7','#ffb269','#f5c4ff'][s.stage];
      const w=Math.min(length-.34,6),cx=.5,cy=Math.min(h/2,2.4),size=Math.min(1.17,.22*w);
      const project=(x,y)=>{
        const u=cx+x/length,k=F/Math.max(NEAR,a.d+u*dd);
        return [CX+(a.u+du*u)*k,CY+(EYE-cy-y)*k];
      };
      // When the eye passes a corner, clipping the large poster first
      // keeps it off the adjacent wall.
      c.save();
      path(c,[x0,CY+(EYE-h)*left,x1,CY+(EYE-h)*right,x1,CY+EYE*right,x0,CY+EYE*left]);
      c.clip();
      pane('#1c154b',cx-.48*w/length,cx+.48*w/length,cy-size,cy+size);
      pane(hue,cx-.48*w/length,cx+.48*w/length,cy-size,cy-size+.073);
      pane(hue,cx-.48*w/length,cx+.48*w/length,cy+size-.073,cy+size);
      const segment=w/17;
      for(let i=0;i<5;i++){
        const x=-w*.391+i*segment;
        if(cx+(x+segment)/length<lo||cx+x/length>hi)continue;
        const y=.67*size*Math.sin(1.5+(i+1)*(s.stage+1)*.09);
        plane(c,hue,...project(x,-y),...project(x+segment*.5,-y),
          ...project(x+segment*1.5,y),...project(x+segment,y));
      }
      const number=String(s.stage+1).padStart(2,'0');
      for(let i=0;i<2;i++){
        const x=.01*w+i*.216*w,y=size*.66;
        const codes=['ABCDEF','BC','ABGED','ABGCD','FBGC','AFGCD','AFGCDE','ABC','ABCDEFG','ABCFGD'];
        const bars=codes[Number(number[i])],l=cx+x/length,r=l+w*.17/length,t=.038*w/length;
        for(const [letter,k] of [['A',1],['G',0],['D',-1]]){
          if(bars.includes(letter))pane(hue,l,r,cy+(k-.113)*y,cy+(k+.113)*y);
        }
        for(const [letter,u,k] of [['B',r-t,0],['C',r-t,-1],['E',l,-1],['F',l,0]]){
          if(bars.includes(letter))pane(hue,u,u+t,cy+k*y,cy+(k+1)*y);
        }
      }
      c.restore();
    }
  }else{
    // Clear sheets are currently traversable. A closed field is striped,
    // with a second facing cue so play never depends on hue alone.
    if(!pass)pane('#160b31d9',0,1,0,h);
    pane(gradient(c,0,top,0,base,ink+'bf',ink+(pass?'16':'59'),ink+'c7'),0,1,0,h);
    for(const y of [.07,h-.16])pane(ink,0,1,y,y+.1);
    const count=Math.ceil(length/1.1);
    for(let i=0;i<count;i++){
      const l=i/count;
      pane(ink+(pass?'57':'bd'),l,l+.065/count,0,h);
      if(!pass){
        const k=(i%2===0?1:-1);
        pane(ink+'a8',l,l+1/count,h/2-k*h*(i+.5),h/2+.08-k*h*(i+.5),k*h*count);
      }
    }
    for(let y=.4;y<h-.3;y+=.24)pane(ink+'54',0,1,y,y+.017);
    const ratio=span>545?.245:.5,q=left+(right-left)*ratio;
    if(span>43&&q>14){
      const msg=kind==='lock'?'× '+b.need:(pass?'› ':'× ')+(kind==='mint'?'MINT':'GOLD');
      const scale=Math.min(q*.023,1.4,span/118);
      c.save();c.translate(x0+span*ratio,Math.max(202,CY+(EYE-h*.78)*q));c.scale(scale,scale);
      plane(c,night,-51,-16,57,-16,51,16,-57,16);
      title(c,msg,0,7,21,ink);
      c.restore();
    }
  }
  if(left+right<72)pane('#b963ed30',0,1,0,h);
}

function drone(c,e,t){
  const crown=e.kind==='crown',choir=e.kind==='choir',skate=e.kind==='skate';
  const tint=e.flash?paper:e.cool<=7?gold:skate?'#ff815b':choir?'#ff86fb':'#ff3266';
  const skin=gradient(c,0,-51,0,23,e.flash?paper:'#efe8ff','#8469d0','#312250',night);
  if(crown)c.scale(1.38,1.38);
  if(skate)c.scale(1,.69);
  if(e.cool<=7)wash(c,0,0,77,tint);
  for(const k of [-1,1]){
    c.save();c.scale(k,1);
    // Folding vanes and swept skates. Flash paint stays on the machine.
    const tip=skate?76:67;
    plane(c,night,9,-13,tip-10,-33,tip,-7,43,12,8,13);
    plane(c,skin,9,-15,tip-9,-32,tip-3,-18,34,5,17,3);
    line(c,tint,4,39,-4,tip-5,-15,tip-9,-21);
    plane(c,night,22,6,tip-14,17,tip-17,47,tip-33,23,0,12);
    plane(c,tint,17,8,tip-18,19,tip-18,26,tip-25,21);
    if(choir||crown){
      line(c,'#bfc4ff',3,24,-17,39,-46,58,-45);
      plane(c,tint,51,-51,65,-51,66,-40,58,-36,51,-39);
      disk(c,paper,57,-44,3);
    }
    c.restore();
  }
  if(crown){
    plane(c,gold,-34,-29,-43,-66,-16,-46,0,-68,16,-46,43,-66,34,-29);
    plane(c,night,-30,-35,-36,-53,-14,-39,0,-57,14,-39,36,-53,30,-35);
  }
  plane(c,night,-39,-22,-27,-33,27,-33,39,-22,35,20,0,43,-35,20);
  plane(c,skin,-37,-21,-23,-31,23,-31,37,-21,27,-12,0,-9,-27,-12);
  plane(c,'#573777',-28,9,0,19,28,9,0,37);
  plane(c,tint,-39,-11,0,-4,39,-11,21,6,0,10,-21,6);
  plane(c,paper,-21,-4,0,0,21,-4,0,6);
  for(let j=0;j<3;j++)panel(c,tint,-11+j*8,17,5,5);
  wash(c,0,2,e.flash?62:28,tint);
  if(choir)for(let i=0;i<3;i++)ring(c,tint,2,0,0,49+6*Math.cos(t*4+i),i*2,i*2+1.61);
}
function crystal(c,tint,t){
  const twist=15*Math.sin(t*2);
  wash(c,0,0,97,tint);
  plane(c,tint,0,-65,47,-8,0,60,-47,-8);
  plane(c,paper,0,-65,twist,8,-47,-8);
  plane(c,'#140b4777',47,-8,twist,8,0,60);
  line(c,paper,2.4,0,-65,47,-8,0,60,-47,-8,0,-65);
  line(c,'#ffffff88',2,47,-8,twist,8,0,60);
}
function actor(c,f,s,t,mirror){
  const {kind,item:p,x}=f;
  const tint=kind==='node'?colors[p.channel]:kind==='pack'?mint:
    kind==='drone'||kind==='bolt'?pink:kind==='exit'?exit:paper;
  const q=f.left,y=CY+q*EYE;
  const wave=.074*Math.sin(t*3+p.x);
  const h=kind==='node'?.72+wave:kind==='pack'?.45:kind==='exit'?1.48:kind==='echo'?1:EYE;
  if(mirror){
    if(kind==='bolt'||y>538)return;
    c.save();c.translate(x,y);c.scale(q,q);
    const r=kind==='exit'?1.5:.73;
    c.scale(r,h+.9);
    panel(c,gradient(c,0,0,0,1,tint+'96',tint+'00'),-.35,0,.7,1);
    wash(c,0,.48,.7,tint);
    c.restore();return;
  }
  c.save();
  const scale=Math.min(q,kind==='bolt'?660:257);
  c.translate(x,y-h*q);c.scale(scale/100,scale/100);
  if(kind==='bolt'){
    wash(c,0,0,38,'#ff1250');disk(c,'#ff104f',0,0,18);
    disk(c,'#ffffcb',0,0,10);ring(c,paper,1.5,0,0,20);
  }else if(kind==='drone'){
    if(q<120){
      c.save();c.translate(0,EYE*100);c.scale(1,.24);
      disk(c,'#11092291',0,0,55);c.restore();
    }
    drone(c,p,t);
  }else if(kind==='node'){
    crystal(c,tint,t);
    line(c,tint,4,-68,-13,0,-88,68,-13);
    for(const k of [-1,1])line(c,tint,3,k*64,7,k*64,25,k*31,61);
  }else if(kind==='pack'){
    plane(c,night,-46,-25,-31,-35,46,-35,46,35,-46,35);
    line(c,mint,4,-46,-25,-31,-35,46,-35,46,35,-46,35,-46,-25);
    panel(c,paper,-8,-22,16,44);panel(c,paper,-22,-8,44,16);
  }else if(kind==='exit'){
    const g=gradient(c,0,-134,0,141,exit+'6c',exit+'12',exit+'83');
    plane(c,g,-142,145,-142,-78,-87,-144,87,-144,142,-78,142,145);
    line(c,exit,8,-142,145,-142,-78,-87,-144,87,-144,142,-78,142,145);
    for(let i=0;i<3;i++){
      const y=78-i*31;
      line(c,s.ready?paper:exit,10,-63,y,0,y-25,63,y);
    }
    panel(c,'#221049',-108,-74,216,58);
    title(c,s.ready?'EXIT':'LIFT',0,-28,53);
  }else{
    c.globalAlpha=.64;
    wash(c,0,-7,114,'#659aff');
    plane(c,paper,-43,82,-28,-48,28,-48,43,82,0,57);
    plane(c,'#307ce2',-28,-42,28,-42,0,30);
    disk(c,paper,0,-68,20);
    for(let i=0;i<6;i++)panel(c,night,-38,i*18-49,76,4);
  }
  c.restore();
}

function pathStripe(c,cam,ink,x,z,u,v,width){
  // Project one horizontal strip with a constant width in metres.
  const vertices=[[x,z],[u,z],[u+width,v],[x+width,v]].map(([a,b])=>view(cam,a,b));
  let prev=vertices[3];
  c.beginPath();
  for(const p of vertices){
    if((p.d<NEAR)!==(prev.d<NEAR)){
      const r=(NEAR-prev.d)/(p.d-prev.d);
      c.lineTo(CX+F*(prev.u+r*(p.u-prev.u))/NEAR,CY+F*EYE/NEAR);
    }
    if(p.d>=NEAR)c.lineTo(CX+F*p.u/p.d,CY+F*EYE/p.d);
    prev=p;
  }
  c.fillStyle=ink;c.fill();
}
function floor(c,cam,s,parts,t,sky){
  c.save();c.beginPath();c.rect(0,CY,960,CY);c.clip();c.translate(0,540);c.scale(1,-1);
  panorama(c,s.yaw,sky);c.restore();
  panel(c,'#110f318f',0,CY,960,CY);
  for(const part of parts){
    if(part.b)glass(c,part,s,true);
    else actor(c,part,s,t,true);
  }
  panel(c,gradient(c,0,CY,0,540,'#41134725','#07061a6e','#080717d3'),0,CY,960,CY);
  const {width:w,depth:d}=s;
  for(let x=0;x<w;x+=2.5){
    pathStripe(c,cam,'#020316ac',x,0,x+.04,d,0);
    pathStripe(c,cam,'#f1acff55',x+.04,0,x+.055,d,0);
    if(!(x%5)){
      const z=3.2+(x*1.7+s.stage)%7;
      pathStripe(c,cam,'#9974ff33',x,z,x+2.5,z+6,0);
    }
  }
  for(let z=0;z<d;z+=2.5){
    pathStripe(c,cam,'#05071aac',0,z,w,z+.04,0);
    pathStripe(c,cam,'#dfb2ff4d',0,z+.04,w,z+.055,0);
  }
  for(const b of s.walls){
    const {x,z,w,d}=b;
    pathStripe(c,cam,'#05041588',x-.1,z-.1,x+w+.1,z+d+.1,-.35);
    pathStripe(c,cam,colors[b.kind]+'63',x-.08,z-.08,x+w+.08,z+d+.08,0);
  }
  // Local scratches in the rain film are fixed to roof coordinates.
  for(let i=0;i<135;i++){
    const x=(i*367%137)*w/137,z=(i*217%139)*d/139;
    const p=view(cam,x,z);
    if(p.d<2.65||p.d>20||Math.abs(p.u)>p.d)continue;
    const k=F/p.d;
    panel(c,i%3?'#c795ff4c':'#221130a1',CX+p.u*k,CY+EYE*k,k*(.08+.05*(i%4)),1.5);
  }
}

// Refractor glove • blue ceramic fingers and a suspended colour prism.
function hand(c,s,ink,t){
  c.save();
  c.translate(5*Math.sin(2*t),3*Math.sin(3*t)-(s.shot?.life??0)*3);
  const skin=gradient(c,649,486,741,361,'#09102a','#253267','#7963bc','#dcceff');
  const cuff=gradient(c,706,541,799,450,'#492389','#1e1a50','#0f1230','#6563aa','#bd998e');
  plane(c,night,672,531,683,452,643,418,626,369,648,359,664,383,
    690,396,680,360,670,332,689,318,715,338,727,365,740,363,747,322,
    774,321,787,338,783,381,813,341,837,352,840,377,812,423,795,461,
    949,553,683,558);
  plane(c,skin,698,399,686,354,673,334,689,323,711,341,732,394);
  plane(c,skin,742,395,746,361,750,327,770,325,782,339,778,369,765,405);
  plane(c,skin,779,403,815,346,834,355,833,376,809,419,787,438);
  plane(c,skin,687,455,648,415,630,374,646,364,665,399,707,414);
  line(c,ink,5,649,409,635,375,644,370);
  line(c,ink,5,691,349,679,335,688,329);
  line(c,ink,6,753,347,756,331,773,331);
  line(c,ink,5,810,367,817,354,829,358);
  line(c,night,5,692,373,715,362);line(c,night,6,745,359,781,365);
  line(c,night,5,800,378,823,391);
  plane(c,'#151837',715,413,736,386,763,404,795,418,781,463,709,482,692,456);
  plane(c,'#555591',675,411,706,392,724,402,729,426,702,444);
  line(c,'#b3a9ff',4,691,461,718,440,769,439);
  plane(c,night,573,541,693,456,788,421,919,543);
  plane(c,cuff,593,540,693,465,785,427,908,540);
  plane(c,ink,625,540,710,478,790,445,807,462,734,491,660,540);
  plane(c,'#fbfaff',631,540,705,484,789,450,794,454,719,486,649,540);
  plane(c,night,681,540,744,495,813,469,856,503,769,541);
  for(let j=0;j<5;j++)line(c,ink,4,754+j*17,510-j*6,773+j*17,527-j*6);
  c.translate(716,383);c.rotate(.29+.17*Math.sin(t));
  wash(c,0,0,115,ink);
  plane(c,ink,-59,-30,59,-30,2,59);
  plane(c,'#0b1839',-49,-24,49,-24,2,47);
  plane(c,ink,-36,-18,36,-18,1,33);
  plane(c,paper,0,-18,36,-18,1,33);
  plane(c,'#0f1b58ac',-18,-8,15,-8,0,16);
  line(c,paper,2,-61,-30,61,-30,2,58,-61,-30);
  c.restore();
}
function effect(c,s,cam,t,reduced){
  const ink=colors[s.channel];
  if(s.slow){
    const veil=c.createRadialGradient(CX,CY,120,CX,CY,560);
    veil.addColorStop(0,'#570fff00');veil.addColorStop(.8,'#7954ef3a');veil.addColorStop(1,'#3abaffb0');
    panel(c,veil,0,0,960,540);
    for(let i=0;i<52;i++){
      const a=TAU*i/52+t*.2,len=i%4?336:383;
      line(c,'#92b6ff67',3,CX+len*Math.cos(a),CY+.65*len*Math.sin(a),
        CX+552*Math.cos(a),CY+362*Math.sin(a));
    }
  }
  if(s.hurt){
    const flare=c.createRadialGradient(CX,CY,212,CX,CY,547);
    flare.addColorStop(0,'#ff1b4000');flare.addColorStop(1,reduced?'#ff114a7e':'#ff114ad8');
    panel(c,flare,0,0,960,540);
  }
  if(s.shot){
    const p=view(cam,s.shot.x,s.shot.z);
    const x=p.d>NEAR?CX+F*p.u/p.d:CX;
    line(c,ink+'59',26,719,384,x,CY);line(c,ink,7,719,384,x,CY);
    line(c,paper,2,719,384,x,CY);wash(c,x,CY,42,ink);
    if(s.shot.hit)for(let i=0;i<7;i++){
      const a=i*TAU/7,r=86-s.shot.life*13;
      line(c,paper,3,x+32*Math.cos(a),CY+32*Math.sin(a),x+r*Math.cos(a),CY+r*Math.sin(a));
    }
  }
  hand(c,s,ink,t);
}
function map(c,s,full){
  const scale=full?Math.min(406/s.depth,564/s.width):Math.min(145/s.depth,170/s.width);
  const w=s.width*scale,h=s.depth*scale;
  const ox=full?341-w/2:935-w,oy=full?277-h/2:25;
  if(full){
    plane(c,'#0a0a25fa',6,46,45,6,953,6,953,495,916,533,6,533);
    title(c,MISSIONS[s.stage].name.toUpperCase(),42,49,27,paper,'left',525);
    glyph(c,'N ↑',594,49,19,mint);
    line(c,'#5b5e8a',1,634,27,634,505);
    glyph(c,'LIVE   /   '+Math.ceil((s.limit-s.tick)/20)+' s',668,55,21,pink,'left');
    let index=0;
    for(const [ink,label] of [[mint,'Mint prism'],[gold,'Gold prism'],[exit,'Lift'],
      [pink,'Toll · prism count'],['#ff3248','Drone'],[paper,'Health'],['#88a0fa','Echo']]){
      const y=98+40*index;
      if(index<2)plane(c,ink,681,y-20,695,y-6,681,y+8,667,y-6);
      else if(index===4)disk(c,ink,681,y-6,9);
      else if(index===5){panel(c,ink,676,y-19,10,27);panel(c,ink,668,y-11,27,10);}
      else panel(c,ink,669,y-15,24,17);
      glyph(c,label,710,y,19,paper,'left');index++;
    }
    const ink=colors[s.channel];
    glyph(c,'CHANNEL',666,396,17,'#b7afff','left');
    title(c,s.channel.toUpperCase(),666,434,37,ink,'left');
    glyph(c,'Release Map to close',666,494,19,paper,'left');
  }
  c.save();c.translate(ox,oy);
  const X=p=>p.x*scale,Y=p=>h-p.z*scale;
  panel(c,'#070524c9',-7,-7,w+14,h+14);
  for(let i=1;i<8;i++){
    panel(c,'#7475cd32',w*i/8,0,1,h);
    panel(c,'#7475cd32',0,h*i/8,w,1);
  }
  line(c,'#bdb8e1a3',1,0,0,w,0,w,h,0,h,0,0);
  for(const b of s.walls){
    const x=X(b),y=Y(b),width=b.w*scale,depth=b.d*scale;
    panel(c,b.kind==='block'?'#707397':colors[b.kind]+(b.kind===s.channel?'7d':'ff'),x,y-depth,width,depth);
    if(full&&b.kind==='lock'){
      disk(c,night,x+width*.5,y-depth*.5,12);
      glyph(c,b.need,x+width*.5,y-depth*.5+7,21,pink);
    }
  }
  const r=full?9:5;
  for(const p of s.nodes){
    const x=X(p),y=Y(p);
    plane(c,colors[p.channel],x,y-r,x+r,y,x,y+r,x-r,y);
  }
  panel(c,exit,X(s.exit)-r,Y(s.exit)-r,2*r,2*r);
  if(full)glyph(c,'↑',X(s.exit),Y(s.exit)+6,17,night);
  for(const p of s.packs){
    panel(c,paper,X(p)-2,Y(p)-r,4,2*r);panel(c,paper,X(p)-r,Y(p)-2,2*r,4);
  }
  for(const e of s.enemies){
    disk(c,'#ff3248',X(e),Y(e),e.kind==='crown'?r*1.2:r*.7);
    if(e.kind==='crown')ring(c,gold,1.5,X(e),Y(e),r*1.25);
  }
  if(full)for(const b of s.bolts)disk(c,'#ff8e68',X(b),Y(b),2.4);
  if(s.decoy)panel(c,'#88a0fa',X(s.decoy)-r,Y(s.decoy)-r,r*2,r*2);
  c.translate(X(s),Y(s));c.rotate(s.yaw);
  const k=full?14:9;
  plane(c,'#ffffff28',0,0,-3*k,-3*k,3*k,-3*k);
  plane(c,night,0,-k*1.6,-k,k,0,k*.51,k,k);
  plane(c,paper,0,-k*1.3,-k*.78,k*.72,0,k*.28,k*.78,k*.72);
  c.restore();
}

function meters(c,s){
  const ink=colors[s.channel],health=s.hp<35?pink:paper;
  plane(c,'#090722de',0,432,257,432,284,449,310,540,0,540);
  plane(c,ink,0,427,252,427,268,437,0,437);
  title(c,s.channel.toUpperCase(),17,472,30,ink,'left');
  glyph(c,'HP '+s.hp,263,473,19,health,'right');
  for(let i=0;i<20;i++){
    const x=18+12*i;
    plane(c,s.hp>5*i?health:'#433b65',x,483,x+10,483,x+7,497,x-3,497);
  }
  panel(c,'#483a84',18,509,174,9);panel(c,'#90afff',18,509,1.74*s.energy,9);
  glyph(c,'ϟ '+s.energy,264,520,18,'#b0cfff','right');
  if(s.slow||s.decoy){
    const label=[s.slow?'SLOW '+Math.ceil(s.slow/20)+' s':'',s.decoy?'ECHO '+Math.ceil(s.decoy.life/20)+' s':''].filter(Boolean).join('   ');
    panel(c,'#110930d8',353,495,254,31);
    glyph(c,label,CX,517,18,'#b2d6ff');
  }
  plane(c,'#110832e0',0,15,294,15,271,79,0,79);
  title(c,MISSIONS[s.stage].name.toUpperCase(),19,42,23,paper,'left',252);
  glyph(c,'DAYLIGHT '+s.collected+' / '+s.quota,19,67,18,gold,'left');
  const left=Math.ceil((s.limit-s.tick)/20);
  plane(c,'#0c0b29dc',415,0,545,0,530,42,430,42);
  title(c,left+' s',CX,31,27,left<=15?pink:paper);
}
function beacon(c,s){
  // This bearing points directly to a share. The live map shows the lanes.
  const list=s.nodes.length?s.nodes:s.enemies.filter(e=>e.kind==='crown');
  const item=list.reduce((a,b)=>distance(s,b)<distance(s,a)?b:a,list[0]??s.exit);
  const range=distance(s,item),onFoot=range<=1.6&&visible(s,s,item);
  const a=Math.atan2(item.x-s.x,item.z-s.z)-s.yaw;
  const heading=Math.atan2(Math.sin(a),Math.cos(a));
  const ink=item.channel?colors[item.channel]:item.kind?pink:exit;
  const label=item.channel?item.channel.toUpperCase():item.kind?'CROWN':'LIFT';
  const x=CX+clamp(heading,-.54,.54)*185;
  plane(c,'#0c0b29cd',x-91,56,x+91,56,x+83,83,x-83,83);
  glyph(c,label+'  '+Math.ceil(range)+' m',x,76,17,ink);
  if(onFoot&&item.channel){
    const active=s.channel===item.channel;
    panel(c,'#0c0b29d9',CX-111,351,222,37);
    glyph(c,active?'COLLECTING':'SHIFT TO '+label,CX,375,19,ink);
    if(active)panel(c,ink,CX-111,383,222*item.progress/15,5);
  }
  c.save();c.translate(x,95);c.rotate(heading);
  plane(c,night,0,-13,12,10,0,6,-12,10);
  plane(c,ink,0,-10,9,8,0,4,-9,8);c.restore();
}
function focus(c,s){
  const target=sight(s).target,ink=target?pink:paper;
  c.save();c.translate(CX,CY);
  for(let i=0;i<4;i++){
    c.rotate(TAU/4);
    line(c,night,5,-17,-6,-17,-17,-6,-17);
    line(c,ink,2,-17,-6,-17,-17,-6,-17);
  }
  disk(c,paper,0,0,2);
  if(target){
    panel(c,night,-67,-92,134,31);
    glyph(c,target.kind.toUpperCase()+' '+target.hp,0,-70,18,paper);
    panel(c,pink,-67,-61,134*target.hp/target.max,4);
  }
  c.restore();
}
let skyline;
export function draw(c,s,time,reduced=false){
  if(skyline?.stage!==s.stage)skyline={stage:s.stage,image:city(s.stage)};
  const t=reduced?0:time;
  const cam={x:s.x,z:s.z,sn:Math.sin(s.yaw),cs:Math.cos(s.yaw)};
  const parts=scene(s,cam);
  c.save();
  panorama(c,s.yaw,skyline.image);
  transit(c,s.yaw,t);
  floor(c,cam,s,parts,t,skyline.image);
  for(const f of parts){
    if(f.b)glass(c,f,s,false);
    else actor(c,f,s,t,false);
  }
  if(s.phase!=='briefing'){
    effect(c,s,cam,t,reduced);
    focus(c,s);meters(c,s);beacon(c,s);map(c,s,false);
    if(s.map)map(c,s,true);
  }
  c.restore();
}
