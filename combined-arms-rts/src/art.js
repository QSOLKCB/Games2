// SPDX-License-Identifier: Apache-2.0
// The Copper March. All artwork is drawn on a square-pixel grid. Only the
// hulls, finished buildings and a small strip of ground swatches are cached.
export const COLORS = Object.freeze(['#3576ee', '#ed4837']);

const ink='#182733', slate='#354551', steel='#667683', silver='#a6b2b0';
const cream='#fff1cb', sun='#ffcf52', rust='#ab502e', orange='#f08632', glass='#84e4e2';
const liveries=[
  {light:'#8fcbff',paint:COLORS[0],shade:'#2451aa',deep:'#23376c',trim:cream},
  {light:'#ff9670',paint:COLORS[1],shade:'#b22c33',deep:'#6f2838',trim:sun}
];
const rect=(c,color,x,y,w=1,h=1)=>{
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
};

// Flat bevel with clipped corners. All edges and slopes land on whole pixels.
function block(c,color,x,y,w,h,cut=1) {
  rect(c,color,x,y+cut,w,h-cut*2);
  for(let i=0;i<cut;i++){
    rect(c,color,x+cut-i,y+i,w-2*(cut-i));
    rect(c,color,x+cut-i,y+h-i-1,w-2*(cut-i));
  }
}
function line(c,color,x,y,u,v,width=1) {
  const steps=Math.max(Math.abs(x-u),Math.abs(y-v),1);
  for(let i=0;i<=steps;i++) {
    const t=i/steps;
    rect(c,color,Math.round(x+(u-x)*t),Math.round(y+(v-y)*t),width,width);
  }
}
function surface(w,h=w) {
  const image=document.createElement('canvas');
  image.width=w;
  image.height=h;
  return image;
}

// The six vehicle silhouettes share wheels or tracks, a dark lower bevel and
// a coloured cab. Each sprite faces east in a 15×15 cell, displayed at 2×.
function chassis(c,start,end,wheels) {
  block(c,ink,start,2,end-start,11);
  for(const y of [2,10]) {
    if(wheels) {
      for(const x of wheels) {
        rect(c,ink,x,y-1,4,4);
        rect(c,steel,x+1,y,2);
      }
    } else {
      for(let x=start+1;x<end-1;x+=2) rect(c,steel,x,y+1,1,2);
    }
  }
}
function cab(c,p,x) {
  rect(c,ink,x-1,3,6,9);
  rect(c,p.paint,x,4,3,7);
  rect(c,p.light,x,4,3);
  rect(c,p.shade,x,10,3);
  rect(c,p.trim,x+1,5,1,5);
  rect(c,glass,x+3,5,1,3);
  rect(c,steel,x+3,8,1,2);
  rect(c,sun,x+4,4);
  rect(c,sun,x+4,10);
}
function drawHull(c,kind,p,loaded) {
  const {light,paint,shade,deep,trim}=p;
  switch(kind) {
    case 'crew':
      // Three tiny hard hats in a wedge, with boots, goggles and packs.
      for(const [x,y] of [[0,0],[0,8],[7,4]]) {
        block(c,ink,x+1,y,4,7);
        rect(c,ink,x,y+1,6,5);
        rect(c,slate,x,y+2,2,3);
        rect(c,ink,x+5,y+2,2,3);
        block(c,shade,x+1,y+1,4,5);
        rect(c,paint,x+1,y+2,4,3);
        rect(c,light,x+2,y+1,2);
        rect(c,trim,x+3,y+2,1,2);
        rect(c,sun,x+5,y+2,1,3);
        rect(c,shade,x+2,y+5,2);
        rect(c,steel,x+5,y+5,2);
        rect(c,paint,x+2,y);
        rect(c,paint,x+2,y+6);
      }
      break;
    case 'engineer':
      chassis(c,0,11);
      rect(c,orange,1,4,9,7);
      rect(c,sun,1,4,8);
      rect(c,rust,2,10,8);
      rect(c,ink,2,4,5,7);
      rect(c,paint,2,5,3,5);
      rect(c,trim,3,5,1,5);
      rect(c,glass,5,5,1,4);
      rect(c,ink,7,5,6,5);
      for(const y of [5,8]) rect(c,silver,8,y,5);
      block(c,ink,11,1,4,13);
      rect(c,orange,12,2,2,11);
      rect(c,sun,13,2,1,10);
      for(const y of [3,7,11]) rect(c,rust,12,y,1,2);
      break;
    case 'hauler':
      chassis(c,0,14,[1,5,10]);
      cab(c,p,9);
      rect(c,shade,0,3,8,9);
      rect(c,light,0,3,8);
      rect(c,paint,0,4,1,7);
      rect(c,ink,1,4,7,7);
      rect(c,slate,2,5,5,5);
      for(const y of [5,7,9]) rect(c,steel,3,y,4);
      if(loaded) {
        block(c,rust,1,4,7,7);
        for(const [x,y] of [[1,6],[3,4],[5,5],[5,8],[2,8]]) {
          rect(c,orange,x,y,2,2);
          rect(c,sun,x,y,2);
          rect(c,cream,x,y);
        }
      }
      break;
    case 'armor':
      chassis(c,0,14);
      for(const y of [3,9]) {
        rect(c,shade,1,y,11,3);
        rect(c,paint,1,y,10,2);
        rect(c,light,1,y,8);
        rect(c,trim,9,y,1,2);
        rect(c,sun,12,y+1);
      }
      rect(c,steel,1,6,2,3);
      block(c,ink,2,3,9,9,2);
      block(c,shade,3,4,7,7,2);
      block(c,paint,3,4,7,6,2);
      rect(c,light,5,4,3);
      for(let i=-2;i<=2;i++) rect(c,trim,6-Math.abs(i),7+i,2);
      rect(c,ink,9,6,6,3);
      rect(c,silver,9,7,5);
      rect(c,deep,12,6,2,3);
      rect(c,light,12,6,2);
      break;
    case 'gun':
      chassis(c,1,11);
      // Paired copper horns on a swivel with two side outriggers.
      for(const y of [0,11]) {
        rect(c,ink,0,y,4,4);
        rect(c,paint,1,y+1,2,2);
        rect(c,trim,1,y+1,2);
      }
      block(c,deep,2,4,7,7);
      block(c,paint,2,4,7,6);
      rect(c,light,3,4,5);
      rect(c,trim,3,6,2,3);
      for(const y of [4,8]) {
        rect(c,ink,6,y,9,3);
        rect(c,silver,7,y+1,7);
        rect(c,rust,11,y,2,3);
        rect(c,sun,11,y,2,2);
      }
      break;
    case 'scout':
      chassis(c,2,13,[2,9]);
      block(c,ink,1,4,14,7,2);
      block(c,shade,2,4,11,7,2);
      block(c,paint,2,4,11,6,2);
      rect(c,light,4,4,6);
      rect(c,ink,4,5,4,5);
      rect(c,glass,6,5,2,4);
      rect(c,sun,13,6,1,3);
      rect(c,trim,9,6,2,3);
      line(c,ink,0,0,4,6);
      rect(c,sun,0,0,2,2);
      break;
    case 'tender':
      chassis(c,0,14,[1,10]);
      cab(c,p,9);
      block(c,paint,0,3,8,9);
      block(c,trim,0,3,8,8);
      rect(c,deep,3,4,2,6);
      rect(c,deep,1,6,6,2);
      rect(c,light,2,11,4);
      break;
  }
}

const hulls=new Map();
export function drawUnit(c,kind,x,y,side,angle,t,loaded) {
  const cargo=kind==='hauler' && !!loaded;
  const key=kind+side+Number(cargo);
  let hull=hulls.get(key);
  if(!hull) {
    hull=surface(15);
    drawHull(hull.getContext('2d'),kind,liveries[side],cargo);
    hulls.set(key,hull);
  }
  c.save();
  c.imageSmoothingEnabled=false;
  c.translate(Math.round(x),Math.round(y));
  block(c,'#25281f50',-11,-5,25,18,5);
  c.rotate(angle);
  c.drawImage(hull,-15,-15,30,30);
  if((kind==='engineer'||kind==='tender') && t%1.4<.6) {
    rect(c,sun,-1,-9,3,3);
    rect(c,cream,-1,-9,2,2);
  }
  c.restore();
}

// Building façades face south. The half-height windows, roof ridges and
// visible front walls distinguish them from the flat vehicle decks.
function deck(c,p) {
  block(c,'#20273159',2,8,28,22,3);
  block(c,ink,1,6,28,23,3);
  block(c,slate,2,7,26,19,2);
  block(c,steel,2,7,26,17,2);
  rect(c,silver,4,7,22);
  rect(c,p.shade,4,25,22,2);
  for(const x of [4,7,21,24]) rect(c,p.trim,x,25,2);
}
function house(c,p,x,y,w,h) {
  block(c,ink,x,y,w,h);
  rect(c,p.deep,x+1,y+2,w-2,h-3);
  rect(c,p.shade,x+1,y+h-2,w-2);
  rect(c,p.paint,x+1,y+1,w-2,h-7);
  rect(c,p.light,x+1,y+1,w-2);
  rect(c,p.trim,x+1,y+h-7,w-2);
  for(let j=x+2;j<x+w-2;j+=3) {
    rect(c,sun,j,y+h-5,2,2);
    rect(c,cream,j,y+h-5,2);
  }
}
function vent(c,x,y) {
  rect(c,ink,x,y,5,6);
  rect(c,silver,x,y,5);
  rect(c,steel,x+1,y+2,3);
  rect(c,steel,x+1,y+4,3);
}
function chimney(c,p,x,y) {
  rect(c,ink,x,y+1,5,13);
  rect(c,rust,x+1,y+2,3,12);
  rect(c,orange,x+1,y+2,1,12);
  for(const z of [3,7]) rect(c,p.trim,x+1,y+z,3,2);
  rect(c,ink,x-1,y,7,3);
  rect(c,steel,x,y+1,5);
}
function crate(c,x,y) {
  rect(c,ink,x,y,7,6);
  rect(c,rust,x+1,y+1,5,4);
  rect(c,sun,x+1,y+1,5);
  line(c,orange,x+1,y+4,x+5,y+2);
  line(c,orange,x+1,y+2,x+5,y+4);
}
function flag(c,p,x,y) {
  rect(c,ink,x,y,1,10);
  rect(c,cream,x,y);
  rect(c,ink,x+1,y+1,8,5);
  rect(c,p.paint,x+1,y+1,7,4);
  rect(c,p.trim,x+1,y+2,7);
}
function ramp(c,x,y) {
  rect(c,ink,x,y,10,7);
  rect(c,slate,x+1,y+2,8,3);
  rect(c,steel,x+1,y+5,8,2);
  rect(c,sun,x+1,y+3,1,4);
  rect(c,sun,x+8,y+3,1,4);
}
function drawStation(c,kind,p) {
  const {light,paint,shade,deep,trim}=p;
  deck(c,p);
  switch(kind) {
    case 'works':
      house(c,p,1,10,28,14);
      vent(c,3,11);
      vent(c,22,11);
      house(c,p,8,6,14,20);
      block(c,ink,9,3,12,12,2);
      block(c,shade,10,4,10,10);
      block(c,paint,10,4,10,9);
      rect(c,light,11,4,8);
      // The Works crest is a split railway chevron.
      for(let i=0;i<4;i++) {
        rect(c,trim,11+i,9-i,2,3);
        rect(c,trim,17-i,9-i,2,3);
      }
      rect(c,ink,9,15,12,4);
      for(const x of [10,14,18]) {
        rect(c,glass,x,16,2,2);
        rect(c,cream,x,16,2);
      }
      ramp(c,10,21);
      flag(c,p,20,0);
      break;
    case 'drill':
      house(c,p,2,14,26,10);
      block(c,ink,8,17,14,8,2);
      block(c,rust,9,18,12,6,2);
      rect(c,orange,12,19,6,4);
      rect(c,ink,14,4,2,18);
      for(let i=0;i<4;i++) {
        const z=3+4*i, lo=12-2*i, hi=17+2*i;
        line(c,ink,lo,z,hi+2,z+4,2);
        line(c,sun,lo,z,hi+2,z+4);
        line(c,ink,hi,z,lo-2,z+4,2);
        line(c,orange,hi,z,lo-2,z+4);
      }
      for(const d of [-1,1]) {
        line(c,ink,13+d*2,2,13+d*10,19,4);
        line(c,paint,14+d*2,3,14+d*10,19,2);
        line(c,light,14+d*2,3,14+d*10,19);
      }
      rect(c,ink,10,1,10,4);
      rect(c,trim,11,2,8,2);
      crate(c,2,20);
      break;
    case 'mill':
      chimney(c,p,4,1);
      chimney(c,p,12,3);
      house(c,p,1,11,28,14);
      for(const x of [2,10,18]) {
        for(let i=0;i<8;i++) {
          const y=14-i;
          rect(c,ink,x+i,y,2,18-y);
          rect(c,paint,x+i,y+2,1,16-y);
          rect(c,light,x+i,y+1);
          if(i>=3) rect(c,glass,x+i,15,1,2);
        }
      }
      rect(c,ink,7,19,16,6);
      rect(c,rust,8,20,14,4);
      for(const x of [9,14,19]) {
        rect(c,sun,x,21,2,3);
        rect(c,cream,x,22,2,2);
      }
      break;
    case 'turbine':
      house(c,p,3,15,24,10);
      vent(c,20,15);
      rect(c,ink,12,7,6,17);
      rect(c,shade,13,8,4,15);
      rect(c,trim,13,8,2,15);
      break;
    case 'depot':
      house(c,p,2,7,19,16);
      rect(c,shade,3,14,17,2);
      for(const x of [4,8,12,16]) rect(c,light,x,9,1,6);
      rect(c,trim,3,11,17,2);
      ramp(c,6,19);
      for(const [x,y] of [[20,10],[21,15],[17,20],[23,21]]) crate(c,x,y);
      flag(c,p,15,1);
      break;
    case 'fort':
      block(c,ink,2,5,26,21,4);
      block(c,slate,3,6,24,19,3);
      block(c,steel,4,7,22,15,2);
      for(const x of [1,21]) for(const y of [5,17]) {
        block(c,ink,x,y,8,9);
        block(c,shade,x+1,y+1,6,7);
        block(c,paint,x+1,y+1,6,5);
        rect(c,light,x+2,y+1,4);
        rect(c,trim,x+1,y+4,6);
        rect(c,sun,x+2,y+6,2);
      }
      block(c,ink,8,7,14,15,4);
      block(c,deep,9,8,12,13,3);
      block(c,paint,9,8,12,10,3);
      rect(c,light,12,8,6);
      rect(c,trim,11,11,8,2);
      rect(c,trim,13,13,4,2);
      rect(c,glass,12,18,6);
      break;
    case 'garage':
      house(c,p,1,8,28,17);
      block(c,ink,2,4,26,15,4);
      block(c,shade,3,5,24,13,3);
      block(c,paint,3,5,24,10,3);
      rect(c,light,6,5,18);
      for(const x of [5,9,19,23]) {
        rect(c,deep,x,7,2,9);
        rect(c,silver,x,8,2,5);
        rect(c,cream,x,8,2);
      }
      rect(c,trim,13,5,4,11);
      rect(c,ink,12,8,6,5);
      rect(c,sun,13,9,4,3);
      ramp(c,4,20);
      ramp(c,16,20);
      break;
  }
}
function rotor(c,p,t) {
  for(let i=0;i<3;i++) {
    const a=t*1.9+2*Math.PI*i/3+.25;
    const x=Math.round(14+11*Math.cos(a)),y=Math.round(12+11*Math.sin(a));
    line(c,ink,13,11,x-1,y-1,4);
    line(c,p.trim,14,12,x,y,2);
    rect(c,p.paint,x,y,2,2);
  }
  block(c,ink,12,10,6,6);
  block(c,sun,13,11,4,4);
  rect(c,cream,14,11,2);
}
const stations=new Map();
export function drawBuilding(c,kind,x,y,side,t,building) {
  const key=kind+side,p=liveries[side];
  let sprite=stations.get(key);
  if(!sprite) {
    sprite=surface(30);
    drawStation(sprite.getContext('2d'),kind,p);
    stations.set(key,sprite);
  }
  c.save();
  c.imageSmoothingEnabled=false;
  c.translate(Math.round(x)-30,Math.round(y)-30);
  c.scale(2,2);
  c.drawImage(sprite,0,0);
  if(kind==='turbine') rotor(c,p,building?0:t);
  if(building) {
    block(c,'#17212b6b',1,3,28,24,3);
    for(const a of [3,25]) {
      rect(c,ink,a-1,4,3,23);
      rect(c,orange,a,4,1,21);
      rect(c,sun,a,3);
    }
    for(const b of [8,22]) {
      rect(c,ink,1,b,28,4);
      for(let a=2;a<=26;a+=4) line(c,sun,a,b+2,a+1,b+1,2);
    }
  } else if(kind==='drill') {
    const y=12+Math.round(2*Math.sin(t*3));
    rect(c,ink,13,y,4,6);
    rect(c,sun,14,y,2,5);
    rect(c,steel,14,y+4,2);
  } else if(kind==='mill') {
    const y=21+Math.round(Math.sin(t*6));
    rect(c,sun,13,y,4,24-y);
    rect(c,cream,14,y,2,24-y);
  }
  c.restore();
}

// Soil, shadow, shoots, sunlit tips, evergreen shadow, needles, needles in
// light, water and ripples. Plank bridges always run west to east.
const districts={
  meadow:['#93b963','#71994e','#abca67','#d5e57a','#255448','#387748','#75af4c','#418ea0','#8fddd1'],
  clay:  ['#bf8052','#a86441','#d7965a','#efa567','#5a5836','#967a36','#d89c34','#398a94','#90dfcc'],
  frost: ['#c8ddd5','#95b6ba','#daede0','#faffef','#285468','#538999','#e9f8ef','#5595ba','#b3ede8'],
  fen:   ['#70a171','#487f62','#82b376','#b7d787','#194e42','#2b6b55','#6caa5c','#2a787a','#8ccab1'],
  dusk:  ['#857b86','#605c75','#a38583','#e3af8b','#2c3d58','#424f69','#ad7278','#424d84','#c48ca5']
};
function turf(c,p,r) {
  rect(c,p[0],0,0,32,32);
  for(let i=0;i<6;i++) {
    const x=r(30),y=r(30);
    rect(c,i%2?'#ffe59622':'#40573013',x,y,3+r(9),3);
    rect(c,i%2?'#ffe59622':'#40573013',x+2,y+3,3,2);
  }
  for(let i=0;i<9;i++) {
    const x=r(31),y=r(31);
    rect(c,p[1+i%2],x,y,1+r(3));
  }
  if(r(3)===0) {
    const x=r(24),y=4+r(27);
    line(c,p[1],x+1,y-2,x+3,y);
    line(c,p[1],x+3,y,x+5,y-3);
    rect(c,p[3],x+4,y-4,2,2);
    if(r(3)===0) rect(c,cream,x,y-3,2,2);
  }
}
function fir(c,p,x,y,h) {
  const w=Math.floor(h*.29);
  block(c,'#21343856',x-w+2,y-6,2*w,6,2);
  rect(c,'#533d36',x-1,y-6,3,6);
  for(let i=h;i>3;i--) {
    const step=(h-i)%Math.ceil(h/3);
    const half=1+Math.floor((h-i+step)*.22);
    rect(c,p[4],x-half,y-i,half*2+1);
    if(i>5 && step<Math.ceil(h/3)-2) {
      rect(c,p[5],x-half,y-i,half+Math.floor(half*.45));
      rect(c,p[6],x-half,y-i,1+Math.floor(half*.6));
    }
  }
  rect(c,p[6],x,y-h-1,1,4);
}
function crag(c,x,y,w,h) {
  block(c,'#414740',x,y+4,w,h,3);
  block(c,'#726763',x,y+2,w-2,h,3);
  for(let i=3;i<w-4;i+=5) rect(c,'#56504e',x+i,y+h-4,2,6);
  block(c,'#aca08a',x,y,w-2,h-3,3);
  block(c,'#d2c4a2',x+2,y,w-7,4);
  rect(c,'#948878',x+w-9,y+5,5,2);
}
function gravel(c,r) {
  rect(c,'#d8b47b',0,0,32,32);
  for(let i=0;i<14;i++) rect(c,i%2?'#c7a16f':'#e6c78d',r(31),r(31),r(4)+1,r(2)+1);
}
function wreck(c,x,y,w,h) {
  block(c,'#584d45',x,y,w,h);
  rect(c,'#967a63',x+1,y,w-2,h-3);
  rect(c,'#dfbf87',x+1,y,w-2,2);
  rect(c,'#645449',x+2,y+2,1,h-4);
}
function terrain(c,type,seed,biome) {
  const p=districts[biome];
  // Local integer noise keeps the swatch independent of play or render order.
  const r=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(n*seed/4294967296);
  };
  switch(type) {
    case 'grass':
      turf(c,p,r);
      break;
    case 'wood':
      rect(c,p[5],0,0,32,32);
      for(let i=0;i<9;i++) block(c,p[4],r(31),r(31),5,3);
      if(r(2)) {
        fir(c,p,12+r(7),23,18+r(5));
        fir(c,p,7,28+r(3),11+r(8));
        fir(c,p,24,31,16+r(6));
      } else {
        fir(c,p,7+r(4),21+r(3),15+r(6));
        if(r(4)) fir(c,p,21+r(4),23+r(3),16+r(6));
        fir(c,p,10+r(9),31,14+r(9));
      }
      break;
    case 'road':
      gravel(c,r);
      break;
    case 'bridge':
      rect(c,'#584b40',0,0,32,32);
      for(let x=0;x<32;x+=8) {
        rect(c,'#c98851',x,4,7,24);
        rect(c,'#deac67',x,4,2,24);
        rect(c,'#a46745',x+4,8+r(8),1,10);
      }
      for(const y of [0,27]) {
        rect(c,ink,0,y,32,5);
        rect(c,rust,0,y+1,32,3);
        rect(c,orange,0,y+1,32);
        for(const x of [6,22]) {
          rect(c,slate,x,y,5,5);
          rect(c,sun,x+1,y,3,3);
        }
      }
      break;
    case 'ridge':
      rect(c,'#685c56',0,0,32,32);
      crag(c,-r(4),0,17+r(10),12+r(8));
      crag(c,12+r(6),r(6),21,12+r(10));
      crag(c,r(12),11+r(6),16+r(12),12+r(5));
      if(r(2)) crag(c,0,18,12,10);
      if(biome==='frost') block(c,p[3],2,0,12,5,2);
      break;
    case 'ruin':
      turf(c,p,r);
      for(let i=0;i<12;i++) rect(c,'#80684b62',r(30),r(31),2+r(7),1+r(4));
      for(let i=0;i<3;i++) wreck(c,r(24),r(24),7,5);
      if(r(2)) {
        const x=1+r(9);
        wreck(c,x,8,7,16);
        wreck(c,x,5,19,7);
      } else {
        const y=12+r(9);
        wreck(c,5,y,16,8);
        wreck(c,19,y-6,8,13);
      }
      break;
    case 'mud':
      rect(c,biome==='fen'?'#807648':'#99704d',0,0,32,32);
      for(let i=0;i<8;i++) {
        const x=r(32)-4,y=r(32);
        block(c,'#533f3567',x,y,8+r(13),3+r(5));
        rect(c,'#deb77491',x+1,y,6);
      }
      if(r(2)) {
        const x=r(18),y=6+r(18);
        block(c,'#696044',x,y,14,6,2);
        rect(c,'#b5af80',x+2,y+2,5);
        rect(c,'#d7c382',x+7,y+4,5);
        rect(c,'#5f612d',x,y-4,2,9);
        rect(c,'#bdac4d',x,y-5,2,3);
      }
      break;
    case 'water':
      rect(c,p[7],0,0,32,32);
      for(let i=0;i<7;i++) {
        const x=r(30),y=r(31);
        rect(c,i%2?'#dafde925':'#102e5725',x,y,5+r(12),2);
        if(i%3===0) rect(c,p[8],x,y,3+r(7));
      }
      break;
  }
}

// Lazy strips hold at most 5 × (32 + 7 × 16) tiles. Fractional world
// positions, angles, clocks and map dimensions never become texture keys.
const strips=new Map();
export function drawTerrain(c,x,y,type,variant,biome) {
  const key=biome+type, n=type==='grass'?32:16;
  const i=(variant^(variant>>>4))&(n-1);
  let strip=strips.get(key);
  if(!strip) {
    strip=surface(n*32,32);
    const brush=strip.getContext('2d');
    for(let j=0;j<n;j++) {
      brush.save();
      brush.translate(j*32,0);
      brush.beginPath();
      brush.rect(0,0,32,32);
      brush.clip();
      terrain(brush,type,(j+1)*7411,biome);
      brush.restore();
    }
    strips.set(key,strip);
  }
  c.drawImage(strip,i*32,0,32,32,x-16,y-16,32,32);
}
