// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Prism Debt.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,600], [1366,640], [1366,768], [1440,600], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('futureshock/', url).href;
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

// A run needs the scene, all eleven controls and pause at once.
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
    const actions=['up','down','left','right','port','starboard','fire','scan','boost','guard','map'];
    const required={
      briefing:['#stage-choice','#start','#briefing','#record','#sky'],
      playing:['#sky','#orders','#meters','#message','#pause','#timer','#squall','#vitals','#ability','#engines',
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
        problems.push(['basin clipped or distorted',r.width,r.height,r.bottom]);
      if(visible(document.querySelector('#dock')))problems.push('menu still visible');
      const fields=['timer','squall','engines','vitals','ability','message','scan','coil'].map(id=>document.getElementById(id));
      const original=fields.map(node=>node.textContent);
      const targets=[sky,...document.querySelectorAll('[data-ride],#pause')];
      const bounds=targets.map(box);
      // A second touch must land where the button was when the first
      // finger went down. Exercise label wrapping with the clock paused.
      // Include coil and scan captions because they change while held.
      try{
        for(const labels of [
          original,
          ['1:28','Squall 40s','1/2 online','Hull 100 · Charge 100','Scan in 1.8s','Rain engine online · shelter active','Scan','Fire · 100%'],
          ['0:04','SQUALL','6/6 online','Hull 1 · Charge 0','Scan in 1.8s','Reach the cyan arch','Wait','Cooling'],
          ['2:00','Squall 10s','0/6 online','Hull 100 · Charge 50','Guard 3.0s','Clear linked machines and ride into the ring','Active','Fire · 88%'],
          ['0:12','Squall 3s','5/6 online','Hull 91 · Charge 100','Scan 7.0s','Squall in 3 s · Guard or shelter','Active','Fire · 0%'],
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
  const shot=name=>page.screenshot({path:join(artifacts,'wastes-'+name+'.jpg'),quality:92,fullPage:true});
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
    if(width===390||width===640)await shot('basin-'+width);
    await hold('up');
    await advance();
    await release();
    const walked=await state();
    assert.deepEqual([+walked.x,+walked.z,+walked.tick],[100,22.5,5],width+'×'+height);
    await hold('map');
    await advance();
    assert.equal((await state()).map,'true');
    if(width===640)await shot('map');
    await release();
    await page.locator('[data-ride="scan"]').tap();
    await advance();
    const revealed=await state();
    assert.deepEqual([revealed.map,+revealed.scan,+revealed.scans],['false',136,1]);
    await hold('fire');
    await advance();await advance();
    await release();
    const fired=await state();
    assert.deepEqual([+fired.kills,+fired.tick,+fired.heat],[1,25,27]);
    await page.locator('[data-ride="guard"]').tap();
    await advance();
    const protectedState=await state();
    assert.deepEqual([+protectedState.shield,+protectedState.guards],[56,1]);
    await tap('help');
    await page.locator('dialog[open]').waitFor();
    const {tick}=await state();
    assert.equal(+tick,30);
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
    assert.equal(+(await state()).tick,35);
    await layout(page,'playing',issues);
    await tap('pause');
    await tap('restart');
    const reset=await state();
    assert.deepEqual([reset.phase,+reset.x,+reset.z,+reset.tick,+reset.restored,+reset.kills,+reset.heat,+reset.guards],
      ['playing',100,20,0,0,0,0,0]);
    await tap('pause');
    await tap('exit');
  }
  // Let the first basin run without intervention until the timer or
  // health expires. No synthetic simulation commands or state overrides.
  await tap('start');
  for(let i=0;i<40&&(await state()).phase==='playing';i++){
    for(let j=0;j<10;j++)await advance();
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

export async function wastesDevices(options){
  await controlled(options,viewports,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Sentinel Wastes briefing, movement, live map, Scan, fire, guard, guide, pause, restart and results passed at',sizes.length,'viewports');
}
