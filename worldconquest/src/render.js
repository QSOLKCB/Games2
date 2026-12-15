// SPDX-License-Identifier: Apache-2.0
import {ocean,ferry,province,banner,navy,gold,ivory,line,poly,oval,star} from './art.js';

const radius=88, halfWidth=76, width=1040, height=684;
export function center(i) {
  const row=Math.floor(i/6);
  return {x:100+152*(i%6)+halfWidth*(row%2),y:139+132*row};
}
export function hit(x,y) {
  for(let i=0;i<24;i++){
    const p=center(i),dx=Math.abs(x-p.x),dy=Math.abs(y-p.y);
    if(dx<=halfWidth&&2*dy/radius+dx/halfWidth<=2)return i;
  }
  return -1;
}
function at(c,i,paint,...args) {
  const {x,y}=center(i);
  c.save();
  c.translate(x,y);
  paint(c,...args);
  c.restore();
}

// Midpoint offsets, in chart pixels, route ferries through the straits.
// The southeast run from 9 bends twice to clear the headland at 16.
const bends={'1-4':-40,'7-15':51,'20-16':49,'7-19':28,'2-9':-55,'20-23':97,
  '8-4':43,'8-11':37,'7-10':-20,'10-15':-55,'14-9':-55,'14-16':-24};
function lane(c,pair,closed) {
  const a=center(pair[0]),b=center(pair[1]);
  const dx=b.x-a.x,dy=b.y-a.y;
  const key=pair.join('-');
  const bend=(bends[key]??-32)/Math.hypot(dx,dy);
  const x=a.x+dx/2-dy*bend,y=a.y+dy/2+dx*bend;
  const color=closed?'#ff907d':'#ffe09a';
  c.save();
  c.beginPath();
  c.moveTo(a.x,a.y);
  if(key==='9-22')c.bezierCurveTo(632,420,621,545,b.x,b.y);
  else c.quadraticCurveTo(x-dy*bend,y+dx*bend,b.x,b.y);
  c.strokeStyle=navy;
  c.lineWidth=8;
  c.stroke();
  c.setLineDash([2,10]);
  c.strokeStyle=color;
  c.lineWidth=5;
  c.stroke();
  c.setLineDash([]);
  if(key==='9-22')c.translate(657,494);
  else c.translate(x,y);
  ferry(c,closed);
  c.restore();
}
function ground(c,s) {
  c.lineCap='round';
  c.lineJoin='round';
  ocean(c,s.stage);
  s.lanes.forEach((pair,i)=>lane(c,pair,i===s.storm));
  for(const land of s.lands)if(land)at(c,land.id,province,land,s.stage);
}

// Retain just one chart per display, independent of hover and troop changes.
const charts=new WeakMap();
function relief(c,s) {
  const key=JSON.stringify([s.stage,s.lanes,s.storm,s.lands.map(p=>p&&[p.terrain,p.seat,p.building])]);
  let record=charts.get(c);
  if(!record){
    const canvas=c.canvas.ownerDocument?.createElement('canvas')??new OffscreenCanvas(width,height);
    canvas.width=width;
    canvas.height=height;
    record={canvas,key:null};
    charts.set(c,record);
  }
  if(record.key!==key){
    ground(record.canvas.getContext('2d'),s);
    record.key=key;
  }
  c.drawImage(record.canvas,0,0);
}

function points(r) {
  const w=r*halfWidth/radius;
  return [0,-r,w,-r/2,w,r/2,0,r,-w,r/2,-w,-r/2];
}
function highlight(c,color,dotted,time) {
  const outline=points(dotted?79:81);
  poly(c,outline,null,navy,dotted?7:10);
  if(dotted){
    c.setLineDash([9,9]);
    c.lineDashOffset=-time*.012;
  }
  poly(c,outline,null,color,dotted?4.4:6);
}
function corners(c) {
  for(let i=0;i<6;i++){
    const p=[-17,-75,0,-85,17,-75];
    line(c,p,navy,11);
    line(c,p,'#fffef2',6);
    c.rotate(Math.PI/3);
  }
}
function landmark(c) {
  oval(c,0,-52,19,19,navy,gold,2);
  star(c,0,-52,14.5,gold,ivory,1.6);
}
function flare(c,time) {
  for(let i=0;i<12;i++){
    const r=56+Math.sin(time*.02)*6;
    line(c,[0,r,0,r+11],navy,6);
    line(c,[0,r,0,r+11],ivory,3);
    c.rotate(Math.PI/6);
  }
}

export function draw(c,s,v) {
  c.save();
  c.lineCap='round';
  c.lineJoin='round';
  relief(c,s);
  for(const land of s.lands)if(land)at(c,land.id,banner,land.owner,land.units);
  for(const i of v.objectives)at(c,i,landmark);
  for(const i of v.picks)at(c,i,highlight,'#86ffe8',true,v.time);
  if(v.selected>=0)at(c,v.selected,highlight,'#fff1a1',false,v.time);
  if(v.target>=0)at(c,v.target,highlight,'#ffae47',false,v.time);
  for(const i of v.flash)at(c,i,flare,v.time);
  if(v.cursor>=0)at(c,v.cursor,corners);
  c.restore();
}
