// SPDX-License-Identifier: Apache-2.0
import {ink,mint,rose,amber,lilac,white,line,poly,oval,box,shape,skyline,weather,station} from './art.js';
import {SITES} from './cases.js';
export {portrait} from './art.js';

export function center(i) {
  return {x:146+334*(i%3),y:133+270*Math.floor(i/3)};
}
export function hit(x,y) {
  for(let i=0;i<6;i++){
    const p=center(i);
    if(Math.abs(x-p.x)<=120&&y>=p.y-112&&y<=p.y+106)return i;
  }
  return -1;
}
function at(c,i,paint,...args) {
  const {x,y}=center(i);
  c.save();
  c.translate(x,y);
  paint(c,i,...args);
  c.restore();
}
function surface(c,w,h) {
  const canvas=c.canvas.ownerDocument?.createElement('canvas')??new OffscreenCanvas(w,h);
  canvas.width=w;canvas.height=h;
  const layer=canvas.getContext('2d');
  layer.lineCap='round';layer.lineJoin='round';
  return layer;
}

// The city layers are wider than the viewport so they can drift at
// different speeds. Only the latest weather and skyline are retained.
const backgrounds=new WeakMap();
function scenery(c,stage) {
  let layers=backgrounds.get(c);
  if(!layers){
    const stops=surface(c,960,540);
    for(let i=0;i<6;i++)at(stops,i,station);
    layers={stops:stops.canvas,sky:surface(c,1000,540),towers:surface(c,1000,540),stage:-1};
    backgrounds.set(c,layers);
  }
  if(layers.stage!==stage){
    skyline(layers.sky,stage,false);
    layers.towers.clearRect(0,0,1000,540);
    skyline(layers.towers,stage,true);
    layers.stage=stage;
  }
  return layers;
}

// The two diagonal express lines bend around the captions. Their fare
// markers sit on the same horizontal axis as the vertical service.
function route(a,b) {
  if(a>b)[a,b]=[b,a];
  const p=center(a),q=center(b);
  const dx=q.x-p.x,dy=q.y-p.y,diagonal=dx&&dy;
  const path=new Path2D();
  if(diagonal){
    const side=Math.sign(dx);
    path.moveTo(p.x,p.y+31);
    path.bezierCurveTo(p.x+side*222,p.y+31,q.x-side*222,q.y-31,q.x,q.y-31);
  }else{
    path.moveTo(p.x,p.y);
    path.lineTo(q.x,q.y);
  }
  return {path,x:p.x+dx/2,y:p.y+dy/2};
}
function rail(c,path,t) {
  for(const [w,col] of [[15,'#0d1023d9'],[10,'#53569c'],[7,'#b99aff'],[4,'#272d62']]){
    c.lineWidth=w;c.strokeStyle=col;c.stroke(path);
  }
  c.save();
  c.setLineDash([9,5,15,86]);
  c.lineDashOffset=-t*.044;
  c.strokeStyle='#e9faff';
  c.lineWidth=3.2;
  c.stroke(path);
  c.restore();
}
function fare(c,x,y,cost) {
  oval(c,x,y,22,22,ink,ink,3);
  oval(c,x,y,19,19,'#292748',lilac,3);
  c.fillStyle=white;
  c.font='bold 26px system-ui, sans-serif';
  c.fillText(String(cost),x,y,32);
}
function focus(c) {
  for(let i=0;i<4;i++){
    c.save();
    c.scale(i%2?-1:1,i<2?1:-1);
    const p=[-99,-112,-121,-112,-121,-90];
    line(c,p,ink,9);
    line(c,p,white,5);
    c.restore();
  }
}
function nameplate(c,i,v) {
  const here=v.at===i;
  if(v.cursor===i)focus(c);
  if(v.visited.includes(i)){
    oval(c,-89,-80,18,18,lilac,ink,3);
    line(c,[-98,-81,-92,-74,-80,-86],ink,4.5);
  }
  if(v.open.includes(i)){
    shape(c,'M76-70V-95H89L95-89H111V-70Q111-67 107-67H80Q76-67 76-70Z',amber,ink,3.5);
    line(c,[78,-85,109,-85],ink,2.5);
    line(c,[83,-77,93,-77],ink,3.5);
  }
  box(c,-111,55,222,48,13,ink,ink,3);
  box(c,-109,55,218,44,11,here?mint:'#15172e',here?white:'#a89ccd',2.6);
  if(here){
    shape(c,'M-86 91Q-104 71-86 65Q-68 71-86 91Z',ink);
    oval(c,-86,74,4,4,mint);
  }
  if(i===v.goal){
    const y=77+Math.sin(v.time*.004)*1.6;
    poly(c,[91,y-17,106,y,91,y+17,76,y],rose,ink,2.6);
    line(c,[91,y-8,91,y+1],ink,3.6);
    oval(c,91,y+7,2,2,ink);
  }
  c.font='bold 26px system-ui, sans-serif';
  c.fillStyle=here?ink:white;
  c.fillText(SITES[i],0,77,143);
}

export function draw(c,v) {
  c.save();
  c.textAlign='center';c.textBaseline='middle';
  c.lineJoin='round';c.lineCap='round';
  const {sky,towers,stops}=scenery(c,v.stage);
  const drift=Math.sin(v.time*.00025);
  c.drawImage(sky.canvas,-20+drift*6,0);
  c.drawImage(towers.canvas,-20+drift*17,0);
  weather(c,v.stage,v.time);
  const services=v.edges.map(([a,b,cost])=>({...route(a,b),cost}));
  for(const r of services)rail(c,r.path,v.time);
  c.drawImage(stops,0,0);
  for(const r of services)fare(c,r.x,r.y,r.cost);
  for(let i=0;i<6;i++)at(c,i,nameplate,v);
  c.restore();
}
