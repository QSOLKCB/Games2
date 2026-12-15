// SPDX-License-Identifier: Apache-2.0
// Each chart lists actual player orders. Transfers and contests both
// use origin-destination-count, including unsuccessful attempts.
const routes = [
  "6-7-5 7-8-4 8-2-3 pass 8-14-1 recruit6 recruit6 pass 6-13-4 13-14-3",
  "0-1-5 1-7-4 7-15-3 pass 15-16-2",
  "pact1 market6 sell pass pact2 6-1-5 6-7-2 pass 7-19-1 market7 market19 pass pact1 recruit19 recruit19 pass",
  "6-13-5 13-14-4 13-14-2 pass 13-14-1 recruit14 recruit14 pass 14-19-4 recruit14 buy pass recruit19 19-20-5 recruit14 pass recruit14 20-23-3 buy pass 14-7-6 7-2-5 recruit2 pass recruit2 2-9-8 9-16-6",
  "market19 recruit19 sell pass 19-13-7 13-6-6 13-6-3",
  "recruit0 0-1-7 recruit1 pass 1-6-8 6-7-7 7-8-5 pass recruit8 8-4-6 4-5-5 pass",
  "pact3 23-22-5 market22 pass pact2 22-20-4 20-14-3 pass recruit14 14-7-4 7-6-2 pass recruit7 6-0-1 market20 pass market14 market23 7-6-2 pass",
  "12-13-5 13-6-4 recruit6 pass 6-1-5 recruit1 1-7-6 pass 7-13-5 13-18-4 13-14-2 pass recruit1 recruit13 13-18-2 pass recruit14 recruit1 recruit1 pass recruit14 recruit14 recruit14 pass 14-16-9 16-10-8",
  "18-12-5 12-14-4 14-15-3 pass recruit15 recruit15 15-9-6 pass recruit15 recruit15 9-4-5 pass 4-2-4 recruit2 2-7-5 pass recruit7 recruit2 7-1-5 pass 15-20-4 recruit7 7-6-4 pass 6-7-3 20-22-3",
  "recruit0 0-1-7 1-6-6 pass recruit6 recruit6 6-12-9 pass 12-18-8 12-18-4 recruit18 pass recruit18 recruit18 18-19-8 pass 19-13-7 recruit13 13-14-7 pass 14-20-6 20-21-5 21-22-4 pass 22-23-3",
];

export function plan(stage) {
  return routes[stage].split(' ').map(token=>{
    if(token.includes('-')){
      const [from,to,n]=token.split('-').map(Number);
      return {type:'move',from,to,n};
    }
    const [,type,place]=/^([a-z]+)([0-9]*)$/.exec(token);
    if(!place)return {type};
    return type==='pact'?{type,with:Number(place)}:{type,at:Number(place)};
  });
}
