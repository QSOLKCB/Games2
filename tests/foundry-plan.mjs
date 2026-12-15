// SPDX-License-Identifier: Apache-2.0
// A literal transcript for each chart. Spaces end a round. A trailing
// slash scores a final colour guard after, never before, the moth turn.
const routes = [
  'H31,S48 S57,H32 H13,S59 S61,H17',
  'H2,B36,S47 S57,B54,H29 H22,B56,S59 S59,B58,H34 H8,B60,S59 S61,B62',
  'S12,B48 B50,S22 S23,B51/',
  'H38,B48,S29 S11,B40,H41 H51,B32,S21 S22,B24,H35 H8,B6,S24 S26,B24,H7 H23,B22,S8',
  'S21,H59,B47 B45,H41,S3 S4,H35,B27 B18,H44,S3 S4,H61,B10 B0,H33,S4 S4,H14,B9 B19,H8',
  'S31,B25 B26,S29 S20,B17 B17,S18 S18,B17 B17,S27 S36,B17/',
  'S36,H18,B55 B47,H0,S54 S56,H3,B39 B21,H5,S58 S59,H8,B13 B14,H35,S41 S51,H42,B6 B8,H35,S43 S43,H7,B17 B17,H8',
  'H19,B56,S51 S42,B55,H1 H18,B47,S44 S26,B49,H36 H38,B51,S8 S8,B61',
  'H45,S52,B50 B48,S53,H27 H27,S44,B50 B48,S35,H27 H27,S35,B50 B50,S34,H27 H27,S33,B48/',
  'H36,S39,B49 B58,S31,H39 H22,S32,B50 B42,S23,H25 H8,S24,B44 B42,S24,H14 H22,S14,B41 B31,S23,H12 H0,S23,B30 B22,S23,H3 H21,S25,B12 B11,S25,H22',
];
export function plan(stage) {
  return routes[stage].split(/([ /])/).filter(Boolean).flatMap(part=>
    part===' '||part==='/'?[{type:'pass'}]:
      part.split(',').map(move=>({type:'move',role:move[0],cell:Number(move.slice(1))})));
}
