// SPDX-License-Identifier: Apache-2.0
// Iron Citadel. Positions are in the board's logical pixels. Only the
// renderer calls these painters. Nothing here advances the simulation.
const ink = '#272038', night = '#453957', steel = '#71617d', silver = '#bbacc0';
const cream = '#fff3d1', gold = '#ffbc55', ice = '#96ffec';
const livery = [
  {hull:'#23b99c', shade:'#196876', light:'#9df5ce', paint:cream, seam:'#143e54'},
  {hull:'#ef5c48', shade:'#962c50', light:'#ffb76c', paint:'#ffdf9f', seam:'#5e2342'}
];

// Only literal, fixed artwork paths enter this cache. Moving joints and
// procedurally cut stone use ordinary canvas paths.
const outlines = new Map();
function shape(c, d, fill, edge, width=1.8) {
  let path = outlines.get(d);
  if (!path) {
    path = new Path2D(d);
    outlines.set(d,path);
  }
  if (fill) { c.fillStyle = fill; c.fill(path); }
  if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(path); }
}
function poly(c, points, fill, edge, width=1) {
  c.beginPath();
  for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  if (fill) { c.closePath(); c.fillStyle=fill; c.fill(); }
  if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(); }
}
function oval(c,x,y,rx,ry,fill,edge,width=1.5) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (edge) { c.lineWidth=width; c.strokeStyle=edge; c.stroke(); }
}
function gleam(c,x,y,r,tint) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);
  g.addColorStop(1,tint.slice(0,7)+'00');
  oval(c,x,y,r,r,g);
}
function drop(c,w) {
  for (let i=0;i<4;i++) oval(c,1,18,w-i*1.7,8-i,'#27193132');
}
function joint(c,x,y,r,fill=steel) {
  oval(c,x,y,r,r,fill,ink,1.5);
  oval(c,x-.7,y-.8,r*.45,r*.45,silver);
}

// Reproducible scatter independent of the play seed and the drawing order.
function scatter(seed) {
  let n = (seed+1)*17537;
  return () => {
    n = (Math.imul(n,1664525)+1013904223)>>>0;
    return n/4294967296;
  };
}

function cloud(c,x,y,w,h,light,shadow) {
  c.save();
  c.translate(x,y);
  c.scale(w/200,h/45);
  shape(c,'M-122 8 Q-111 1 -92 3 Q-81 -11 -61 -5 Q-48 -30 -19 -22 Q-5 -38 18 -28 Q34 -25 39 -13 Q64 -20 77 -6 Q94 -8 102 2 L138 6 Q66 14 -22 11Z',light);
  shape(c,'M-100 8 Q-59 5 -53 1 Q-37 -11 -19 -5 Q0 -12 12 -4 Q32 -14 39 -1 L66 0 L58 4 L124 8 L42 11 L83 15 L-82 12 L-53 9Z',shadow);
  shape(c,'M-85 16 L2 15 L-16 18Z M73 -8 L118 -7 L93 -5Z',light);
  c.restore();
}
function sky(c,stage) {
  const rnd = scatter(stage+59);
  const sky = c.createLinearGradient(0,0,0,630);
  sky.addColorStop(0,['#af74a0','#c87788','#906a9e'][stage%3]);
  sky.addColorStop(.28,'#ff986d');
  sky.addColorStop(.57,'#ffd895');
  sky.addColorStop(.82,'#ffad86');
  sky.addColorStop(1,'#cd7892');
  c.fillStyle=sky;
  c.fillRect(0,0,1140,630);
  const x = stage%2 ? 993 : 147;
  gleam(c,x,56,280,'#ffac69df');
  gleam(c,x,56,93,'#fff8aeec');
  oval(c,x,56,42,42,'#fff5c0');
  for (let i=0;i<23;i++) {
    cloud(c,rnd()*1180,rnd()*530,100+rnd()*260,9+rnd()*53,'#ffe5b18a','#ee9d9085');
  }
  for (let i=0;i<17;i++) {
    const y=rnd()*648, scale=.25+rnd()*.85;
    c.save();
    c.translate(rnd()*1140,y);
    c.scale(scale,scale);
    c.globalAlpha *= .27+rnd()*.26;
    // Suspended mesas with a sunward ridge and tapered basalt roots.
    shape(c,'M-76 0 L-41 -9 L-19 -39 L-9 -30 L17 -62 L27 -54 L46 -21 L85 -2 L62 7 L54 34 L31 28 L6 76 L-14 38 L-26 44 L-49 13Z','#934f80');
    shape(c,'M-76 0 L-41 -9 L-19 -39 L-23 -11 L17 -62 L4 -13 L-7 -4 L38 -2 L-22 5Z','#ed888a');
    shape(c,'M-64 2 L-29 7 L-26 44 L-49 13Z M-12 11 L11 5 L6 76Z M40 16 L62 7 L54 34Z','#713e76');
    c.restore();
  }
  for (let i=0;i<26;i++) {
    cloud(c,rnd()*1200,70+rnd()*590,86+rnd()*300,8+rnd()*39,'#fff1c2ac','#ef929a63');
  }
  cloud(c,x-48,57,190,12,'#ffe6a3dc','#ff966da6');
  cloud(c,x+72,38,116,7,'#fffad8d5','#ffa77cb0');
  for (let i=0;i<30;i++) {
    const x=rnd()*1140, y=rnd()*630;
    poly(c,[x,y,x+7,y-3,x+11,y,x+15,y-5,x+21,y-6,x+15,y-3,x+11,y+2,x+6,y-1],'#90557988');
  }
}
function flank(c,side,rnd,top) {
  c.save();
  c.scale(side,1);
  if (top) {
    c.translate(0,6);
    c.scale(1,.72);
  }
  const w=31+rnd()*5;
  poly(c,[26,-24,w,-17,w+2,-8,w-1,2,w+1,16,26,25],night,ink,1.5);
  poly(c,[29,-20,w,-17,w+2,-8,28,0],side===1?'#745069':'#ffb484');
  poly(c,[27,8,w-1,4,w+1,16,26,25],side===1?'#54384e':'#bf7880');
  poly(c,[27,-15,w,-11,w+2,-8,26,-3],side===1?'#a0717a':'#ffe49a');
  c.restore();
}

// Stone edges meet at the cell boundary. Only exposed corners are
// chamfered, leaving an uninterrupted walkable surface between neighbours.
function cut(l,r,t,b,rnd) {
  const nw = l&&t ? 8+rnd()*8 : 0;
  const ne = r&&t ? 8+rnd()*8 : 0;
  const sw = l&&b ? 8+rnd()*8 : 0;
  const se = r&&b ? 8+rnd()*8 : 0;
  return [-30+nw,-26, 30-ne,-26, 30,-26+ne*.82, 30,26-se*.82,
           30-se,26, -30+sw,26, -30,26-sw*.82, -30,-26+nw*.82];
}

function cliff(c,p,rnd) {
  // Extrude down in front of this lip. Split the closer face into
  // irregular columns, each with a light edge and its own hanging tip.
  const left=p[10], right=p[8];
  const span=(right-left)/3, base=21+rnd()*16;
  for (let i=0;i<3;i++) {
    const a=left+i*span, b=a+span, h=base+rnd()*9-(i===1?0:9);
    const tip=a+span*(.28+rnd()*.48), m=a+.3*span;
    poly(c,[a,23, b,23, b,23+h*.66, tip,26+h, a,25+h*.67],'#40304f',ink,1.4);
    poly(c,[a,26,m,27,tip,25+h,a,25+h*.67],i===0?'#855474':'#614560');
    poly(c,[m,27,b,26,b,26+h*.66,tip,26+h],i===0?'#493653':'#332941');
    poly(c,[a,26,b,26,b,31+rnd()*6,m,29+h*.3],'#231f36b3');
    poly(c,[m,30,tip,21+h],null,'#ab7180',.9);
  }
  for (const sign of [-1,1]) {
    const x=sign<0 ? left : right, y=sign<0 ? p[13] : p[7];
    if (Math.abs(x)===30) continue;
    const edge=30*sign;
    poly(c,[edge,y-1,x,24,x,26+base*.64,edge,31],sign<0?'#8f5772':'#543953',ink,1.3);
    poly(c,[edge,y,x,24,edge,30],sign<0?'#cc7f80':'#755171');
  }
  if (rnd()<.55) {
    const x=left+rnd()*(right-left), y=base+31+rnd()*9;
    poly(c,[x,y,x+5,y-4,x+9,y-2,x+7,y+4,x+3,y+7],'#5b3e61',ink);
    poly(c,[x,y,x+5,y-4,x+3,y+7],'#bd777c');
  }
}
const strata = [
  ['#958195','#9d879b','#998498','#8e7e91','#ac8d95'],
  ['#999479','#a3997c','#95937c','#8d8a77','#aea27a'],
  ['#bb886d','#ae7f74','#ab8075','#b98376','#c39270'],
  ['#9294a8','#8c88a0','#a499ac','#9693a9','#a2a1b2']
];
function stone(c,p,palette,rnd,xCell,yCell) {
  poly(c,p,palette[Math.floor(rnd()*palette.length)],'#4d365d66');
  c.save();
  c.clip();
  const x=-12+rnd()*24,y=-14+rnd()*28;
  // A broad wash of light across each terrace, plus tile-scale facets.
  const light=c.createLinearGradient(-30-xCell*60,-26-yCell*52,1110-xCell*60,546-yCell*52);
  light.addColorStop(0,'#ffc37740');
  light.addColorStop(.45,'#ffcf8605');
  light.addColorStop(.65,'#35235911');
  light.addColorStop(1,'#3523593b');
  c.fillStyle=light;
  c.fillRect(-30,-26,60,52);
  c.save();
  if (rnd()<.5) c.scale(-1,1);
  poly(c,[-30,-26,x-5,y-4,x+19,y+7,30,26,-30,26],'#4a3d6014');
  poly(c,[-30,-26,x+4,y-9,30,26,30,-26],'#ffdfaf0e');
  c.restore();
  poly(c,[-29,25,-29,-25,29,-25],null,'#fff0ca46',1.2);
  if (rnd()<.5) {
    const x=rnd()*28-22;
    poly(c,[x,-26,x+7,-19,x+3,-13,x+13,-7,x+9,-11,x+5,-13,x+9,-19,x+3,-26],'#462c4c4d');
    poly(c,[x+7,-19,x+3,-13,x+13,-7],null,'#ffdbab46');
  }
  for (let i=0;i<10;i++) {
    const a=rnd()*58-30,b=rnd()*52-26, w=1+rnd()*6;
    poly(c,[a,b,a+w*.62,b-w*.27,a+w,b,a+w*.22,b+1.4],i%3?'#58436138':'#ffe4a660');
  }
  // Patches of lichen and tiny rust-coloured flower clusters.
  if (rnd()<.28) {
    c.translate(x,y);
    c.scale(.8+rnd()*.8,.6+rnd()*.7);
    shape(c,'M-17 5 L-9 0 L-14 -4 L-3 -6 L-2 -10 L15 -8 L16 -3 L10 1 L19 4 L5 9Z','#c4bd585e');
    const size=2+Math.floor(rnd()*6);
    for (let i=0;i<size;i++) {
      const a=rnd()*27-14,b=rnd()*12-5,h=2+rnd()*5;
      poly(c,[a,b,a-4,b-h,a,b-2,a+1,b-h-2,a+2,b-1,a+6,b-4,a+2,b+1],'#66614b95');
      poly(c,[a,b,a-4,b-h,a,b-2,a+1,b-h-2,a+1,b-1],'#dfcd76');
      if (i%2) oval(c,a+1,b-h-2,1.3,1.2,'#ffac59');
    }
  } else if (rnd()<.27) {
    c.translate(x,y);
    c.scale(.6+rnd()*.6,.5+rnd()*.6);
    shape(c,'M-15 3 L-10 -4 L-1 -6 L4 3 L-4 6Z M8 7 L12 0 L18 2 L15 7Z','#45395456');
    shape(c,'M-15 3 L-10 -4 L-1 -6 L-4 0Z M8 7 L12 0 L18 2 L13 3Z','#ffe4b176');
  }
  c.restore();
}
function crag(c,rnd) {
  c.save();
  c.scale(rnd()<.5?-1:1,.85+rnd()*.15);
  shape(c,'M-29 12 L-19 2 L5 -5 L24 -3 L33 10 L18 21 L-2 23Z','#3529467c');
  shape(c,'M-24 10 L-19 -15 L-9 -21 L0 -13 L10 2 L-7 17Z','#524461',ink);
  shape(c,'M-24 10 L-19 -15 L-9 -21 L-12 -12 L-15 2Z','#b3848b');
  shape(c,'M-14 11 L-8 -20 L4 -31 L14 -27 L20 -4 L17 14 L3 19Z','#39314b',ink);
  shape(c,'M-13 11 L-8 -20 L4 -31 L0 -16 L-1 1Z','#987487');
  shape(c,'M-8 -20 L4 -31 L14 -27 L6 -19 L-1 -15Z','#e0a492');
  shape(c,'M-1 -15 L6 -19 L3 9 L-5 15Z','#624e68');
  shape(c,'M7 13 L12 -8 L19 -12 L25 -8 L27 10 L18 16Z','#483a58',ink,1.3);
  shape(c,'M8 12 L12 -8 L19 -12 L16 -4 L14 10Z','#936d80');
  shape(c,'M12 -8 L19 -12 L25 -8 L21 -5 L15 -4Z','#dd967e');
  shape(c,'M-22 6 L-12 3 L-4 11 L-7 18 L-22 17 L-26 12Z','#67546d',ink,1.4);
  shape(c,'M-22 6 L-12 3 L-7 9 L-17 11 L-26 12Z','#b18590');
  shape(c,'M-9 -20 L-6 -25 L3 -32 L13 -28 L7 -26 L1 -27 L-4 -19Z','#f2c795');
  shape(c,'M-7 13 L-1 8 L-3 12 L5 7 L3 14 L9 13 L2 17 L-6 16Z','#b2a661');
  c.restore();
}
function bridge(c,vertical) {
  c.save();
  // Rail geometry is drawn east-west in a square, then projected to
  // the board. It shares the exact 52px pitch of adjacent vertical spans.
  c.scale(1,52/60);
  if (vertical) c.rotate(Math.PI/2);
  shape(c,'M-30 -19 H30 V25 H-30Z',ink);
  for (let i=-30;i<30;i+=15) {
    const r=i+14;
    poly(c,[i,-15,r,-15,r,16,i,16],steel);
    poly(c,[i,-14,r,-14,r,9,i,15],'#a17980');
    poly(c,[i,-13,r,-13,r,13],null,'#e0a78f',1.5);
    poly(c,[i+4,-8,r-3,0,i+4,8],null,'#694655',2);
  }
  for (const y of [-19,15]) {
    poly(c,[-30,y,30,y,30,y+5,-30,y+5],'#d38152',ink,1.3);
    poly(c,[-30,y+1,30,y+1],null,'#ffdb7e',2);
    for (const x of [-23,18]) poly(c,[x,y-3,x+5,y-3,x+5,y+6,x,y+6],cream,ink);
  }
  c.restore();
}
function socket(c,vent) {
  const lamp=vent?'#efafff':'#ffdb67';
  oval(c,1,3,24,17,'#281d3d50');
  shape(c,'M-22 -5 L-12 -15 H12 L22 -5 V8 L12 17 H-12 L-22 8Z',night,ink);
  shape(c,'M-22 -5 L-12 -15 H12 L22 -5 V5 L12 14 H-12 L-22 5Z','#76627c',silver,1.6);
  oval(c,0,0,17,11,ink,lamp,2);
  oval(c,0,0,13,8,vent?'#754196':'#ac654c');
  for (const x of [-19,19]) oval(c,x,0,2,2,lamp);
  if (vent) {
    shape(c,'M-8 4 L-16 -5 L-15 -14 L-8 -11 L-3 -6 L10 -16 L15 -13 L12 -2 L6 5Z','#b469e2',ink);
    shape(c,'M-15 -14 L-10 -7 L-9 0 L-16 -5Z M11 -14 L15 -13 L9 0Z','#ffb8ff');
    shape(c,'M-3 8 L-8 -9 L0 -24 L8 -12 L4 6Z','#954ddd',ink);
    shape(c,'M-3 8 L-8 -9 L0 -24 L1 -7Z','#e997ff');
    shape(c,'M-8 -9 L0 -24 L8 -12 L1 -7Z','#ffe3ff');
    shape(c,'M0 -24 L8 -12 L1 -7Z','#dc89ff');
    gleam(c,-1,-9,23,'#ed81ff77');
  } else {
    shape(c,'M0 -16 L5 -4 L17 0 L5 4 L0 12 L-5 4 L-17 0 L-5 -4Z',lamp,ink);
    shape(c,'M0 -8 L5 0 L0 6 L-5 0Z','#eb704b',cream);
    gleam(c,0,-3,25,'#ffdf7e77');
  }
}
function moss(c,rnd) {
  shape(c,'M-28 4 L-22 -8 L-11 -13 L-5 -20 L14 -19 L25 -10 L21 -2 L29 4 L16 17 L1 21 L-17 18Z','#48666b');
  shape(c,'M-25 1 L-19 -7 L-5 -12 L-3 -17 L19 -12 L12 -7 L24 4 L12 14 L-8 16 L-20 10Z','#52b695');
  for (let i=0;i<21;i++) {
    const x=rnd()*39-20, y=rnd()*22-10, h=5+rnd()*7;
    poly(c,[x,y,x-3,y-h,x+1,y-4,x+4,y-h,x+2,y],i%2?'#adffb7':'#269688');
    oval(c,x,y-h-1,1,1,ice);
  }
  gleam(c,0,0,28,'#9dffad77');
  shape(c,'M-12 9 Q-4 3 -8 -2 Q-12 -7 -6 -12 M-2 11 Q6 5 2 -1 Q-2 -7 6 -16 M9 8 Q15 2 12 -3',null,'#31545f',4);
  shape(c,'M-12 9 Q-4 3 -8 -2 Q-12 -7 -6 -12 M-2 11 Q6 5 2 -1 Q-2 -7 6 -16 M9 8 Q15 2 12 -3',null,'#d7ffff',2);
}

export function drawWorld(c,map) {
  const {tiles,stage}=map;
  const at=(x,y)=>x<0||x>=19||y<0||y>=11?'~':tiles[y*19+x];
  const open=tile=>tile==='~'||tile==='=';
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  sky(c,stage);
  const palette=strata[[0,1,2,0,3,1,2,3,1,0][stage]];
  // First the shelves and their side faces, then the bridges, then raised
  // details. This keeps tops from cutting off a neighbour's overhang.
  for (let pass=0;pass<3;pass++) {
    for (let i=0;i<209;i++) {
      const type=tiles[i];
      if (type==='~'||(pass===1)!==(type==='=')||(pass===2&&type==='.')) continue;
      const x=i%19, y=Math.floor(i/19), rnd=scatter(stage*209+i);
      c.save();
      c.translate(30+x*60,45+y*52);
      if (pass===0) {
        const l=open(at(x-1,y)),r=open(at(x+1,y)),t=open(at(x,y-1)),b=open(at(x,y+1));
        const p=cut(l,r,t,b,rnd);
        if (b) cliff(c,p,rnd);
        if (l) flank(c,-1,rnd,t);
        if (r) flank(c,1,rnd,t);
        stone(c,p,palette,rnd,x,y);
        if (t) poly(c,p.slice(0,4),null,'#ffd4a2',2.4);
        if (l) poly(c,[...p.slice(12),p[0],p[1]],null,'#ffd4a2',2);
        if (r) poly(c,p.slice(2,10),null,night,2);
        if (b) poly(c,p.slice(6,14),null,ink,2.3);
      } else if (pass===1) {
        const up=at(x,y-1),down=at(x,y+1);
        bridge(c,up==='='||down==='='||(up!=='~'&&down!=='~'&&(at(x-1,y)==='~'||at(x+1,y)==='~')));
      } else if (type==='#') crag(c,rnd);
      else if (type==='*'||type==='+') socket(c,type==='*');
      else if (type===':') moss(c,rnd);
      c.restore();
    }
  }
  c.restore();
}

// Hip, knee and toe have separate arcs. A foot only rises on the
// recovery stroke. The far leg is shorter in projection and in shadow.
function leg(c,suit,frame,near,phase,moving) {
  const heavy=frame==='atlas', long=frame==='spire';
  const width=heavy?5:long?2.4:3.2;
  const stride=moving?Math.sin(phase):0;
  const lift=moving?Math.max(0,Math.cos(phase)):0;
  const hip=near?-5:6, knee=hip+(long?4:6)+stride*3;
  const toe=(near?-10:8)+stride*6;
  const foot=(near?19:16)-lift*5;
  const bend=foot-(long?12:9);
  const metal=near?suit.hull:suit.shade;
  poly(c,[hip,-2,knee,bend,toe,foot],null,ink,width*2+2);
  poly(c,[hip,-2,knee,bend,toe,foot],null,steel,width*1.3);
  poly(c,[knee+1,bend,toe+1,foot],null,silver,2);
  // Calf cowling, tread and independent knee wheel.
  poly(c,[knee-width,bend-2,knee+width,bend-1,toe+width,foot+1,toe-width,foot,toe-width-2,foot-3],metal,ink,1.6);
  poly(c,[knee+width-2,bend,toe+width-3,foot-2,toe+width,foot-1,knee+width,bend],suit.light);
  joint(c,knee,bend,width,near?suit.shade:night);
  c.save();
  c.translate(toe,foot);
  if (heavy) c.scale(1.25,1.15);
  shape(c,'M-5 -3 L2 -4 L8 -1 L9 3 L-5 3Z',night,ink);
  shape(c,'M-4 -3 L2 -4 L7 -1 L1 0 L-4 -1Z',near?suit.paint:silver);
  shape(c,'M-4 -1 H1 V1 H-4Z',metal);
  c.restore();
}

function pack(c,s,mod,moving,t) {
  if (mod==='jets') {
    shape(c,'M-8 -13 L-20 -19 L-24 -8 L-18 -4 L-12 -6Z',s.shade,ink);
    shape(c,'M-21 -16 L-26 -12 L-23 -6 L-17 -9Z',night,ink);
    shape(c,'M-22 -13 L-13 -13 L-9 -10 L-20 -9Z',s.paint);
    const x=moving?-30+Math.cos(t*30)*2:-25+Math.sin(t*13);
    poly(c,[-20,-8,-18,-4,x+3,5,x+4,0,x-1,2,-24,-8],'#ff7139',ink,1.4);
    poly(c,[-23,-8,-19,-7,x+4,2,x+6,-4,x,-1],gold);
    poly(c,[-22,-9,-20,-8,-24,-3],cream);
  } else if (mod==='veil') {
    shape(c,'M-12 -17 L-19 -22 L-25 -18 L-28 -6 L-24 4 L-17 9 L-14 4 L-20 -9Z','#5ccdda',ink);
    shape(c,'M-12 -17 L-19 -22 L-25 -18 L-28 -6 L-24 4 L-22 -13Z','#cdfffa');
    shape(c,'M-22 -13 L-19 -10 L-21 -5 L-24 -6Z',s.seam);
    shape(c,'M-22 -5 L-22 0 L-17 6 L-19 -5Z','#4097b6');
  } else {
    // A bank of three ceramic cooling fins.
    for (let i=0;i<3;i++) {
      const x=-17-i*3, y=-22+i*7;
      poly(c,[x,y,x+5,y+1,-11,y+11,-15,y+16,x-2,y+5],'#8965cb',ink,1.7);
      poly(c,[x,y,x+5,y+1,-11,y+11,x+1,y+5],'#e3c3ff');
    }
  }
}

function tool(c,s,kit,t) {
  shape(c,'M3 -4 L10 -8 L20 0 L16 6 L7 6Z',s.shade,ink);
  joint(c,10,3,3.4);
  if (kit==='mend') {
    shape(c,'M10 -5 L18 -10 L26 -6 L26 3 L20 8 L11 5Z',s.paint,ink,2.1);
    shape(c,'M11 1 L14 4 L24 3 L20 7 L12 5Z',s.hull);
    shape(c,'M16 -6 H20 V-3 H24 V1 H20 V5 H16 V1 H12 V-3 H16Z','#acff65','#345642',1.3);
    gleam(c,18,-1,8+Math.sin(t*6),'#e5ff9255');
  } else if (kit==='arc') {
    shape(c,'M12 -4 L18 -8 L25 -9 L22 -4 L17 -1 L17 2 L25 7 L18 7 L11 3Z',gold,ink,2);
    shape(c,'M14 -4 L24 -8 L16 -3Z M15 3 L21 6 L17 3Z',cream);
    poly(c,[25,-7,21,0,25,-1,22,6,29,-3,25,-2,28,-7],'#fff487',ink,1.4);
    gleam(c,25,0,8+Math.cos(18*t),'#ffda554d');
  } else {
    shape(c,'M10 -5 L15 -8 L25 -7 L28 -4 L28 2 L22 5 L12 4Z',night,ink);
    shape(c,'M11 -5 L15 -8 L25 -7 L27 -5 L17 -3Z',s.paint);
    shape(c,'M14 -2 L26 -4 L26 -1 L15 1Z','#ff74ea');
    shape(c,'M13 2 L26 0 L22 4 L13 4Z',s.hull);
    oval(c,26,-2,2.8,5,'#ef75fd',ink);
    oval(c,26,-2,1.45,3,'#fff0ff');
    gleam(c,26,-2,8,'#ffa8ff66');
  }
}

function swift(c,s) {
  // Swept fins, low nose and a hinged running shoe.
  shape(c,'M5 -13 L-13 -20 L-20 -23 L-12 -11 L0 -6Z',s.hull,ink);
  shape(c,'M4 -12 L-14 -19 L-9 -14Z',s.paint);
  shape(c,'M-11 -8 L4 -14 L12 -9 L11 -1 L4 7 L-8 4 L-16 0Z',s.shade,ink,2.1);
  shape(c,'M-8 -9 L5 -13 L10 -6 L6 0 L-9 0Z',s.hull);
  shape(c,'M-5 -6 L6 -8 L5 -3 L2 3 L-3 -2Z',s.paint,ink,1.4);
  shape(c,'M2 -15 L9 -19 L18 -16 L20 -12 L15 -6 L6 -5 L0 -9Z',ink,ink);
  shape(c,'M-5 -18 L8 -20 L17 -17 L21 -13 L11 -13 L6 -10 L1 -12Z',s.hull,ink);
  shape(c,'M-4 -17 L8 -20 L16 -17 L6 -17 L2 -14Z',s.light);
  shape(c,'M8 -11 L18 -12 L14 -9 L10 -9Z',ice);
  shape(c,'M4 -7 L12 -6 L9 -3 L6 -4Z',s.paint);
  shape(c,'M-17 -9 L-7 -13 L1 -10 L-4 -2 L-12 1 L-19 -1 L-13 -5Z',s.hull,ink);
  shape(c,'M-17 -9 L-7 -13 L1 -10 L-8 -10 L-13 -6Z',s.light);
  shape(c,'M-16 -1 L-7 -6 L-2 -6 L-7 -1Z',s.paint);
  shape(c,'M-10 1 L-8 5 L0 3 L2 7 L-9 10 L-14 5 L-13 1Z',s.shade,ink,1.6);
  joint(c,-3,6,2.8);
}
function atlas(c,s) {
  // Wide three-plate shell and two massive wedge shoulders.
  shape(c,'M6 -16 L15 -18 L21 -14 L23 -7 L16 -2 L8 -6Z',s.hull,ink);
  shape(c,'M7 -16 L15 -18 L21 -14 L13 -13Z',s.paint);
  shape(c,'M-15 -12 L-6 -19 L9 -17 L15 -11 L13 1 L7 8 L-9 6 L-15 0Z',s.shade,ink,2.4);
  shape(c,'M-12 -12 L-6 -17 L5 -15 L14 -12 L11 -5 L3 3 L-9 -2Z',s.hull);
  shape(c,'M-9 -4 L3 0 L12 -6 L8 2 L3 6 L-6 3Z',s.paint,ink,1.6);
  shape(c,'M-4 -3 L3 -1 L9 -4 L8 0 L3 3 L-3 1Z',ink);
  shape(c,'M1 -2 L6 -2 L4 1 L2 1Z',gold);
  shape(c,'M-2 -18 L4 -21 L13 -18 L15 -12 L11 -6 L2 -6 L-2 -10Z',ink,ink);
  shape(c,'M-3 -19 L4 -23 L13 -21 L17 -15 L5 -16 L0 -12 L-4 -14Z',s.paint,ink);
  shape(c,'M3 -22 L8 -23 L11 -20 L9 -16 L5 -16Z',s.hull);
  shape(c,'M3 -13 L13 -13 L12 -10 L6 -10Z',gold);
  shape(c,'M6 -12 L12 -12 L8 -10Z','#fff');
  shape(c,'M-18 -6 L-8 -6 L-10 2 L-6 8 L-16 11 L-20 4Z',s.shade,ink,2);
  shape(c,'M-19 0 L-12 0 L-10 3 L-9 6 L-18 7Z',s.hull);
  shape(c,'M-20 -13 L-14 -18 L-5 -16 L0 -10 L-5 -2 L-14 0 L-22 -4Z',s.hull,ink,2.2);
  shape(c,'M-20 -13 L-14 -18 L-5 -16 L0 -10 L-10 -12Z',s.light);
  shape(c,'M-22 -5 L-19 -8 L-8 -6 L-2 -10 L-5 -3 L-13 -1Z',s.shade);
  shape(c,'M-16 -13 L-11 -15 L-7 -13 L-10 -8 L-15 -8Z',s.paint,ink,1.2);
  shape(c,'M-18 3 L-12 3 M-17 6 L-11 6',null,ink,1.3);
}
function spire(c,s) {
  // Slender breastplate and tuning-fork crest above the single optic.
  shape(c,'M-7 -11 L-3 -22 L3 -11 L13 -15 L14 -6 L9 -1 L4 3 L3 6 L-7 6 L-11 0Z',s.shade,ink,2);
  shape(c,'M-6 -8 L12 -13 L8 -2 L3 4 L-4 0Z',s.hull);
  shape(c,'M-6 -9 L1 -7 L8 -9 L5 -5 L2 -1Z',s.paint,ink,1.3);
  shape(c,'M-3 -12 L1 -22 L3 -12 L10 -15 L15 -24 L14 -12 L10 -6 L3 -7Z',s.paint,ink);
  shape(c,'M-3 -14 L1 -23 L7 -26 L12 -23 L14 -17 L11 -10 L3 -10Z',s.hull,ink);
  shape(c,'M1 -23 L7 -26 L12 -23 L5 -21 L-1 -14Z',s.light);
  oval(c,8,-16,6.4,5.5,ink);
  oval(c,9,-16,3.5,3.1,gold);
  oval(c,10,-17,1.8,2,cream);
  shape(c,'M-10 -7 L-7 4 L-12 13 L-16 6 L-14 -5Z',s.shade,ink);
  shape(c,'M-18 -18 L-8 -14 L-4 -10 L-6 -1 L-16 3 L-14 -6Z',s.hull,ink,2);
  shape(c,'M-18 -18 L-8 -14 L-4 -10 L-12 -10Z',s.light);
  shape(c,'M-14 -7 L-6 -9 L-8 -5 L-14 -2Z',s.paint);
  joint(c,-11,5,2.7);
}

export function drawMech(c,unit,t) {
  const {frame,kit,mod,moving,side,facing}=unit, s=livery[side];
  const step=t*(frame==='swift'?13:frame==='spire'?10:8);
  const bob=moving?-Math.abs(Math.cos(step))*1.6:Math.sin(t*2.9)*.55;
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  drop(c,frame==='atlas'?22:18);
  c.scale(facing,1);
  leg(c,s,frame,false,step+Math.PI,moving);
  leg(c,s,frame,true,step,moving);
  c.translate(moving?1:0,bob);
  pack(c,s,mod,moving,t);
  if (frame==='swift') swift(c,s);
  else if (frame==='atlas') atlas(c,s);
  else spire(c,s);
  tool(c,s,kit,t);
  c.restore();
}

// The same load-bearing foundation ties a set of different skylines to
// the selected faction. Towers sit behind the front lip.
function keep(c,s,t) {
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    shape(c,'M10 6 L11 -11 L20 -14 L24 -9 L24 7 L18 12Z',s.shade,ink);
    shape(c,'M12 -11 L19 -13 L22 -10 L21 6 L16 9 L12 7Z',s.hull);
    shape(c,'M10 -11 L10 -15 L14 -16 L15 -12 L19 -13 L19 -17 L23 -17 L25 -10 L15 -7Z',s.paint,ink,1.6);
    shape(c,'M17 -4 L21 -5 V4 L17 6Z',s.seam);
    shape(c,'M18 -3 L20 -4 V0 L18 1Z',gold);
    c.restore();
  }
  shape(c,'M-14 9 L-11 -15 L0 -21 L11 -15 L14 9 L0 16Z',s.hull,ink,2);
  shape(c,'M0 -9 L11 -13 L14 9 L0 16Z',s.shade);
  shape(c,'M-14 -11 L-13 -17 L-7 -23 H7 L13 -17 L14 -11 L0 -5Z',s.paint,ink,2);
  shape(c,'M-12 -16 L-7 -22 H7 L12 -16 L0 -12Z',s.light);
  shape(c,'M-12 -16 L0 -12 L12 -16 L0 -9Z',s.hull);
  shape(c,'M-8 11 V2 L0 -2 L8 2 V11 L0 15Z',s.seam,ink,1.7);
  shape(c,'M-5 13 V4 L-1 2 V14Z M1 14 V2 L5 4 V13Z',night);
  shape(c,'M-5 8 V4 L-1 2 V6Z M1 6 V2 L5 4 V8Z',gold);
  shape(c,'M-6 -7 L0 -9 L6 -7 L4 -1 L0 2 L-4 -1Z',s.paint,ink,1.4);
  shape(c,'M-3 -6 L0 -7 L3 -6 L0 -2Z',s.hull);
  shape(c,'M-2 -18 V-29',null,ink,2.4);
  const flap=Math.sin(t*4)*2;
  poly(c,[-2,-29,5,-30,13,-27+flap,20,-28+flap,15,-25+flap,18,-21+flap,8,-22,-2,-23],s.hull,ink,1.5);
  poly(c,[-1,-28,6,-29,10,-26,4,-27,0,-26],s.paint);
  oval(c,-2,-29,1.5,1.5,gold);
}
function tap(c,s,t) {
  oval(c,0,2,19,10,night,ink,2);
  oval(c,0,1,14,6,'#9959be',s.light,2);
  for (const sign of [-1,1]) {
    c.save();
    c.scale(sign,1);
    shape(c,'M12 7 L13 -12 L8 -17 L14 -22 L22 -12 L22 6 L17 11Z',s.shade,ink);
    shape(c,'M12 -19 L15 -22 L21 -14 L20 4 L15 7 L15 -12Z',s.hull);
    shape(c,'M10 -16 L14 -21 L19 -15 L13 -10Z',s.paint,ink,1.4);
    shape(c,'M15 -7 L20 -9 L20 -4 L15 -2Z',s.seam);
    shape(c,'M16 -6 L19 -7 L19 -5 L16 -4Z',gold);
    c.restore();
  }
  c.save();
  c.translate(0,Math.sin(t*4)*1.8);
  shape(c,'M0 -25 L8 -14 L6 -5 L0 2 L-8 -9 L-7 -16Z','#8a44cf',ink);
  shape(c,'M0 -25 L1 -11 L0 2 L-8 -9 L-7 -16Z','#e173f9');
  shape(c,'M0 -25 L8 -14 L1 -11 L-7 -16Z','#ffe8ff');
  shape(c,'M0 -25 L8 -14 L1 -11Z','#eaafff');
  gleam(c,0,-10,18,'#e894ff88');
  c.restore();
  shape(c,'M-11 4 L0 8 L11 4 V12 L0 16 L-11 12Z',s.hull,ink);
  shape(c,'M-8 8 L0 11 L8 8',null,s.paint,2);
}
function bay(c,s,t) {
  shape(c,'M-23 9 V-7 Q-20 -17 -7 -19 L6 -20 Q19 -19 23 -7 V8 L0 16Z',s.shade,ink,2);
  shape(c,'M-23 -4 V-8 Q-20 -17 -7 -19 L6 -20 Q19 -19 23 -7 L15 -3 L0 -5 L-18 0Z',s.hull,ink);
  shape(c,'M-20 -11 Q-13 -21 9 -18 L16 -14 L0 -11Z',s.light);
  shape(c,'M-12 -17 L-9 -18 L-3 -12 L-6 -11Z M0 -18 H4 L11 -13 L7 -12Z',s.paint);
  shape(c,'M-17 11 V-1 L-9 -9 H9 L17 -1 V11 L0 15Z',s.paint,ink,1.9);
  shape(c,'M-13 11 V0 L-7 -5 H7 L13 0 V11 L0 14Z',ink);
  shape(c,'M-10 10 V3 L-5 -2 H5 L10 3 V10Z',night);
  shape(c,'M-13 10 L-7 7 H7 L13 10 L8 18 H-8Z',steel,ink);
  shape(c,'M-7 10 L0 13 L7 10 M-6 14 L0 17 L6 14',null,gold,1.8);
  for (let i=-1;i<=1;i++) oval(c,i*5,2,1.5,1.5,Math.sin(t*5+i)>0?ice:s.shade);
}
function prism(c,s,t) {
  shape(c,'M-11 9 L-6 -8 H6 L11 9 L0 16Z',s.hull,ink);
  shape(c,'M0 -5 H6 L11 9 L0 16Z',s.shade);
  for (const sign of [-1,1]) {
    c.save();
    c.scale(sign,1);
    shape(c,'M5 5 L15 -3 L19 -18 L23 -12 L22 4 L15 12 L5 10Z',s.shade,ink,1.9);
    shape(c,'M7 5 L16 -3 L19 -15 L21 -10 L19 1 L12 8Z',s.hull);
    shape(c,'M14 1 L19 -18 L23 -12 L19 -4Z',s.paint,ink);
    c.restore();
  }
  c.save();
  c.translate(0,1.5*Math.cos(t*3));
  shape(c,'M0 -28 L13 -12 L0 3 L-13 -12Z',s.hull,ink,2);
  shape(c,'M0 -28 L13 -12 L0 -8Z',s.light);
  shape(c,'M-13 -12 L0 -8 L13 -12 L0 3Z',s.shade);
  shape(c,'M0 -23 L9 -12 L0 -2 L-9 -12Z',s.paint,ink,1.5);
  oval(c,0,-12,5,6,ink);
  oval(c,0,-12,2.5,4,gold);
  gleam(c,0,-12,10,'#ffbe6b99');
  c.restore();
}
function aegis(c,s,t) {
  shape(c,'M-12 12 L-14 -3 L-10 -15 H10 L14 -3 L12 12 L0 16Z',s.shade,ink);
  shape(c,'M-11 9 V-6 H6 L11 10 L0 14Z',s.hull);
  for (const sign of [-1,1]) {
    c.save();
    c.scale(sign,1);
    shape(c,'M6 -10 L24 -16 L20 -4 L25 -7 L19 5 L22 4 L17 10 L7 8Z',s.hull,ink,2);
    shape(c,'M12 -9 L23 -15 L19 -8 L11 -5Z M12 -2 L21 -4 L17 0 L11 2Z',s.paint);
    c.restore();
  }
  shape(c,'M-11 -15 L-5 -22 H5 L11 -15 L10 -5 L4 1 H-4 L-10 -5Z',s.paint,ink,2);
  shape(c,'M-3 -18 H3 V-14 H8 V-8 H3 V-3 H-3 V-8 H-8 V-14 H-3Z','#8aef92','#2a5856',1.4);
  shape(c,'M-7 7 H-3 L-1 3 L2 11 L4 7 H7',null,cream,1.6);
  gleam(c,0,-10,14+Math.sin(t*4)*4,'#bcff8d55');
}
export function drawBase(c,object,t) {
  const s=livery[object.side];
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  drop(c,26);
  shape(c,'M-25 -5 L-14 -11 H14 L25 -5 V12 L12 21 H-12 L-25 12Z',night,ink,2);
  shape(c,'M-25 -5 L-13 -13 H13 L25 -5 V7 L11 17 H-11 L-25 7Z',steel,ink);
  shape(c,'M-25 7 L-11 17 H11 L25 7 V11 L12 20 H-12 L-25 11Z',s.hull,ink,1.3);
  if (object.building) {
    c.globalAlpha*=.5;
    c.translate(0,3);
    c.scale(.9,.78);
  }
  if (object.kind==='keep') keep(c,s,t);
  else if (object.kind==='tap') tap(c,s,t);
  else if (object.kind==='bay') bay(c,s,t);
  else if (object.kind==='prism') prism(c,s,t);
  else aegis(c,s,t);
  if (object.building) {
    c.globalAlpha*=2;
    shape(c,'M-24 12 V-23 H24 V12 M-24 12 L-13 1 L-24 -14 M24 12 L13 1 L24 -14',null,ink,4);
    shape(c,'M-24 12 V-23 H24 V12 M-24 12 L-13 1 L-24 -14 M24 12 L13 1 L24 -14',null,gold,1.8);
    const y=10-(t*22)%32;
    poly(c,[-22,y,21,y],null,ice,2);
  }
  c.restore();
}
