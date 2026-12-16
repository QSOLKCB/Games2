// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Entry Protocol.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,600], [1366,640], [1366,768], [1440,600], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('boomer/', url).href;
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

// A run needs the scene, all ten controls and pause at once.
// The briefing, guide, pause menu and results can scroll vertically.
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
    const actions=['up','down','left','right','port','starboard','fire','dash','swap','map'];
    const required={
      briefing:['#stage-choice','#start','#briefing','#record','#sky'],
      playing:['#sky','#orders','#meters','#message','#pause','#timer','#tone','#vitals','#ability','#films',
        ...actions.map(op=>'[data-ride="'+op+'"]')],
      paused:['#resume','#restart','#exit'],
      guide:['dialog[open]','#close'],
      result:['#results','#reason','#review','#score','#back','#start'],
    };
    for(const selector of required[mode]){
      const nodes=[...document.querySelectorAll(selector)].filter(visible);
      if(nodes.length!==1)problems.push([selector,nodes.length,'visible']);
    }
    if(mode==='playing'){
      const sky=document.querySelector('#sky');
      const r=box(sky);
      if(!fits(r)||Math.abs(r.width*9/16-r.height)>3&&getComputedStyle(sky).objectFit!=='contain')
        problems.push(['stage clipped or distorted',r.width,r.height,r.bottom]);
      if(visible(document.querySelector('#dock')))problems.push('menu still visible');
      const fields=['timer','tone','films','vitals','ability','message'].map(id=>document.getElementById(id));
      const original=fields.map(node=>node.textContent);
      const targets=[sky,...document.querySelectorAll('[data-ride],#pause')];
      const bounds=targets.map(box);
      // A second touch must land where the button was when the first
      // finger went down. Exercise label wrapping with the clock paused.
      // Include the full two-digit key count and active dash readout.
      try{
        for(const labels of [
          original,
          ['1:28','Winter','11/11 keys','HP 100','Mana 100 · Dash active','Break Idols and Titans · find gold keys'],
          ['0:04','Shard','2/2 keys','HP 1','Mana 0 · Dash ready','All keys · enter the green rift'],
          ['4:00','Briar','0/11 keys','HP 100','Mana 100 · Dash 2.0s','Hidden vault · claim the relic'],
          ['0:12','Winter','5/6 keys','HP 91','Mana 4 · Dash 1.1s','Low mana · next cast uses Shard'],
        ]){
          fields.forEach((node,i)=>{node.textContent=labels[i];});
          for(const node of document.querySelectorAll('#meters,#meters b,#meters span,#orders,#message,#timer')){
            if(!fits(box(node))||node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)
              problems.push([node.id||node.textContent,'clipped',box(node).bottom,node.scrollWidth,node.clientWidth]);
          }
          for(const [i,node] of targets.entries()){
            const before=bounds[i],after=box(node);
            if(['x','y','width','height'].some(k=>before[k]!==after[k])){
              problems.push([node.dataset.ride||node.id,'moved',labels[5],before.x,before.y,after.x,after.y]);
              break;
            }
          }
        }
      }finally{
        fields.forEach((node,i)=>{node.textContent=original[i];});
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
    const controls=mode==='guide'?'dialog button':'nav a,button,select'+(mode==='playing'?',#sky':'');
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
  const shot=name=>page.screenshot({path:join(artifacts,'rift-'+name+'.jpg'),quality:92,fullPage:true});
  const input=await page.context().newCDPSession(page);
  async function hold(button){
    const r=await page.locator('[data-ride="'+button+'"]').boundingBox();
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',
      touchPoints:[{id:1,x:r.x+r.width/2,y:r.y+r.height/2}]});
  }
  const release=()=>input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const advance=()=>page.clock.fastForward(250);
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    assert.equal((await state()).phase,'briefing');
    await layout(page,'briefing',issues);
    if(width===390)await shot('briefing');
    await tap('start');
    assert.equal((await state()).phase,'playing');
    await layout(page,'playing',issues);
    if(width===390||width===640)await shot('stage-'+width);
    await hold('fire');
    for(let i=0;i<5;i++)await advance();
    await release();
    const cast=await state();
    assert.deepEqual([+cast.kills,+cast.shots,+cast.hits,+cast.keys,+cast.tick],[1,5,5,0,25]);
    if(width===640)await shot('key');
    await page.locator('[data-ride="dash"]').tap();
    await hold('up');await advance();await release();
    const moved=await state();
    assert.deepEqual([+moved.x,+moved.z,+moved.dashes,+moved.keys,+moved.tick],[8.5,8.5,1,1,30],width+'×'+height);
    assert.equal(await page.locator('#ability').textContent(),'Mana 100 · Dash active');
    if(width===390)await shot('dash');
    await hold('map');await advance();
    assert.equal((await state()).map,'true');
    if(width===640)await shot('map');
    await release();
    await page.locator('[data-ride="swap"]').tap();await advance();
    const changed=await state();
    assert.deepEqual([changed.map,+changed.switches,+changed.spell,+changed.tick],['false',1,1,40]);
    await tap('help');
    await page.locator('dialog[open]').waitFor();
    const {tick}=await state();
    assert.equal(+tick,40);
    await layout(page,'guide',issues);
    await tap('close');
    assert.equal((await state()).phase,'paused');
    await layout(page,'paused',issues);
    if(width===390)await shot('pause');
    await advance();
    assert.equal((await state()).tick,tick);
    await tap('resume');
    await advance();
    assert.equal((await state()).phase,'playing');
    assert.equal(+(await state()).tick,45);
    await layout(page,'playing',issues);
    await tap('pause');
    await tap('restart');
    const reset=await state();
    assert.deepEqual([reset.phase,+reset.x,+reset.z,+reset.tick,+reset.keys,+reset.kills,+reset.spell,+reset.dashes],
      ['playing',8.5,4.5,0,0,0,0,0]);
    await tap('pause');
    await tap('exit');
  }
  // Leave the Idol in the opening courtyard active until it defeats us.
  await tap('start');
  for(let i=0;i<150&&(await state()).phase==='playing';i++)await advance();
  const lost=await state();
  assert.equal(lost.phase,'lost');
  assert.equal(+lost.hp,0);
  assert.equal(+lost.kills,0);
  assert.equal(await page.locator('#result').textContent(),'Eclipsed');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await layout(page,'result',issues);
    if(width===390)await shot('result');
  }
  await tap('back');
  assert.equal((await state()).phase,'briefing');
  assert.deepEqual(issues,[],JSON.stringify(issues));
}

export async function riftDevices(options){
  await controlled(options,viewports,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Rift Blast briefing, repeated cast, key, dash, live map, swap, guide, pause, restart and results passed at',sizes.length,'viewports');
}
