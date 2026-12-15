// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Apex Vista.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('bridge-command/', url).href;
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

// This is a chart with a scrolling command deck. Check the visible hit
// target of each action after normal scrolling, including landscape phones.
async function layout(page,mode,issues) {
  const misses=await page.evaluate(mode=>{
    const missed=[];
    const root=document.documentElement;
    const visible=el=>el.getClientRects().length>0;
    const rect=el=>el.getBoundingClientRect();
    const fits=r=>r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;
    const bring=el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    if(root.scrollWidth>innerWidth||root.clientWidth!==innerWidth)
      missed.push(['horizontal overflow',root.scrollWidth,root.clientWidth,innerWidth]);
    const stations=['course','hold','scan','ping','pulse','ward','patch','equal','focus0','focus1','focus2','focus3'];
    const mustSee={
      briefing:['#stage-choice','#start','#briefing','#chart'],
      playing:['#chart','#pause','#help','#orders','#meters','#hint','#message','#contact',
        ...stations.map(op=>'#stations [data-do="'+op+'"]'),
        ...['next','lock','goal'].map(op=>'#tools [data-do="'+op+'"]')],
      paused:['#pit','#resume','#restart','#exit'],
      guide:['dialog[open]','#close'],
      result:['#results','#start','#back'],
    };
    for(const selector of mustSee[mode]){
      const nodes=[...document.querySelectorAll(selector)].filter(visible);
      if(nodes.length!==1)missed.push([selector,nodes.length,'visible']);
    }
    if(mode==='playing'){
      const chart=document.querySelector('#chart');
      bring(chart);
      const r=rect(chart),mid=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(mid!==chart||r.left<0||r.right>innerWidth+1||(Math.abs(r.width*9/16-r.height)>3&&getComputedStyle(chart).objectFit!=='contain'))
        missed.push(['chart covered or distorted',r.width,r.height,mid?.id]);
      if(visible(document.querySelector('#brief'))) missed.push('briefing still visible');
    }
    if(mode==='guide'){
      const guide=document.querySelector('dialog');
      if(!fits(rect(guide))||guide.scrollWidth>guide.clientWidth)missed.push('guide clipped');
      const last=guide.querySelector('p:last-child');
      bring(last);
      if(rect(last).bottom>rect(guide).bottom+1)missed.push('guide ending clipped');
    }else{
      for(const el of document.querySelectorAll('#briefing,#results,#orders,#message,#hint,#contact,#timer,#meters')){
        if(!visible(el))continue;
        if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
          missed.push([el.id,'text clipped',el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]);
      }
    }
    const controls=mode==='guide'?'dialog button':mode==='paused'?'#pit button':'nav a,button,select';
    for(const el of document.querySelectorAll(controls)){
      if(!visible(el))continue;
      bring(el);
      const r=rect(el),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!fits(r)||!el.contains(hit)||el.scrollWidth>el.clientWidth+1)
        missed.push([el.id||el.dataset.do||el.tagName,r.left,r.top,r.right,r.bottom,hit?.id]);
    }
    return missed;
  },mode);
  if(misses.length){
    const {width,height}=page.viewportSize();
    issues.push([width+'×'+height,mode,...misses]);
  }
}

async function viewports({page,direct,artifacts}) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  const issues=[];
  const tap=id=>page.locator('#'+id).tap();
  const act=op=>page.locator('[data-do="'+op+'"]').tap();
  const state=()=>page.evaluate(()=>({...document.documentElement.dataset}));
  // The image may be letterboxed within its canvas in short landscape.
  // Use the rendered chart dimensions, independent of the app hit logic.
  const chart=page.locator('#chart');
  async function tapLabel(x,y,expected) {
    const {width,height}=await chart.boundingBox();
    const scale=Math.min(width/960,height/540);
    await chart.tap({position:{x:width/2+(x-480)*scale,y:height/2+(y-270)*scale}});
    assert.equal((await state()).target,String(expected),'chart label at '+width+'×'+height);
  }
  const shot=name=>page.screenshot({path:join(artifacts,'watch-'+name+'.jpg'),quality:92,fullPage:true});
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    assert.equal((await state()).phase,'briefing');
    await layout(page,'briefing',issues);
    if(width===390)await shot('briefing');
    await tap('start');
    await page.clock.runFor(100);
    assert.equal((await state()).phase,'playing');
    await layout(page,'playing',issues);
    await tapLabel(828,397,1);
    await tapLabel(434,230,0);
    await act('course');
    await page.clock.runFor(250);
    if(width===390||width===640)await shot('chart-'+width);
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
    await page.clock.runFor(100);
    assert.ok(Number((await state()).tick)>Number(tick));
    await tap('pause');
    assert.equal((await state()).phase,'paused');
    await tap('exit');
  }

  // From the first starting position the remote drone stays dormant.
  // Hold until the crossing closes, with normal bounded frame callbacks.
  await tap('start');
  for(let i=0;i<56&&(await state()).phase==='playing';i++){
    for(let j=0;j<10;j++)await page.clock.fastForward(250);
  }
  const ended=await state();
  assert.equal(ended.phase,'lost');
  assert.equal(ended.tick,'2700');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await layout(page,'result',issues);
    if(width===390)await shot('result');
  }
  await tap('back');
  assert.equal((await state()).phase,'briefing');
  assert.deepEqual(issues,[],JSON.stringify(issues));
}

export async function watchDevices(options) {
  await controlled(options,viewports,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Deepwatch Bridge briefing, chart, stations, pause, guide and debrief passed at',sizes.length,'viewports');
}
