// SPDX-License-Identifier: Apache-2.0
import {SPRITE_FORMAT, SPRITE_IMPLEMENTATION, buildSpriteAtlas} from '../vendor/vanillajs/modules/sprite2d/index.js';
import {CREW} from './league.js';

// Four fur tones, dark to light. Pixels are authored in the same 32×32 grid
// for the large portraits, the match HUD and the smaller, animated runners.
const fur=[
  ['664784','a58bc6','e4d5ff','ffefff'], ['564064','8d6981','c69c8d','ffe4bd'],
  ['213880','2766bc','16bdeb','7af8fa'], ['4c2565','7b4089','bb75c5','ebb1f0'],
  ['71253e','af4841','ee8a4d','ffd184'], ['782347','bb3443','f86a37','ffb968'],
  ['185450','419142','9fd42f','eeff68'], ['875468','c3877c','edb686','ffe3b2'],
  ['147276','14b77c','87e54d','daff65'], ['434568','787ca8','c4ceed','fff5e6'],
];

function portrait(id,blink) {
  const p=Array(1024).fill(0);
  function dot(c,x,y) {
    if(x>=0&&x<32&&y>=0&&y<32) p[y*32+x]=c;
  }
  function bar(c,x,y,w=1,h=1) {
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)dot(c,i,j);
  }
  function line(c,...path) {
    for(let i=2;i<path.length;i+=2) {
      const x=path[i-2],y=path[i-1],dx=path[i]-x,dy=path[i+1]-y;
      const n=Math.max(1,Math.abs(dx),Math.abs(dy));
      for(let j=0;j<=n;j++)dot(c,Math.round(x+dx*j/n),Math.round(y+dy*j/n));
    }
  }
  function fill(c,...path) {
    for(let y=0;y<32;y++) {
      const cuts=[];
      for(let i=0,j=path.length-2;i<path.length;j=i,i+=2) {
        const a=path[i+1],b=path[j+1];
        if((a>y)!==(b>y))cuts.push(Math.round(path[i]+(y-a)*(path[j]-path[i])/(b-a)));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i+1<cuts.length;i+=2)bar(c,cuts[i],y,cuts[i+1]-cuts[i]+1);
    }
    line(c,...path,path[0],path[1]);
  }
  function eye(x,y,iris=10,w=6) {
    if(blink){line(1,x-2,y+1,x+2,y+3,x+w,y+2);return;}
    bar(1,x,y,w+1,5);bar(1,x+2,y+5,w-2);
    bar(7,x,y+1,w,3);bar(7,x+2,y+4,w-3);
    bar(iris,x+w-3,y+1,3,4);bar(1,x+w-2,y+1,2,3);
    bar(7,x+w-3,y+1);bar(1,x-2,y-1,3);bar(1,x+1,y,w);
  }
  function ear(x,y) {
    fill(2,x,y+6,x-1,y+1,x+1,y-1,x+5,y,x+7,y+5);
    fill(6,x+1,y+6,x,y+1,x+2,y,x+5,y+2,x+5,y+4);
    fill(3,x+2,y+5,x+1,y+2,x+3,y+2,x+5,y+4);
  }
  // Far ear/horn, then a common cut for the jaw. Each profile builds
  // its own crown, markings, muzzle or beak, and near ear on top.
  if(id===0) {
    fill(4,15,13,13,5,14,1,17,2,20,5,21,14);
    fill(6,17,10,14,3,15,1,19,5,20,10);
    line(12,17,5,19,9);
  }
  if([1,5].includes(id))ear(18,7);
  if(id===3)fill(3,14,13,23,3,27,2,26,11,23,16);
  if(id===7) {
    fill(2,17,14,14,8,14,1,16,7,22,13);
    line(6,15,5,17,8,20,11);
    fill(4,21,16,24,10,29,8,26,14);
  }
  fill(3,5,22,6,14,12,10,20,9,25,13,26,20,28,23,24,28,20,30,12,29,7,26,3,27);
  fill(4,5,20,7,14,13,10,21,10,25,14,26,21,22,27,15,28,8,25);
  fill(5,9,18,12,11,20,10,24,12,26,20,22,25,14,26,16,23);
  fill(6,11,14,16,10,21,10,24,13,17,12);
  if(id===0) {
    fill(5,9,16,2,7,1,3,4,2,9,5,13,13);
    line(6,2,4,4,3,8,5,12,11);
    fill(12,5,6,8,7,12,15,9,13);
    fill(3,5,15,12,13,19,13,25,14,25,16,16,15,6,18);
    line(10,6,15,14,13,22,14,24,15);bar(11,9,14,3);
    fill(6,6,23,13,21,22,24,27,22,27,25,24,28,17,28,13,26,8,26,11,24);
    bar(12,13,23,4);line(3,5,22,2,24,7,23);
    eye(14,17);bar(1,25,17,2,4);bar(7,25,18);
    bar(1,26,22,3,2);bar(12,27,22,2);line(2,26,24,24,26,21,26);
    bar(7,23,27,2);
  }
  if(id===1||id===5) {
    if(id===5) {
      fill(5,6,17,6,12,11,9,9,6,18,10,15,7,22,11,18,15);
      line(6,11,8,15,10,20,11);
    }
    fill(8,4,23,11,19,21,23,26,21,29,23,26,28,19,29,11,26,7,26,9,24);
    fill(7,5,23,12,20,16,24,10,23);
    fill(id===1?2:3,7,19,15,16,20,16,22,20,20,23,17,26,15,23,9,22,5,21);
    fill(id===1?2:3,23,19,26,16,27,21,25,23);
    if(id===5)fill(8,17,26,19,23,21,17,23,16,24,22,27,23,23,27);
    ear(6,10);bar(6,14,14,4,2);bar(8,23,14,2);
    eye(14,17,id===1?13:10);bar(1,25,17,2,4);bar(7,25,18);
    bar(1,25,22,5,2);bar(2,26,22,2);line(2,26,24,24,26,21,26,20,25);
    bar(id===1?10:12,11,24,3);bar(13,8,21,2,2);
  }
  if(id===2||id===9) {
    const osprey=id===9;
    fill(4,7,20,2,20,7,16,1,15,7,13,4,11,10,11,6,6,17,9,16,6,22,10,25,14);
    fill(6,7,13,10,12,7,10,13,11,9,8,16,10,21,10,25,14,26,19,22,18,20,24,
      21,28,16,26,16,29,10,24,6,24,10,21);
    fill(2,4,17,12,15,21,17,19,22,13,24,15,21,7,22,11,19);
    line(5,6,18,12,16,16,17);eye(13,17,13,7);
    if(osprey) {
      fill(1,20,22,24,18,29,20,30,24,28,27,26,24,20,25);
      fill(14,21,22,24,19,28,20,29,23,28,25,26,23);
      line(13,22,21,25,20,28,21);
      line(4,9,24,13,25,15,27);bar(12,7,19,4);
    } else {
      fill(14,13,24,19,22,25,23,23,27,20,29,15,28);
      fill(1,19,22,24,19,30,22,26,23,21,23);
      line(13,22,21,24,20,29,22);bar(7,21,24,3);
    }
    line(1,14,15,20,17,22,16);
  }
  if(id===3) {
    fill(5,6,19,2,10,1,3,6,5,11,11,14,16);
    fill(3,6,17,3,6,6,8,11,15);
    fill(12,7,16,5,9,9,13);
    line(6,2,5,8,10,11,14);
    fill(5,10,19,17,13,21,10,25,16,21,16,17,14);
    fill(2,9,16,16,15,22,18,25,16,27,19,24,24,15,24,8,20);
    eye(13,17,12,7);bar(12,25,18,1,3);
    fill(6,13,24,21,22,26,22,27,25,23,28,17,27);
    bar(1,21,21,6,2);bar(3,23,20,2);line(1,17,24,21,25,26,24);
    bar(7,19,25,1,2);bar(7,25,25,1,2);bar(13,6,19,2,2);
  }
  if(id===4) {
    fill(3,3,24,3,15,7,10,14,7,21,8,25,12,26,17,13,18,11,24);
    fill(4,4,18,5,13,10,9,18,8,23,10,25,14,16,14);
    for(let x=6;x<20;x+=5) {
      line(3,x,17,x+2,12,x+5,9);line(6,x+1,16,x+3,12,x+5,11);
    }
    fill(2,7,19,14,16,25,15,27,20,15,23,11,21);
    eye(15,17,12);bar(6,23,20,3,3);
    fill(5,12,24,22,21,30,23,29,26,17,28);
    line(8,17,23,22,22,28,23);bar(1,28,23,3,2);
    line(2,22,26,26,26,28,25);bar(12,6,19,4,2);bar(3,7,20,2);
  }
  if(id===6) {
    line(6,18,12,23,4,27,3);bar(12,26,2,3,2);
    line(6,16,12,11,3,6,2);bar(12,5,1,3,2);
    fill(5,6,16,9,11,16,13,21,14,28,12,27,20,22,27,19,29,13,25);
    fill(2,6,15,11,12,18,16,23,16,26,13,28,13,28,19,24,21,21,20,17,23,11,22);
    eye(10,16,12,7);bar(blink?1:12,25,16,2,4);bar(6,19,18,2,5);
    line(6,13,22,18,24,24,22);line(1,18,25,23,24);
    bar(12,14,13,3);bar(1,6,23,6,2);bar(11,8,23,2);
  }
  if(id===7) {
    fill(2,10,15,4,7,3,1,10,9,15,13);
    line(6,5,5,11,11);bar(13,8,10,3);bar(13,6,7,2);
    fill(4,10,19,5,17,2,12,5,11,11,15);line(8,3,12,7,14,10,17);
    fill(8,16,13,22,13,24,19,29,23,27,27,21,28,17,24);
    fill(2,8,19,15,15,20,18,19,21,25,26,21,26,15,22);
    eye(13,17,13);bar(1,25,17,2,4);line(1,21,13,24,20);
    fill(2,24,24,28,22,30,24,26,27);bar(1,27,23,2);bar(13,7,20,2,3);
  }
  if(id===8) {
    fill(5,5,23,7,14,14,12,24,13,28,20,29,24,26,27,17,29,9,26);
    for(const [x,y,w] of [[19,9,9],[7,10,12]]) {
      bar(3,x,y+2,w,8);bar(3,x+2,y,w-4,11);bar(6,x+1,y+2,w-2,7);bar(6,x+2,y+1,w-4);
      if(blink)bar(1,x+1,y+6,w-2);
      else {
        bar(1,x+3,y+3,w-4,6);bar(13,x+4,y+3,w-5,5);bar(1,x+4,y+5,w-5,2);
        bar(7,x+4,y+3,2,2);
      }
    }
    fill(8,8,24,16,25,26,23,28,25,24,28,15,28);
    line(1,10,23,16,24,28,22);bar(12,7,21,5,2);bar(3,22,21);bar(3,26,20);
  }
  // One-pixel ink contour, including the inward notches of the ears.
  return p.map((c,i)=>c||((i%32&&p[i-1])||(i%32!==31&&p[i+1])||p[i-32]||p[i+32]?1:0));
}

export function headAtlas(id) {
  const {name,colors}=CREW[id];
  const shades=['100d26','30203f',...fur[id],'ffffff','fff1d2',...colors.map(c=>c.slice(1)),'ffdc4b','f57c21'];
  const palette=[[0,0,0,0],...shades.map(hex=>[...hex.match(/../g).map(v=>parseInt(v,16)),255])];
  const frames=[false,true].map(blink=>({durationMs:blink?90:1700,pixels:portrait(id,blink)}));
  return buildSpriteAtlas({format:SPRITE_FORMAT,implementationVersion:SPRITE_IMPLEMENTATION,
    name,license:'Apache-2.0',recipe:{kind:'character',size:32,seed:id,symmetry:false,frameCount:2,palette},frames},
    {columns:2,padding:0});
}

const sheets=new Map();
export function head(ctx,id,x,y,blink=false,size=32) {
  if(!sheets.has(id)) {
    const {rgba,metadata}=headAtlas(id),c=document.createElement('canvas');
    c.width=metadata.width;c.height=metadata.height;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba),c.width),0,0);
    sheets.set(id,c);
  }
  ctx.drawImage(sheets.get(id),blink?32:0,0,32,32,x,y,size,size);
}
