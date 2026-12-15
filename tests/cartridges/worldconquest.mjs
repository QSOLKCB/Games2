// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {MAPS} from '../../worldconquest/src/maps.js';
import {createGame,step,score,inspect} from '../../worldconquest/src/game.js';
import {plan} from '../worldlines-plan.mjs';
import {controlled,worldlinesDevices} from '../worldlines-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.worldconquest.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'worldlines-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'worldconquest');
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
    return {x:r.left+(100+152*(i%6)+76*(Math.floor(i/6)%2))*r.width/1040,y:r.top+(139+132*Math.floor(i/6))*r.height/684};
  },i);
  if(touch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
}
const press=(page,id,touch)=>touch?page.locator(id).tap():page.locator(id).click();
const storage=(page,k=key)=>page.evaluate(k=>localStorage.getItem(k),k);
const read=page=>page.evaluate(()=>({...document.documentElement.dataset}));

async function verify(page,s) {
  const {phase,tick,round,stage,skirmish,seed,style}=s;
  const {gold,grain,actions}=s.teams[0];
  const data=await read(page);
  for(const [k,v] of Object.entries({phase,tick,round,stage,skirmish,seed,style,gold,grain,actions,score:score(s,0)}))
    assert.equal(data[k],String(v),MAPS[stage].name+' '+k+' after '+tick+' orders');
}

async function route(page,s,artifacts,touch) {
  const stage=s.stage;
  await verify(page,s);
  for(const cmd of plan(stage)){
    const origin=cmd.from??cmd.at;
    if(origin!==undefined&&Number((await read(page)).selected)!==origin)await cell(page,origin,touch);
    if(cmd.type==='move'){
      await cell(page,cmd.to,touch);
      const data=await read(page);
      assert.equal(+data.selected,cmd.from);
      assert.equal(+data.target,cmd.to);
      assert.equal(+data.n,cmd.n);
      const q=inspect(s,0,cmd).contest;
      assert.equal(await page.locator('#chance').getAttribute('value'),String(q.wins));
      await verify(page,s);
      if(!touch&&!s.skirmish&&stage===0&&!s.tick)await picture(page,artifacts,'preview');
      await press(page,'#commit',touch);
    }else if(!touch&&cmd.type==='pass')await page.keyboard.press('KeyE');
    else await press(page,'#'+cmd.type+(cmd.with??''),touch);
    assert.ok(step(s,cmd));
    await verify(page,s);
    if(!touch&&stage===3&&s.tick===6)await picture(page,artifacts,'storm');
    if(!touch&&stage===6&&s.tick===5)await picture(page,artifacts,'pacts');
    if(stage===9&&s.tick===14)await picture(page,artifacts,touch?'touch-compact':'compact');
  }
  assert.equal(s.phase,'won');
  assert.equal(await storage(page),s.skirmish?null:String(stage+1));
  console.log(JSON.stringify({game:'Worldlines',stage:stage+1,input:touch?'touch':'keyboard/mouse',
    offline:true,phase:s.phase,round:s.round,tick:s.tick,score:score(s,0),draws:s.draws,skirmish:s.skirmish}));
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
      const reload=!touch&&stage===1;
      if(reload){
        await page.reload();
        await ready(page);
        assert.equal(await page.locator('#stage-choice').inputValue(),'1');
      }
      await press(page,stage===0||reload?'#start':'#advance',touch);
      await route(page,createGame(stage),artifacts,touch);
    }
    assert.ok(await page.locator('#advance').isHidden());
    await picture(page,artifacts,touch?'touch-clear':'clear');
    assert.equal(await page.locator('#start').textContent(),'Replay chart');
    await press(page,'#start',touch);
    const idle=createGame(9);
    await verify(page,idle);
    while(idle.phase==='playing'&&idle.tick<idle.limit){
      await press(page,'#pass',touch);
      assert.ok(step(idle,{type:'pass'}));
      await verify(page,idle);
    }
    assert.equal(idle.phase,'lost');
    await press(page,'#start',touch);
    await verify(page,createGame(9));
    assert.equal(await storage(page),'10');
    const audit=touch?await events.jsonValue():undefined;
    if(touch){
      assert.ok(audit.touch>0&&!audit.keyboard&&!audit.other);
      await events.dispose();
    }
    console.log(JSON.stringify({version,offlineWins:10,idleLoss:idle.tick,restarted:true,audit}));
  },touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{});
}

export async function playSkirmish(options) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    const click=id=>press(page,'#'+id,false);
    await click('custom summary');
    for(const raw of ['0','ABC','1.5','020','4294967296','12345678901']){
      await page.locator('#seed').fill(raw);
      await click('sail');
      assert.equal((await read(page)).phase,'ready');
      assert.match(await page.locator('#message').textContent(),/whole seed/);
    }
    const start=async(stage,seed,style)=>{
      await page.locator('#seed').fill(String(seed));
      await page.locator('#style').selectOption(style);
      await page.locator('#chart').selectOption(String(stage));
      await click('sail');
      const s=createGame(stage,{seed,style});
      await verify(page,s);
      return s;
    };
    await route(page,await start(0,417,'calm'),artifacts,false);
    assert.ok(await page.locator('#advance').isHidden());
    await click('back');
    assert.equal(await page.locator('#stage-choice').inputValue(),'0');
    assert.ok(await page.locator('#stage-choice option').nth(1).isDisabled());
    await click('custom summary');
    const s=await start(9,4294967295,'bold');
    await click('pass');
    assert.ok(step(s,{type:'pass'}));
    await verify(page,s);
    await click('restart');
    await verify(page,createGame(9,{seed:s.seed,style:s.style}));
    await click('back');
    await click('start');
    const match=createGame(0);
    await verify(page,match);
    const key=code=>page.keyboard.press(code);
    await cell(page,7);
    await click('commit');
    assert.ok(step(match,{type:'move',from:6,to:7,n:5}));
    await verify(page,match);
    await click('transfer');
    await cell(page,6);
    assert.ok(await page.locator('#chance').isHidden());
    await key('Minus');
    await key('Enter');
    assert.ok(step(match,{type:'move',from:7,to:6,n:3}));
    await verify(page,match);
    assert.equal((await read(page)).selected,'6');
    await key('KeyF');
    assert.ok(step(match,{type:'fort',at:6}));
    await verify(page,match);
    assert.ok(await page.locator('#market').isDisabled());
    await page.keyboard.down('KeyE');
    await page.keyboard.down('KeyE');
    await page.keyboard.up('KeyE');
    assert.ok(step(match,{type:'pass'}));
    await verify(page,match);
    assert.ok(await page.locator('#market').isDisabled());
    assert.equal(await storage(page),null);
  });
  console.log('Skirmish validation, practice win, isolation, restart and return passed');
}

export async function play(options) {
  await fromCabinet(options,'worldconquest','Worldlines',async page=>{
    for(const key of ['ArrowRight','Enter','Enter'])await page.keyboard.press(key);
    assert.equal((await read(page)).score,'2');
  });
  await worldlinesDevices(options);
  await playCampaign(options);
  await playSkirmish(options);
}
