// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Forge Frontier.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,600], [1366,640], [1366,768], [1440,600], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('survival-frontier/', url).href;
  const context = await browser.newContext({viewport:{width:1280, height:850}, reducedMotion:'reduce', ...settings});
  try {
    const page = await context.newPage(), errors = [], external = [];
    page.on('pageerror', error => errors.push(error.message));
    context.on('request', request => {
      if (new URL(request.url()).origin !== new URL(address).origin) external.push(request.url());
    });
    const now = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now + 2000));
    await run({page, context, direct:address, artifacts});
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
  } finally { await context.close(); }
}

// The map and all fifteen action buttons must fit together. The briefing,
// handbook, journal controls and results may scroll vertically.
async function layout(page,mode,issues){
  const misses=await page.evaluate(mode=>{
    const problems=[];
    const root=document.documentElement;
    const visible=el=>el.getClientRects().length>0;
    const box=el=>el.getBoundingClientRect();
    const fits=r=>r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;
    const bring=el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    if(root.scrollWidth>innerWidth||root.clientWidth!==innerWidth)
      problems.push(['overflow',root.scrollWidth,root.clientWidth,innerWidth]);
    const actions=['left','right','up','down','use','eat','drink','camp','fire',
      'wrap','wait','rest','stop','kit','raft'];
    const required={
      briefing:['#stage-choice','#start','#briefing','#record','#sky','#creative','#seed','#load'],
      playing:['#sky','#orders','#meters','#message','#pause',
        ...actions.map(op=>'[data-op="'+op+'"]')],
      journal:['#resume','#restart','#exit','#save'],
      paused:['#resume','#restart','#exit'],
      guide:['dialog[open]','#close'],
      result:['#results','#reason','#score','#back','#start'],
    };
    for(const selector of required[mode]){
      const nodes=[...document.querySelectorAll(selector)].filter(visible);
      if(nodes.length!==1)problems.push([selector,nodes.length,'visible']);
    }
    if(mode==='playing'){
      const sky=document.querySelector('#sky');
      const r=box(sky);
      if(!fits(r)||Math.abs(r.width*9/16-r.height)>3&&getComputedStyle(sky).objectFit!=='contain')
        problems.push(['map clipped or distorted',r.width,r.height,r.bottom]);
      if(visible(document.querySelector('#dock')))problems.push('menu still visible');
      for(const node of document.querySelectorAll('#meters,#meters span,#orders,#message,#time,#vitals,#bag')){
        if(!fits(box(node))||node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)
          problems.push([node.id||node.textContent,'clipped',box(node).bottom,node.scrollWidth,node.clientWidth]);
      }
    }else if(mode==='guide'){
      const guide=document.querySelector('dialog');
      if(!fits(box(guide))||guide.scrollWidth>guide.clientWidth)problems.push('guide clipped');
      const last=guide.querySelector('p:last-child');
      bring(last);
      if(box(last).bottom>box(guide).bottom+1)problems.push('guide ending clipped');
    }else{
      for(const el of document.querySelectorAll('#dock p,#dock h2,#dock li')){
        if(!visible(el))continue;
        bring(el);
        if(!fits(box(el))||el.scrollWidth>el.clientWidth+1)problems.push([el.id,'clipped']);
      }
    }
    const controls=mode==='guide'?'dialog button':'nav a,button,select,#seed'+(mode==='playing'?',#sky':'');
    for(const el of document.querySelectorAll(controls)){
      if(!visible(el))continue;
      if(mode!=='playing')bring(el);
      const r=box(el),target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!fits(r)||!el.contains(target)||el.scrollWidth>el.clientWidth+1)
        problems.push([el.id||el.dataset.op||el.tagName,r.x,r.y,r.right,r.bottom,target?.id]);
    }
    return problems;
  },mode);
  if(misses.length){
    const {width,height}=page.viewportSize();
    issues.push([width+'×'+height,mode,...misses]);
  }
}

async function viewports({page,direct,artifacts}){
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  const issues=[];
  const state=()=>page.evaluate(()=>({...document.documentElement.dataset}));
  const shot=name=>page.screenshot({path:join(artifacts,'farland-'+name+'.jpg'),quality:92,fullPage:true});
  const tap=id=>page.locator('#'+id).tap();
  async function press(op){
    await page.locator('[data-op="'+op+'"]').tap();
    await page.clock.runFor(100);
  }
  const sky=page.locator('#sky');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    assert.equal((await state()).phase,'briefing');
    await layout(page,'briefing',issues);
    if(width===390)await shot('briefing');
    await tap('start');
    await page.clock.runFor(100);
    assert.equal((await state()).phase,'playing');
    await layout(page,'playing',issues);
    if(width===390||width===640)await shot('cove-'+width);
    await press('use');
    const gathered=await state();
    assert.deepEqual([+gathered.x,+gathered.z,+gathered.hour,+gathered.wood,gathered.tile],[2,5,1,3,"grass"]);
    // Pick the fruit on explored land. Tapping the distant dock in fog
    // or the west channel must spend neither travel time nor inventory.
    const area=await sky.boundingBox();
    const touch=(x,z)=>page.touchscreen.tap(
      area.x+area.width*(24+x*48)/960,area.y+area.height*(30+z*48)/540);
    await touch(4,5);
    await page.clock.runFor(500);
    const walked=await state();
    assert.deepEqual([+walked.x,+walked.z,+walked.hour],[4,5,3],width+'×'+height);
    for(const x of [14,0]){
      await touch(x,5);
      await page.clock.runFor(150);
      const rejected=await state();
      assert.deepEqual([rejected.x,rejected.z,rejected.hour,rejected.food,rejected.water],
        [walked.x,walked.z,walked.hour,walked.food,walked.water]);
    }
    await tap('help');
    await page.locator('dialog[open]').waitFor();
    const {tick}=await state();
    assert.ok(Number(tick)>0);
    await layout(page,'guide',issues);
    await tap('close');
    assert.equal((await state()).phase,'paused');
    await layout(page,'paused',issues);
    await page.clock.runFor(150);
    assert.equal((await state()).tick,tick);
    await tap('resume');
    assert.equal((await state()).phase,'playing');
    await layout(page,'playing',issues);
    await page.clock.runFor(100);
    assert.ok(Number((await state()).tick)>Number(tick));
    await tap('pause');
    await tap('restart');
    const reset=await state();
    assert.deepEqual([reset.phase,+reset.x,+reset.z,+reset.hour,+reset.hp],['playing',2,5,0,100]);
    await tap('pause');
    await tap('exit');
  }
  await tap('creative');
  assert.equal((await state()).free,'true');
  await tap('pause');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await layout(page,'journal',issues);
    if(width===390)await shot('journal');
  }
  await tap('exit');
  await tap('start');
  for(let i=0;i<24&&(await state()).phase==='playing';i++){
    await press('wait');
    if(i===4)await shot('dusk');
  }
  assert.equal((await state()).phase,'lost');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await layout(page,'result',issues);
    if(width===390)await shot('result');
  }
  await tap('back');
  assert.equal((await state()).phase,'briefing');
  assert.deepEqual(issues,[],JSON.stringify(issues));
}

export async function farlandDevices(options){
  await controlled(options,viewports,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Farland briefing, gathering, auto-walk, fog and water rejection, guide, pause, restart, wild journal and results passed at',sizes.length,'viewports');
}
