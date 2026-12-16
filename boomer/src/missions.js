// SPDX-License-Identifier: Apache-2.0
export const HZ=20;
const directions={N:[0,1],S:[0,-1],E:[1,0],W:[-1,0]};
const delta=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const offset=(p,[x,z],n=1)=>({x:p.x+x*n,z:p.z+z*n});

// A floor plan is a chain of courtyards. Neighbouring wings reconnect
// across the moat, forming shortcuts. All coordinates are cell centres.
function ruin(name,story,rule,seconds,trail,exitWay,vaults,guards,patterns){
  const path=[{x:0,z:0}];
  for(const key of trail)path.push(offset(path.at(-1),directions[key],12));
  const xs=path.map(p=>p.x),zs=path.map(p=>p.z);
  const left=Math.min(...xs),low=Math.min(...zs);
  const width=Math.max(...xs)-left+17,depth=Math.max(...zs)-low+17;
  const rooms=path.map((p,id)=>({x:p.x-left+8.5,z:p.z-low+8.5,id}));
  const grid=Array.from({length:depth},()=>Array(width).fill('#'));
  function put(p,t='.'){grid[Math.floor(p.z)][Math.floor(p.x)]=t;}
  const enemies=[],items=[];
  function enemy(p,kind){enemies.push({x:p.x,z:p.z,kind,id:enemies.length});}
  function item(p,kind){items.push({x:p.x,z:p.z,kind,id:items.length});}
  const start=offset(rooms[0],directions.S,4);
  const exit=offset(rooms.at(-1),directions[exitWay],4);
  for(const r of rooms){
    const n=r.id,pattern=patterns[n];
    for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
      const a=Math.abs(x),b=Math.abs(z);
      if(a+b===8&&!['A','C','F'].includes(pattern))continue;
      if(a*b&&(
        pattern==='A'&&a===3&&b===3||
        pattern==='B'&&a===2&&b>=2&&b<=3||
        pattern==='C'&&a+b===5&&a>=2&&b>=2||
        pattern==='D'&&b===2&&a>=2&&x*z>0||
        pattern==='E'&&a===2&&b===2||
        pattern==='F'&&a===3&&b<=2&&x*z<0||
        pattern==='G'&&a+b>=6&&a!==4||
        pattern==='H'&&b===3&&a>=2&&a<=3))continue;
      const fire=pattern==='E'&&(b===3||a===3)||
        pattern==='F'&&a===2&&z!==1||
        pattern==='G'&&b===2&&x!==-1||
        pattern==='H'&&a+b===3;
      put(offset(r,[x,z]),fire?'~':'.');
    }
    for(const v of rooms){
      if(v.id<=n||delta(r,v)!==12)continue;
      const gap=[(v.x-r.x)/12,(v.z-r.z)/12];
      const side=[gap[1],gap[0]];
      const narrow=v.id-n>1;
      const half=narrow?0:1;
      for(let i=5;i<=7;i++)for(let j=-half;j<=half;j++)
        put(offset(offset(r,gap,i),side,j),narrow&&n>0?'~':'.');
    }
    const group=guards[n];
    if(group.includes('i'))enemy(r,'idol');
    if(group.includes('t'))enemy(r,'titan');
    const corners=[[1,1],[-1,-1],[1,-1],[-1,1]];
    for(const [i,k] of [...group.replace(/[it]/g,'')].entries()){
      enemy(offset(r,corners[(n+i)%4]),k==='h'?'hound':'wisp');
    }
    if(n%2===1)item(offset(r,[-1,3]),'heart');
    else item(offset(r,[3,1]),'well');
  }
  for(const [i,way] of vaults){
    const r=rooms[i],dir=directions[way];
    put(offset(r,dir,5),'R');
    for(let d=6;d<=7;d++)for(let j=-1;j<=1;j++)
      put(offset(offset(r,dir,d),[dir[1],dir[0]],j));
    item(offset(r,dir,6),'relic');
  }
  const quota=enemies.filter(e=>e.kind==='idol'||e.kind==='titan').length;
  return {name,story,rule,limit:seconds*HZ,width,depth,grid:grid.map(r=>r.join('')),
    start,exit,rooms,enemies,items,quota};
}

export const MISSIONS=[
  ruin('Coal Gate','An eclipse has swallowed the coast. The Ash Crown is feeding on the last light. Take its gold keys back.',
    'Hold Cast on the horned Idol. Walk over its key. Follow the map to the next Idol, then the green rift.',
    90,'NEN','E',[[0,'W'],[2,'E']],['i','h','i','w'],'AABC'),
  ruin('Eye Harbour','The harbour leans into a sea of sparks. The drowned bells have opened the first shortcut.',
    'Wisps throw red orbs. Step aside or Dash through. Cast at bright cracks to open a relic vault.',
    100,'ENWN','W',[[1,'E'],[3,'W']],['i','hw','iw','h','i'],'BCABD'),
  ruin('Spine Mill','Shadows circle two turning mills. Hounds run the galleries even when you leave them behind.',
    'Swap to Briar for a wide fan of sparks. Hounds keep coming around corners. Find a blue well to refill mana.',
    115,'NNEES','S',[[1,'W'],[4,'N']],['ih','ww','i','hhh','iw','i'],'CABDCD'),
  ruin('The Ember Fork','The mountain split at dawn. Three burning crossings stand between the old shrines.',
    'Dash through hot stone or skirt it. Your dash returns every two seconds. Red hearts restore health.',
    125,'WNNESE','N',[[1,'W'],[4,'E']],['i','hh','iw','ww','i','ih','iw'],'DEAGBFC'),
  ruin('King of Cinders','A stone giant stirs below a ring of red stars. Bring its crown shard to the broken tower.',
    'The Titan surrounds itself with fresh orbs as its shell falls away. Winter freezes the lesser spirits nearby.',
    145,'ENENWW','N',[[0,'W'],[3,'E']],['iw','ih','hh','i','ww','iw','t'],'ACEDFGH'),
  ruin('Salt Catacomb','A dry tide has carved steps around a buried lake. Flame still moves under the salt.',
    'The short crossings burn. Collect keys in any order. A relic also heals you and restores all mana.',
    155,'NNESSEE','N',[[2,'N'],[6,'S']],['i','ih','ww','ihh','i','hhw','iw','iw'],'FBHCDEAG'),
  ruin('Witch Orbit','Every moon has fallen into the western keep. The hounds are chasing their reflections.',
    'Chain kills within three seconds for a growing bonus. Shard can pass through a whole line of spirits.',
    165,'WNNENESS','E',[[1,'W'],[6,'N']],['ih','hww','i','ihh','i','ww','iw','ih','t'],'BDFHGAECB'),
  ruin('Saints of Glass','A blue sun shines under the lava. Two ancient giants mirror its pulse across the arcade.',
    'Winter bursts around its first target. Use the pause in the swarm to close on each key.',
    185,'EENWWNEEN','W',[[2,'E'],[5,'W']],['i','ihh','iw','hw','t','ww','ih','iwh','ih','t'],'GCBFEHDAEF'),
  ruin('Nine Pyres','The city of kilns is awake. The shadows of its gates meet in a maze of fire.',
    'Find nine keys. The short bridges reconnect central halls. Leave a well or a heart for a later crossing.',
    210,'NNNEESWSSE','S',[[3,'N'],[6,'E']],['ih','iw','hhw','t','ih','iww','i','hhh','iw','ih','t'],'HDEACFGBFHE'),
  ruin('The Ash Crown','The crown has grown three faces. Break the last binding and let the sun climb out of the caldera.',
    'Three Titans, two hidden relics and a final green rift. Carry all the gold keys to the sunrise.',
    240,'EEENNWWNNEE','N',[[3,'E'],[8,'W']],['iw','ihh','wwh','t','iwh','iw','ih','t','iww','ihh','ihw','t'],'EFHGBCDHAGEF'),
];

export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.boomer.best.v1.'+i;
  function read(i){
    let raw;
    try{raw=storage().getItem(key(i));}catch{temporary=true;}
    return Math.max(local[i],typeof raw==='string'&&/^[1-9][0-9]{0,4}$/.test(raw)?Number(raw):0);
  }
  function save(s){
    if(s.phase!=='won'||!Number.isInteger(s.stage)||!MISSIONS[s.stage]||
      !Number.isSafeInteger(s.score)||s.score<=0||s.score>99999)return;
    local[s.stage]=Math.max(read(s.stage),s.score);
    try{storage().setItem(key(s.stage),String(local[s.stage]));}catch{temporary=true;}
  }
  return {read,save,get temporary(){return temporary;}};
}
