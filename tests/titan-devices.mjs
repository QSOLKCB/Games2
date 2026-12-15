// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Solstice Wing.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,600], [1366,640], [1366,768], [1440,600], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('mech-sim/', url).href;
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

// Walking needs steering, the eight orders, the viewport and pause at once.
// The briefing, standby, manual and debrief may scroll vertically.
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
    const actions=['nav','link','track','pulse','ward','sprint','vent','center'];
    const required={
      briefing:['#stage-choice','#kits','#start','#briefing','#record','#sky'],
      playing:['#sky','#orders','#meters','#message','#pause','#chart','#stick','#timer',
        ...actions.map(op=>'[data-ride="'+op+'"]')],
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
        problems.push(['cab view clipped or distorted',r.width,r.height,r.bottom]);
      if(visible(document.querySelector('#dock')))problems.push('menu still visible');
      for(const node of document.querySelectorAll('#meters,#meters label,#orders,#message,#timer')){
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
    const controls=mode==='guide'?'dialog button':'nav a,button,select,#stick'+(mode==='playing'?',#sky':'');
    for(const el of document.querySelectorAll(controls)){
      if(!visible(el))continue;
      if(mode!=='playing')bring(el);
      const r=box(el),target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!fits(r)||!el.contains(target)||el.scrollWidth>el.clientWidth+1)
        problems.push([el.id||el.dataset.ride||el.tagName,r.x,r.y,r.right,r.bottom,target?.id]);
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
  const tap=id=>page.locator('#'+id).tap();
  const state=()=>page.evaluate(()=>({...document.documentElement.dataset}));
  const shot=name=>page.screenshot({path:join(artifacts,'titan-'+name+'.jpg'),quality:92,fullPage:true});
  const chart=page.locator('#chart');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    assert.equal((await state()).phase,'briefing');
    await layout(page,'briefing',issues);
    if(width===390){
      await shot('briefing');
      const picture=()=>page.locator('#sky').evaluate(el=>el.toDataURL());
      const before=await picture();
      await tap('chart');
      assert.equal((await state()).view,'chart');
      assert.ok((await picture())!==before,'the map must replace the briefing view');
      await tap('chart');
      assert.equal((await state()).view,'cockpit');
      assert.ok((await picture())===before,'switching back must restore the selected frame');
    }
    const index=width%3;
    await page.locator('#kits button').nth(index).tap();
    assert.equal((await state()).kit,String(index));
    assert.equal(await page.locator('#kits button').nth(index).getAttribute('aria-pressed'),'true');
    await tap('start');
    await page.clock.runFor(100);
    assert.equal((await state()).phase,'playing');
    await layout(page,'playing',issues);
    if(width===390||width===640)await shot('cab-'+width);
    assert.equal(await chart.textContent(),'Map');
    await tap('chart');
    assert.equal(await chart.textContent(),'Cab');
    assert.equal((await state()).view,'chart');
    if(width===640)await shot('chart-'+width);
    await tap('chart');
    assert.equal(await chart.textContent(),'Map');
    assert.equal((await state()).view,'cockpit');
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
    assert.equal((await state()).phase,'paused');
    await tap('restart');
    assert.equal((await state()).phase,'playing');
    assert.equal((await state()).tick,'0');
    await tap('pause');
    await tap('exit');
  }
  // Wait for high tide. Only the wall clock is advanced, with up to five
  // normal simulation steps per callback until a debrief appears.
  await tap('start');
  for(let i=0;i<50&&(await state()).phase==='playing';i++){
    for(let j=0;j<10;j++)await page.clock.fastForward(250);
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

export async function titanDevices(options){
  await controlled(options,viewports,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Titan Relay briefing, kits, cab and chart controls, pause, guide, restart and debrief passed at',sizes.length,'viewports');
}
