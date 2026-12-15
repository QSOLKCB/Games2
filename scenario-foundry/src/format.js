// SPDX-License-Identifier: Apache-2.0
export const W=9, H=7, CELLS=W*H, MAX_TEXT=1024;
export const LETTERS={'.':'Paper','#':'Press','~':'Pool','+':'Key','=':'Gate',
  o:'Seal','$':'Parcel','>':'Post',H:'Hare',S:'Squid',B:'Bear',M:'Moth'};
export const GOALS={stamp:'Seal trail',hold:'Colour guard',parcel:'Special delivery'};
export const EVENTS={calm:'Calm',flood:'High tide',gust:'Tailwind',hatch:'New brood'};
export const cells=Array.from({length:CELLS},(_,i)=>i);
export const validCell=i=>Number.isInteger(i)&&i>=0&&i<CELLS;
export const distance=(i,j)=>Math.abs(i%W-j%W)+Math.abs(Math.floor(i/W)-Math.floor(j/W));
export const neighbors=cells.map(i=>[i+1,i+W,i-1,i-W].filter(j=>validCell(j)&&distance(i,j)===1));

function requireThat(value,message) {
  if(!value)throw new RangeError(message);
}

// Structured data may also come from local code. Check descriptors before
// reading fields. Imported text never has methods, symbols or accessors.
export function record(value,keys) {
  if(value===null||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||
     Reflect.ownKeys(value).length!==keys.length)return false;
  return keys.every(k=>{
    const desc=Object.getOwnPropertyDescriptor(value,k);
    return desc?.enumerable && Object.hasOwn(desc,'value');
  });
}
const fields=['version','name','goal','rounds','quota','event','period','rows'];
const bounded=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
function connected(board,start,open) {
  const reach=new Set([start]);
  for(const i of reach)for(const j of neighbors[i]){
    if(board[j]!=='#'&&(open||board[j]!=='='))reach.add(j);
  }
  return reach;
}
export function validate(input) {
  requireThat(record(input,fields),'Use the eight Tide Press fields.');
  const {version,name,goal,rounds,quota,event,period,rows}=input;
  requireThat(version===1,'Only version 1 is supported.');
  requireThat(typeof name==='string'&&name.length<=32&&name.trim()===name&&
    /^[A-Za-z0-9][A-Za-z0-9 .!?'-]*$/.test(name),'Name the plate using 1–32 English letters, numbers or simple punctuation.');
  requireThat(typeof goal==='string'&&Object.hasOwn(GOALS,goal),'Select a known objective.');
  requireThat(typeof event==='string'&&Object.hasOwn(EVENTS,event),'Select a known event.');
  requireThat(bounded(rounds,3,20),'Allow 3–20 rounds.');
  requireThat(bounded(period,2,6),'Set the event interval to 2–6.');
  requireThat(event==='calm'||period<=rounds,'The first event must fit in the round limit.');
  requireThat(goal==='hold'?bounded(quota,1,rounds):quota===1,'Use 1 for a route, or 1 to the round limit for a guard.');
  requireThat(Array.isArray(rows)&&Object.getPrototypeOf(rows)===Array.prototype&&rows.length===H&&
    Reflect.ownKeys(rows).length===H+1,'Supply seven plain rows.');
  const copy=[];
  for(let i=0;i<H;i++){
    const line=Object.getOwnPropertyDescriptor(rows,i)?.value;
    requireThat(typeof line==='string'&&line.length===W&&[...line].length===W&&
      [...line].every(c=>Object.hasOwn(LETTERS,c)),'Each row needs nine valid symbols.');
    copy.push(line);
  }
  const board=copy.join('');
  const at=token=>cells.filter(i=>board[i]===token);
  const players=cells.filter(i=>'HSB'.includes(board[i]));
  requireThat(players.length>0&&[...'HSB'].every(k=>at(k).length<=1),'Place one to three different printers.');
  requireThat(bounded(at('M').length,1,8),'Place 1–8 moths.');
  requireThat(Boolean(at('=').length)===Boolean(at('+').length),'Gates and keys need each other.');
  if(goal==='parcel'){
    requireThat(at('>').length===1&&bounded(at('$').length,1,4)&&!at('o').length,
      'Use one post, 1–4 parcels and no seals for delivery.');
  }else{
    requireThat(!at('>').length&&!at('$').length&&bounded(at('o').length,goal==='hold'?3:1,9),
      'Remove mail and add '+(goal==='hold'?'3–9':'1–9')+' seals.');
    requireThat(goal!=='stamp'||at('o').length<=rounds*players.length,'Allow enough moves to visit all seals.');
  }
  const region=connected(board,players[0],true);
  requireThat(cells.every(i=>board[i]==='#'||region.has(i)),'Connect every floor tile, including pockets behind gates.');
  if(at('=').length)requireThat(players.some(i=>{
    const closed=connected(board,i,false);
    return at('+').some(k=>closed.has(k));
  }),'Put a key within reach before the gates open.');
  return Object.freeze({version,name,goal,rounds,quota,event,period,rows:Object.freeze(copy)});
}

export const encode=map=>JSON.stringify(validate(map),null,2);
export function decode(raw) {
  requireThat(typeof raw==='string'&&raw.length<=MAX_TEXT,'Import a scenario of at most 1,024 characters.');
  let data;
  try {data=JSON.parse(raw);} catch {throw new RangeError('Check the JSON syntax.');}
  const map=validate(data);
  // Eight flat properties, with no nested objects. Count real separators
  // so a duplicate field cannot disappear behind JSON's last value.
  const bare=raw.replace(/"(?:[^"\\]|\\.)*"/g,'');
  requireThat(bare.split(':').length===fields.length+1,'Remove duplicate fields.');
  return map;
}
