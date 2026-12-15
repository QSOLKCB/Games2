// SPDX-License-Identifier: Apache-2.0
export const directions=[[0,-1],[1,0],[0,1],[-1,0]];
export const machines={
  mite:{hp:2,delay:3,damage:9},
  bell:{hp:3,delay:3,damage:15},
  choir:{hp:3,delay:4,damage:12},
  warden:{hp:6,delay:3,damage:22},
};
const names=Object.keys(machines);

export function station(rows){
  let x,y;
  const enemies=[];
  const grid=rows.map((line,j)=>line.replace(/[@1-4]/g,(tile,i)=>{
    if(tile==='@'){x=i;y=j;}
    else{
      const kind=names[Number(tile)-1],{hp,delay}=machines[kind];
      enemies.push({x:i,y:j,kind,hp,max:hp,charge:delay});
    }
    return '.';
  }));
  const seen=Array(grid.length*grid[0].length).fill(false);
  seen[y*grid[0].length+x]=true;
  const dir=grid[y][x+1]!== '#'?1:grid[y-1][x]!== '#'?0:3;
  return {grid,x,y,dir,seen,prev:{x,y,dir},enemies,quota:grid.join('').split('t').length-1};
}

export const tile=(s,x=s.x,y=s.y)=>s.grid[y]?.[x]??'#';
export const solid=c=>'#DL'.includes(c);
export const at=(s,x,y)=>s.enemies.find(e=>e.x===x&&e.y===y);
export function remove(s,c){
  s.grid=s.grid.map(row=>row.replaceAll(c,'.'));
}
export function collect(s){
  const row=s.grid[s.y];
  s.grid[s.y]=row.slice(0,s.x)+'.'+row.slice(s.x+1);
}

// Walls, unopened doors and other machines all break the ray. The same
// four first contacts govern the resonator, enemy clocks and threat HUD.
export function ray(s,dir){
  const [dx,dy]=directions[dir];
  for(let x=s.x+dx,y=s.y+dy;!solid(tile(s,x,y));x+=dx,y+=dy){
    const e=at(s,x,y);
    if(e)return e;
  }
}
export function lanes(s){
  return directions.map((_,d)=>ray(s,d)).filter(Boolean);
}
export function exposure(s){
  const targets=lanes(s);
  const choir=targets.some(e=>e.kind==='choir');
  let damage=0;
  for(const e of s.enemies){
    const m=machines[e.kind];
    if(!targets.includes(e)){e.charge=m.delay;continue;}
    e.charge-=choir&&e.kind!=='choir'?2:1;
    if(e.charge<=0){damage+=m.damage;e.charge=m.delay;}
  }
  return damage;
}
