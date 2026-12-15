// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Worldlines.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('kart-racer/', url).href;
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


// Scrollable menus and dialogs are valid. A race needs the entire road,
// pause button and all touch inputs together without scrolling.
async function layout(page,mode,issues) {
  const misses=await page.evaluate(mode=>{
    const missed=[];
    const doc=document.documentElement;
    const fits=r=>r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;
    const rect=el=>el.getBoundingClientRect();
    const visible=el=>el.getClientRects().length>0;
    if(doc.scrollWidth>innerWidth||doc.clientWidth!==innerWidth)
      missed.push(['horizontal overflow',doc.scrollWidth,doc.clientWidth,innerWidth]);
    const selectors={
      grid:['#stage-choice','#start','#cup','#drivers button'],
      playing:['#road','#pause','#hud .row','#buttons button'],
      paused:['#resume','#restart','#exit'],
      guide:['dialog[open]','#close'],
      result:['#finish','#start','#back','#scores li'],
    };
    for (const selector of selectors[mode]) {
      const nodes=[...document.querySelectorAll(selector)].filter(visible);
      const required=['#drivers button','#scores li'].includes(selector)?6:
        selector==='#buttons button'?5:selector==='#hud .row'?2:1;
      if(nodes.length!==required)missed.push([selector,nodes.length,'visible']);
    }
    const bring=el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    if (mode==='playing') {
      const road=rect(document.querySelector('#road'));
      if(!fits(road)) missed.push(['road clipped',road.top,road.bottom]);
      if(visible(document.querySelector('aside')))missed.push('garage still on screen');
      for (const node of document.querySelectorAll('#hud .row>*')) {
        if (!visible(node)) continue;
        const r=rect(node);
        if(r.left<road.left-1||r.right>road.right+1||r.top<road.top-1||r.bottom>road.bottom+1)
          missed.push([node.id,'HUD clipped']);
      }
    }
    if(mode==='guide') {
      const guide=document.querySelector('dialog');
      if(!fits(rect(guide))||guide.scrollWidth>guide.clientWidth) missed.push('guide clipped');
      const last=guide.querySelector('p:last-child');
      bring(last);
      if(rect(last).bottom>rect(guide).bottom+1)missed.push('guide ending clipped');
    }
    if(mode==='result') {
      for(const row of document.querySelectorAll('#scores li')) {
        bring(row);
        if(!fits(rect(row))||row.scrollWidth>row.clientWidth) missed.push(['score clipped',row.textContent]);
      }
    }
    const controls=mode==='guide'?'dialog button':'nav a,button,select';
    for (const el of document.querySelectorAll(controls)) {
      if (!visible(el)) continue;
      if (mode!=='playing') bring(el);
      const box=rect(el), hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
      if (!fits(box)||!el.contains(hit)||el.scrollWidth>el.clientWidth+1)
        missed.push([el.id||el.title||el.dataset.drive||el.tagName,box.left,box.top,box.right,box.bottom,hit?.id]);
    }
    return missed;
  },mode);
  if(misses.length) {
    const {width,height}=page.viewportSize();
    issues.push([width+'×'+height,mode,...misses]);
  }
}

async function viewports({page,direct,artifacts}) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  const issues=[];
  const tap=id=>page.locator('#'+id).tap();
  const phase=()=>page.evaluate(()=>document.documentElement.dataset.phase);
  const shot=name=>page.screenshot({path:join(artifacts,'kart-'+name+'.jpg'),quality:92,fullPage:true});
  for(const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    assert.equal(await phase(),'grid');
    await layout(page,'grid',issues);
    if(width===390)await shot('garage');
    await tap('start');
    assert.equal(await phase(),'playing');
    await page.clock.runFor(100);
    await layout(page,'playing',issues);
    if(width===390||width===640)await shot('drive-'+width);
    await tap('help');
    await page.locator('dialog[open]').waitFor();
    const tick=await page.locator('html').getAttribute('data-tick');
    await layout(page,'guide',issues);
    await tap('close');
    assert.equal(await phase(),'paused');
    await layout(page,'paused',issues);
    await page.clock.runFor(150);
    assert.equal(await page.locator('html').getAttribute('data-tick'),tick);
    await tap('resume');
    assert.equal(await phase(),'playing');
    await layout(page,'playing',issues);
    await tap('pause');
    assert.equal(await phase(),'paused');
    await tap('exit');
  }
  // Let the automatic throttle finish a real heat. Fast-forward only the
  // wall clock. Each callback still advances the bounded fixed-step loop.
  await tap('start');
  for(let i=0;i<125 && await phase()==='playing';i++) {
    for(let j=0;j<10;j++) await page.clock.fastForward(100);
  }
  assert.ok(['won','lost'].includes(await phase()));
  for(const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await layout(page,'result',issues);
    if(width===390)await shot('result');
  }
  await tap('back');
  assert.equal(await phase(),'grid');
  assert.deepEqual(issues,[],JSON.stringify(issues));
}

export async function kartDevices(options) {
  await controlled(options,viewports,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Circuit Critters grid, race, guide, pit and results passed at',sizes.length,'viewports');
}
