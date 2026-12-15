// SPDX-License-Identifier: Apache-2.0
// Apex Vista. Road coordinates are in metres. Up is +Y. All presentation
// caches are local to this module, separate from the clock and replay.
import {HALF, TRACKS, VEHICLES} from './tracks.js';

const tau=Math.PI*2;
const ink='#111724', chrome='#e6edf4', amber='#ffcd57';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const loop=(d,length)=>((d%length)+length)%length;

function path(c,d,fill,line,width=1) {
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p);}
}
function rect(c,x,y,w,h,fill){
  c.fillStyle=fill;
  c.fillRect(x,y,w,h);
}
function oval(c,x,y,w,h,fill){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
  c.fillStyle=fill;c.fill();
}
function gradient(c,y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function bitmap(w,h,paint) {
  const img=document.createElement('canvas');
  img.width=w;img.height=h;
  const c=img.getContext('2d');
  c.lineJoin='round';
  paint(c);
  return img;
}
function reflect(c,paint) {
  c.save();paint();c.scale(-1,1);paint();c.restore();
}

const shade=['#962740','#086185','#bf5926','#566690'];
const glint=['#ffb775','#b1ffed','#fff5b2','#fff9ef'];
const glass=['#192038','#204c67','#82b2cd','#ffe8cd'];

function alloy(c,id,x,y,r) {
  c.save();
  c.translate(x,y);
  c.scale(r/32*.84,r/32);
  oval(c,4,0,34,33,'#080d1e');
  oval(c,0,0,33,33,gradient(c,-32,62,'#474652',ink,'#070f18'));
  oval(c,0,0,26,26,gradient(c,-25,52,'#f0eeed','#566480','#bcd1dd'));
  oval(c,0,0,24,24,ink);
  oval(c,0,0,17,17,'#36404d');
  rect(c,9,-8,9,16,'#ff502b');
  const n=[5,12,8,6][id];
  for(let i=0;i<n;i++){
    c.rotate(tau/n);
    path(c,['M0 0L-3 -24L4 -24L6 -12Z','M0 0L-2 -24L1 -24Z',
      'M-3 -1L-1 -22L6 -23L2 -18L1 0Z','M-1 2L-10 -21L4 -24L-2 -14Z'][id],i%3?'#98a5b5':chrome);
  }
  oval(c,0,0,7,7,'#b7c6ce');
  oval(c,0,0,4,4,ink);
  c.restore();
}

// The garage illustrations use one perspective datum for wheelbase and
// trim. The roof, glazing, side intakes, lamp plan and wheels vary by body.
const silhouettes=[
  ['M46 101L79 78L139 66Q206 27 265 57L331 87L402 102L443 122L454 157L333 168L53 145Z',
   'M137 76Q180 44 239 57L279 92L167 83Z','M248 56L280 64L329 88L288 91Z'],
  ['M44 109L56 55L77 49L208 39L263 48L336 94L415 109L444 128L451 157L331 172L45 146Z',
   'M72 60L202 48L229 53L266 97L74 85Z','M240 51L263 57L324 93L276 97Z'],
  ['M40 94L85 80L140 51Q167 38 226 51L292 90L407 103L437 118L452 157L334 167L42 147Z',
   'M100 81L148 55L200 56L245 92Z','M210 55L225 58L285 91L253 92Z'],
  ['M39 105L61 82L137 71L188 50L260 54L343 95L427 119L452 146L453 161L330 168L42 146Z',
   'M133 83L195 56L245 59L287 98Z','M254 58L268 63L340 96L294 98Z']
];

export function showroom(c,id) {
  const color=VEHICLES[id].color;
  const [shape,side,screen]=silhouettes[id];
  c.save();
  c.clearRect(0,0,480,200);
  c.lineJoin='round';
  oval(c,247,160,218,19,'#0c172b33');
  oval(c,251,155,205,15,'#081225aa');
  path(c,'M60 109L420 120L431 162L329 171L55 144Z',ink);
  alloy(c,id,399,144,31);
  path(c,shape,gradient(c,48,116,glint[id],color,color,shade[id]),ink,2);
  path(c,'M43 107L296 109L390 111L330 146L340 166L51 145Z',shade[id]);
  path(c,'M42 127L206 117L132 143L53 139ZM177 140L257 119L308 151Z',color);
  path(c,'M54 96L237 101L314 98L309 102L277 106L51 99Z',glint[id]);
  path(c,'M40 137L333 158L457 148L454 161L340 171L44 149Z',ink);
  path(c,'M46 142L322 162L297 163Z',glint[id]);
  const mirror=gradient(c,53,45,'#547f98','#192d47',ink);
  path(c,side,mirror,ink,3);
  path(c,screen,gradient(c,53,40,...glass),ink,3);
  path(c,['M162 78L209 57L224 57L204 82Z','M85 61L141 55L111 86L82 83Z',
    'M136 78L159 58L177 58L161 81Z','M166 81L203 58L223 59L195 86Z'][id],'#fff7e033');
  if(id===1||id===2)path(c,'M155 53L162 51L168 87L157 86Z',ink);
  path(c,'M242 92L244 85L261 85L270 93L262 100L242 97Z',color,ink,2);
  path(c,'M242 90L261 91L268 95L257 99L242 97Z',ink);
  path(c,'M256 105L255 117L238 144L181 140L162 102',null,'#11172488');
  rect(c,179,105,19,3,ink);
  path(c,['M124 106L180 111L144 134Z','M47 90L66 92L63 101H45Z',
    'M261 106L286 108L274 127L265 124Z','M127 107L230 119L165 143Z'][id],ink);
  path(c,'M294 101L350 96L415 111L382 117L344 112Z',glint[id]);
  path(c,'M304 112L398 122L441 121L405 128L338 129Z',shade[id]);
  if(id===2)path(c,'M299 99L331 101L387 116L367 115Z',ink);
  if(id===1||id===3)path(c,id===1?'M45 49L107 43L90 53L40 55Z':'M48 83L38 68L119 70L116 79L61 78L67 87Z',ink);
  path(c,id===2?'M331 118L434 123L445 145L345 146Z':
    'M330 134L364 140L374 134L417 133L423 137L448 131L444 149L341 157Z',ink);
  path(c,'M353 135L369 151L353 151ZM425 139L441 137L427 149Z','#45526a');
  path(c,id===3?'M314 109L380 127L361 128ZM419 127L441 122L430 128Z':
    'M315 112L364 120L373 130L338 125ZM417 131L432 120L445 126L437 130Z',chrome,ink,2);
  path(c,'M335 119L367 125M421 128L436 125',null,'#bafaff',3);
  for(const [x,y,r] of [[102,125,36],[291,142,39]]) {
    oval(c,x+1,y,r*.99,r+4,ink);
    alloy(c,id,x,y,r);
  }
  c.restore();
}

// The chase view layers a different canopy above each sculpted rear end.
// Steering changes their relative parallax as the cars turn into a corner.
const rearShapes=[
  ['M-143 -108L-99 -164Q-81 -175 80 -171L98 -164L143 -108Z','M-115 -118L-83 -158L84 -158L117 -118Z'],
  ['M-132 -99L-116 -185L-98 -193H102L116 -185L132 -99Z','M-114 -124L-103 -176H103L114 -124Z'],
  ['M-138 -112Q-109 -182 -76 -186H72Q104 -187 141 -112Z','M-118 -126L-91 -170Q0 -180 91 -170L118 -126Z'],
  ['M-153 -88L-109 -141L-78 -160H78L109 -141L153 -88Z','M-132 -107L-86 -145H86L132 -107Z']
];
function canopy(c,id){
  c.translate(0,208);
  const [body,window]=rearShapes[id];
  path(c,body,gradient(c,-195,99,glint[id],VEHICLES[id].color,shade[id]),ink,3);
  path(c,window,gradient(c,-181,69,...glass),ink,6);
  path(c,'M-57 -151L-25 -151L20 -129L-6 -129Z','#ffffff35');
  reflect(c,()=>{
    path(c,'M93 -126L161 -134L171 -131L177 -123L171 -116L146 -116L123 -109Z',ink);
    path(c,'M143 -126L162 -132L171 -130L174 -124Z',glint[id]);
  });
  if(id===3||id===0)for(let i=0;i<3;i++)
    rect(c,-81-i*5,-130+i*7,162+i*10,4,ink);
}

function lamps(c,id,on){
  const paint=on?'#fff598':'#ff4056';
  reflect(c,()=>{
    if(id===2){
      for(let i=0;i<2;i++){
        const x=81+37*i;
        oval(c,x,-83,16,16,ink);
        oval(c,x,-83,13,13,paint);
        oval(c,x,-83,7,7,on?'#ff4738':'#94213f');
      }
    }else{
      const d=id===1?'M107 -106H136V-70H110V-78H126V-97H107Z':
        id===3?'M0 -74L140 -92L126 -72L101 -64L107 -74L0 -69Z':
          'M46 -85L145 -98L134 -75L84 -76L105 -82L126 -84L129 -89Z';
      path(c,d,paint,on?'#ff5535':'#ac203a',on?3:1);
    }
  });
  if(on) rect(c,-38,-110,76,5,'#fff1ad');
}

function fascia(c,id){
  c.translate(0,208);
  const color=VEHICLES[id].color,shadow=shade[id];
  reflect(c,()=>{
    path(c,'M100 -82L152 -94L154 -45L149 -7L138 -4H102Z',ink);
    path(c,'M143 -41L143 -12M114 -41V-12',null,'#353247',4);
  });
  path(c,'M-125 -124L-144 -113L-159 -91L-155 -34L-126 -21H126L155 -34L159 -91L144 -113L125 -124Z',
    gradient(c,-128,107,glint[id],color,color,shadow),ink,3);
  path(c,'M-158 -99L-83 -106L0 -100L82 -106L158 -99L148 -65L0 -53L-148 -65Z',ink);
  path(c,'M-156 -65L-77 -58L0 -63L77 -58L156 -65L127 -46H-127Z',shadow);
  path(c,'M-152 -35L-115 -49L-74 -41H74L115 -49L152 -35L141 -16H-141Z',ink);
  for(let i=-3;i<=3;i++) rect(c,i*20-2,-38,5,20,'#545669');
  reflect(c,()=>{
    path(c,'M142 -96L149 -104L102 -109L62 -104Z',glint[id]);
    path(c,'M154 -71L138 -51L89 -51L140 -55Z',color);
    if(id!==3){
      oval(c,111,-33,18,10,chrome);
      oval(c,111,-32,14,8,ink);
    }
  });
  rect(c,-31,-78,62,25,ink);
  rect(c,-27,-75,54,18,chrome);
  c.font='bold 15px sans-serif';
  c.textAlign='center';c.fillStyle=ink;
  c.fillText('AV 0'+(id+1),0,-60);
  if(id===1||id===3){
    rect(c,-105,-140,10,25,ink);rect(c,95,-140,10,25,ink);
    path(c,'M-153 -146L-117 -151H117L153 -146L149 -134H-149Z',ink);
    rect(c,-145,-143,290,4,color);
  }
  lamps(c,id,false);
}
const vehicles=[];
function rear(c,car,slip){
  const id=car.id;
  const sprites=vehicles[id]??={
    upper:bitmap(368,210,q=>{q.translate(184,0);canopy(q,id);}),
    lower:bitmap(368,210,q=>{q.translate(184,0);fascia(q,id);})
  };
  oval(c,8,-8,181,18,'#10122580');
  oval(c,0,-11,150,15,'#050a1bc4');
  c.drawImage(sprites.upper,-184+slip*31,-208);
  c.drawImage(sprites.lower,-184,-208);
  if(car.brake) lamps(c,id,true);
}

// Blue of the upper sky, haze, far and near cliffs, sunlit slope, verge,
// foliage, roadside architecture and the sea or valley floor.
const palettes=[
  ['#2267a5','#ffedbc','#8eaabe','#406e91','#edb97a','#c3925f','#1b635b','#fcf4d8','#1ea8bb'],
  ['#5c93bd','#fff0bd','#909db1','#597885','#adad59','#878846','#375647','#e5cdac','#80a8a7'],
  ['#4184bd','#ffdda5','#d98657','#b75444','#ffd285','#d48a46','#5d6631','#d9995b','#e8945c'],
  ['#332a65','#ff987b','#83507d','#503d72','#b15465','#524866','#223557','#fa9e4c','#744986'],
  ['#5894a6','#ffebbc','#73aca3','#35777c','#b4cc55','#66a957','#195d55','#d4a469','#78bebb'],
  ['#5b81d5','#fff7ea','#93b4dd','#647fac','#f3f6fc','#b8cde4','#195278','#fff3de','#c4e7fb'],
  ['#0a759a','#fff3b4','#4fa8ad','#155e73','#f6c067','#c88358','#1b7458','#fff6ce','#15c0c5'],
  ['#682d63','#ff8551','#ac4659','#5d3450','#b7533b','#74333f','#392743','#ff633e','#e15c35'],
  ['#0d1751','#a863b7','#333569','#272456','#328598','#252d5b','#142140','#16fbfa','#2e6598'],
  ['#934970','#ffd48c','#cd7574','#65416c','#ffb063','#a95441','#3c3453','#ffd386','#9982a5']
];
const width=1920, level=286;

function tower(c,x,y,w,h,color,lit){
  rect(c,x,y-h,w,h,color);
  rect(c,x+w*.69,y-h,w*.31,h,'#10204450');
  rect(c,x+2,y-h-6,w*.51,6,color);
  for(let i=0;i<h/10-1;i++) {
    const yy=y-h+6+10*i;
    if (i%3) rect(c,x+3,yy,.44*w,3,i%2?lit:'#fcd97b88');
    rect(c,x+w*.77,yy,w*.12,3,lit);
  }
}
function skyline(c,stage,p){
  const alpine=stage===5||stage===9;
  const city=stage===3||stage===8;
  for(let row=0;row<2;row++){
    for(let j=-1;j<14;j++){
      const n=(j+12)%12, x=j*160+row*35;
      const h=58+((n*131+stage*77+row*97)%127)+(alpine?40:0);
      const y=level+row*34+19;
      c.save();
      c.translate(x,y);
      c.scale(1,h/185);
      if(stage===2){
        path(c,'M-117 0L-62 -52L-41 -164L-29 -174L-24 -196L45 -191L51 -137L78 -33L116 0Z',p[2+row]);
        path(c,'M-42 -164L-26 -198L45 -191L28 -176L-7 -181L1 -147L-12 -152L-34 -76Z',p[4]);
        path(c,'M18 -143L46 -141L51 -128L17 -132ZM27 -176L75 -35L34 -67Z','#522e4b55');
      }else{
        if(stage===7){
          path(c,'M-163 9L-50 -140L-21 -181L28 -178L64 -114L173 0Z',p[2+row]);
          path(c,'M-93 -55L-16 -179L18 -176L6 -143L23 -107L-13 -117L-20 -95L-19 -132Z',p[7]);
          path(c,'M-23 -184L-78 -227L-131 -238L-182 -289L9 -257L54 -211L10 -184Z','#77345550');
        }else{
          path(c,'M-175 0L-103 -68L-87 -56L-46 -116L-41 -112L0 -183L52 -110L68 -118L92 -71L140 -25L182 0Z',p[2+row]);
          path(c,'M-175 0L-88 -56L-45 -116L-41 -112L0 -183L-7 -119L6 -107L-32 -77L-21 -48L-76 -52Z',p[4]+'9a');
          path(c,'M8 -171L52 -110L11 -122L21 -87L-9 -112Z','#15244444');
          if(alpine) path(c,'M-46 -112L0 -183L48 -120L21 -130L25 -114L10 -122L-11 -139L-8 -116L-27 -130Z',stage===9?'#ffe9c0':'#f3f7ff');
          if(stage===4||stage===1){
            for(let i=0;i<5;i++){
              c.save();c.translate(-i*7,i*11);
              path(c,'M-51 -95L-7 -103L62 -80L12 -85L-21 -91Z',i%2?p[5]:p[4]);
              c.restore();
            }
          }
        }
      }
      c.restore();
    }
  }
  if(city) {
    for(let j=0;j<64;j++){
      const h=45+j*83%(stage===3?91:218);
      tower(c,j*30,level+16,27,h,j%3?p[3]:p[6],p[7]);
      if(j%4===0)rect(c,j*30+5,level-h-13,2,38,'#ff8e98');
    }
  }
}
function panorama(stage,p){
  const sky=bitmap(960,700,c=>{
    rect(c,0,0,960,level+8,gradient(c,0,level,p[0],p[0],p[1]));
    const x=stage%2?265:723;
    const glow=c.createRadialGradient(x,133,31,x,133,150);
    glow.addColorStop(0,'#fff7bb9c');glow.addColorStop(1,'#ffbc6b00');
    if(stage!==8){
      rect(c,x-153,0,305,290,glow);
      oval(c,x,133,38,38,'#fff5cb');
    }
    for(let i=0;i<16;i++) {
      c.save();c.translate((i*149)%1100-50,56+(i*73)%164);
      c.scale(.6+i%4*.26,.25+i%3*.18);
      path(c,'M-178 8L-45 -5L-16 -24L46 -22L64 -11L121 -10L143 1L21 11Z',
        stage===8?'#141b5175':'#fff5cb65');
      c.restore();
    }
    rect(c,0,level,960,700-level,gradient(c,level,225,p[8],p[3]));
    for(let i=0;i<156;i++){
      const y=(i*53)%260;
      rect(c,i*719%1000,level+y,2+((i*47)%94),y<40?1:2,i%2?'#fedfa83e':'#12295920');
    }
  });
  const land=bitmap(width,level+63,c=>{
    skyline(c,stage,p);
    rect(c,0,level-48,width,55,gradient(c,level-48,55,p[1]+'00',p[1]+'95'));
    c.clearRect(0,level+8,width,64);
  });
  return {sky,land};
}

// Each course has its own landmarks. Their projected size and occlusion
// come from world stations. Distances below the horizon stay architectural.
function architecture(c,stage,p){
  const facing=p[7], shade=p[3], face=p[4];
  if(stage===0||stage===6){
    if(stage===6){
      path(c,'M-25 0L-14 -135H13L25 0Z',facing);
      path(c,'M-7 -135H13L25 0H5Z','#495a69aa');
      path(c,'M-19 -67H19L16 -91H-16ZM-23 -21H23L21 -39H-21Z','#df4b3b');
      rect(c,-22,-142,44,9,ink);
      rect(c,-11,-165,22,23,'#fff695');
      path(c,'M-19 -164L0 -180L19 -164Z','#df4b3b');
    }else{
      for(let i=0;i<4;i++){
        const u=i*36-72,y=-63-(i*117)%43;
        rect(c,u,y,41,-y,facing);
        rect(c,u+32,y,9,-y,'#ea986c');
        path(c,'M'+(u-5)+' '+y+'l18 -15h25l9 15Z','#be5646');
        for(let k=0;k<3;k++)
          for(let j=0;j<2;j++) rect(c,u+7+j*14,y+11+k*19,7,13,shade);
      }
      rect(c,-2,-134,25,66,facing);
      oval(c,11,-133,13,13,'#126bc4');
      rect(c,6,-127,9,18,shade);
    }
  }else if(stage===3){
    path(c,'M-72 0L-43 -135H-17L21 0H11L-24 -119H-37L-60 0Z',facing);
    path(c,'M-79 -135L98 -144L72 -131L-79 -120ZM-26 -127L47 -91L-11 -111Z',facing);
    rect(c,-49,-165,5,43,ink);
    path(c,'M-79 -132L-45 -165L90 -140M57 -134V-63',null,ink,2);
    rect(c,41,-64,38,19,'#f94f50');
  }else if(stage===8){
    tower(c,-62,0,96,164,p[6],facing);
    tower(c,35,0,45,96,p[3],'#df72e5');
    rect(c,-54,-156,13,134,facing);
    rect(c,6,-125,23,93,'#f8499a');
    for(let j=0;j<5;j++) rect(c,11,-120+j*19,14,9,'#fff5d0');
  }else if(stage===4){
    for(let i=0;i<3;i++){
      const w=75-i*14;
      c.save();c.translate(0,-i*42);
      rect(c,-w*.7,-35,w*1.4,36,'#c35b42');
      rect(c,-w*.55,-32,w*1.1,27,'#ffde89');
      for(let k=-2;k<=2;k++)rect(c,k*w*.23,-35,5,36,ink);
      path(c,'M-'+w+' -41Q-27 -33 -14 -62H15Q35 -33 '+w+' -41L54 -28H-56Z',p[3]);
      c.restore();
    }
  }else if(stage===1||stage===5||stage===9){
    rect(c,-68,-66,137,66,facing);
    rect(c,-63,-93,17,63,shade);
    path(c,'M-68 -66L-14 -106L70 -62Z',facing);
    path(c,'M-83 -62L-16 -111L75 -66L84 -52L-15 -91L-78 -47Z',shade);
    path(c,'M-85 -65L-16 -116L81 -69L77 -61L-16 -103L-83 -57Z',stage===1?'#c9745b':'#fff8ed');
    for(let i=-2;i<=2;i++){
      rect(c,-8+i*24,-55,14,22,ink);
      rect(c,-7+i*24,-53,9,12,face);
    }
    rect(c,-13,-27,26,27,shade);
    rect(c,-69,-23,135,3,shade);
  }else{
    path(c,'M-91 0L-61 -113L-36 -152L22 -146L53 -84L95 0Z',shade);
    path(c,'M-65 -21L-61 -113L-34 -148L-12 -148L-8 -74Z',face);
    path(c,'M-31 -117L-6 -148H25L50 -72L21 -93L17 -5Z',facing);
    path(c,'M-73 -55L-68 -75H50L66 -51Z','#1918345e');
  }
}

function trees(c,stage,p){
  if(stage===7||stage===2){
    architecture(c,stage,p);
  }else if(stage===6||stage===0){
    path(c,'M-7 0Q21 -71 -3 -136L1 -139Q29 -57 6 0Z','#683e3d');
    for(let i=-3;i<=3;i++){
      c.save();
      c.translate(0,-133);
      c.rotate(i*.67);
      path(c,'M0 0Q-30 -53 -11 -74L-4 -50L4 -52L1 -37L13 -46Z',i%2?p[6]:p[3]);
      path(c,'M0 0L-11 -73L-3 -44L9 -43Z','#b2d2699f');
      c.restore();
    }
  }else if(stage===8||stage===3){
    path(c,'M-2 0L-2 -153L23 -162H45V-158L23 -157L3 -149V0Z',ink);
    rect(c,25,-158,22,5,'#fff19a');
    path(c,'M25 -152L-3 -29H82L46 -151Z',p[7]+'22');
    rect(c,-12,-106,20,53,p[7]);
    path(c,'M-10 -68L6 -85L6 -75L-10 -58Z',ink);
  }else{
    for(let i=-1;i<=1;i++){
      c.save();
      c.translate(i*36,0);c.scale(i?.67:.88,i?.71:1);
      rect(c,-5,-100,12,101,'#393242');
      for(let j=0;j<4;j++){
        path(c,'M-45 -14L-27 -39L-35 -38L0 -112L34 -43L27 -46L48 -15L9 -25L0 -17Z',p[6]);
        path(c,'M-45 -14L-27 -39L-35 -38L0 -112L-1 -65L12 -43L-21 -29L-10 -35Z',stage===5?p[7]:p[5]);
        c.translate(0,-35);c.scale(.82,.82);
      }
      c.restore();
    }
  }
}

let cache;
function scenery(stage){
  if(cache?.stage!==stage) {
    const p=palettes[stage];
    cache={stage,p,...panorama(stage,p),
      scene:bitmap(200,220,c=>{c.translate(100,219); architecture(c,stage,p);}),
      trees:bitmap(200,220,c=>{c.translate(100,219); trees(c,stage,p);})};
  }
  return cache;
}

// The camera's basis follows the centreline pitch but keeps the horizon
// level. Project the full bank vector. Left and right edges can be at very
// different depths on an apex, particularly in the bonnet view.
function camera(track,driver,hood){
  const self=track.sample(driver.distance);
  const aim=track.sample(driver.distance+(hood?2:4));
  const horizontal=Math.hypot(aim.dx,aim.dz);
  const sx=aim.dx/horizontal, sz=aim.dz/horizontal;
  const pitch=aim.dy;
  const behind=hood?0:9.6, high=hood?1.24:2.66;
  const focal=hood?595:697, horizon=hood?230:206;
  const cx=self.x+driver.offset*self.rx,cy=self.y+driver.offset*self.ry,cz=self.z+driver.offset*self.rz;
  function station(distance){
    const road=track.sample(distance);
    const x=road.x-cx, y=road.y-cy, z=road.z-cz;
    const along=x*sx+z*sz, across=road.rx*sx+road.rz*sz;
    const baseX=z*sx-x*sz;
    const baseY=y*horizontal-along*pitch-high;
    const baseZ=along*horizontal+y*pitch+behind;
    const lateralX=road.rz*sx-road.rx*sz;
    const lateralY=road.ry*horizontal-across*pitch;
    const lateralZ=across*horizontal+road.ry*pitch;
    function point(offset,h=0){
      const depth=baseZ+offset*lateralZ+h*pitch;
      const scale=focal/Math.max(.35,depth);
      return {x:480+(baseX+offset*lateralX)*scale,y:horizon-(baseY+offset*lateralY+h*horizontal)*scale,
        scale,depth};
    }
    return {point,distance,road,z:baseZ,x:baseX,facing:road.dx*sx+road.dz*sz};
  }
  // Complete enclosing walls to the lens, including at the very edge
  // of a banked shoulder. The nearest ground row is below the screen.
  function near(offset,h=0){
    const x=offset-driver.offset;
    const y=h-high+x*self.ry;
    return {x:480+x*focal*2,y:horizon-y*focal*2,depth:.5,scale:focal*2};
  }
  const angle=Math.atan2(sz,sx);
  return {station,near,pan:Math.round(loop(-angle*width/Math.PI,width)),dy:Math.round(horizon-level+pitch*focal)};
}

function quad(c,a,b,d,e,color){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.lineTo(e.x,e.y);
  c.closePath();
  c.fillStyle=color;c.fill();
}
function strip(c,a,b,x,z,color,h=0,k=h){
  quad(c,a.point(x,h),a.point(z,k),b.point(z,k),b.point(x,h),color);
}
function band(c,a,x,z,h,k,color){
  quad(c,a.point(x,h),a.point(z,h),a.point(z,k),a.point(x,k),color);
}

function tunnel(c,a,b,n,portal){
  const dark=n%2?'#262b40':'#2c344d';
  strip(c,a,b,-6,6,dark,5.6);
  for(const side of [-1,1]){
    const wall=8.8*side;
    strip(c,a,b,wall,wall,n%2?'#353d57':'#414d63',0,3.5);
    strip(c,a,b,wall,wall,'#9ecdda',1,1.23);
    strip(c,a,b,wall,6*side,'#52566b',3.5,5.6);
    if(n%2)strip(c,a,b,side*7.6,side*7.2,'#ffffdc',4.4,4.7);
    strip(c,a,b,side*3,side*3.18,'#fec071',5.6);
    if(portal){
      band(c,a,wall,side*16,0,8,'#474760');
      band(c,a,wall,side*9.2,0,6,amber);
    }
  }
  if(portal){
    band(c,a,-9.2,9.2,5.65,8,'#717181');
    band(c,a,-9.2,9.2,5.65,5.94,amber);
  }
}

function viaduct(c,a,b,n,p){
  for(const side of [-1,1]){
    const edge=side*8.3;
    strip(c,a,b,edge,edge,'#4a5363',-.97,.12);
    strip(c,a,b,edge,edge,'#e7dabc',1.1,1.2);
    if(n%6===0 && a.z>4){
      band(c,a,edge,side*9.26,-6,12,p[6]);
      band(c,a,edge,side*8.57,-1,12,p[4]);
    }
    const y=1.7+2.8*Math.abs(3-loop(n,6));
    const z=1.7+2.8*Math.abs(3-loop(n+1,6));
    quad(c,a.point(edge,y),a.point(edge,y+.18),b.point(edge,z+.18),b.point(edge,z),p[4]);
    band(c,a,edge,side*8.4,1,y,p[4]);
  }
  if(n%6===0 && a.z>4) {
    band(c,a,-8.5,8.5,10.1,10.7,p[6]);
    band(c,a,-8.5,8.5,10.7,11.1,p[4]);
  }
}

// Reflectors and chevrons are outside the playable shoulder. A board faces
// the approaching traffic even where a tight bank foreshortens the rail.
function turnSign(c,p,turn){
  const u=p.scale;
  c.save();c.translate(p.x,p.y);c.scale(Math.sign(turn)*u,u);
  rect(c,-.06,-1.9,.12,1.9,ink);
  rect(c,-.82,-2.62,1.64,1.35,ink);
  rect(c,-.76,-2.56,1.52,1.23,amber);
  path(c,'M-.54 -2.49L.04 -2.49L.62 -1.95L.04 -1.4L-.54 -1.4L.06 -1.95Z',ink);
  c.restore();
}

function verge(c,a,b,n,scene){
  const {p,stage}=scene;
  const coast=stage===0||stage===6;
  for(const side of [-1,1]){
    const screenSide=a.point(side*8);
    if ((screenSide.x< -100 && side===-1) || (screenSide.x>1060&&side===1)) continue;
    const v=side*8.25;
    const item=loop(n+side*3,9);
    const steep=side===-1 && [1,2,4,5,7,9].includes(stage);
    const end=side*(coast&&side===1?10.5:20);
    strip(c,a,b,v,end,n%2?p[5]:p[4],0,steep?2.6:0);
    if(steep)strip(c,a,b,side*15,end,p[3]+'91',1.5,2.6);
    if(coast&&side===1)continue;
    // Break up the verge with clearings and groups of varying heights.
    if(item===0 || item===2 || (item===5&&stage!==8)) continue;
    const large=item===1 || (item===4&&(stage===3||stage===8));
    const asset=large?scene.scene:scene.trees;
    const base=a.point(side*(large?18:12.6),steep?(large?1.8:.71):0);
    const size=base.scale*(large?14:6+loop(n*23+side,6));
    if(base.depth<1||base.x+size<0||base.x-size>960)continue;
    c.drawImage(asset,base.x-size/2,base.y-size*1.09,size,size*1.1);
  }
}

function rail(c,a,b,side,n){
  const edge=side*8.23;
  const pt=a.point(edge);
  if(pt.depth<.4) return;
  if ((side===1?pt.x>1150:pt.x< -190) && a.z>1) return;
  strip(c,a,b,edge,edge,'#343955',.21,.71);
  strip(c,a,b,edge,edge,'#d8d7ce',.38,.51);
  strip(c,a,b,edge,edge,'#fff8ce',.64,.73);
  if (pt.depth>4&&pt.x> -130&&pt.x<1090) {
    band(c,a,edge,side*8.39,0,.81,'#343747');
    if(n%2===0)band(c,a,edge,side*8.39,.72,.85,'#ff8743');
    if(pt.depth>11 && a.road.curve*side<-.008 && n%2===0) turnSign(c,pt,a.road.curve);
  }
}

function asphalt(c,a,b,n,scene,tunnel){
  const wet=scene.stage===8;
  // A one-pixel overlap under the paving hides antialias seams between
  // adjacent banked quads, particularly where the shoulder is pale.
  const l=a.point(-8.32),r=a.point(8.32);
  l.y++;r.y++;
  quad(c,l,r,b.point(8.32),b.point(-8.32),'#3a3b49');
  strip(c,a,b,-HALF-.34,HALF+.34,tunnel?'#232532':wet?'#293052':n%2?'#484755':'#4c4b59');
  for(const s of [-1,1]){
    strip(c,a,b,s*(HALF+.34),s*8.32,tunnel?'#464555':scene.p[5]);
    strip(c,a,b,s*HALF,s*(HALF+.34),n%2?'#f35338':'#ece7df');
    strip(c,a,b,s*6.1,s*6.26,'#fff3c7');
    if(n%2)strip(c,a,b,s*2.09,s*2.22,'#ecedeb');
    if(wet){
      strip(c,a,b,s*4.55,s*5.53,n%2?'#36739272':'#71357384');
      strip(c,a,b,s*3.26,s*3.45,n%4?'#33e3f580':'#ffc257a1');
    }else{
      strip(c,a,b,s*3.86,s*4.91,'#2525362c');
      if (a.z<59){
        strip(c,a,b,s*1.24,s*1.68,'#15162f18');
        strip(c,a,b,s*5.8,s*5.91,'#1b182550');
      }
    }
  }
  strip(c,a,b,-.83,.83,'#1d193321');
}

function finish(c,view,d){
  const near=view.station(d-.5),middle=view.station(d),far=view.station(d+.5);
  for(let i=0;i<26;i++){
    const x=i*.5-HALF;
    strip(c,near,middle,x,x+.5,i%2?ink:chrome);
    strip(c,middle,far,x,x+.5,i%2?chrome:ink);
  }
  for(const side of [-1,1]){
    band(c,middle,side*8.3,side*8.76,0,6,ink);
    band(c,middle,side*8.34,side*8.44,0,6,amber);
  }
  band(c,middle,-8.6,8.6,4.05,5.26,ink);
  band(c,middle,-8.6,8.6,4.08,4.15,amber);
  for(let i=-16;i<16;i++){
    band(c,middle,i*.5,i*.5+.5,i%2?4.26:4.71,i%2?4.71:5.16,chrome);
  }
}

function traffic(c,row,car,ghost){
  const base=row.point(car.offset),right=row.point(car.offset+1);
  if(base.depth<1.6||base.x< -base.scale*2||base.x>960+base.scale*2)return;
  c.save();
  c.translate(base.x,base.y);
  c.rotate(Math.atan2(right.y-base.y,right.x-base.x));
  const size=base.scale*2.06/316;
  c.scale(size,size);
  if(ghost)c.globalAlpha*=.38;
  if(car.skid>0){
    const drift=car.skid*car.steering;
    c.fillStyle='#1414206e';
    for(const s of [-1,1]){
      const x=s*124;
      c.beginPath();c.moveTo(x-15,-10);c.lineTo(x+15,-10);
      c.lineTo(x+41-80*drift,78);c.lineTo(x-24-80*drift,78);
      c.fill();
      for(let k=0;k<4;k++){
        const u=loop(car.distance*.09+k*.25,1);
        oval(c,x+u*(s*58-drift*33),-27*u,15+31*u*car.skid,14+20*u*car.skid,'#cbe9ff4c');
      }
    }
  }
  rear(c,car,car.steering);
  c.restore();
}

function course(c,track,s,view,scene,hood,ghost){
  const player=s.cars[0], length=track.length;
  // Keep each pole on a fixed world station, including across the join.
  const count=2*Math.ceil(length/14),step=length/count;
  const from=player.distance+(hood?1.5:-5.45),n=Math.floor(from/step);
  const rows=[view.station(from)];
  for(let i=1;i<=36;i++){
    const row=view.station((n+i)*step);
    rows.push(row);
    // Skip the returning leg of switchbacks behind the current sightline.
    if(row.facing<.06 || Math.abs(row.x)>row.z*1.1+32)break;
  }
  const rivals=[];
  function mark(car,echo){
    const d=from+loop(car.distance-2.05-from,length);
    if(d<rows.at(-1).distance)rivals.push({row:view.station(d),car,echo});
  }
  for(const car of s.cars.slice(1))if(!car.finished)mark(car,false);
  if(ghost)mark(ghost,true);
  rivals.sort((a,b)=>b.row.distance-a.row.distance);
  const finishAt=Math.ceil(from/length)*length;
  for(let i=rows.length-2;i>=0;i--){
    const a=rows[i],b=rows[i+1],idx=loop(n+i,count);
    const structure=a.road.structure;
    if(structure==='ground')verge(c,a,b,idx,scene);
    asphalt(c,a,b,idx,scene,structure==='tunnel');
    if(structure==='tunnel')tunnel(c,a,b,idx,i>0&&rows[i-1].road.structure!=='tunnel');
    if(structure==='bridge')viaduct(c,a,b,idx,scene.p);
    rail(c,a,b,-1,idx);rail(c,a,b,1,idx);
    if(a.distance<finishAt&&b.distance>=finishAt)finish(c,view,finishAt);
    for(const rival of rivals)
      if(rival.row.distance>=a.distance&&rival.row.distance<b.distance)
        traffic(c,rival.row,rival.car,rival.echo);
  }
  const front={point:view.near,z:.5};
  const first=rows[0];
  if(first.road.structure==='tunnel')tunnel(c,front,first,n,false);
  rail(c,front,first,-1,n);rail(c,front,first,1,n);
}

function bonnet(c,id){
  const color=VEHICLES[id].color;
  path(c,'M-10 545V469L95 434L246 425L480 417L714 425L865 434L970 469V545Z',
    gradient(c,418,122,glint[id],color,color,shade[id]),ink,3);
  c.save();
  c.translate(480,0);
  reflect(c,()=>{
    path(c,'M254 425L293 428L451 543H303Z',shade[id]);
    path(c,'M258 425L344 435L448 451L481 523L343 466Z',glint[id]);
    path(c,'M325 456L386 473L480 526L480 540L421 533Z',ink);
    if(id===1||id===3)path(c,'M18 420L64 421L113 540H36Z',ink);
    if(id===0||id===2)path(c,'M104 449L201 453L237 482L131 474Z',ink);
  });
  c.restore();
}

function weather(c,s,player){
  if(player.hit){
    c.fillStyle='rgba(255,80,30,'+clamp(player.hit/190,0,.19)+')';
    c.fillRect(0,0,960,540);
  }
  if(s.stage===8&&TRACKS[s.stage].sample(player.distance).structure!=='tunnel'){
    c.beginPath();
    for(let i=0;i<46;i++){
      const x=loop(i*151-s.tick*7,960),y=loop(i*73+s.tick*17,540);
      c.moveTo(x,y);c.lineTo(x-6,y+17);
    }
    c.strokeStyle='#caf5ff69';c.lineWidth=1;c.stroke();
  }
  if(player.draft>.1){
    c.beginPath();
    for(let i=0;i<20;i++){
      const angle=i*tau/20,d=(i*13+s.tick)%23/32+.56;
      const x=Math.cos(angle)*595,y=Math.sin(angle)*334;
      c.moveTo(480+x*d,214+y*d);
      c.lineTo(480+x*(d+.2),214+y*(d+.2));
    }
    c.strokeStyle='rgba(190,251,255,'+player.draft*.52+')';c.lineWidth=2;c.stroke();
  }
}

export function draw(c,s,mode='chase',ghost=null){
  const player=s.cars[0],track=TRACKS[s.stage],scene=scenery(s.stage);
  const hood=mode==='hood',view=camera(track,player,hood);
  c.save();
  if(view.dy>0)rect(c,0,0,960,view.dy,scene.p[0]);
  c.drawImage(scene.sky,0,view.dy);
  c.drawImage(scene.land,view.pan-width,view.dy);
  c.drawImage(scene.land,view.pan,view.dy);
  course(c,track,s,view,scene,hood,ghost);
  if(hood)bonnet(c,player.id);
  else traffic(c,view.station(player.distance-2.05),player,false);
  weather(c,s,player);
  c.restore();
}
