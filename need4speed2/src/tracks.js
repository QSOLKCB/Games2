// SPDX-License-Identifier: Apache-2.0
import {ScenicRoad, SCENIC_FORMAT} from '../vendor/vanillajs/modules/scenic3d/index.js';
import {clamp} from '../vendor/vanillajs/modules/math/index.js';

export const HALF=6.5;
export const VEHICLES=[
  // Cornering, braking and exit speed reward different lines.
  {name:'Kestrel',color:'#f45326',type:'Mid-engine · balanced',top:76,accel:24,braking:40,turn:11.5,grip:1.02},
  {name:'Sable',color:'#40cdcf',type:'Rally hatch · agile',top:69,accel:27,braking:47,turn:13,grip:1.16},
  {name:'Northstar',color:'#f7ce4c',type:'Grand tourer · top speed',top:84,accel:23,braking:34,turn:10.2,grip:.96},
  {name:'Axiom',color:'#d7dcf2',type:'Electric · fast launch',top:72,accel:31,braking:37,turn:10.8,grip:1},
];
export const SERIES=['Coastal League','Highland League'];

// [x,z,height,structure]. Run through two extra knots on either side so
// Catmull-Rom interpolation and the central tangents agree at the lap seam.
function circuit(name,weather,tip,trial,knots){
  const n=knots.length;
  const road=Array.from({length:n+5},(_,k)=>{
    const i=(k+n-2)%n, [x,z,y,structure='ground']=knots[i];
    const [ax,az]=knots[(i+n-1)%n],[bx,bz]=knots[(i+1)%n];
    const bank=clamp(((z-az)*(bx-x)-(x-ax)*(bz-z))/85000,-.09,.09);
    return {x,y,z,structure,bank,surface:'asphalt',id:'km-'+k,width:2*HALF};
  });
  const path=new ScenicRoad({format:SCENIC_FORMAT,version:1,name,profile:'high',seed:137,
    environment:'coast',road});
  const points=path.stations();
  const stride=(points.length-1)/road.slice(1).length;
  const start=2*stride,end=start+n*stride;
  // The game uses micrometre stations and nanoradian/metre bends.
  // Mesh normals remain exclusively on the presentation side.
  const metre=n=>Math.round(n*1e6)/1e6;
  const origin=points[start].distance,length=metre(points[end].distance-origin);
  const nodes=points.slice(start,end+1).map((p,i)=>{
    const [x,y,z]=p.center,[dx,dy,dz]=p.tangent;
    const before=points[start+i-1], after=points[start+i+1];
    const [u,,v]=before.tangent,[a,,b]=after.tangent;
    const curve=Math.atan2(u*b-v*a,u*a+v*b)/(after.distance-before.distance);
    const [rx,ry,rz]=p.right.map((value,index)=>(value-p.left[index])/(2*HALF));
    return {x,y,z,dx,dy,dz,rx,ry,rz,curve:Math.round(curve*1e9)/1e9,d:metre(p.distance-origin),
      structure:p.structure,surface:p.surface};
  });
  const at=d=>{
    const t=d<0?((d%length)+length)%length:d%length;
    let lo=0,hi=nodes.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(nodes[mid].d<=t)lo=mid;else hi=mid;
    }
    return lo;
  };
  function sample(d){
    if(!Number.isFinite(d))throw new RangeError('Track distance');
    const t=(d%length+length)%length;
    const i=at(t),p=nodes[i],q=nodes[i+1],f=(t-p.d)/(q.d-p.d);
    const lerp=k=>p[k]+f*(q[k]-p[k]);
    const dx=lerp('dx'),dy=lerp('dy'),dz=lerp('dz');
    const rx=lerp('rx'),ry=lerp('ry'),rz=lerp('rz');
    const forward=Math.hypot(dx,dy,dz),right=Math.hypot(rx,ry,rz);
    return {x:lerp('x'),y:lerp('y'),z:lerp('z'),
      dx:dx/forward,dy:dy/forward,dz:dz/forward,
      rx:rx/right,ry:ry/right,rz:rz/right,curve:lerp('curve'),
      structure:p.structure,surface:p.surface};
  }
  function bend(d){
    if(!Number.isFinite(d))throw new RangeError('Track distance');
    const t=d<0?(d%length+length)%length:d%length;
    const i=at(t),p=nodes[i],q=nodes[i+1];
    return p.curve+(q.curve-p.curve)*((t-p.d)/(q.d-p.d));
  }
  return {name,weather,tip,trial,length,nodes,sample,bend,laps:2};
}

const B='bridge',T='tunnel';
export const TRACKS=[
  circuit('Azure Strand','Clear','Tuck in behind a rival. Move out to pass before the headland.',44,[
    [0,0,7],[0,-99,7],[50,-177,9],[154,-197,10],[255,-149,8],[282,-29,8,B],
    [254,77,9,B],[171,150,10],[61,138,10],[4,88,8]]),
  circuit('Heather Run','Haze','Keep one smooth line through the linked moorland bends.',47,[
    [0,0,14],[-24,-84,21],[-1,-174,26],[89,-203,22],[162,-151,18],[276,-146,19],
    [328,-62,21],[281,32,19],[185,61,13],[116,140,18],[31,111,17]]),
  circuit('Copper Mesa','Dry heat','Brake on the canyon floor before the tunnel exit tightens.',48,[
    [0,0,12],[13,-100,13],[98,-157,16,T],[198,-151,20,T],[303,-176,18],[372,-106,17],
    [340,-31,11],[211,-3,7],[186,85,8],[100,151,10],[4,103,13]]),
  circuit('Lumen Port','Dusk','Carry speed over the elevated dock straight. Brake before the cranes.',53,[
    [0,0,6],[-6,-136,8],[41,-214,8],[162,-212,11,B],[302,-215,13,B],[374,-146,10],
    [302,-70,6],[221,-31,5],[258,72,6],[184,152,8],[75,133,7],[6,89,7]]),
  circuit('Verdant Steps','Mist','Trail the field uphill. The second valley hides a left bend.',54,[
    [0,0,22],[27,-97,18],[-14,-203,24],[64,-276,28],[166,-229,21],[203,-132,13,B],
    [303,-103,12],[384,-23,18],[331,62,24],[224,55,24],[137,143,16],[39,107,17]]),
  circuit('Silver Pass','Frost','A cold surface rewards early braking and a wide entry.',54,[
    [0,0,33],[-28,-99,25],[31,-188,23,T],[163,-227,25],[241,-174,30],[344,-185,32],
    [407,-91,28],[346,0,23],[243,-20,21],[166,21,26],[135,129,35],[39,126,36]]),
  circuit('Mosaic Bay','Sea breeze','Use the slipstream on both causeways. Guard the inside at the lighthouse.',56,[
    [0,0,12],[0,-129,13,B],[53,-244,13,B],[163,-263,10],[247,-182,7],[364,-193,9],
    [446,-122,8],[420,-12,9,B],[318,50,12,B],[196,15,15],[113,81,12],[53,165,10],[-14,113,11]]),
  circuit('Ember Ridge','Ashfall','Lift before the blind crest and brake into the lava tube.',59,[
    [0,0,27],[34,-122,38],[4,-237,30],[83,-315,27],[184,-276,32],[283,-325,33],
    [371,-247,24,T],[327,-151,23],[245,-69,28],[288,52,39],[213,155,34],[94,146,25],[0,101,20]]),
  circuit('Rainlight','Rain','Grip falls on wet asphalt. Brake in a straight line before turning.',62,[
    [0,0,8],[-20,-102,9],[11,-212,12,B],[131,-242,16,B],[265,-221,12],[337,-286,9],
    [434,-216,8],[392,-102,8],[267,-72,10,T],[224,12,10],[268,117,9],[167,193,9],[35,139,10]]),
  circuit('Crown Divide','Alpenglow','Plan two moves ahead through the summit esses and hold the final right.',65,[
    [0,0,24],[-41,-108,19],[0,-238,24],[93,-297,32],[192,-251,29],[303,-313,35],
    [417,-273,41],[433,-159,36],[335,-91,30,B],[301,13,27,B],[367,121,30],
    [281,201,37],[173,192,32],[112,92,24],[21,85,20]]),
];
export function grip(stage){return [1,.99,1,.97,.95,.86,.99,.94,.8,.98][stage];}
