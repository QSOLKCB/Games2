// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Titan Relay.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,600], [1366,640], [1366,768], [1440,600], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('voxel-sandbox/', url).href;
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

// The island and all fifteen action buttons must fit together. The briefing,
// handbook, creative file controls and results may scroll vertically.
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
    const actions=['up','left','right','down','raise','lower','turn','slice',
      'dig','build','craft','next','scan','cycle','prev'];
    const required={
      briefing:['#stage-choice','#start','#briefing','#record','#sky','#creative','#seed','#slot','#load','#restore'],
      playing:['#sky','#orders','#meters','#message','#pause',
        ...actions.map(op=>'[data-op="'+op+'"]')],
      workshop:['#resume','#restart','#exit','#slot','#save','#export'],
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
        problems.push(['island view clipped or distorted',r.width,r.height,r.bottom]);
      if(visible(document.querySelector('#dock')))problems.push('menu still visible');
      for(const node of document.querySelectorAll('#meters,#meters span,#orders,#message,#charge')){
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
  const shot=name=>page.screenshot({path:join(artifacts,'forge-'+name+'.jpg'),quality:92,fullPage:true});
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
    if(width===390||width===640)await shot('island-'+width);
    // Tap a different column on the same Y=4 plane from each camera angle.
    // At 390px also change height to catch a stale slice transform.
    const area=await sky.boundingBox();
    const touch=(u,v,y)=>page.touchscreen.tap(
      area.x+area.width*(480+27*(u-v))/960,
      area.y+area.height*(236+9*(u+v)-16*y)/540);
    for(let r=0;r<4;r++){
      const key=(width+height+r)%3;
      const x=[0,9,15][key],z=[15,3,0][key];
      const u=[x,15-z,15-x,z][r],v=[z,x,15-z,15-x][r];
      const current=await state();
      assert.equal(+current.rotation,r);
      await touch(u,v,+current.y);
      await page.clock.runFor(100);
      const cell=await state();
      assert.deepEqual([+cell.x,+cell.z],[x,z],[width,height,r,x,z].join('/'));
      if(width===390&&r===0){
        await press('raise');assert.equal(+(await state()).y,5);
        await shot('slice');
      }
      await press('turn');
    }
    const before=await state();
    await page.touchscreen.tap(area.x+4,area.y+5);
    await page.clock.runFor(100);
    const after=await state();
    assert.deepEqual([after.x,after.z,after.energy],[before.x,before.z,before.energy]);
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
    assert.deepEqual([reset.phase,+reset.x,+reset.y,+reset.z,+reset.rotation],['playing',2,4,4,0]);
    await tap('pause');
    await tap('exit');
  }
  // Check the creative file menu, then spend all ten moves on the first
  // vein. Restoring the collected amber leaves both sockets empty.
  await tap('creative');
  assert.equal((await state()).free,'true');
  await tap('pause');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await layout(page,'workshop',issues);
    if(width===390)await shot('workshop');
  }
  await tap('exit');
  await tap('start');
  for(let i=0;i<3;i++)await press('prev');
  assert.equal(+(await state()).id,4);
  for(let i=0;i<5;i++){await press('dig');await press('build');}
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

export async function forgeDevices(options){
  await controlled(options,viewports,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Forge Frontier briefing, all rotations, touch picking, pause, guide, restart, workshop and result passed at',sizes.length,'viewports');
}
