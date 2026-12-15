// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {MAPS} from '../../scenario-foundry/src/scenarios.js';
import {createGame,step} from '../../scenario-foundry/src/game.js';
import {encode,decode} from '../../scenario-foundry/src/format.js';
import {SLOT} from '../../scenario-foundry/src/editor.js';
import {plan} from '../foundry-plan.mjs';
import {controlled,foundryDevices} from '../foundry-devices.mjs';
import {foundryMixed} from '../foundry-mixed.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.scenario-foundry.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'foundry-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'scenario-foundry');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null);
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct + '#campaign');
  await ready(page);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller.scriptURL), direct + 'service-worker.js');
  const files = manifest.files.filter(f => f.path !== 'service-worker.js');
  const installed = await page.evaluate(list => Promise.all(list.map(async ({path}) => {
    const response = await fetch(path);
    if (!response.ok) throw Error('Offline miss: ' + path);
    const body = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
    return {path, bytes:body.byteLength, sha256:Array.from(hash, x => x.toString(16).padStart(2,'0')).join('')};
  })), files);
  assert.deepEqual(installed, files);
  return manifest.version;
}

async function cell(page,i,touch=false) {
  const {x,y}=await page.locator('#board').evaluate((canvas,i)=>{
    canvas.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=canvas.getBoundingClientRect();
    return {x:r.left+(80+100*(i%9))*r.width/960,y:r.top+(80+100*Math.floor(i/9))*r.height/760};
  },i);
  if(touch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
}
const press=(page,id,touch)=>touch?page.locator(id).tap():page.locator(id).click();
const storage=(page,k=key)=>page.evaluate(k=>localStorage.getItem(k),k);
const read=page=>page.evaluate(()=>({...document.documentElement.dataset}));

async function verify(page,s,stage) {
  const {phase,tick,round,score}=s;
  const data=await read(page);
  for(const [k,v] of Object.entries({phase,tick,round,score,stage,custom:false}))
    assert.equal(data[k],String(v),s.name+' '+k+' after '+tick+' orders');
}

async function mission(page,stage,artifacts,touch) {
  const s=createGame(MAPS[stage]);
  await press(page,stage===0||(!touch&&stage===1)?'#start':'#advance',touch);
  await verify(page,s,stage);
  for(const cmd of plan(stage)){
    if(cmd.type==='pass'){
      if(touch)await press(page,'#pass',true);
      else await page.keyboard.press('KeyE');
    }else{
      if((await read(page)).selected!==cmd.role){
        if(touch)await page.locator('[data-role="'+cmd.role+'"]').tap();
        else await page.keyboard.press('Digit'+('HSB'.indexOf(cmd.role)+1));
      }
      assert.equal((await read(page)).selected,cmd.role);
      await cell(page,cmd.cell,touch);
    }
    assert.ok(step(s,cmd));
    await verify(page,s,stage);
    if(!touch&&stage===3&&s.tick===10)await picture(page,artifacts,'mail');
    if(!touch&&stage===8&&s.tick===5){
      await page.keyboard.press('KeyD');
      await picture(page,artifacts,'guard');
      await page.keyboard.press('KeyD');
    }
    if(stage===9&&s.tick===14)await picture(page,artifacts,touch?'touch-atlas':'atlas');
  }
  assert.equal(s.phase,'won');
  assert.equal(await storage(page),String(stage+1));
  console.log(JSON.stringify({game:'Scenario Foundry',stage:stage+1,input:touch?'touch':'keyboard/mouse',
    offline:true,phase:s.phase,round:s.round,tick:s.tick,score:s.score,tags:s.tags}));
}

export async function playCampaign(options,touch=false) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    const version=await install(page,context,direct);
    await picture(page,artifacts,touch?'touch-brief':'brief');
    const events=touch&&await page.evaluateHandle(()=>{
      const log={touch:0,other:0,keyboard:0};
      addEventListener('pointerdown',e=>{
        if(e.isTrusted&&e.pointerType==='touch')log.touch++;
        else log.other++;
      },true);
      addEventListener('keydown',()=>log.keyboard++,true);
      return log;
    });
    for(const stage of MAPS.keys()){
      if(!touch&&stage===1){
        await page.reload();
        await ready(page);
        assert.equal(await page.locator('#stage-choice').inputValue(),'1');
      }
      await mission(page,stage,artifacts,touch);
    }
    assert.equal(await page.locator('#advance').isHidden(),true);
    await picture(page,artifacts,touch?'touch-clear':'clear');
    assert.equal(await page.locator('#start').textContent(),'Replay chart');
    await press(page,'#start',touch);
    const idle=createGame(MAPS[9]);
    await verify(page,idle,9);
    while(idle.phase==='playing'&&idle.tick<idle.rounds){
      await press(page,'#pass',touch);
      assert.ok(step(idle,{type:'pass'}));
      await verify(page,idle,9);
    }
    assert.equal(idle.phase,'lost');
    await press(page,'#start',touch);
    await verify(page,createGame(MAPS[9]),9);
    assert.equal(await storage(page),'10');
    const audit=touch?await events.jsonValue():undefined;
    if(touch){
      assert.ok(audit.touch>0&&!audit.keyboard&&!audit.other);
      await events.dispose();
    }
    console.log(JSON.stringify({version,offlineWins:10,idleLoss:idle.tick,restarted:true,audit}));
  },touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{});
}

export async function play(options) {
  await fromCabinet(options,'scenario-foundry','Scenario Foundry',async page=>{
    await cell(page,31);
    assert.equal((await read(page)).score,'1');
  });
  await foundryDevices(options);
  await foundryMixed(options);
  await playCampaign(options);
  await playEditor(options);
}

export async function playEditor(options) {
  let exported;
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    const click=id=>page.locator('#'+id).click();
    const value=id=>page.locator('#'+id).inputValue();
    const tool=letter=>page.locator('[data-tool="'+letter+'"]').click();
    await click('workshop');
    assert.equal((await read(page)).phase,'editor');
    await page.locator('#name').fill('Copper Star');
    await page.locator('#event').selectOption('gust');
    await page.locator('#period').selectOption('3');
    await page.locator('#rounds').selectOption('8');
    await tool('.');
    for(const i of [13,17,61,31])await cell(page,i);
    for(const name of ['test','save','share'])assert.ok(await page.locator('#'+name).isDisabled());
    await click('undo');
    await tool('H');
    await cell(page,27);
    await click('save');
    await page.locator('#exchange summary').click();
    await click('share');
    exported=await value('code');
    assert.equal(exported,await storage(page,SLOT));
    const map=decode(exported);
    assert.deepEqual(map,{...MAPS[0],name:'Copper Star',rounds:8,event:'gust',period:3,
      rows:['...~~..#.','.#.......','..#..~M..','H...o....','..~.#..#.','.S..~.M..','..#......']});
    await picture(page,artifacts,'workshop');
    for(const invalid of ['{',exported.replace('Copper Star','<b>'),exported+' '.repeat(1024),
      exported.replace('{','{"rounds":99,'),JSON.stringify({...map,extra:true})]){
      await page.locator('#code').fill(invalid);
      await click('ingest');
      assert.match(await page.locator('#admission').textContent(),/Draft unchanged/);
      await click('share');
      assert.equal(await value('code'),exported);
      assert.equal(await storage(page,SLOT),exported);
    }
    await page.locator('#template').selectOption('2');
    await click('copy');
    assert.equal(await value('goal'),'hold');
    await click('load');
    await click('share');
    assert.equal(await value('code'),exported);
    await click('test');
    const opening=await read(page);
    assert.equal(opening.custom,'true');
    await cell(page,31);
    assert.equal((await read(page)).phase,'won');
    assert.equal(await storage(page),null);
    assert.equal(await page.locator('#advance').isHidden(),true);
    await click('workshop');
    assert.match(await page.locator('#admission').textContent(),/Cleared this session/);
    await page.locator('#name').fill('Red Star');
    assert.doesNotMatch(await page.locator('#admission').textContent(),/Cleared/);
    await page.reload();
    await ready(page);
    await click('workshop');
    await click('load');
    assert.equal(await value('name'),'Copper Star');
    await click('leave');
    await click('start');
    assert.equal((await read(page)).custom,'false');
    assert.equal(await storage(page),null);
  });

  await controlled(options,async({page,context,direct})=>{
    await install(page,context,direct);
    assert.equal(await storage(page,SLOT),null);
    await page.locator('#workshop').tap();
    await page.locator('summary').tap();
    await page.locator('#code').fill(exported);
    await page.locator('#ingest').tap();
    await page.locator('#test').tap();
    await cell(page,31,true);
    assert.equal((await read(page)).phase,'won');
    assert.equal(await storage(page),null);
    assert.equal(await storage(page,SLOT),null);
  },{isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  console.log('Scenario Foundry offline workshop, invalid import, local slot, cross-profile exchange and custom victories passed');
}
