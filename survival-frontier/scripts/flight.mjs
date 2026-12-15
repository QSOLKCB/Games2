// SPDX-License-Identifier: Apache-2.0
// Standalone hosted-path verification. Keep artifacts outside the package.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {serveSite} from '../../scripts/site-server.mjs';
import {verifyGame} from '../../scripts/cartridge-package.mjs';
import {game} from './package.mjs';
import {playCampaign,lifecycle} from '../../tests/cartridges/survival-frontier.mjs';
import * as device from '../../tests/farland-devices.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const mode=process.argv[2]??'campaign';
if(!['lifecycle','pad','campaign','touch','devices'].includes(mode))throw Error('Choose campaign, touch, pad, devices or lifecycle');
const version=await verifyGame(game);
const artifacts=resolve(process.env.GAMES2_ARTIFACT_DIR??'browser-artifacts/farland');
await mkdir(artifacts,{recursive:true});
const server=await serveSite({directory:game.root+'dist'});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
try{
  console.log(JSON.stringify({version,mode,browser:browser.version()}));
  const options={browser,artifacts,direct:server.url,url:server.url};
  if(mode==='devices')await device.farlandDevices(options);
  else if(mode==='lifecycle')await lifecycle(options);
  else await playCampaign(options,mode==='campaign'?'keyboard':mode);
  if(version!==await verifyGame(game))throw Error('Source changed during flight');
  console.log('PASS',mode);
}finally{
  await browser.close();await server.close();
}
