// SPDX-License-Identifier: Apache-2.0
export const WIDTH=36, HEIGHT=22, SIZE=WIDTH*HEIGHT;
export const cell=(x,y)=>x+y*WIDTH;
export const col=i=>i%WIDTH, row=i=>Math.floor(i/WIDTH);
export const xy=i=>[col(i),row(i)];
export const valid=i=>Number.isInteger(i)&&i>=0&&i<SIZE;
export const pad=i=>[i,i+1,i+WIDTH,i+WIDTH+1];
export const d2=(a,b)=>(col(a)-col(b))**2+(row(a)-row(b))**2;
export const mirror=(at,w=1)=>cell(WIDTH-w-col(at),row(at));
export const HOME=cell(2,10);
export const flank=(at,side,w=1)=>side?mirror(at,w):at;
export const solid=type=>type==='water'||type==='ridge';

// The floodline, relief, junctions and approaches are surveyed per district.
// The rail and road tiles stay open for transport after the first deployment.
function district(name,biome,story,mission,goal,style,seconds,ford,banks,fields,mines,sites) {
  const tiles=Array(SIZE).fill('grass');
  function paint(x,y,t) {
    if(x>=0&&x<WIDTH&&y>=0&&y<HEIGHT) tiles[cell(x,y)]=t;
  }
  for(const [type,x,y,w,h] of fields) {
    for(let a=x;a<x+w;a++) for(let b=y;b<y+h;b++) paint(a,b,type);
  }
  const line=banks.map(x=>x);
  for(let y=0;y<HEIGHT;y++) {
    const ax=line[Math.floor(y/4)], last=line[Math.max(0,Math.floor((y-1)/4))];
    for(let x=Math.min(ax,last);x<=Math.max(ax,last)+1;x++) paint(x,y,'water');
  }
  for(const y of ford) {
    for(let x=0;x<WIDTH;x++) {
      if(x<4||x>31) continue;
      paint(x,y,tiles[cell(x,y)]==='water'?'bridge':'road');
    }
  }
  for(const x of [7,28]) for(let y=3;y<=18;y++) paint(x,y,'road');
  const anchors=[HOME,cell(3,5),cell(1,14),cell(5,13),cell(8,8),cell(5,6),cell(8,13)];
  for(let side=0;side<2;side++) {
    for(const at of anchors) for(const i of pad(flank(at,side,2))) tiles[i]='grass';
    for(let y=8;y<=12;y++)for(let x=0;x<=6;x++)tiles[flank(cell(x,y),side)]='grass';
  }
  const seams=[cell(3,5),cell(31,5),...mines.map(([x,y])=>cell(x,y))];
  for(const at of seams)for(const i of pad(at)) tiles[i]='grass';
  const stops=sites.map(([x,y])=>cell(x,y));
  for(const at of stops) if(solid(tiles[at]))throw Error(name+' inaccessible station');
  return Object.freeze({name,biome,story,mission,goal,style,seconds,
    tiles:Object.freeze(tiles),seams:Object.freeze(seams),stops:Object.freeze(stops),ford:Object.freeze(ford)});
}
export const MAPS=Object.freeze([
  district('Slate Ferry','meadow','The flood took the ferry. Escort the shift crews to the rail stop so the valley can reopen.',
    'rail',3,'builder',220,[10,16],[16,16,17,17,17,16],
    [['wood',10,2,5,5],['mud',18,12,7,4],['ruin',12,9,3,4],['wood',22,4,4,4]],[[9,16],[25,16]],[[13,10]]),
  district('Kiln Row','clay','The roof girders at Kiln Row are due before nightfall. Feed the mill with a second truck and keep the lights on.',
    'forge',330,'column',220,[5,12],[18,17,16,16,16,17],
    [['ridge',11,7,4,3],['wood',20,0,4,8],['mud',8,14,18,5],['ruin',18,11,4,4]],[[9,4],[25,4]],[[15,12],[20,5]]),
  district('Reed Cut','fen','The old causeway is gone. Send a rig across the reed beds and set up a powered depot near the marked siding.',
    'outpost',32,'raider',230,[6,14,15],[19,19,20,19,19,19],
    [['mud',9,3,18,15],['wood',11,8,5,3],['ridge',22,11,4,2],['ruin',14,13,4,5]],[[10,16],[24,4]],[[15,14]]),
  district('Lock Nine','frost','Two cold storage plants share the last intact bridge. Hold the timetable against a rival column.',
    'rail',7,'column',270,[8,13],[17,17,16,17,16,17],
    [['ruin',12,6,10,4],['wood',9,14,5,6],['ridge',20,14,6,2],['mud',12,10,13,2]],[[11,3],[23,17]],[[14,8],[21,13]]),
  district('Fallow Yard','clay','Red Foundry has closed the freight interchange. Put their works out of service and open a route to the uplands.',
    'siege',0,'builder',350,[4,10,17],[15,15,16,16,15,15],
    [['ridge',10,12,4,4],['ridge',21,6,2,4],['wood',20,12,4,7],['mud',11,0,5,8],['ruin',16,8,4,7]],[[9,3],[25,16]],[[12,10],[20,17]]),
  district('Brass Hollow','dusk','The river is rising. Expand onto a fresh copper seam and roll the new gates before the locks spill.',
    'forge',605,'raider',330,[7,11,18],[18,19,19,20,19,18],
    [['wood',9,8,7,8],['mud',13,1,12,5],['ridge',21,13,3,4],['ruin',14,16,4,6]],[[9,5],[25,5]],[[16,7],[22,11]]),
  district('Flood Lanterns','fen','A chain of lamps marks the high road. Establish a forward base at either junction before the relief crews lose the light.',
    'outpost',62,'column',340,[5,12,17],[14,15,15,15,15,14],
    [['mud',8,2,17,18],['ruin',17,10,5,4],['wood',10,14,5,4],['ridge',22,4,1,6]],[[11,3],[23,15]],[[18,12],[18,5]]),
  district('Rook Viaduct','frost','Three sidings divide the pass. Keep train paths open while both works compete for the winter service.',
    'rail',14,'raider',365,[4,11,18],[16,16,17,17,18,18],
    [['ridge',11,5,2,5],['ridge',22,12,2,5],['wood',18,2,6,6],['ruin',11,14,5,4],['mud',14,8,8,5]],[[9,15],[25,4]],[[14,4],[20,11],[15,18]]),
  district('Clinker Ridge','clay','The east bank has one last route to the coast. Keep the field crews supplied through the narrow cuts and close the rival works.',
    'siege',0,'raider',390,[5,15],[17,17,16,16,17,18],
    [['ridge',11,7,3,6],['ridge',21,6,3,6],['mud',11,13,12,6],['wood',19,2,7,4],['ruin',12,3,4,4]],[[9,16],[25,16]],[[14,5],[20,15]]),
  district('Copper March','dusk','Reopen the coast terminal beyond the two spillways. Run the final service from a powered forward depot.',
    'outpost',95,'builder',420,[4,10,15,19],[16,16,15,16,17,17],
    [['ruin',18,8,6,7],['wood',10,12,5,7],['ridge',10,5,3,4],['ridge',22,16,4,2],['mud',14,2,10,5]],[[9,4],[25,13]],[[20,10]]),
]);
export function objective(m) {
  const {goal}=m;
  if(m.mission==='rail') return 'Dispatch '+goal+' trains from occupied stops';
  if(m.mission==='outpost') return 'Run a depot near a stop for '+goal+' s';
  if(m.mission==='forge') return 'Roll '+goal+' steel before Red Foundry';
  return 'Disable the rival Works';
}
