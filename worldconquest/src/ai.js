// SPDX-License-Identifier: Apache-2.0
// Policy reads visible land, resources and public odds. No seed lookahead.
// Order scores are preferences, never grants or simulation modifiers.
export function decide(s,a,{inspect,adjacent,score,owned,allied}) {
  const t=s.teams[a], policy=t.policy, bold=s.style==='bold';
  const fleet=owned(s,a);
  const borders=new Map(fleet.map(l=>[l.id,adjacent(s,l.id)]));
  const hostile=id=>{
    const b=s.lands[id].owner;
    return b!==a&&(b<0||!allied(s,a,b));
  };
  const front=i=>borders.get(i).some(hostile);
  const goal=l=>Number(
    (s.goal==='seats'&&l.seat>=0)||(s.goal==='ports'&&l.terrain==='port')||
    (s.goal==='stars'&&s.marks.includes(l.id))||
    (s.goal==='chain'&&l.id===t.home));
  const value=l=>goal(l)*9+Number(l.seat>=0)*3+
    (l.terrain==='port'?(policy==='sailor'||s.goal==='guild'?5:2):0)+(l.building==='market'?4:0);
  let best=0,command=null;
  function propose(c,weight) {
    if(typeof weight==='number'&&weight<=best)return;
    const quote=inspect(s,a,c);
    if(!quote)return;
    const n=typeof weight==='function'?weight(quote):weight;
    if(n>best){command=c;best=n;}
  }
  // Breadth first distance to the frontier through friendly territory.
  const queue=fleet.map(l=>l.id).filter(front);
  const distance=new Map(queue.map(i=>[i,0]));
  for(const i of queue)for(const j of borders.get(i)){
    if(borders.has(j)&&!distance.has(j)){
      queue.push(j);
      distance.set(j,distance.get(i)+1);
    }
  }
  for(const l of fleet){
    const at=l.id;
    if(front(at)){
      propose({type:'recruit',at},(l.units<4?14:6)-l.units/2+value(l)/4);
      if(l.seat>=0||goal(l))
        propose({type:'fort',at},(policy==='keeper'?13:5)+(l.units<3?3:0));
    }
    const early=s.round<5&&policy==='merchant';
    propose({type:'market',at},s.goal==='guild'?16:early?10:!front(at)?5:2);
    for(const to of borders.get(at)){
      const end=s.lands[to];
      const n=Math.min(l.units-1,end.owner===a?12-end.units:11);
      if(n<1)continue;
      const c={type:'move',from:at,to,n};
      if(end.owner===a){
        if(distance.get(at)>distance.get(to))propose(c,8+n/2);
        continue;
      }
      propose(c,({contest:q})=>{
        const threshold=policy==='conqueror'||bold?28:policy==='keeper'?43:36;
        if(q.wins<threshold)return -1;
        const rival=end.owner>=0?s.teams[end.owner]:null;
        const pressure=rival&&score(s,rival.id)>=s.need-1?8:0;
        return 5+q.wins/5+value(end)+pressure+(bold?1:0)-
          (rival&&policy==='merchant'?5:0);
      });
    }
  }
  for(const other of s.teams){
    // Wind chooses whether to accept these standing offers. Rivals may
    // also sign with one another, subject to the same terms and embargo.
    if(other.id===a||other.id===0)continue;
    if(policy==='merchant'||s.goal==='guild')
      propose({type:'pact',with:other.id},s.goal==='guild'?15:5);
  }
  if(t.grain<=1)propose({type:'buy'},17);
  else if(t.gold<3&&t.grain>=6)propose({type:'sell'},12);
  return command;
}
