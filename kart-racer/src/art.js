// SPDX-License-Identifier: Apache-2.0
// Circuit Critters. All art is drawn here in local coordinates. Simulation
// state is read only. Only the current course's postcard is kept in memory.
import { DRIVERS, TRACKS, HALF } from './tracks.js';

const ink = '#252454', cream = '#fff8df', gold = '#ffdc4a';
const tau = Math.PI * 2;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));

function finish(c,fill,line,width) {
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke(); }
}
function path(c,d,fill,line,width=3) {
  const p = new Path2D(d);
  if (fill) { c.fillStyle=fill; c.fill(p); }
  if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke(p); }
}
function ellipse(c,x,y,rx,ry,fill,line,width=3,angle=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,tau);
  finish(c,fill,line,width);
}
function box(c,x,y,w,h,r,fill,line,width=3) {
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  finish(c,fill,line,width);
}
function rect(c,x,y,w,h,color) {
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
}
function wash(c,y,h,...colors) {
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function paired(c,paint) {
  c.save();
  paint();
  c.scale(-1,1);
  paint();
  c.restore();
}
function sprite(w,h,x,y,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  const c=canvas.getContext('2d');
  c.translate(x,y);
  c.lineJoin=c.lineCap='round';
  paint(c);
  return canvas;
}
function glint(c,x,y,r,color=cream) {
  c.save();
  c.translate(x,y);
  c.scale(r/12,r/12);
  path(c,'M0 -15Q2 -1 12 0Q2 1 0 15Q-2 1 -12 0Q-2 -1 0 -15',color);
  c.restore();
}

// Small racers have oversized ears, a scarf and aviator goggles. The same
// markings are visible from the paddock and from behind the steering wheel.
const fur = ['#fa7437','#fff3ee','#99e953','#a077d3','#ffa72e','#a76546'];
const shade = ['#aa3640','#eeabbd','#22ac72','#573f95','#ee6035','#603d51'];

function head(c,id,front) {
  const color=fur[id], shadow=shade[id];
  if (id===3) {
    path(c,'M-44 19L-55 8L-48 4L-56 -16L-44 -14L-42 -37L-28 -30L-23 -47L-8 -38L6 -51L14 -40L35 -45L35 -29L49 -32L46 -12L57 -11L49 6L54 13L40 20Z',shadow,ink,4);
    path(c,'M-48 -10L-40 -8L-38 -30L-27 -23L-21 -40L-9 -29L5 -42L12 -30L29 -38L26 -22L42 -25L37 -8Z','#c2a5ff');
  }
  paired(c,()=>{
    if (id===1) {
      ellipse(c,23,-37,12,29,color,ink,4,.32);
      ellipse(c,23,-39,6,20,front?'#ff92ad':shadow,null,0,.32);
    } else if (id===0) {
      path(c,'M19 -24 Q39 -54 45 -38 Q51 -23 39 -7Z',cream,ink,4);
      path(c,'M26 -23Q48 -46 40 -14Z',shadow);
    } else if (id!==2) {
      ellipse(c,35,-21,12,13,id===4?ink:shadow,ink,4);
      ellipse(c,35,-20,8,9,front?'#ffbaac':color);
    }
  });
  const light=id===3&&front?'#ffe2b7':color;
  path(c,'M-45 4 C-44 -47 44 -47 45 4 C49 45 -49 45 -45 4Z',wash(c,-20,49,light,light,shadow),ink,4);
  if (id===4) {
    path(c,'M-20 -28L-13 -12L-10 -31L-4 -32L0 -13L5 -32L11 -31L13 -12L20 -28Q0 -37 -20 -28','#6b3650');
  }
  paired(c,()=>{
    if (id===2) {
      ellipse(c,25,-22,16,16,color,ink,4);
      ellipse(c,25,-18,16,16,color);
      ellipse(c,27,-26,8,6,'#dcff9f');
    }
    if (id===4) path(c,'M43 -5L28 3L44 4L45 8L32 12L43 17','#6b3650');
    if (id===0 && front) {
      path(c,'M-1 12Q16 14 26 1L40 -2Q43 23 17 27L0 29Z',cream);
      path(c,'M6 15Q13 -10 29 5L18 27Z',color);
    }
    if (id===5) {
      ellipse(c,front?11:25,front?16:6,front?15:5,front?12:3,front?'#ffe1af':'#be8164');
    }
  });
  if (!front) {
    path(c,'M-45 -6Q0 -13 45 -6L45 4Q0 -1 -45 4Z',ink,ink,2);
    rect(c,-7,-11,14,13,gold);
    rect(c,-4,-8,8,7,shadow);
    path(c,'M-27 -19Q-9 -28 13 -24',null,'#ffffff70',5);
    paired(c,()=>box(c,39,-10,9,19,4,'#82faff',ink,3));
    return;
  }
  if (id!==0 && id!==5) ellipse(c,0,17,22,12,id===2?'#efffba':cream);
  paired(c,()=>{
    ellipse(c,19,4,5,7,ink);
    ellipse(c,20,1,1.8,2,'white');
    ellipse(c,30,12,6,3.5,'#ff778b');
  });
  if (id===2) {
    path(c,'M-11 15Q0 34 11 15Q0 18 -11 15','#ff88a0',ink,3);
  } else {
    ellipse(c,0,11,5,3.7,ink);
    path(c,'M-10 16Q-5 23 0 15Q5 23 10 16',null,ink,2.8);
  }
  path(c,'M-43 -8Q0 -25 43 -8',null,ink,6);
  paired(c,()=>{
    c.save();
    c.translate(16,-19);
    c.rotate(.11);
    box(c,-13,-10,28,20,8,gold,ink,4);
    box(c,-9,-7,20,14,5,wash(c,-6,12,'#3e6dc0','#54f2ef'),ink,2);
    path(c,'M-5 -4L-1 -4L-7 4L-9 2Z','white');
    c.restore();
  });
}

export function portrait(c,id,x,y,r) {
  c.save();
  c.translate(x,y);
  c.scale(r/60,r/60);
  c.lineJoin=c.lineCap='round';
  const color=DRIVERS[id].color;
  ellipse(c,0,0,57,57,wash(c,-60,120,cream,color,color),ink,4);
  c.beginPath();
  c.arc(0,0,55,0,tau);
  c.clip();
  ellipse(c,0,53,31,26,color,ink,4);
  box(c,-28,27,56,13,6,gold,ink,3);
  c.translate(0,id===1?10:1);
  c.rotate(id%2?.07:-.07);
  head(c,id,true);
  c.restore();
}

function kartBody(c,id) {
  const color=DRIVERS[id].color;
  // Side pods, gloves and a sculpted two-tone fairing.
  paired(c,()=>{
    box(c,61,-73,28,36,10,ink);
    box(c,47,-67,32,42,12,color,ink,5);
    ellipse(c,45,-67,13,12,cream,ink,4);
    box(c,25,-66,27,35,10,color,ink,4);
  });
  box(c,-62,-57,124,48,16,ink);
  box(c,-51,-24,102,12,6,'#646799',ink,3);
  path(c,'M-62 -49Q0 -69 62 -49L53 -25Q0 -18 -53 -25Z',wash(c,-56,29,cream,color,color,'#bb3559'),ink,5);
  paired(c,()=>{
    box(c,20,-44,26,14,7,'#eb3060',ink,3);
    box(c,24,-41,16,5,2,'#fff3aa');
    ellipse(c,29,-19,11,10,'#aab7eb',ink,4);
    ellipse(c,29,-18,6,6,ink);
  });
  box(c,-16,-52,32,29,8,cream,ink,3);
  c.fillStyle=ink;
  c.font='900 25px sans-serif';
  c.textAlign='center';
  c.fillText(String(id+1),0,-28);
}

function tire(c) {
  box(c,-20,-57,40,56,12,'#414071',ink,5);
  box(c,-15,-54,30,51,10,wash(c,-52,44,'#76769a','#41406c',ink));
  rect(c,-9,-53,4,46,ink);
  rect(c,5,-53,4,46,ink);
  box(c,-9,-60,18,4,2,'#929bd1');
}

const fleet=[];
function kart(id) {
  return fleet[id]??= {
    body:sprite(198,84,99,84,c=>kartBody(c,id)),
    driver:sprite(124,112,62,70,c=>head(c,id,false)),
    tire:sprite(46,64,23,64,tire)
  };
}

// Sky, horizon, peaks, foothills, field, bands, road, kerb, leaf and fruit.
const palettes=[
  ['#32baf8','#fff9c5','#69cecf','#87d951','#b4ed55','#8ae351','#797da9','#ff4053','#4ed576','#fff473'],
  ['#ff7d8e','#ffe599','#ee808b','#f8ac70','#ffe393','#ffcd89','#92698c','#1ae7ec','#15bea1','#ff8139'],
  ['#579fff','#ffec9a','#ffab39','#ffd434','#e6db40','#edd642','#8b6d96','#ff9141','#76cc45','#ffca1d'],
  ['#53daca','#ffe6a0','#59b6ad','#0f9d8e','#51dcae','#72eac8','#74759c','#ff659b','#22ae7f','#ff99e3'],
  ['#3983f5','#a1f5ff','#79caf5','#9accf3','#a7ef8a','#5ae2ad','#6876af','#ff5767','#18c7ac','#fa4c82'],
  ['#ff8865','#fff192','#ea6970','#fa953b','#ffc043','#ffa72c','#8a577e','#fb543e','#f64a22','#ffd735'],
  ['#4689f1','#fff3fa','#96adfb','#acdffa','#e8ffff','#c6eeff','#6c8ac8','#329aff','#2897c4','#ecfeff'],
  ['#fb5777','#ffd47a','#d74c70','#dc6950','#ffbd62','#ffac50','#9f6383','#16e7d9','#20b397','#ff3586'],
  ['#351680','#ff86d7','#6844bd','#8a55cd','#6749bd','#5a3bb2','#454284','#f560b0','#845ff4','#37ffee'],
  ['#191866','#8baafe','#7865ca','#5749b0','#8c86da','#6c67cc','#453f86','#ffd13a','#00c5fc','#ffbaf3']
];

function flower(c,x,y,r,color) {
  for (let j=0;j<5;j++)
    ellipse(c,x+r*Math.cos(j*tau/5),y+r*Math.sin(j*tau/5),.73*r,.73*r,color);
  ellipse(c,x,y,r*.69,r*.69,'#ffac2b');
}

function cloud(c,x,y,s,color) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  path(c,'M-90 0 Q-86 -14 -48 -10C-53 -27 -35 -36 -19 -25C-10 -65 43 -66 45 -24Q70 -29 72 -11Q96 -14 99 -1Q-36 4 -90 0',color);
  box(c,63,7,43,5,3,color);
  box(c,-58,6,92,4,2,color);
  c.restore();
}

function balloon(c,x,y,s,color) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  path(c,'M-6 22Q-35 -13 -16 -27C2 -41 28 -27 22 -6Q20 3 6 22Z',color,'#742b62',2);
  ellipse(c,0,-7,12,25,cream);
  ellipse(c,0,-7,6,25,color);
  path(c,'M-10 16H10L6 22H-6Z',gold);
  box(c,-5,24,10,7,1,'#743b67');
  c.restore();
}

function landmark(c,stage,x,y,s,p) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  if (stage===1) {
    // Breakwater lighthouse.
    path(c,'M-24 0L-13 -87H13L24 0Z',cream,ink,3);
    path(c,'M-21 -20L-18 -38H18L21 -20ZM-16 -58L-14 -73H14L16 -58Z','#ff4854');
    box(c,-12,-111,24,26,2,gold,ink);
    box(c,-20,-90,40,6,2,'#ff5b5c',ink);
    path(c,'M-20 -111L0 -124L20 -111Z','#fe4b32',ink);
    glint(c,0,-100,16);
    ellipse(c,1,-12,5,8,ink);
  } else if (stage===7) {
    // Big top and pennant.
    rect(c,-3,-95,6,53,ink);
    path(c,'M0 -93L35 -84L0 -75Z',gold,ink);
    box(c,-43,-44,86,45,4,cream,ink);
    for (let i=-2;i<=2;i++) rect(c,i*16-4,-43,8,44,p[9]);
    path(c,'M0 -74L-54 -35H54Z',p[9],ink);
    path(c,'M-33 -35L0 -74L-10 -35ZM9 -35L0 -74L32 -35Z',cream);
    for (let i=-3;i<=3;i++) box(c,i*15-7,-36,14,12,5,i%2?gold:p[9],ink,2);
  } else if (stage===9) {
    // The summit observatory.
    box(c,-42,-38,84,43,5,'#c5b6fe',ink);
    ellipse(c,0,-42,37,33,'#867ad4',ink);
    box(c,-45,-38,90,6,2,'#85fcff',ink);
    for (let i=-2;i<=2;i++) box(c,i*15-4,-25,8,15,3,gold,ink,2);
    c.translate(0,-49);
    c.rotate(-.58);
    box(c,-10,-11,66,22,8,'#dcd9ff',ink);
    box(c,32,-17,30,34,8,p[8],ink);
    glint(c,65,1,20);
  } else if (stage===6||stage===5) {
    box(c,-40,-54,80,58,4,'#bd5362',ink);
    box(c,-33,-76,14,46,2,'#645687',ink);
    path(c,'M-53 -45L0 -85L53 -45V-33L0 -66L-53 -33Z',cream,ink);
    box(c,-9,-23,18,28,6,ink);
    paired(c,()=>box(c,17,-31,13,15,2,gold,ink,2));
  } else if (stage===0||stage===4) {
    path(c,'M-30 0L-17 -78H17L30 0Z',cream,ink);
    path(c,'M-25 -75L0 -112L25 -75Z','#ff645f',ink);
    box(c,-9,-24,18,33,7,ink);
    c.translate(0,-71);
    c.rotate(.6);
    for (let j=0;j<4;j++) {
      path(c,'M0 0L-7 -61L14 -61L7 -26L0 -24Z',cream,ink,2.5);
      rect(c,-5,-56,15,6,'#ff7351');
      c.rotate(tau/4);
    }
    ellipse(c,0,0,9,9,gold,ink);
  }
  c.restore();
}

function skyline(stage,p) {
  const night=stage>7;
  // A repeating vista is offset by heading. The sun stays in the sky.
  const sky=sprite(960,230,0,0,c=>{
    rect(c,0,0,960,230,wash(c,0,205,p[0],p[1]));
    const sun=c.createRadialGradient(740,100,29,740,100,119);
    sun.addColorStop(0,'#fffab563');
    sun.addColorStop(1,'#fffab500');
    rect(c,620,0,240,220,sun);
    ellipse(c,740,100,32,32,night?'#e7f8ff':'#fffbba');
    if (night) {
      for (let i=0;i<98;i++) glint(c,i*113%974,i*37%154,i%8?1.6:4,i%2?cream:p[9]);
      path(c,'M300 25L200 79L210 69Z','#d4ffffa8');
      glint(c,206,74,8);
    }
    for (let i=0;i<8;i++) cloud(c,i*155-66,82+i*27%65,.5+i%3*.29,night?'#ffc2ed43':'#fffbe4d9');
    if (stage===4) {
      for (let i=0;i<3;i++) {
        c.save();
        c.translate(155+i*197,89+i*27%46);
        c.rotate(i===1?-.41:.37);
        path(c,'M0 25Q-15 54 0 59T5 93',null,cream,2);
        path(c,'M0 -20L23 -5L0 27L-23 -5Z',p[9],ink,2);
        path(c,'M0 -20L-23 -5H0V27L23 -5H0Z',gold);
        c.restore();
      }
    }
    if ([0,1,2,7].includes(stage)) {
      balloon(c,156,90,.88,p[7]);
      balloon(c,221,108,.46,'#ff9446');
    }
  });
  const hills=sprite(960,230,0,0,c=>{
    for (let i=-1;i<=8;i++) {
      const n=(i+8)%8;
      const x=120*i;
      const h=[91,64,86,40,54,60,96,56][n];
      if (stage===7) {
        box(c,x-44,180-h,86,120,9,p[2]);
        box(c,x-50,182-h,97,19,5,p[3]);
        rect(c,x-44,203-h,8,51,'#ffc077');
      } else if (stage===6||stage===9) {
        c.save();
        c.translate(x,176-h);
        path(c,'M-104 120L0 0L90 120Z',p[2]);
        path(c,'M-31 35L0 0L27 36L14 32L8 41L-6 24L-16 37L-19 28Z',cream);
        path(c,'M0 0L90 120H24Z','#42228139');
        c.restore();
      } else {
        box(c,x-57,180-h,114,164,57,p[2]);
        box(c,x-29,198-h,14,23,8,'#fffbbc50');
        ellipse(c,x-9,193-h,5,5,'#fffbbc50');
        if (stage===2) {
          rect(c,x-57,238-h,114,18,'#d57241');
          rect(c,x-57,263-h,114,14,'#d57241');
        }
      }
    }
    for (let i=-1;i<8;i++) {
      const x=160*i;
      ellipse(c,x,204,125,72-(i+6)%3*7,p[3]);
      for (let j=0;j<4;j++)
        ellipse(c,x+12*j-30,157+(j*7)%15,5,8,p[2]);
    }
    const props=stage===2||stage===3||stage===8;
    for (let i=0;i<4;i++) {
      const x=94+i*235;
      if (props) flora(c,stage,x,181,.6+i%2*.25,p);
      else landmark(c,stage,x,178,.55+i%2*.22,p);
    }
    if (stage===1||stage===3||stage===4) {
      rect(c,0,162,960,60,stage===4?'#dbfeff':'#45dcf7');
      for (let i=0;i<66;i++) rect(c,i*79%974,163+i*13%30,8+i%4*7,2,'#fff8e988');
      if (stage===1) {
        for (let j=0;j<3;j++) {
          c.save();
          c.translate(208+j*310,171);
          path(c,'M-25 -5H23L16 0H-15Z','#ae4a58');
          path(c,'M-16 -7L2 -34V-7Z',cream);
          path(c,'M5 -10V-32L16 -10Z',p[7]);
          c.restore();
        }
      }
    } else {
      for (let i=-1;i<=32;i++)
        ellipse(c,i*30,191,29,15+(32+i)%4*4,p[8]);
    }
    rect(c,0,186,960,44,p[5]);
  });
  return {sky,hills};
}

function flora(c,stage,x,y,s,p) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  ellipse(c,4,0,43,7,'#302f7238');
  const leaf=p[8], fruit=p[9];
  if (stage===3) {
    // Water lilies and bulrushes.
    for (let i=-1;i<=1;i++) {
      c.save();
      c.translate(i*12,0); c.rotate(i*.26);
      const h=i?72:102;
      box(c,-3,-h,6,h,3,'#175b68');
      box(c,-8,-h,16,26,7,'#b55152',ink);
      c.restore();
    }
    ellipse(c,0,-8,44,12,leaf,'#067264',3);
    for (let i=-2;i<=2;i++) ellipse(c,i*9,-19,10,24,i%2?'#ff63a9':fruit,'#b04789',2,i*.62);
    ellipse(c,0,-19,10,9,gold);
  } else if (stage===8) {
    box(c,-14,-81,28,80,12,'#a5f9fd',ink,4);
    path(c,'M-47 -53Q-56 -68 -29 -93Q18 -134 48 -66Q58 -41 0 -41Q-40 -41 -47 -53Z',
      wash(c,-105,64,'#ff9ed6','#df4bff',leaf,fruit),ink,4);
    for(const [u,v,r] of [[-25,-68,8],[17,-77,13],[-6,-93,6],[34,-60,5]])
      ellipse(c,u,v,r,r*.77,cream);
    glint(c,-40,-88,9,fruit);
    glint(c,26,-33,7);
  } else if (stage===7) {
    path(c,'M-12 0V-30Q-40 -28 -40 -56V-69C-40 -80 -25 -80 -25 -69V-57Q-25 -47 -12 -47V-95C-12 -113 11 -113 11 -95V-58Q27 -58 27 -72V-80C27 -91 44 -91 44 -80V-72Q44 -40 11 -40V0Z',leaf,'#245169',4);
    box(c,-7,-95,5,91,2,'#fffda4a0');
    flower(c,-8,-105,7,fruit);
    flower(c,39,-84,5,gold);
  } else if (stage===9) {
    for(let i=-1;i<=1;i++) {
      c.save();
      c.translate(i*11,0); c.rotate(i*.34); c.scale(.8,i?.65:1);
      path(c,'M-19 0L-21 -85L0 -118L21 -85L18 0Z',wash(c,-115,116,cream,leaf,'#bf62fb'),ink,4);
      path(c,'M-20 -84L4 -75L0 -118ZM4 -75L18 0L21 -85Z','#fffcf897');
      c.restore();
    }
    glint(c,-8,-100,17);
    glint(c,30,-44,11);
  } else {
    box(c,-11,-99,22,100,5,'#9c5360','#593160',4);
    if (stage===1) {
      paired(c,()=>{
        path(c,'M-2 -84Q34 -133 68 -89Q34 -92 0 -78ZM-6 -83Q44 -92 46 -33L30 -45L30 -55L23 -51Z',leaf,'#166777',3);
        ellipse(c,11,-77,12,13,fruit,ink);
      });
    } else if (stage===6) {
      for (let i=0;i<3;i++) {
        path(c,'M-51 -14L0 -98L51 -14Q0 10 -51 -14Z',leaf,ink,3);
        path(c,'M-46 -23L0 -100L46 -23Q28 -12 19 -26Q6 -10 -11 -24Q-30 -12 -46 -23Z',fruit);
        c.translate(0,-24); c.scale(.83,.83);
      }
    } else if (stage===2) {
      for (let i=0;i<4;i++)
        box(c,-44+i*5,-47-i*20,88-i*10,28,14,fruit,'#a34a39',4);
      ellipse(c,2,-54,12,13,'#773343');
      ellipse(c,-9,-99,9,5,cream);
    } else {
      const canopy = wash(c,-121,94,fruit,leaf,leaf,'#277f86');
      path(c,'M-46 -68C-47 -83 -35 -95 -26 -97C-18 -135 32 -125 34 -92C64 -68 44 -31 17 -35C-25 -24 -49 -40 -46 -68Z',canopy,'#2a4563',4);
      path(c,'M-39 -64Q-36 -82 -25 -84M-13 -102Q-10 -111 7 -110',null,'#ffffff89',7);
      ellipse(c,-22,-60,8,8,stage===0?'#ff4555':fruit);
      ellipse(c,24,-77,8,8,stage===0?'#ff4555':fruit);
    }
  }
  c.restore();
}

function gate(c,color) {
  // The arch is 12.8 m between posts, with 4.4 m clearance.
  box(c,-650,-510,1300,78,29,color,ink,7);
  for (let j=0;j<2;j++) {
    for (let i=-20;i<20;i++)
      rect(c,i*29,j*28-500,29,28,(i+j)%2?cream:ink);
  }
  paired(c,()=>{
    box(c,600,-475,42,475,15,cream,ink,7);
    for (let i=0;i<6;i++) rect(c,604,-425+70*i,34,30,color);
    box(c,579,-92,85,91,13,color,ink,7);
    box(c,554,-520,140,120,21,ink);
    for (let i=0;i<3;i++)
      ellipse(c,581+i*43,-460,18,18,'#82ffb8','#31cd98',4);
    path(c,'M150 -432L548 -432Q391 -277 150 -432','#25245422');
    path(c,'M150 -432Q391 -277 548 -432',null,ink,4);
    for (let i=0;i<8;i++) {
      c.save();
      c.translate(182+i*48,-418+66*Math.sin((i+.5)*Math.PI/8));
      c.rotate(.6-i*.16);
      path(c,'M-20 0L0 49L21 0Z',[gold,'#ff477d','#28dffa',cream][i%4],ink);
      c.restore();
    }
  });
  ellipse(c,0,-481,91,91,gold,ink,8);
  ellipse(c,0,-481,76,76,color,cream,5);
  // The circuit crest is a gold paw.
  ellipse(c,0,-460,35,24,cream);
  for (let i=-1;i<=1;i++) ellipse(c,i*32,-517+11*Math.abs(i),13,17,cream,null,0,i*.41);
  glint(c,76,-528,25);
}

function gift(c) {
  box(c,-39,-74,78,73,11,wash(c,-75,74,'#fffb39','#ff9139','#e6337b'),ink,5);
  box(c,-45,-87,90,29,8,'#ff5d86',ink,5);
  box(c,-39,-82,75,6,2,'#ffbcc7');
  paired(c,()=>{
    path(c,'M0 -85C-3 -118 50 -122 26 -92L7 -84Z',gold,ink,4);
    path(c,'M8 -90Q12 -103 23 -101Z','#ff802f');
  });
  box(c,-8,-88,16,85,3,gold,ink,3);
  ellipse(c,0,-42,22,22,'#713eaf',ink,4);
  glint(c,0,-42,15);
}

function groundItem(c,kind) {
  if (kind==='pad') {
    box(c,-96,-58,192,116,10,'#13376f',cream,4);
    box(c,-88,-55,176,110,8,'#17ccad');
    for (let i=-1;i<=1;i++) {
      c.save();
      c.translate(0,i*33);
      path(c,'M-69 3L0 -19L69 3V17L0 -2L-69 17Z','#e1ff8a');
      c.restore();
    }
  } else if (kind==='mud') {
    path(c,'M-87 7C-100 -24 -58 -46 -29 -37C-6 -73 68 -53 61 -28C112 -28 100 15 76 15C91 38 54 63 28 44C-15 78 -44 34 -51 36C-88 43 -105 21 -87 7Z',
      wash(c,-50,100,'#59304a','#85452c','#c46732'),'#481f45',5);
    path(c,'M-56 -19Q-41 -22 -32 -18M33 28Q54 39 68 29M-4 -38Q12 -47 29 -38',null,'#ffc490',5);
    ellipse(c,-12,17,32,13,'#633143');
    ellipse(c,26,-4,12,7,'#633143');
  } else {
    ellipse(c,0,0,96,40,'#ffd6445e',gold,6);
    ellipse(c,0,0,67,29,'#52255b77',cream,3);
  }
}

function direction(c) {
  box(c,-7,-80,14,80,4,ink);
  box(c,-45,-99,90,61,8,gold,ink,4);
  for(let i=-1;i<=1;i++) {
    c.save();
    c.translate(i*26,-69);
    path(c,'M-13 -22L1 -22L16 0L1 22H-13L1 0Z',ink);
    c.restore();
  }
}

function pennant(c,color) {
  box(c,-3,-128,6,128,3,cream,ink,2);
  ellipse(c,0,-126,6,6,gold,ink,2);
  path(c,'M3 -117Q51 -133 64 -92Q37 -108 3 -67Z',color,ink,3);
  glint(c,22,-98,13);
}

function verge(c,p) {
  for (let i=-1;i<=1;i++) {
    ellipse(c,i*17,-11,24,14,p[8]);
    flower(c,i*20,-18-(i+1)%2*9,5,i===0?gold:cream);
  }
}

let current;
function art(stage) {
  if (current?.stage!==stage) {
    const p=palettes[stage];
    current={stage,p,...skyline(stage,p),
      tree:sprite(150,172,75,158,c=>flora(c,stage,0,0,1,p)),
      shrub:sprite(94,50,47,48,c=>verge(c,p)),
      flag:sprite(140,145,70,145,c=>pennant(c,p[7])),
      arrow:sprite(100,110,50,110,direction),
      arch:sprite(1400,580,700,580,c=>gate(c,p[7])),
      gift:sprite(104,120,52,120,gift),
      tiles:Object.fromEntries(['gift','mud','pad'].map(kind=>
        [kind,sprite(204,130,102,65,c=>groundItem(c,kind))]))
    };
  }
  return current;
}

// Perspective. Distances are relative to the player. Integrate heading and
// lateral displacement from the same signed curvature the tyres respond to.
// The compressed vanishing point keeps the apex visible on steep hairpins.
const reach=165, eye=11, focal=820;
function project(road,player,stage) {
  const pos=player.distance;
  const phase=pos*tau/road.length;
  const heading=Math.sin(phase*2)+Math.cos(phase*3)*.4;
  const horizon=175+12*Math.sin(phase*3+stage);
  const wave=stage===2||stage>=6?16:8;
  const line=[];
  let angle=0,shift=0,prev=0;
  function sample(d) {
    const n=Math.max(0,pos+d);
    if (d>0) {
      const ds=d-prev;
      const turn=road.sample(n-ds*.5)*ds;
      shift+=ds*(angle+turn*.5);
      angle+=turn;
      prev=d;
    }
    const scale=focal/(d+eye);
    // Ease distant hills towards the horizon to keep the depth order
    // monotone, including at the steepest visible crest.
    const height=wave*Math.sin((pos+44*d/(d+44))*tau*4/road.length+stage);
    const y=horizon+(460-horizon)*eye/(d+eye)+height*d/(d+eye);
    const x=480+470*Math.tanh(shift*scale/520)-player.offset*scale;
    line.push({d,x,y,scale,band:Math.floor((pos+d+.01)/4)});
  }
  sample(-3);
  if (pos%4>0&&pos%4<3) sample(-(pos%4));
  sample(0);
  // Put vertices exactly on moving kerb seams. Split the nearest band for
  // a smooth projected turn and use coarser samples beyond the next corner.
  for(let d=4-pos%4;d<=reach+8;d+=d<80?4:8) {
    if(d<26&&d>2) sample(d-2);
    sample(d);
  }
  function at(d) {
    let i=1;
    while(i<line.length-1&&d>line[i].d) i++;
    const a=line[i-1],b=line[i],t=(d-a.d)/(b.d-a.d);
    const scale=focal/(d+eye);
    // Screen coordinates interpolate by inverse depth along the strip.
    const q=t*(b.d+eye)/(d+eye);
    return {d,x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,scale};
  }
  return {line,at,horizon,pan:Math.round(135*heading+1350*road.sample(pos))};
}

function ribbon(c,points,left,right,color) {
  c.beginPath();
  for(let i=0;i<points.length;i++) {
    const row=points[i];
    c.lineTo(row.x+row.scale*left,row.y);
  }
  for(let i=points.length-1;i>=0;i--) {
    const row=points[i];
    c.lineTo(row.x+row.scale*right,row.y);
  }
  c.closePath();
  finish(c,color);
}

function stripe(c,a,b,x,w,color) {
  c.beginPath();
  c.moveTo(a.x+x*a.scale,a.y);
  c.lineTo(a.x+(x+w)*a.scale,a.y);
  c.lineTo(b.x+(x+w)*b.scale,b.y);
  c.lineTo(b.x+x*b.scale,b.y);
  c.closePath();
  finish(c,color);
}

function route(c,camera,scene) {
  const {line,horizon,pan}=camera,{p}=scene;
  const y=Math.round(horizon)-176;
  c.drawImage(scene.sky,0,0);
  const edge=(pan+960)%960;
  c.drawImage(scene.hills,edge-960,y);
  c.drawImage(scene.hills,edge,y);
  const end=line.at(-1);
  rect(c,0,end.y,960,540-end.y,p[4]);
  for(let i=0;i<line.length-1;i++) {
    const a=line[i],b=line[i+1];
    if (a.band%2===0) rect(c,0,b.y,960,a.y-b.y,p[5]);
  }
  // Navy edges and a lip of icing either side of the asphalt.
  ribbon(c,line,-HALF-.49,HALF+.49,'#27355c89');
  ribbon(c,line,-HALF-.38,HALF+.38,cream);
  ribbon(c,line,-HALF,HALF,wash(c,horizon,390,p[6],p[6],'#454668'));
  for(let i=0;i<line.length-1;i++) {
    const a=line[i],b=line[i+1];
    if(a.band%2) {
      stripe(c,a,b,HALF,.38,p[7]);
      stripe(c,a,b,-HALF-.38,.38,p[7]);
    } else {
      stripe(c,a,b,-HALF,HALF*2,'#c8cfff10');
      stripe(c,a,b,1.75,.095,'#fff9dc97');
      stripe(c,a,b,-1.845,.095,'#fff9dc97');
    }
  }
  for(const side of [-1,1]) {
    ribbon(c,line,side*5.09-.07,side*5.09+.07,cream);
    ribbon(c,line,side*4.86-.03,side*4.86+.03,'#ffffff99');
  }
  rect(c,0,horizon-8,960,66,wash(c,horizon-8,66,'#ffffff00',p[1]+'85','#ffffff00'));
}

function spray(c,car,t) {
  const grass=Math.abs(car.offset)>HALF, sparks=car.drift||car.bump;
  if(!grass&&!car.slow&&!sparks) return;
  const color=car.slow?'#ad6545':grass?'#ffefb4':car.drift>=20?'#50ffff':gold;
  for(let i=0;i<10;i++) {
    const f=(t*4+i*.23)%1;
    const x=(i%2?1:-1)*(75+f*(55+i%3*22));
    const y=f*45-Math.sin(f*Math.PI)*(18+(i%4)*12);
    if(sparks) glint(c,x,y,11*(1-f),color);
    else ellipse(c,x,y,14*(1-f),10*(1-f),color);
  }
}

function vehicle(c,car,t) {
  const {body,driver,tire}=kart(car.id);
  const turn=car.steering;
  const bob=Math.sin(car.distance*1.16)*Math.min(car.speed/16,3);
  ellipse(c,0,-2,103,18,'#16103b55');
  ellipse(c,0,-7,84,14,'#16103b86');
  c.save();
  c.transform(1,0,-turn*(car.drift?.33:.18),1,0,0);
  c.drawImage(body,-99,-84+bob*.5);
  for(const side of [-1,1]) {
    const x=side*74;
    c.drawImage(tire,x-23,-64);
    for (let i=0;i<3;i++) {
      const y=(car.distance*26+15*i)%45;
      rect(c,x-15,-50+y,30,3,'#b4a7ca42');
    }
    if(car.boost) {
      c.save();
      c.translate(side*29,-17);
      c.scale(side,1+Math.sin(t*35)*.19);
      path(c,'M-14 0Q-3 -17 12 0L18 39L9 29L8 68L-10 43L-5 52Z','#fe4d5c');
      path(c,'M-12 -2Q1 -14 10 0L8 39L-7 22Z',gold);
      ellipse(c,0,2,7,11,cream);
      c.restore();
    }
  }
  c.translate(0,bob);
  box(c,-36,-74,72,14,7,DRIVERS[car.id].color,ink);
  c.save();
  c.translate(28,-67);
  c.rotate(Math.sin(t*21)*.11);
  path(c,'M0 -6Q24 -17 55 -4L43 2L53 9Q23 2 0 8Z',gold,ink,3);
  c.restore();
  c.translate(turn*6,-102+bob);
  c.rotate(turn*.13+(car.slow?.12*Math.sin(t*18):0));
  c.drawImage(driver,-62,-70);
  c.restore();
  if (car.guard) {
    const r=113+Math.sin(t*5)*3;
    ellipse(c,0,-67,r,r*.92,'#79f6ff27','#92fbff',5);
    path(c,'M-94 -103Q-85 -132 -49 -149',null,cream,8);
    glint(c,87,-124,14);
  }
  spray(c,car,t);
}

function rush(c,t) {
  c.beginPath();
  for(let i=0;i<28;i++) {
    const angle=(i+.25)*tau/28;
    const f=(i*.348+t*2.5)%1;
    const dx=Math.cos(angle)*690,dy=Math.sin(angle)*370;
    const start=.49+f*.64;
    c.moveTo(480+dx*start,225+dy*start);
    c.lineTo(480+dx*(start+.22),225+dy*(start+.22));
    c.lineTo(480+dx*(start+.22)+dy*.012,225+dy*(start+.22)-dx*.006);
  }
  finish(c,'#fffdd27e');
}

// Place track furniture in world space. Collectibles, road paint, opponents
// on either lap and the next start line share the same camera and depth sort.
function objects(c,s,scene,track,camera) {
  const player=s.cars[0],length=track.road.length;
  const t=s.tick/60;
  const all=[];
  function add(d,x,kind,value) {
    if(d< -3 || d>reach || (d<0 && kind!=='car' && kind!=='arch')) return;
    const row=camera.at(d);
    row.x+=x*row.scale;
    all.push({...row,kind,value});
  }
  function gap(d) {
    // Include the end of the previous lap until it passes out of view.
    return ((d-player.distance+3)%length+length)%length-3;
  }
  const finish=gap(0);
  add(finish,0,'arch');
  if (finish<=reach) {
    const a=camera.at(Math.max(-3,finish-.55)),b=camera.at(Math.min(reach,finish+.55));
    const m=camera.at(finish);
    for(let i=0;i<20;i++) {
      stripe(c,a,m,-HALF+i*.55,.55,i%2?cream:ink);
      stripe(c,m,b,-HALF+i*.55,.55,i%2?ink:cream);
    }
  }
  const first=Math.floor(player.distance/9);
  for(let i=first;i<first+20;i++) {
    const d=9*i-player.distance;
    const turn=track.road.sample(9*i+10);
    const sign=Math.sign(turn);
    for(const side of [-1,1]) {
      const n=(i+side+6)%6;
      if (d>0 && side===-sign && Math.abs(turn)>.012 && i%2===0)
        add(d,side*8.6,'arrow',sign);
      else if (n===2) add(d,side*9.1,'flag',side);
      else if (n%2===0) add(d,side*(11+n*.4),'tree',side);
      else add(d,side*8.8,'shrub',side);
      if (n%3===0) add(d,side*18,'tree',side);
    }
  }
  for(const f of track.features) add(gap(f.at),f.x,'feature',f);
  for(const car of s.cars) {
    if (!car.finished||car===player) add(gap(car.distance),car.offset,'car',car);
  }
  // Draw the hero last, even when crossing a gate wide on the shoulder.
  all.sort((a,b)=>a.value===player?1:b.value===player?-1:b.d-a.d);
  for(const row of all) {
    const {x,y,kind,scale,d,value}=row;
    if (kind!=='arch' && (x< -scale*2||x>960+scale*2)) continue;
    c.save();
    c.translate(x,y);
    if (d>110) c.globalAlpha=clamp((reach-d)/55,0,1);
    if(kind==='car') {
      if (d<0) c.globalAlpha*=1+d/3;
      c.scale(scale/122,scale/122);
      vehicle(c,value,t);
    } else if(kind==='feature') {
      const size=scale*value.width;
      c.drawImage(scene.tiles[value.kind],-size/2,-size*.13,size,size*.26);
      if(value.kind==='gift') {
        const r=scale*.67;
        const y=-scale*(.28+Math.sin(t*5)*.08);
        c.drawImage(scene.gift,-r,y-r*2.3,r*2,r*2.3);
        glint(c,r*.87,y-r*1.87,r*.24);
      }
    } else {
      const img=scene[kind];
      const size=scale/(kind==='arch'?100:kind==='shrub'?46:kind==='arrow'?45:30);
      c.scale((value??1)*size,size);
      c.drawImage(img,-img.width/2,kind==='tree'?-158:-img.height);
    }
    c.restore();
  }
}

export function draw(c,s) {
  const player=s.cars[0],track=TRACKS[s.stage],scene=art(s.stage);
  const camera=project(track.road,player,s.stage);
  c.save();
  c.lineCap=c.lineJoin='round';
  route(c,camera,scene);
  objects(c,s,scene,track,camera);
  if (player.boost) rush(c,s.tick/60);
  c.restore();
}
