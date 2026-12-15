// SPDX-License-Identifier: Apache-2.0
import {ink,teal,opal,paper,orange,gold,plum,frame,tile,splash,fixture,grain,printer,moth,parcel} from './art.js';

const x=i=>80+100*(i%9), y=i=>80+100*Math.floor(i/9);
function at(c,i,paint,...args) {
  c.save();
  c.translate(x(i),y(i));
  paint(c,...args);
  c.restore();
}

function ground(c,s) {
  c.lineCap='round';
  c.lineJoin='round';
  frame(c);
  for(let i=0;i<63;i++) at(c,i,tile,s.board[i],i);
  for(let i=0;i<63;i++) {
    const n=s.ink[i];
    if(n) at(c,i,splash,n,i,i%9<8&&s.ink[i+1]===n,s.ink[i+9]===n);
  }
  for(let i=0;i<63;i++) at(c,i,fixture,s.board[i],s.ink[i],s.open);
  grain(c);
}

// One backing image per board, replaced on edits, opening a gate, or
// changing the ink. Hover, cursor, pieces and previews are live layers.
const backings=new WeakMap();
function board(c,s) {
  const key=s.board+'|'+s.open+'|'+s.ink.join('');
  let cache=backings.get(c);
  if(!cache) {
    const canvas=c.canvas.ownerDocument?.createElement('canvas')??new OffscreenCanvas(960,760);
    canvas.width=960;
    canvas.height=760;
    cache={canvas,key:null};
    backings.set(c,cache);
  }
  if(key!==cache.key) {
    ground(cache.canvas.getContext('2d'),s);
    cache.key=key;
  }
  c.drawImage(cache.canvas,0,0);
}

function circle(c,x,y,r,fill,edge,w=2) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  if(fill) { c.fillStyle=fill;c.fill(); }
  if(edge) { c.strokeStyle=edge;c.lineWidth=w;c.stroke(); }
}
function mark(c,points,color,w) {
  c.beginPath();
  for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;
  c.lineWidth=w;
  c.stroke();
}
function nest(c,sealed) {
  c.translate(31,-34);
  c.rotate(.18);
  const body=sealed?teal:plum;
  for(const [x,y] of [[-7,1],[0,-4],[7,1]]) circle(c,x,y,5,sealed?opal:'#f3c3d0',body,2.5);
  mark(c,[-13,2,-7,7,6,7,13,2],paper,8);
  mark(c,[-13,2,-7,7,6,7,13,2],body,5);
  if(sealed) mark(c,[-8,-9,7,7],ink,3);
}
function vitality(c,u) {
  const w=u.max*13+4;
  c.fillStyle=ink;
  c.beginPath();
  c.roundRect(-w/2,30,w,15,7.5);
  c.fill();
  for(let j=0;j<u.max;j++) circle(c,13*(j-(u.max-1)/2),37.5,4,j<u.hp?'#91fcda':ink,j<u.hp?paper:'#ab877c',1.4);
}
function bundle(c) {
  c.save();
  c.translate(24,13);
  c.scale(.57,.57);
  parcel(c);
  c.restore();
}
function crew(c,u,t,editing) {
  c.save();
  if(u.done&&!editing) c.globalAlpha=.73;
  c.translate(0,t&&!u.done?Math.sin(t*.003+u.at)*1.45:0);
  printer(c,u,t);
  c.restore();
  if(editing) return;
  vitality(c,u);
  if(u.carrying) bundle(c);
  if(u.done) {
    circle(c,-30,-27,12,ink,paper,2);
    mark(c,[-36,-27,-32,-23,-24,-32],paper,3.2);
  }
}
function move(c,empty) {
  c.fillStyle='#00ad9a26';
  c.fillRect(-49,-49,98,98);
  if(empty) {
    circle(c,0,0,11,ink,paper,2);
    circle(c,0,0,7,'#30c8ad');
  } else {
    circle(c,33,34,10,ink,paper,2);
    circle(c,33,34,6,'#30c8ad');
  }
}
function threat(c) {
  c.fillStyle='#ff693728';
  c.fillRect(-48,-48,96,96);
  c.strokeStyle='#cc3524';
  c.lineWidth=3;
  c.setLineDash([9,6]);
  c.strokeRect(-46,-46,92,92);
  c.setLineDash([]);
  c.beginPath();
  c.moveTo(-44,-44);
  c.lineTo(-15,-44);
  c.lineTo(-44,-15);
  c.closePath();
  c.fillStyle=orange;
  c.fill();
  c.clip();
  for(let a=-54;a<-9;a+=10) mark(c,[a,-46,a+23,-18],ink,4);
}
function target(c) {
  c.save();
  c.fillStyle='#29e2b523';
  c.fillRect(-46,-46,92,92);
  c.setLineDash([17,8]);
  circle(c,0,0,43,null,paper,6);
  circle(c,0,0,43,null,teal,3.4);
  c.restore();
  for(let j=0;j<4;j++) {
    mark(c,[0,-47,0,-34],ink,6);
    mark(c,[0,-47,0,-34],opal,3);
    c.rotate(Math.PI/2);
  }
}
function selected(c) {
  c.fillStyle='#ffc4405c';
  c.fillRect(-47,-47,94,94);
  c.strokeStyle=ink;
  c.lineWidth=9;
  c.strokeRect(-44,-44,88,88);
  c.strokeStyle=gold;
  c.lineWidth=5;
  c.strokeRect(-44,-44,88,88);
}
function cursor(c) {
  for(let i=0;i<4;i++) {
    const corner=[-47,-22,-47,-47,-22,-47];
    mark(c,corner,ink,10);
    mark(c,corner,paper,7);
    mark(c,corner,orange,4.5);
    c.rotate(Math.PI/2);
  }
}
function flash(c,time) {
  const r=30+Math.sin(time*.016)*5;
  for(let j=0;j<8;j++) {
    mark(c,[0,r,0,r+10],ink,6);
    mark(c,[0,r,0,r+10],gold,3);
    c.rotate(Math.PI/4);
  }
}

export function draw(c,s,v) {
  c.save();
  c.lineCap='round';
  c.lineJoin='round';
  board(c,s);
  if(!v.editing) {
    for(const i of v.moves) at(c,i,move,s.board[i]==='.'&&!s.ink[i]&&!s.parcels.includes(i));
    for(const i of v.danger) at(c,i,threat);
    if(v.selected>=0) at(c,v.selected,selected);
    for(const i of v.targets) at(c,i,target);
    for(const i of v.flash) at(c,i,flash,v.time);
  }
  for(const u of s.crew) if(u.hp>0) at(c,u.at,crew,u,v.time,v.editing);
  for(const m of s.moths) at(c,m.at,moth,m.stunned,v.time);
  // A moth may end its move over undelivered mail.
  for(const i of s.parcels) at(c,i,s.moths.some(m=>m.at===i)?bundle:parcel);
  if(s.event==='hatch') for(const i of s.nests) at(c,i,nest,s.ink[i]===1);
  if(v.cursor>=0) at(c,v.cursor,cursor);
  c.restore();
}
