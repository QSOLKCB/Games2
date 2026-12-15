// SPDX-License-Identifier: Apache-2.0
// The Tide Press. All plates, cuts and textures are drawn locally.
export const ink='#12364b', blue='#155c72', teal='#078a87', opal='#a9ded2';
export const paper='#fff7df', orange='#ec612d', gold='#ffc440', plum='#642f5f';
const peach='#ffac65', pale='#fffdf0', rose='#ed8190', grape='#974775';

// This vocabulary is fixed. Only literal cuts from this file are cached.
const plates=new Map();
function cut(c,d,fill,edge,width=2.7) {
  let p=plates.get(d);
  if(!p) {
    p=new Path2D(d);
    plates.set(d,p);
  }
  if(fill) { c.fillStyle=fill;c.fill(p); }
  if(edge) { c.strokeStyle=edge;c.lineWidth=width;c.stroke(p); }
}
function dot(c,x,y,r,fill,edge,w=2) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=fill;
  c.fill();
  if(edge) { c.strokeStyle=edge;c.lineWidth=w;c.stroke(); }
}
function rule(c,x,y,u,v,color,w=1) {
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(u,v);
  c.strokeStyle=color;
  c.lineWidth=w;
  c.stroke();
}
function seeded(n) {
  return () => {
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    return n/4294967296;
  };
}

function registration(c,x,y) {
  c.save();
  c.translate(x,y);
  dot(c,0,0,8,ink,paper,1.5);
  cut(c,'M0 -13 V13 M-13 0 H13',null,gold,1.5);
  dot(c,0,0,3,orange);
  c.restore();
}
function border(c,length) {
  for(let x=30;x<length-30;x+=100) {
    c.save();
    c.translate(x,0);
    cut(c,'M3 16 Q13 4 23 16 Q34 6 42 14 M58 13 Q68 5 78 16 Q87 6 97 16 M9 20 Q13 15 18 20 M83 20 Q88 15 92 20',null,'#5babaf',1.9);
    cut(c,'M50 4 L54 13 L50 21 L46 13Z',gold);
    dot(c,39,16,1.6,paper);
    dot(c,61,16,1.6,paper);
    c.restore();
  }
  rule(c,28,25,length-28,25,paper,1.8);
  rule(c,30,28,length-30,28,orange,2);
}

export function frame(c) {
  c.fillStyle=ink;
  c.fillRect(0,0,960,760);
  for(const [x,y,angle,length] of [[0,0,0,960],[960,0,1,760],[960,760,2,960],[0,760,3,760]]) {
    c.save();
    c.translate(x,y);
    c.rotate(angle*Math.PI/2);
    registration(c,16,16);
    border(c,length);
    c.restore();
  }
}

// Stipple and individual paper fibres, independent of the scenario seed.
export function grain(c) {
  const rnd=seeded(803);
  for(let layer=0;layer<3;layer++) {
    c.fillStyle=['#16476122','#faf7d952','#a06b4221'][layer];
    for(let i=0;i<6900;i++) {
      const w=rnd();
      c.fillRect(rnd()*960,rnd()*760,w<.024?4.6:w*1.7+.65,rnd()+.65);
    }
  }
}

function dryPaper(c,rnd) {
  c.fillStyle=[paper,'#f8efd5','#fcf4d9','#fcf1ce'][Math.floor(rnd()*4)];
  c.fillRect(-50,-50,100,100);
  if(rnd()<.35) {
    c.save();
    c.translate(rnd()*49-28,rnd()*52-29);
    c.rotate(rnd()-.5);
    cut(c,'M-18 0 Q-12 -6 -6 0 T6 0 T18 0 M-12 6 Q-6 0 0 6 T12 6',null,'#bba77147',2);
    c.restore();
  }
  for(let j=0;j<3;j++) {
    const x=rnd()*90-45,y=rnd()*90-45;
    rule(c,x,y,x+rnd()*4,y-1,'#a7855237',1.6);
  }
}
function shallows(c,rnd) {
  c.fillStyle='#8dd5cf';
  c.fillRect(-50,-50,100,100);
  const phase=14*rnd();
  for(let j=0;j<6;j++) {
    c.save();
    c.translate(-50-(j%2)*13-phase, -36+j*16);
    for(let k=0;k<4;k++) {
      cut(c,'M0 3 Q9 -8 18 2 Q26 8 34 -1 Q28 13 16 6 Q9 1 0 3','#36a4ad');
      cut(c,'M1 0 Q12 -11 21 0 Q26 4 33 -3',null,rnd()<.5?'#e2f4df':'#b6ede0',2.6);
      c.translate(34,0);
    }
    c.restore();
  }
  const x=rnd()*60-30,y=rnd()*60-30;
  dot(c,x,y,4,'#aceade',paper,1.7);
  dot(c,x+7,y-9,2.5,paper);
  dot(c,x+13,y-3,1.6,paper);
}
function gear(c,x,y,r) {
  c.save();
  c.translate(x,y);
  c.scale(r/19,r/19);
  for(let i=0;i<8;i++) {
    c.rotate(Math.PI/4);
    cut(c,'M-4 -13 L-3 -21 H4 L5 -13Z','#47859a',ink,2);
  }
  dot(c,0,0,16,'#568fa0',ink,2.1);
  dot(c,0,0,10,ink);
  dot(c,0,0,5,gold);
  rule(c,-2,2,2,-2,blue,2);
  c.restore();
}
function press(c,variant) {
  c.fillStyle='#214a62';
  c.fillRect(-50,-50,100,100);
  cut(c,'M-48 -39 L-37 -48 H34 L47 -37 V40 L36 47 H-38 L-48 36Z','#336b7d',ink,3);
  cut(c,'M-44 -33 L-34 -42 H40 M-43 -28 V31',null,'#72a7a6',2);
  cut(c,'M-46 27 L-31 39 H31 L46 26 V40 L36 47 H-38 L-47 36Z',ink);
  cut(c,'M-33 -9 H34 V32 H-33Z',ink);
  cut(c,'M-28 17 H26 L35 32 H-39Z','#78a6a5');
  cut(c,'M-25 20 H23 L27 25 H-28Z',ink);
  for(let j=-27;j<=27;j+=9) rule(c,j,28,j-4,32,'#255f74',2);
  if(variant===0) {
    cut(c,'M-13 -38 H12 V-28 H7 V-10 H-8 V-28 H-13Z','#99b3a5',ink);
    cut(c,'M-6 -27 H-1 V-11 H-6Z',paper);
    cut(c,'M-34 -12 H32 L38 8 H-40Z','#508fa2',ink);
    cut(c,'M-32 -10 H32 L33 -5 H-32Z','#aad2bd');
    cut(c,'M-36 5 H37 V12 H-36Z',ink);
    cut(c,'M-22 -30 H19',null,ink,4);
    dot(c,20,-30,6,orange,ink,2);
    gear(c,-33,-14,13);
  } else if(variant===1) {
    cut(c,'M-37 -12 V9 L-32 21 H31 L37 8 V-15Z',blue,ink);
    cut(c,'M-35 -20 Q-29 -30 -20 -23 H25 Q36 -18 30 -7 H-24Z','#a4c6b7',ink);
    cut(c,'M-27 -20 H27 M-33 8 H23',null,'#e6ddaf',3);
    cut(c,'M-33 -3 H24 Q37 1 31 14 H-28Z','#387689',ink);
    cut(c,'M-29 1 H17 M-26 4 H21',null,'#84b3ae',2.3);
    gear(c,19,-13,22);
    gear(c,-28,8,13);
  } else {
    cut(c,'M7 -15 H30 V17 H17Z',opal,ink);
    cut(c,'M-18 -32 H24 V-16 H-20Z','#6c9fa3',ink);
    cut(c,'M-12 -26 H18 M14 -8 H32 V1 H14 M17 8 H32 V14 H17',null,ink,4);
    dot(c,-10,-5,28,'#204154',ink,3);
    dot(c,-10,-5,23,ink,'#8faeaa',6);
    c.save();
    c.translate(-10,-5);
    for(let i=0;i<5;i++) {
      rule(c,0,0,0,-21,'#6494a0',5.5);
      c.rotate(Math.PI*2/5);
    }
    c.restore();
    dot(c,-10,-5,8,'#9fbcb3',ink,2.5);
    dot(c,-10,-5,3.5,gold);
    gear(c,23,17,12);
  }
  for(const a of [-39,39]) {
    dot(c,a,-37,3,'#9bc1b7',ink);
    dot(c,a,36,3,'#9bc1b7',ink);
  }
}

export function tile(c,type,i) {
  const rnd=seeded(19043+i*2389);
  c.save();
  c.beginPath();
  c.rect(-50,-50,100,100);
  c.clip();
  if(type==='#') press(c,i%3);
  else if(type==='~') shallows(c,rnd);
  else dryPaper(c,rnd);
  c.restore();
  c.strokeStyle=type==='#'?ink:'#30546858';
  c.lineWidth=1.5;
  c.strokeRect(-50,-50,100,100);
  cut(c,'M-49 -43 V-49 H-43 M43 -49 H49 V-43 M49 43 V49 H43 M-43 49 H-49 V43',null,'#164b5c72',1.9);
}

export function splash(c,n,i,right,below) {
  const dye=n===1?teal:plum;
  c.save();
  if(right) cut(c,'M21 -12 Q42 -18 58 -9 L84 -19 L81 12 Q58 9 46 13 L21 18Z',dye);
  if(below) cut(c,'M-19 18 Q-8 46 -14 57 L-12 83 L12 86 L11 44 L20 19Z',dye);
  c.rotate((i*7%12)*Math.PI/6);
  cut(c,'M-24 -22 Q-17 -37 -8 -32 L-3 -28 Q11 -40 19 -27 L20 -22 Q38 -22 31 -8 Q39 2 33 9 L27 13 Q32 34 18 28 Q8 23 7 33 Q-6 46 -10 29 Q-13 22 -21 29 Q-35 34 -29 17 Q-24 10 -35 8 Q-43 0 -33 -6 Q-25 -9 -33 -18 Q-34 -26 -24 -22Z',dye);
  dot(c,23,-33,4.2,dye);
  dot(c,-17,38,3.5,dye);
  dot(c,-39,15,2.7,dye);
  dot(c,28,32,2,dye);
  cut(c,'M-20 -12 Q-20 -18 -13 -20 M-23 -5 L-23 -3',null,'#fff7df98',3);
  c.restore();
  if(n===1) cut(c,'M-10 -4 Q-5 -10 0 -4 T10 -4 M-10 4 Q-5 -2 0 4 T10 4',null,'#9ce8c5',3);
  else cut(c,'M-6 -6 L6 6 M6 -6 L-6 6',null,'#f3b2bd',4);
}

function seal(c,n) {
  const dye=n===1?teal:n===2?plum:paper;
  dot(c,0,4,44,'#c08439',ink,3);
  dot(c,0,0,43,n?dye:gold,ink,3);
  c.save();
  for(let j=0;j<16;j++) {
    cut(c,'M-1 32 L-6 40 L3 39Z',j%2?(n?gold:'#df8736'):paper);
    c.rotate(Math.PI/8);
  }
  c.restore();
  dot(c,0,-1,32,ink);
  dot(c,0,-1,28,dye);
  cut(c,'M-1 -26 L5 -8 L23 -1 L5 6 L-1 24 L-8 6 L-25 -1 L-8 -8Z',n?paper:gold,ink,2.5);
  dot(c,0,-1,5,ink);
}
function switchPlate(c,on) {
  cut(c,'M-42 -20 L-28 -34 H27 L42 -20 V26 L28 40 H-28 L-42 26Z',ink);
  cut(c,'M-41 -21 L-28 -36 H27 L41 -21 V18 L28 34 H-28 L-41 18Z',on?teal:'#db843d',ink);
  for(const x of [-35,35]) dot(c,x,0,2.8,paper);
  dot(c,0,on?2:-2,30,ink);
  dot(c,0,on?0:-8,29,on?opal:gold,ink);
  cut(c,'M-21 -22 Q-8 -39 11 -32',null,on?opal:paper,4);
  if(on) cut(c,'M-16 -1 L-5 10 L16 -12',null,ink,7);
  else {
    dot(c,-9,-16,10,ink);
    dot(c,-9,-16,4.5,gold);
    cut(c,'M-5 -12 L14 7 M5 -2 L11 -8 M12 4 L18 -2',null,ink,6);
  }
}
function gate(c,on) {
  if(!on) {
    cut(c,'M-36 -33 H36 V33 H-36Z','#34576b',ink);
    for(let i=-26;i<=26;i+=13) {
      rule(c,i,-30,i,30,'#9ab0a4',6);
      rule(c,i+3,-30,i+3,30,ink,2);
    }
    cut(c,'M-43 -15 H43 V15 H-43Z',orange,ink,3);
    for(let i=-34;i<=40;i+=16) rule(c,i,-12,i-8,12,paper,6);
    cut(c,'M-10 -7 V-13 A10 10 0 0 1 10 -13 V-7',null,ink,5);
    cut(c,'M-16 -9 H16 V16 H-16Z',gold,ink);
    dot(c,0,0,4,ink);
    rule(c,0,1,0,9,ink,4);
  } else {
    cut(c,'M-28 -31 H28 M-28 31 H28',null,'#537a72',2.5);
    cut(c,'M-22 -26 L-16 -32 M17 33 L23 27 M-5 -26 L1 -32 M0 33 L6 27',null,'#537a72',2);
  }
  for(const x of [-38,38]) {
    c.save();
    c.translate(x,0);
    cut(c,'M-8 -38 H8 V38 H-8Z',on?teal:ink,ink);
    cut(c,'M-7 -36 H7 V-21 H-7Z M-7 24 H7 V37 H-7Z',on?opal:gold);
    dot(c,0,-29,3,ink);
    dot(c,0,30,3,ink);
    c.restore();
  }
}
function post(c) {
  cut(c,'M-39 35 L-36 -20 Q-34 -39 -9 -40 H11 Q36 -40 38 -20 V36Z',orange,ink,3.8);
  cut(c,'M-37 29 H36 V40 H-37Z',ink);
  for(let x=-28;x<35;x+=16) rule(c,x,37,x-6,32,paper,4);
  cut(c,'M-35 26 L-33 -11 H29 V26Z','#c44a34');
  cut(c,'M-34 -23 Q-28 -36 -7 -36 H8',null,peach,4);
  cut(c,'M-28 -21 H27 V-7 H-28Z',ink);
  cut(c,'M-24 -12 H17 L26 21 H-16Z',paper,ink,2);
  cut(c,'M-24 -12 L2 3 L17 -12 M-16 21 L-2 2 M26 21 L5 0',null,blue,2.4);
  cut(c,'M8 4 H23 V-5 L39 9 L23 24 V16 H8Z',gold,ink);
}
export function fixture(c,type,n,open) {
  if(type==='o') seal(c,n);
  else if(type==='+') switchPlate(c,open);
  else if(type==='=') gate(c,open);
  else if(type==='>') post(c);
}

// Each animal is one paper silhouette with a second, slightly offset
// colour plate. Detail lines are overprinted last, including whiskers.
function sticker(c,d,fill) {
  c.save();
  c.translate(2,4);
  cut(c,d,'#17394b67','#17394b67',10);
  c.restore();
  cut(c,d,fill,pale,10);
  cut(c,d,null,ink,3.5);
}
function eyes(c,x,y,d,blink) {
  for(const side of [-1,1]) {
    const a=x+d*side;
    if(blink) rule(c,a-3,y,a+3,y,ink,3.3);
    else {
      dot(c,a,y,4.1,ink);
      dot(c,a+1,y-1.5,1.25,pale);
    }
  }
}
function hare(c,blink) {
  sticker(c,'M-14 -11 Q-38 -37 -27 -40 Q-17 -46 -3 -19 Q-5 -44 5 -44 Q16 -43 10 -18 Q27 -14 26 -3 Q32 7 19 11 L17 18 Q32 20 23 28 H-13 Q-23 30 -23 21 Q-36 20 -31 11 L-19 6 Q-22 -4 -14 -11Z',paper);
  cut(c,'M-15 -12 Q-28 -21 -31 -34 Q-20 -19 -3 -21 L5 -41 Q3 -26 11 -18 C-4 -18 -20 4 -10 10 L-18 7 Q-21 -1 -15 -12Z','#97c9bf');
  cut(c,'M-11 -15 Q-32 -35 -26 -36 Q-21 -38 -7 -17Z M2 -19 Q-1 -41 5 -40 Q10 -39 6 -19Z',orange);
  cut(c,'M-28 11 Q-33 20 -20 17 L-17 11Z',opal);
  cut(c,'M-15 5 Q-12 15 14 8 L21 22 L-15 24 L-23 18Z',teal,ink,2.3);
  cut(c,'M-11 13 L-13 23 L-19 17Z M6 13 L10 21 L14 20 L12 12Z',opal);
  cut(c,'M-5 6 Q-27 3 -38 12 L-29 14 L-31 19 L-11 13Z',orange,ink,2.5);
  cut(c,'M-15 2 Q-6 10 18 7 L18 13 Q-5 20 -16 10Z',orange,ink,2.2);
  cut(c,'M-11 16 Q-4 21 0 15 Q0 10 -8 10Z',paper,ink,1.7);
  eyes(c,8,-4,10,blink);
  dot(c,-10,1,3.5,peach);
  cut(c,'M6 -1 L12 -1 L9 2Z',ink,ink,1.1);
  cut(c,'M9 1 Q6 6 3 3 M9 1 Q11 5 14 3 M-16 2 L-24 3 M-14 -1 L-22 -3',null,ink,1.4);
  cut(c,'M-20 26 Q-19 20 -11 21 L-5 27 M11 27 L16 21 Q25 20 25 26',paper,ink,2);
  cut(c,'M-19 27 H-5 M10 27 H24',null,ink,2.5);
}
function squid(c,blink) {
  sticker(c,'M-23 -4 Q-33 -8 -26 -18 L-20 -23 Q-22 -37 -6 -38 Q6 -41 14 -32 L12 -26 Q31 -19 26 -3 Q26 6 17 11 Q25 15 28 7 C40 3 35 24 16 23 Q9 35 0 23 Q-19 36 -21 22 Q-37 24 -36 13 Q-34 7 -29 12 L-21 14 Q-25 7 -23 -4Z',teal);
  cut(c,'M-23 -4 Q-30 -14 -18 -23 Q-6 -18 10 -24 Q1 -7 -23 -4Z',opal);
  cut(c,'M-18 -21 Q-13 -16 -9 -18 L-17 -11 L-11 -12 L-20 1 Q-29 -6 -18 -21Z','#40b4af');
  cut(c,'M-19 5 Q-22 -9 -3 -7 L12 -10 Q28 -10 22 4 Q14 15 1 11 Q-13 16 -19 5Z',paper,ink,2.3);
  eyes(c,4,-1,10,blink);
  dot(c,-13,4,3,peach);
  dot(c,19,3,2.4,peach);
  cut(c,'M0 5 Q3 1 7 5 L4 9Z',orange,ink,1.6);
  cut(c,'M-16 -20 Q-27 -32 -12 -37 Q7 -42 13 -31 L10 -25Z',paper,ink,2.2);
  cut(c,'M-15 -21 L-18 -26 L12 -32 L13 -26Z',orange,ink,2);
  cut(c,'M-2 -27 L4 -29 M-5 -31 L-7 -35',null,gold,2.6);
  cut(c,'M-21 22 Q-15 22 -14 14 M-10 16 C-11 26 0 26 2 14 M15 13 Q22 21 29 13',null,ink,2);
  cut(c,'M-18 22 Q-14 17 -9 21 Q-12 25 -15 25 M8 20 Q12 25 16 21 Q13 27 9 26Z',opal);
  dot(c,-27,18,1.7,paper);
  dot(c,-32,16,1.5,paper);
  dot(c,26,18,2,paper);
  dot(c,31,14,1.8,paper);
  cut(c,'M-20 8 L-28 -1 L-32 3 L-28 11Z',orange,ink,1.6);
  cut(c,'M-28 1 L-36 -9 L-26 -6 L-25 -1Z',gold,ink,1.8);
}
function bear(c,blink) {
  sticker(c,'M-23 -13 C-43 -22 -25 -45 -12 -31 Q-3 -36 11 -31 C24 -45 40 -22 26 -15 Q34 0 23 10 Q39 22 22 24 Q20 32 6 28 L-9 28 Q-26 31 -24 21 Q-39 14 -25 7 Q-31 0 -23 -13Z',orange);
  dot(c,-21,-25,5.5,'#8b3d36');
  dot(c,21,-25,5.5,'#8b3d36');
  cut(c,'M-25 -8 Q-22 -29 0 -30 Q17 -33 23 -20 L20 -12 Q-8 -25 -25 -8Z',peach);
  cut(c,'M-25 -13 Q-10 -26 18 -21 L30 -18 Q20 -12 8 -14 L-13 -12Z',teal,ink);
  cut(c,'M-14 -18 Q-6 -30 8 -24 L13 -20Z',gold,ink,1.7);
  cut(c,'M-24 7 L-15 3 L-8 11 L14 8 L15 3 L22 8 L21 27 L-20 26Z',blue,ink);
  cut(c,'M-19 10 L-12 6 L-4 17 L10 17 L12 9 L18 8 L13 26 L-12 26Z',teal);
  cut(c,'M-10 21 L9 14 L10 21 L-6 26Z',opal);
  cut(c,'M-25 11 Q-36 12 -29 20 Q-21 25 -13 16 Q-16 9 -25 11Z M23 11 Q34 15 29 21 Q20 25 13 18 Q15 10 23 11Z',peach,ink,2.5);
  cut(c,'M-8 1 Q-2 -8 9 -5 Q22 -4 19 6 Q13 13 -1 11 Q-12 10 -8 1Z',paper);
  eyes(c,4,-6,13,blink);
  cut(c,'M-2 -1 Q4 -5 11 -2 Q12 2 5 5 Q-2 4 -2 -1Z',ink);
  cut(c,'M5 4 Q5 9 11 6 M5 4 Q3 9 -1 6',null,ink,2);
  cut(c,'M-19 0 L-20 3 M-15 0 L-16 3 M-11 0 L-12 3',null,'#9e403a',1.7);
  dot(c,-12,13,2,gold);
  dot(c,15,13,2,gold);
}

export function printer(c,person,t) {
  const blink=t>0&&(t+person.role.charCodeAt(0)*41)%3330<123;
  if(person.role==='H') hare(c,blink);
  else if(person.role==='S') squid(c,blink);
  else bear(c,blink);
}

function star(c,x,y,r) {
  c.save();
  c.translate(x,y);
  c.scale(r/10,r/10);
  cut(c,'M0 -12 L4 -3 L13 -3 L6 3 L8 12 L0 7 L-8 12 L-6 3 L-13 -3 L-4 -3Z',gold,ink,2.5);
  c.restore();
}
export function moth(c,stunned,t) {
  for(const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    c.rotate(stunned ? .22 : Math.sin(t*.005)*.09);
    sticker(c,'M4 -5 Q37 -42 40 -22 Q43 -7 30 10 Q36 23 24 29 Q15 31 5 19Z',plum);
    cut(c,'M8 -3 Q32 -29 38 -23 Q23 -15 30 -10 Q37 -7 38 -14 Q35 0 22 6 L11 4Z',grape);
    cut(c,'M13 9 Q24 15 30 8 Q23 23 13 18Z',rose);
    cut(c,'M14 -6 Q30 -17 31 -24 Q36 -11 22 -2Z',rose);
    dot(c,27,-6,7,peach);
    dot(c,26,-5,4.2,ink);
    dot(c,28,-7,1.9,pale);
    dot(c,22,23,2,paper);
    cut(c,'M0 1 Q2 -32 16 -33 M0 -4 Q6 -29 14 -27',null,ink,2.5);
    dot(c,16,-33,3.6,rose,ink,2);
    c.restore();
  }
  cut(c,'M-11 2 L10 2 Q17 23 0 33 Q-15 22 -11 2Z',plum,ink,3);
  cut(c,'M-10 15 Q0 21 10 15 L7 21 Q0 25 -7 21Z',peach);
  cut(c,'M-16 -2 Q-18 -15 -9 -17 L-6 -22 L0 -18 L6 -22 L9 -17 Q19 -14 16 -2 L19 6 L10 7 L11 12 L1 9 L-6 13 L-9 9 L-18 9Z','#462043',ink,2.2);
  if(stunned) {
    cut(c,'M-11 -8 L-4 -2 M-4 -8 L-11 -2 M4 -8 L11 -2 M11 -8 L4 -2',null,paper,2.5);
    star(c,-21,-24,7);
    star(c,3,-32,8);
    star(c,24,-25,6);
  } else {
    cut(c,'M-13 -12 L-2 -6 Q-6 3 -13 -5Z M13 -12 L2 -6 Q6 3 13 -5Z',gold);
    cut(c,'M-7 -7 L-7 -5 M7 -7 L7 -5',null,ink,2.5);
  }
  cut(c,'M-3 4 Q0 0 3 4',null,rose,2);
}
export function parcel(c) {
  sticker(c,'M-30 -18 L-6 -30 L27 -22 L33 18 L6 32 L-27 23Z',gold);
  cut(c,'M-28 -16 L3 -7 L7 30 L-25 21Z','#ee8e38');
  cut(c,'M-29 -17 L4 -8 L28 -21 M4 -8 L8 30',null,ink,2.3);
  cut(c,'M-15 -25 L17 -16 L21 24 M10 -25 L-14 -12 L-10 26',null,pale,6);
  cut(c,'M0 -17 C-17 -46 -27 -19 0 -17 C25 -40 20 -9 0 -17Z',null,orange,5);
  cut(c,'M-5 0 L2 2 L2 12 L-4 11Z',pale);
  dot(c,-1,5,2.4,orange);
}
