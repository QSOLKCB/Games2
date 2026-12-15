// SPDX-License-Identifier: Apache-2.0
// Each token is one wave. The first craft sets the formation, not its size.
// D scout drone, F interceptor, T anchored turret, C capital ship, * survivor.
const leg = (scene, line) => ({scene, waves: line.split(' ')});
export const MISSIONS = [
  {
    name:'Sunward Run', body:'Oris', color:'#fe9656', goal:18, period:125,
    story:'Oris is going dark. Open a lane for the first evacuation barges.',
    entry:leg('orbit','D DD F* DF DDD'),
    port:leg('belt','DD FD D*D FDF'),
    starboard:leg('forge','DFD TT F*F CDD'),
    exit:leg('spire','TT FD* FDD TT CF')
  },
  {
    name:'Quartz Wake', body:'Calyx', color:'#52c8f2', goal:22, period:120,
    story:'Escort the miners through the debris of a shattered moon.',
    entry:leg('belt','FD DD* FFF TDT DDF'),
    port:leg('orbit','TF DFF TD* CDD'),
    starboard:leg('cut','TT FTF TT* CTF'),
    exit:leg('belt','DDD FT* FFD CDD TDT CF')
  },
  {
    name:'The Harrow', body:'Vesper', color:'#c98cff', goal:21, period:125,
    story:'A claw carrier holds the low docks. Break all three seals to free the fleet.',
    entry:leg('forge','TT DFD F*D TTF CDD'),
    port:leg('spire','FDF D*D TT DDD'),
    starboard:leg('cut','TTT FF*D TFT CFF'),
    exit:leg('orbit','FTD TF* CDD FFF'), boss:'Harrow'
  },
  {
    name:'Copper Divide', body:'Nacre', color:'#ff754a', goal:28, period:112,
    story:'Clear the copper mills before their spillways flood the central trench.',
    entry:leg('cut','TT TDT D*F TTT FTDF'),
    port:leg('forge','DFT FF* CDD FT TDF'),
    starboard:leg('belt','CFF DDDD FF*F CTD CDF'),
    exit:leg('cut','FTD TTT FT* FTF DDDD CTD CFF')
  },
  {
    name:'Signal Bloom', body:'Lacuna', color:'#49edbf', goal:31, period:108,
    story:'Reach the old beacon towers to transmit a map of the evacuation lanes.',
    entry:leg('spire','FD FDF DFD* TDT CFF DDDD'),
    port:leg('orbit','DDT FC D*DD DFFD TFF'),
    starboard:leg('forge','TTF DCT TFT* FFFF CTF'),
    exit:leg('spire','CTD FTF DD*D FDT TFDT TTT CFF')
  },
  {
    name:'Sixfold Sun', body:'Kota', color:'#ffd062', goal:27, period:111,
    story:'Strip the six vanes of the roaming collector and return daylight to Kota.',
    entry:leg('orbit','DDF TDT FDF* CDF DDDT FTF'),
    port:leg('belt','FDF DD*D TT FFD CDD'),
    starboard:leg('spire','TTT CDF TDF* CFT FFFF'),
    exit:leg('forge','TFT FT*D CTD TTT CFF'), boss:'Heliostat'
  },
  {
    name:'Black Ice', body:'Rime', color:'#76a4ff', goal:35, period:102,
    story:'Trace the cold wake of the missing tugs through a fast ice drift.',
    entry:leg('belt','FDDF DDT FFF* CDD FFDF DTTD'),
    port:leg('cut','TTT F*DT DDFF TFDT FDDF CTD'),
    starboard:leg('orbit','CFF TDTF CDF* CTT FFFF CDF'),
    exit:leg('belt','FDFD CDT TDT* FFFF DCTF DDTT CTF')
  },
  {
    name:'Emberworks', body:'Ravel', color:'#f8526d', goal:38, period:100,
    story:'Cut a corridor through the furnace fleet as the last foundry spins down.',
    entry:leg('forge','CTD TTDF DDF* TTT CFT TDFD'),
    port:leg('spire','FTF CC D*DDT FFDF TDT CFT'),
    starboard:leg('belt','DDFF CFT CFF* TFTF CCF FFFF'),
    exit:leg('cut','TTFF TDTT CTF FD*DF DCTD TTC FFFD CFF')
  },
  {
    name:'Twin Horizon', body:'Ys', color:'#53e0ea', goal:34, period:104,
    story:'Silence the twin pylons twisting the horizon above the polar launchers.',
    entry:leg('spire','TTF CDF TF*F TDDD CTD FFTF'),
    port:leg('cut','TTT DFD* FTTD FDDF CTD'),
    starboard:leg('forge','CCF DFTF TTT* CDFD CFF'),
    exit:leg('spire','CFT FTTF DDF* CDDT FFDF CTF'), boss:'The Twins'
  },
  {
    name:'The Last Arc', body:'Solace', color:'#ff9961', goal:40, period:100,
    story:'Every convoy has reached Solace. Bring down the flagship to close the arc.',
    entry:leg('orbit','DFTF CFT FF*FF TDDD CCF FTTF'),
    port:leg('forge','TTDF CDD FDT* TFDF CFF FTDT'),
    starboard:leg('cut','CCF TTFT CTF* FFFF CCT CTFD'),
    exit:leg('belt','FDFD TTT DFT*F CDFD FFDF CCT CFF'), boss:'Regent'
  }
];

export const SCENES = {
  orbit:'Orbital array', belt:'Debris field', forge:'Smelter', spire:'Beacon chain', cut:'Spillway'
};
export const brief = m => 'Defeat ' + m.goal + ' hostiles' + (m.boss ? ' and defeat ' + m.boss : '') + '.';
export const track = s => {
  const m = MISSIONS[s.stage];
  if (s.leg === 1) return s.route === 1 ? m.starboard : m.port;
  return s.leg === 0 ? m.entry : m.exit;
};
