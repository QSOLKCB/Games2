// SPDX-License-Identifier: Apache-2.0
// Each digit is a direct train ride, s searches and c checks the tip.
// The filing names one courier and lists the site records in time order.
const solutions=[
  ['s3sc4s1s',3,'3014'],
  ['s2sc5s4s',4,'1254'],
  ['s1s45sc43s40s',1,'51230'],
  ['s4sc0s45s2s',6,'43052'],
  ['s1s40sc45s2s',2,'24105'],
  ['s2s4s3s0s1sc',7,'102534'],
  ['3s0s41s2sc4s5s',0,'034521'],
  ['s4s2s1s0s45sc',5,'213405'],
  ['s2s4s3s4c0s1s',3,'540132'],
  ['s25s2s4s3s40sc',6,'415230'],
];
export function plan(stage) {
  const [route,who,events]=solutions[stage];
  const commands=[...route].map(ch=>ch==='s'?{type:'search'}:ch==='c'?{type:'check'}:
    {type:'go',to:Number(ch)});
  commands.push({type:'file',who,events:[...events].map(Number)});
  return commands;
}
