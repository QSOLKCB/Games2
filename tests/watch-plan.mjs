// SPDX-License-Identifier: Apache-2.0
import {createGame,order,step,denied,demand} from '../bridge-command/src/game.js';

// Dispatch at most one order per decision through the same admissions
// as the officer buttons. Use the current task and available actions.
export function choose({course,goal,target,shield,hull,field,kind,progress,need,power,available}){
  if(target!==goal)return 'goal';
  if(course!==goal)return 'course';
  if(need!==-1&&power[need]<3)return 'focus'+need;
  if(need===-1&&power.some(n=>n!==2))return 'equal';
  if(available.includes('ward')&&!field&&
    (kind==='anomaly'&&progress>=30&&progress<50||shield<49))return 'ward';
  if(available.includes('pulse'))return 'pulse';
  if(available.includes('scan'))return 'scan';
  if(available.includes('patch')&&(hull<75||shield<30))return 'patch';
  if(available.includes('ping'))return 'ping';
  return null;
}

export function playRoute(stage,period=5){
  const s=createGame(stage),inputs=[];
  while(s.phase==='playing'&&s.tick<s.limit){
    if(s.tick%period===0){
      const need=demand(s),power=s.power;
      const {course,goal,target,field,ship:{shield,hull}}=s;
      const {kind,progress}=s.sites[goal];
      const available=['pulse','ward','patch','scan','ping'].filter(op=>!denied(s,{op}));
      const op=choose({course,goal,target,field,shield,hull,kind,progress,need,power,available});
      if(op){
        const cmd=op.startsWith('focus')?{op:'focus',id:need}:{op};
        if(!order(s,cmd))throw Error('Order rejected '+op);
        inputs.push({tick:s.tick,cmd});
      }
    }
    if(!step(s))throw Error('Clock stopped');
  }
  return {s,inputs};
}
