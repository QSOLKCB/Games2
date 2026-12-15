// SPDX-License-Identifier: Apache-2.0
// The Long Peal. Each line of the score is a distinct sky island.
export const W=19,H=11,N=W*H;
export const at=(x,y)=>y*W+x, X=c=>c%W, Y=c=>Math.floor(c/W);
export const valid=c=>Number.isInteger(c)&&c>=0&&c<N;
export const flip=c=>at(W-1-X(c),Y(c));
export const dist=(a,b)=>(X(a)-X(b))**2+(Y(a)-Y(b))**2;
export const hearth=(side)=>at(side?17:1,5);
export const cells=Object.freeze(Array.from({length:N},(_,i)=>i));
export const around=c=>[c-W,c-1,c+1,c+W].filter(i=>valid(i)&&dist(c,i)===1);

// Lane cuts are specified by their column and surviving bridge rows.
// Islands keep clear assembly courts on either end of the board.
const scores=[
  ['Dawn Anvil','solo',6,9,'Gather around the gold bell. Each ring belongs to the larger squad.',
    [[9,5]],[],[[7,3],[11,7],[7,7],[11,3]],[[6,5],[12,5]]],
  ['Ribbon Pass','round',8,9,'The light switches banks every two rings. Send a fast wing ahead.',
    [[9,2],[9,8]],[[7,2,5,8],[11,2,5,8]],[[9,5]],[[6,3],[12,7]]],
  ['The Long Choir','harmony',12,8,'Score on both terraces. Control two bells together for a third note.',
    [[8,3],[10,7]],[[9,1,5,9]],[[6,6],[12,4],[7,7],[11,3]],[[8,7],[10,3]]],
  ['Clapper Gate','breach',5,8,'Win five notes to drop the coral shield. Then break the rival Keep.',
    [[9,5]],[[6,3,7],[12,3,7]],[[8,4],[10,6]],[[7,3],[11,7]]],
  ['Ember Stair','round',10,8,'Heat tides sweep the marked tiles. Cool on mint moss as the light climbs.',
    [[8,8],[10,5],[8,2]],[[7,2,8],[11,3,7]],[[9,3],[9,7]],[[8,6],[10,4],[6,8],[12,2]]],
  ['Vesper Split','harmony',18,8,'Three bells sound together. Hold two rings of ground with separate wings.',
    [[9,1],[9,5],[9,9]],[[6,1,5,9],[12,1,5,9]],[[8,3],[10,3],[8,7],[10,7]],[[7,1],[11,9]]],
  ['Still Kiln','solo',11,7,'A short beat on a narrow spine. Vent the front rank before it stalls.',
    [[9,4]],[[7,2,8],[11,2,8]],[[8,6],[10,6],[9,7],[9,8]],[[8,3],[10,3]]],
  ['Coral Crown','breach',8,8,'Outscore the guard on twin gates, then lead a column to the Keep.',
    [[9,3],[9,7]],[[8,3,7],[10,3,7]],[[6,5],[12,5]],[[7,3],[11,7]]],
  ['Ninefold Sky','round',12,7,'Race a shifting three-note pattern. Hot machines cannot claim a bell.',
    [[10,2],[8,8],[9,5]],[[6,2,8],[12,2,8]],[[8,4],[10,6],[9,2],[9,8]],[[7,5],[11,5],[9,3],[9,7]]],
  ['The Last Peal','harmony',23,7,'Win the final chord above the cloud sea. Link forward bays across three spans.',
    [[8,2],[10,8],[9,5]],[[7,2,5,8],[11,2,5,8]],[[9,3],[9,7],[5,4],[13,6]],[[8,6],[10,4],[6,2],[12,8]]],
];
export const MAPS=Object.freeze(scores.map(([name,mode,goal,seconds,story,bells,cuts,crags,moss],stage)=>{
  const tiles=cells.map(i=>{
    const x=Math.min(X(i),W-1-X(i)),y=Math.min(Y(i),H-1-Y(i));
    return x+y<=1 || (y===0&&(x<4 || (x+stage)%4===0))?'~':'.';
  });
  for(const [x,...bridges] of cuts)
    for(let y=0;y<H;y++)tiles[at(x,y)]=bridges.includes(y)?'=':'~';
  const paint=(items,type)=>items.map(([x,y])=>{tiles[at(x,y)]=type;return at(x,y);});
  paint(crags,'#');
  paint(moss,':');
  const vents=paint([[3,2],[3,8],[15,2],[15,8]],'*');
  const pads=paint(bells,'+');
  return Object.freeze({stage,name,mode,goal,seconds,story,tiles:Object.freeze(tiles),
    pads:Object.freeze(pads),vents:Object.freeze(vents),tide:stage>=4 && stage!==5});
}));
export const objective=m=>m.mode==='breach'?'Sing '+m.goal+' notes, then break their Keep':
  'First to '+m.goal+' notes · '+({round:'Moving light',solo:'Centre bell',harmony:'Harmony bonus'})[m.mode];
