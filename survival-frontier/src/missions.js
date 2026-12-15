// SPDX-License-Identifier: Apache-2.0
export const HZ=20;
export const WIDTH=20,HEIGHT=11;
export const recipes={
  camp:{wood:2,reed:1},fire:{wood:1},wrap:{reed:2},kit:{herb:1,reed:1},raft:{wood:2,reed:1},
};
export const actions=['left','right','up','down','use','eat','drink','camp','fire','wrap','wait','rest','stop','kit','raft'];

function chart(name,seed,limit,weather,story,rule,waters,trail,camps,fires,coat,beasts){
  return {name,seed,limit,weather,story,rule,waters,trail,camps,fires,coat,beasts,
    parts:trail.filter(t=>t[2]==='wreck').length,people:trail.filter(t=>t[2]==='survivor').length};
}
export const MISSIONS=[
  chart('Linden Cove',251,60,'rain',
    'The mail boat broke apart on the reef. Bring its radio to the cove and call the ferry.',
    'Use the tree and the reeds to your right. Build a camp on cleared ground. Search the skiff, then use the dock.',
    [],[[8,5,'wreck'],[14,5,'dock']],1,0,false,0),
  chart('The Rushbeds',932,76,'rain',
    'A reed cutter is stranded beyond the flood. Leave a warm marker on the way out.',
    'Craft a raft before crossing blue water. Step into the channel to lay a bridge. Each rescue consumes a kit.',
    [9],[[6,3,'survivor'],[13,7,'wreck'],[17,5,'dock']],1,1,false,1),
  chart('Salt Mirror',411,84,'heat',
    'Two solar stills are missing from the dry valley. Carry their lenses back to the high dock.',
    'Heat drains water faster. Refill at springs, stock flasks and watch the long trek south.',
    [],[[7,2,'wreck'],[13,8,'wreck'],[17,2,'dock']],1,1,false,1),
  chart('White Lantern',189,92,'frost',
    'A cartographer is caught in the first snow. Cross the meltwater to find her.',
    'Weave a coat from two reeds. Carry extra wood for fires. A lit fire keeps prowlers back.',
    [11],[[6,8,'wreck'],[14,2,'survivor'],[17,8,'dock']],1,2,true,2),
  chart('Moss Bells',1349,105,'gale',
    'Two bell keepers took shelter on opposite ridges. Bring them both to the landing.',
    'Kit up twice. High winds chill exposed travelers. Shelters make safe places to recover.',
    [],[[6,2,'survivor'],[10,8,'wreck'],[14,3,'survivor'],[17,7,'dock']],2,1,false,2),
  chart('Rootwater',4119,112,'rain',
    'The tide split the forest into three islands. Recover both pieces of the tidal gauge.',
    'Two channels need separate rafts. Cross each by hand after crafting. Wet mud costs an extra hour.',
    [8,14],[[6,7,'wreck'],[11,2,'survivor'],[16,8,'wreck'],[18,3,'dock']],2,1,false,2),
  chart('Blue Narrows',7711,120,'frost',
    'The summer ferry went missing above the falls. Reach both river pilots before the lake seals over.',
    'Pack a coat and aid kits. Establish camps on your route. Return to one and Rest to recover health.',
    [10],[[6,2,'survivor'],[8,8,'wreck'],[14,2,'survivor'],[17,8,'dock']],2,2,true,3),
  chart('Cinder Grove',402,128,'heat',
    'A shower of ash scattered the seed vaults. Gather all three before the wind turns.',
    'Plan water stops between the vaults. Keep wood for three separate signal fires.',
    [12],[[6,8,'wreck'],[9,2,'wreck'],[15,8,'wreck'],[17,3,'survivor'],[18,8,'dock']],2,3,false,3),
  chart('Shear Ice',829,134,'gale',
    'The glacier survey team is waiting at three numbered cairns. Reach the headland together.',
    'Wear a coat against the gale. Three people need three kits. Revisit herb patches once they grow back.',
    [8,13],[[6,2,'survivor'],[10,8,'survivor'],[15,2,'wreck'],[17,8,'survivor'],[18,3,'dock']],2,3,true,4),
  chart('Vesper Sound',6174,144,'frost',
    'The final convoy has gone dark under the aurora. Reunite the crews and relight the coast.',
    'Three camps, three fires, a coat and two crossings. Gather materials early and rest when injured.',
    [7,13],[[5,8,'wreck'],[9,2,'survivor'],[11,8,'wreck'],[15,3,'survivor'],[17,8,'wreck'],[18,2,'dock']],3,3,true,5),
];
export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.survival-frontier.best.v1.'+i;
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
