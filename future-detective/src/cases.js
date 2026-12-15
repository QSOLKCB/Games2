// SPDX-License-Identifier: Apache-2.0
export const SITES=['Dial House','Rain Garden','Kite Quay','Echo Hall','Glass Yard','Sky Archive'];
export const CAST=['Pip','Flux','Mori','Dot','Brass','Sol','Tango','Koi'];
export const traits=id=>[id&4?'Amber shell':'Mint shell',id&2?'Two antennae':'One antenna',id&1?'Square lens':'Round lens'];

// Three independent observations identify a courier. Combined sensors
// report whether two properties agree without revealing either value.
const fields={1:'a square lens',2:'two antennae',4:'an amber shell'};
function fact(mask,id) {
  const bits=[4,2,1].filter(b=>b&mask);
  if(bits.length===1)return traits(id)[[4,2,1].indexOf(mask)];
  const [a,b]=bits;
  const opposite=Boolean(id&a)!==Boolean(id&b);
  return (opposite?'Exactly one of ':'Both or neither of ')+fields[a]+' and '+fields[b];
}

// Timetable statements refer to the events in a case. "gap" counts
// intervening events, so reversing the two ends preserves that clue.
const sets=[
  [['first',0],['next',1,2],['before',0,1],['last',3]],
  [['before',1,3],['first',0],['next',2,3],['before',1,2]],
  [['next',3,4],['before',1,2],['before',2,3],['first',0],['gap',0,2,1]],
  [['gap',0,3,2],['next',1,2],['last',4],['before',0,2],['before',2,3]],
  [['before',2,4],['gap',1,4,2],['next',2,3],['before',0,1],['before',1,2]],
  [['before',1,2],['next',3,4],['gap',0,4,3],['before',2,3],['first',0],['last',5]],
  [['gap',2,5,2],['before',1,2],['next',3,4],['before',0,1],['before',4,5],['before',2,4]],
  [['gap',0,5,4],['next',2,3],['gap',1,4,2],['before',0,1],['before',3,5],['before',1,2]],
  [['next',4,5],['gap',0,3,2],['before',1,3],['before',0,1],['next',1,2],['before',3,5]],
  [['gap',1,5,3],['before',0,2],['next',3,4],['before',1,3],['gap',0,4,3],['before',2,4]],
];

const stories=[
  {
    name:'The Silent Bell',start:0,who:3,masks:[4,2,1],lab:3,
    brief:'At midnight the clocks of Vela jumped to one. A courier borrowed the brass tongue of the city bell. Trace the loan before the morning tram leaves.',
    rumor:'The night porter remembers a round lens in the lift.',
    reveal:'The round reflection was the lift lamp. A second image in the brass gives a clear outline.',
    end:'The courier kept the bell quiet so a tiny voice could be heard inside it. The voice was calling from the garden.',
    events:[
      [3,'Choir fades','A sound spool carries the final note of the night choir.'],
      [0,'Bell opens','A service stub names the bell tower lift. The camera kept its last colour frame.'],
      [1,'Mist rises','Two pressure marks cut through a fresh layer of mist on the glass.'],
      [4,'Tongue cast','A mould in the workshop holds a wax copy of the missing brass.'],
    ],
  },
  {
    name:'Dew on Loan',start:1,who:4,masks:[1,4,2],lab:2,
    brief:'The garden sold one hour of rain twice. One buyer received a bottle of warm fog. Follow the delivery slips to the courier who authorised the second sale.',
    rumor:'A dock worker counted two antennae under the greenhouse lights.',
    reveal:'Condensation doubled the silhouette. The dry freight scale recorded the actual aerial load.',
    end:'The rain was bottled to keep the seeds asleep. A label points to a consignment on a kite freighter.',
    events:[
      [1,'Valve turns','A minute of rain is missing from the pressure register.'],
      [2,'Bottle lands','One bottle reached the quay by pneumatic tube. The label kept a colour trace.'],
      [5,'Title copied','A duplicate deed sits behind a torn map of the reservoir.'],
      [4,'Seal cools','The wax carries the imprint of the courier’s optical rim.'],
    ],
  },
  {
    name:'The Unlisted Passenger',start:2,who:1,masks:[2,5,4],lab:5,
    brief:'A passenger kite arrived carrying a tree instead of a pilot. Find the courier who bought the tree a ticket and reconstruct the unscheduled flight.',
    rumor:'A ticket clerk swears the passenger had an amber escort.',
    reveal:'The clerk was looking through amber safety glass. The neutral archive lamp restores the actual shell colour.',
    end:'The tree’s annual rings include tomorrow. Someone pruned a branch and sent it to the hall for tuning.',
    events:[
      [5,'Ticket prints','The ticket bore a root pattern instead of a signature.'],
      [1,'Roots lifted','An aerial height sensor recorded the courier in the loading cradle.'],
      [2,'Kite climbs','The pilot seat was occupied by a pot of wet soil.'],
      [3,'Beacon sings','The guidance tone harmonised with a pipe in the hall.'],
      [0,'Dock resets','A paired filter recorded a single bit of optical data during the landing.'],
    ],
  },
  {
    name:'Borrowed Applause',start:3,who:6,masks:[6,3,1],lab:4,
    brief:'Last night’s concert ended to applause from an empty balcony. A courier threaded an extra cylinder into the organ. Identify the visitor and trace the recording.',
    rumor:'The projectionist remembers a square lens in the front row.',
    reveal:'A rectangular subtitle panel obscured the lens. The workshop kept the original focusing ring.',
    end:'Played slowly, the applause is a crowd counting backwards. The last word is the name of a glassmaker.',
    events:[
      [4,'Reed cut','One glass reed fits the hollow in the garden branch.'],
      [3,'Organ primed','The organ compared paint and aerial signals as the courier entered.'],
      [0,'Clock stalls','The pendulum stopped for the length of one encore.'],
      [5,'Audience copied','A wax disc was filed under an audience date that has yet to arrive.'],
      [2,'Spool departs','A dock reader paired the courier’s lens and aerial traces.'],
    ],
  },
  {
    name:'The Mirror Tax',start:4,who:2,masks:[3,5,2],lab:0,
    brief:'Every mirror in the city now reflects a different sunset. Trace the courier who traded a pane of tomorrow for a stack of expired tram fares.',
    rumor:'A watch repairer saw a courier with one antenna paying at the dial.',
    reveal:'One aerial was folded against the roof of the booth. An overhead scan shows both mounting points.',
    end:'The glassmaker was paying storage fees. The receipt names a room in the archive that opens only between days.',
    events:[
      [2,'Fares counted','The empty ticket tin still smells of hot paper.'],
      [4,'Pane silvered','A polarising filter compared the paint with the inspection lens.'],
      [1,'Sunset splits','The east windows suddenly showed two different horizons.'],
      [0,'Toll paid','A stamped fare keeps the imprint of a crescent-shaped desk.'],
      [5,'Receipt filed','A comparator on the record slot matched the optical and aerial traces.'],
    ],
  },
  {
    name:'Room Zero',start:5,who:7,masks:[5,6,4],lab:1,
    brief:'Room Zero is full of letters posted during the missing hour. The delivery book shows a blank line for the collector. Follow the letters back to their sender.',
    rumor:'The gardener believes the letter bag belonged to a mint courier.',
    reveal:'The bag wears garden colours. The ink in its weave captured the courier’s own paint.',
    end:'All the envelopes contain the same seed. When watered it hums at the pitch of the city tram.',
    events:[
      [1,'Pod cracks','A silver husk caught in the gutter contains a folded letter.'],
      [0,'Letter franked','A colour and lens comparator signed the midnight stamp.'],
      [2,'Satchel loaded','The freight weight matches one bag of dry seeds.'],
      [5,'Room opens','The inventory begins with a perfectly empty line.'],
      [3,'Chime returns','A tiny interval between two notes matches the length of a tram car.'],
      [4,'Key melts','The key mould recorded the courier’s paint and aerials in a shared channel.'],
    ],
  },
  {
    name:'A Fare in Reverse',start:0,who:0,masks:[6,5,1],lab:2,
    brief:'A tram with no passengers refunds everyone in Vela. One courier carried the conductor’s punch around the loop. Rebuild its trip from the cancelled fares.',
    rumor:'A kite pilot saw a square lens through the windscreen.',
    reveal:'Two crossed braces made the square. A reflection in the polished punch gives the true shape.',
    end:'One ticket remains valid. Its destination is a floating stage where the city’s first dawn was sung.',
    events:[
      [0,'Punch issued','The conductor’s drawer is empty. A paired reader compared shell and aerials.'],
      [3,'Tune slips','The departure melody suddenly plays in reverse.'],
      [4,'Wheel turns','A wheel of punched foil is wrapped around a glass spindle.'],
      [5,'Book closes','The transit book shows an entire column of refunds.'],
      [2,'Pilot paid','A pilot used the refund to buy an old brass stage key.'],
      [1,'Ticket blooms','A surviving ticket opened in water. Its foil compared the shell and lens.'],
    ],
  },
  {
    name:'The Second Sunrise',start:3,who:5,masks:[3,6,2],lab:5,
    brief:'Two artificial suns are rising over Vela. Only one is on the theatre schedule. Find the courier who borrowed the dawn projector before the city wakes.',
    rumor:'A librarian reports two antennae silhouetted against the second sun.',
    reveal:'The twin lights cast twin shadows. An earlier catalogue portrait resolves the aerial count.',
    end:'The projector was showing the view from a tram that never stopped. Its last passenger is carrying the original city map.',
    events:[
      [2,'Stage moors','A brass key released the floating platform from its berth.'],
      [1,'Flowers wake','The flowers lifted their heads to a light behind the eastern dome.'],
      [3,'Curtain lifted','A stage sensor jointly recorded aerials and lens at the switch.'],
      [4,'Prism warms','The prism sent a second beam through the roof.'],
      [0,'Day declared','Two dawns were briefly listed on the same dial.'],
      [5,'Film returned','A strip of film compares the courier’s paint and aerials.'],
    ],
  },
  {
    name:'Paper City',start:5,who:3,masks:[5,3,4],lab:4,
    brief:'The original map has folded itself into a paper tram. Reconstruct the courier’s route and recover the last blank square of the city plan.',
    rumor:'An amber flake in the paper fold seems to identify the courier.',
    reveal:'The amber flake is an old bus transfer. Ink under the fold records a different finish.',
    end:'The square fits the empty space behind the city clock. A pencilled instruction says to give the hour back.',
    events:[
      [5,'Map unfolds','The original plan stretched across three shelves.'],
      [4,'Tracks printed','A fused bead compares the paint sample and the lens shape.'],
      [0,'Corner torn','One square the size of a postage stamp was missing.'],
      [1,'River runs','Condensation traced a river through the paper streets.'],
      [3,'Whistle blows','A paper whistle made a very real sound in the hall.'],
      [2,'Tram lands','The folded vehicle brushed a lens and aerial comparator on landing.'],
    ],
  },
  {
    name:'The Missing Hour',start:1,who:6,masks:[6,3,1],lab:0,
    brief:'Every clock is winding back to midnight. One courier carried the missing square through all six stations. Recover the final sequence before the hour repeats.',
    rumor:'A square glint inside the tower seems to be the courier’s lens.',
    reveal:'The glint came from the map square. The service mirror finally shows the actual lens.',
    end:'The couriers borrowed an hour to ferry a frost-struck garden into spring. The city votes to share an hour every winter. For the first time the bell rings thirteen.',
    events:[
      [4,'Glass softens','The last mirror became as pliable as a sheet of paper.'],
      [1,'Roots return','The silver tree settled into its original pot.'],
      [5,'Letters read','Every letter began with the words “Please save our spring.”'],
      [2,'Square delivered','The delivery reader paired a shell sample with the aerial count.'],
      [3,'Voice answers','The tiny voice from the bell sang a spring melody. A stage light compared the aerials and lens.'],
      [0,'Hour restored','The map square slid behind the dial. The missing hour clicked into place.'],
    ],
  },
];

const scans=[[0,1],[4,2],[1,0],[3,2],[5,4],[0,4],[0,1],[3,5],[4,2],[2,3]];
// Pairs name the file to unlock and the station holding its prerequisite.
const locks=[[],[],[[0,2]],[[2,5]],[[5,0],[1,4]],[[4,2],[3,5]],
  [[4,3],[5,1]],[[0,1],[5,4],[2,3]],[[1,0],[3,4],[2,5]],[[2,5],[0,4],[3,2]]];
const rails=[[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,5],[0,4],[2,4]];
// Zero removes a line for the duration of this investigation.
const timetables=['111111100','111211102','212121110','112021211','201132110',
  '231221201','312230112','112032211','213322012','223031321'];
const limits=[14,13,17,17,18,18,21,18,21,22];

function freeze(value) {
  if(value&&typeof value==='object'){
    for(const v of Object.values(value))freeze(v);
    Object.freeze(value);
  }
  return value;
}
export const CASES=freeze(stories.map((story,stage)=>{
  const {name,brief,start,events,lab,rumor,reveal,end,who,masks}=story;
  const edges=rails.map(([a,b],i)=>[a,b,Number(timetables[stage][i])]).filter(e=>e[2]);
  const cards=events.map(([id,title,body])=>({id,title,body,requires:locks[stage].find(([a])=>a===id)?.[1]??-1}))
    .sort((a,b)=>a.id-b.id);
  const clues=[...scans[stage],lab].map((site,i)=>{
    const mask=masks[i];
    const statement=fact(mask,who);
    return {site,statement,checked:i===2,allows:CAST.map((_,j)=>fact(mask,j)===statement)};
  });
  // Assign clues independently of event order. IDs are geographical.
  const rules=sets[stage].map(([kind,a,b,gap],i)=>({
    site:cards[(i+stage+2)%cards.length].id,kind,a:events[a][0],b:events[b]?.[0]??-1,gap:gap??0,
  }));
  return {name,brief,start,edges,limit:limits[stage],lab,rumor,reveal,end,cards,clues,rules};
}));
export const card=(m,site)=>m.cards.find(c=>c.id===site);
export function describe(m,r) {
  const a=card(m,r.a).title,b=card(m,r.b)?.title;
  switch(r.kind){
    case 'before':return a+' happened before '+b+'.';
    case 'next':return b+' came immediately after '+a+'.';
    case 'first':return a+' was first.';
    case 'last':return a+' was last.';
    case 'gap':return 'Exactly '+(r.gap===1?'one event':r.gap+' events')+' between '+a+' and '+b+'.';
  }
}
export const objective=m=>'Trace '+m.cards.length+' events, check the tip and identify the courier.';
