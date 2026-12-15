// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {createGame,step} from '../immersive-fps/src/game.js';

// Recorded normal play from fresh briefings. WASD for advance, turn and
// retreat, Q/E for slides, F to operate, X pulse, B surge and C repair.
// Spaces separate waypoints. Every route also recovers the optional tape.
const records=[
  'eew sqqqqwwff wwdxxwwqqqq qqf',
  'qqww eeeess wweewwwff wqqqqwwqqssf wweexxxwweew seeww ssqqqqqqwwf',
  'xxwqqsf weeweeeessff wwqqqqwwqqwwwff seesseeeewww sssqqqqwweebwwwwqqqqww ssee eeeew wf',
  'ss wwwwwwwwqqq sseddxxwwbeewwwweef qqsssseeeeeexxxwwf wweeee qqqqssssssqssee eeexxxwwwwwwqq eessssf',
  'wwwwwwwwf qqqqf eessqssaxxwbwwwwwqqs weesff wqqwqqwf ddxxxwcqqwqqsssss wwqqxxxwwqqww eessssqqsseef',
  'wwqqxxwwwwee qqssqq eewwqqqqf bssssssqqf eeeesseewf seeddxxwwwwwwwwff ssssbeeeexxxwwww qqs weesssseessee wwwwqqww sseewwf',
  'wwees seeeewweesee sqq bwwqqqqf wwwweewwdxxwwwwqf essssscsssssqqf eewwaxxxwwwwqqwweewwqqff eessqqsseessee wweesseewwwweeww ssqqqqwwqqss wweef',
  'wwqqwwwf wqqbssssssssssssqqddxxwwwweeee qqqqssqqwwf ssqqww qqff eessqqddxxxww qqwwqqwwqqssbqqwwqqf eesseewweewwwwwww saxxxxxxwwqqww csseeeewwqqwwqq eesseewwf',
  'sssqqbssseesff sssqqqqf wwqqssf wwqqwweewweewwaxxwwwwqwwwwqqq eeesseewweeessssssqqf ssbeeessq ewweeessee wwwwww ssqqwwaxxxxxxwcweeeessss wwwwqqqqqqqqwqqwqqwwwwweewwweewweeeexxxwwee sseewwf',
  'ssssss ssbqqbssssff wwqqssqq wwqqssqqqqff eeeewwqqwweeeexxwwff bxxwwwwwwwwwww sssee qqwwwqqqq eeeessssssseewweess xxxwwqqssqqwwwwwwwqqqqwqqs sseeddxxxxxxwcweewwwf',
];
const orders={w:'up',s:'down',a:'left',d:'right',q:'port',e:'starboard',
  f:'use',x:'fire',b:'surge',c:'mend'};

export function playRoute(stage){
  const s=createGame(stage),inputs=[];
  const tick=cmd=>{inputs.push(cmd);step(s,cmd);};
  for(const code of records[stage].replaceAll(' ','')){
    const turn=s.turn;
    if(turn){tick({});tick({});}
    tick({op:orders[code]});
    assert.equal(s.turn,turn+1,stage+' '+code+' '+s.note);
  }
  assert.equal(s.phase,'won');
  assert.equal(s.logs,1);
  return {s,inputs};
}
