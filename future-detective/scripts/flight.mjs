// SPDX-License-Identifier: Apache-2.0
// Standalone hosted-path verification. Keep artifacts outside the package.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {serveSite} from '../../scripts/site-server.mjs';
import {verifyGame} from '../../scripts/cartridge-package.mjs';
import {game} from './package.mjs';
import {playCampaign,playTheory} from '../../tests/cartridges/future-detective.mjs';
import {cipherDevices} from '../../tests/cipher-devices.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const mode=process.argv[2]??'campaign';
if(!['campaign','touch','devices','theory'].includes(mode))throw Error('Choose campaign, touch, devices or theory');
const version=await verifyGame(game);
const artifacts=resolve(process.env.GAMES2_ARTIFACT_DIR??'browser-artifacts/cipher');
await mkdir(artifacts,{recursive:true});
const server=await serveSite({directory:game.root+'dist'});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
try{
  console.log(JSON.stringify({version,mode,browser:browser.version()}));
  const options={browser,artifacts,direct:server.url,url:server.url};
  if(mode==='devices')await cipherDevices(options);
  else if(mode==='theory')await playTheory(options);
  else await playCampaign(options,mode==='touch');
  if(version!==await verifyGame(game))throw Error('Source changed during flight');
  console.log('PASS',mode);
}finally{
  await browser.close();await server.close();
}
