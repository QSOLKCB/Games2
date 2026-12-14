// SPDX-License-Identifier: Apache-2.0
// Independently seeded fixtures. The player keeps their chosen crew difficulty.
export const ROUNDS = [
  ['Qualifying', 4, 120], ['Morning shift', 6, 150], ['Short circuit', 5, 90],
  ['Noon heat', 8, 180], ['Overtime', 10, 240], ['Sprint', 7, 100],
  ['Quarterfinal', 12, 210], ['Semifinal', 15, 240], ['Night rush', 10, 135],
  ['Championship', 20, 300],
].map(([name,scoreLimit,seconds],i)=>({name,scoreLimit,durationTicks:seconds*60,seed:7243+7919*i}));

export function matchOptions({match,difficulty},round) {
  if(match==='league'){
    if(!Number.isInteger(round)||!ROUNDS[round])throw new RangeError('Unknown fixture');
    const {scoreLimit,durationTicks,seed}=ROUNDS[round];
    return {difficulty,scoreLimit,durationTicks,seed};
  }
  if(match==='marathon')return {difficulty,scoreLimit:25,durationTicks:18000};
  if(match==='quick')return {difficulty,scoreLimit:3,durationTicks:7200};
  if(match==='arena')return {difficulty,scoreLimit:8,durationTicks:10800};
  throw new RangeError('Unknown match');
}
