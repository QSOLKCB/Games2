// SPDX-License-Identifier: Apache-2.0
// Deterministic cabinet illustration. Write stdout to cabinet/assets/street-duel.svg.
import {headAtlas} from '../src/heads.js';

function profile(id,x,y,sign) {
  const {rgba}=headAtlas(id),paths=new Map();
  const pixel=(x,y)=>Buffer.from(rgba.buffer,(y*64+x)*4,4).toString('hex');
  for(let j=0;j<32;j++)for(let i=0;i<32;) {
    const start=i,c=pixel(i++,j);
    while(i<32&&pixel(i,j)===c)i++;
    if(!c.endsWith('ff'))continue;
    const rgb=c.slice(0,6);
    paths.set(rgb,(paths.get(rgb)||'')+'M'+start+' '+j+'h'+(i-start)+'v1H'+start+'Z');
  }
  return '<g transform="translate('+x+' '+y+') scale('+(sign*2)+' 2)">\n'+
    [...paths].map(([rgb,commands])=>'  <path fill="#'+rgb+'" d="'+commands+'"/>').join('\n')+'\n</g>';
}

console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" role="img" aria-label="Mica and Tama exchange rings over Ferry Lights" shape-rendering="crispEdges">
<defs>
  <linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="#22184f"/><stop offset=".47" stop-color="#f04c86"/><stop offset=".8" stop-color="#ffc069"/>
  </linearGradient>
</defs>
<path fill="url(#sky)" d="M0 0H160V90H0Z"/>
<circle cx="80" cy="39" r="31" fill="#ffca60"/>
<path fill="#fff2a6" d="M50 37A30 30 0 0 1 110 37Z"/>
<path fill="#ed5486" d="M46 39H114V40H46ZM46 44H114V46H46ZM46 50H114V53H46Z"/>
<path fill="#77366e" d="M0 52H51V41H56V57H64V50H69V53H76V47H84V55H93V39H100V54H124V42H160V90H0Z"/>
<path fill="#321d57" d="M0 69H49V56H56V73H66V58H72V65H76V60H89V70H99V57H111V66H160V90H0Z"/>
<path fill="#65ffe6" d="M69 60H70V63H69ZM77 62H86V64H77ZM96 43H98V49H96ZM75 22H77V24H75Z"/>
<path fill="#ff7f89" d="M91 13H92V16H91ZM71 31H80V32H71ZM59 72H72V73H59Z"/>
<path fill="#100d26" d="M0 59L23 50L61 67L71 90H0ZM160 46L127 56L103 73L98 90H160Z"/>
<path fill="#21d6d0" d="M0 71L13 59L50 67L65 90H53L37 73L33 90H0Z"/>
<path fill="#fb426c" d="M160 58L117 71L104 90H119L128 77L137 90H160ZM0 58L44 67L25 72L0 67Z"/>
<path fill="#65d4ff" d="M160 62L119 68L135 75L160 71Z"/>
${profile(0,-1,2,1)}
${profile(5,162,4,-1)}
<path fill="#100d26" d="M35 77L64 62L76 65L78 79L64 88L54 85L42 90H25ZM133 90L113 70L98 66L87 77L88 90Z"/>
<path fill="#21d6d0" d="M32 90L39 79L54 72L60 83L49 90ZM58 71L66 65L73 69V77L64 82Z"/>
<path fill="#fb426c" d="M124 90L108 74L104 84L115 90ZM92 89V78L99 71L106 74L101 87Z"/>
<g fill="none" stroke-width="3">
  <circle cx="69" cy="54" r="8" stroke="#21d6d0"/>
  <circle cx="92" cy="49" r="9" stroke="#ff4667"/>
</g>
<path fill="#ffffe3" d="M61 51H64V48H69V50H65V53H61ZM94 56H100V53H102V57H97V59H94ZM78 49L79 41L81 47L86 43L82 51L88 53L82 54L81 64L79 56L74 59L78 53L73 50Z"/>
</svg>`);
