// SPDX-License-Identifier: Apache-2.0
import {createRoadCurve} from '../vendor/vanillajs/modules/road-arcade/index.js';

export const HALF = 5.5;
export const DRIVERS = [
  ['Pip', 'red panda', '#f44c3a'], ['Mallow', 'rabbit', '#ed83ba'],
  ['Brin', 'frog', '#68cc67'], ['Quill', 'hedgehog', '#aa82dc'],
  ['Taffy', 'tiger', '#ffad24'], ['Bay', 'otter', '#43c3df'],
].map(([name,animal,color]) => ({name,animal,color}));
export const CUPS = ['Orchard Cup', 'Lantern Cup'];

// Bends in thousandths per metre. Features are independent for each kart,
// so a busy pack never denies the last driver a pick-up.
function course(name,tip,span,bends,gifts,pads,mud) {
  const road = createRoadCurve(bends.map(n=>n/1000), {segmentLength:span});
  const features = [];
  function rows(kind,list,width) {
    for (const [at,x,w=width] of list) features.push({kind,at,x,width:w});
  }
  rows('gift',gifts,2.6);
  rows('pad',pads,3.3);
  rows('mud',mud,3.2);
  features.sort((a,b)=>a.at-b.at);
  return {name,tip,road,features,laps:2};
}
export const TRACKS = [
  course('Clover Common','Steer into the long right. Aim for the mint speed strips.',65,
    [0,0,23,26,0,-24,-21,0,19,0],
    [[67,0,3.6],[313,2],[508,-2]],[[120,0],[276,2],[455,-2],[592,0]],[]),
  course('Apricot Quay','Cut across the pier before the double left.',68,
    [0,-20,-28,8,23,0,32,-4,-25,-12,0],
    [[70,-2],[218,0],[506,2]],[[134,-2.7],[304,2.4],[451,0],[631,-2]],[[330,-2],[578,1.6]]),
  course('Honeycomb Hill','Drift through the long climb. Release for a burst.',70,
    [0,14,31,33,24,0,-18,9,-31,-26,0],
    [[65,1],[285,2.8],[435,-2.6],[691,0]],[[189,2],[360,-2],[560,-2.6],[724,2]],[[230,-2],[470,1],[646,-3]]),
  course('Lily Lagoon','Weave around the mud on the alternating banks.',67,
    [0,-16,-27,35,17,-32,12,25,-36,5,21,0],
    [[69,0],[292,2.8],[528,0]],[[146,-3],[227,3],[384,-2],[581,-2.5],[733,2]],
    [[120,2],[253,-2],[360,2],[455,-2],[642,1.8]]),
  course('Kiteworks','Bank a drift for each hairpin. Save a bubble for the bend.',72,
    [0,0,35,38,0,-26,-36,0,20,20,-35,0],
    [[72,0],[273,-2],[441,0],[641,2.8]],[[146,2],[307,0],[537,-3],[699,2],[787,-3]],
    [[192,0],[406,1],[608,-2.4],[752,1.5]]),
  course('Maple Mill','Take the outside speed strips on the sweeping turns.',70,
    [0,-25,-41,-35,9,32,0,23,36,-18,-34,-9,0],
    [[72,-1],[235,2],[443,-3],[605,2],[805,-2]],[[145,3],[331,2],[496,-3],[657,3],[861,0]],
    [[106,-3],[267,-1],[390,0],[547,1.4],[705,-1],[782,2]]),
  course('Glacier Bells','Straighten up early between the short icy switchbacks.',62,
    [0,28,40,-40,-18,39,0,-38,39,24,0,-24,-39,21,0],
    [[74,1.8],[229,-3],[376,0],[608,2],[775,-2]],[[130,3],[301,2],[488,-3],[652,3],[889,0]],
    [[182,0],[336,-1.8],[417,2],[547,-1.5],[692,0],[819,2.7]]),
  course('Cactus Carnival','Choose a side at the split strips. Cut back for the boxes.',80,
    [0,0,-37,-42,-25,0,35,42,18,-31,39,0,-28,0],
    [[80,0],[269,-3],[448,1],[693,-2],[843,3],[1004,-2]],
    [[146,-3],[146,3],[324,-3],[500,-2],[627,3],[788,0],[929,3],[1075,0]],
    [[146,0,2],[238,2],[378,0],[528,2],[600,-3],[736,1],[895,-2],[978,2]]),
  course('Glowcap Grove','Commit early to the apex. Slip past the central mud beds.',73,
    [0,-21,-44,0,29,-26,44,34,0,-24,-45,0,38,-35,28,0],
    [[68,-2],[216,1],[415,0],[582,3],[822,-3],[1016,2]],
    [[158,-2.8],[304,3],[478,3],[675,-2],[776,-3],[909,2.7],[1100,0]],
    [[119,2],[254,0],[375,0],[514,0],[627,0],[742,1],[859,-1],[965,0],[1070,3]]),
  course('Starlight Summit','Join the linked bends with short drifts, then sprint home.',75,
    [0,26,44,-37,-45,0,45,36,0,-30,40,-42,0,-46,-30,18,41,0],
    [[68,2],[288,-2],[426,1],[636,-2],[811,1],[1033,-3],[1200,2]],
    [[150,3],[239,-3],[369,-3],[510,3],[685,-2],[775,3],[908,-2.8],[1090,-3],[1261,3]],
    [[108,-2],[210,1.7],[315,2],[466,0],[554,-1],[665,2],[742,-2],[838,1],[963,2],[1144,0],[1296,-1]]),
];
