import {test, expect} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root = path.resolve('.');
const catalogue = JSON.parse(fs.readFileSync(path.join(root,'microsite/collection/collection.json'),'utf8'));
const album = catalogue.galleries[0];
const image = fs.readFileSync(path.join(root,'microsite/collection/splash-poster.jpg'));
test.beforeEach(async ({page, request}) => {
  const local = JSON.parse(fs.readFileSync(path.join(root,'dist/microsite/build-identity.json'),'utf8'));
  const response = await request.get('/build-identity.json');
  expect(response.ok()).toBe(true);expect(await response.json()).toEqual(local);
  for (const file of local.source.files) expect(createHash('sha256').update(fs.readFileSync(path.join(root,file.path))).digest('hex')).toBe(file.sha256);
  // Isolated interactions use one known synthetic substitute, never the remote photo library.
  await page.route('https://thesubversiveartist.com/**', route => route.fulfill({contentType:'image/jpeg', body:image}));
  await page.route('https://media.pixilation.org/**', route => route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
});

test('catalogue, filters, keyboard labels and static reduced-motion hero', async ({page}) => {
  const errors:string[]=[];page.on('pageerror', e=>errors.push(e.message));
  await page.goto('/');await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
  const year=album.date.slice(0,4);await page.locator('#year').selectOption(year);
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.filter((a:{date:string})=>a.date.startsWith(year)).length);
  const video=page.locator('#splash-video');await expect(video).toHaveAttribute('poster',/splash-poster\.jpg/);
  expect(await video.evaluate((el:HTMLVideoElement)=>el.paused)).toBe(true);
  expect(await video.evaluate(async(el:HTMLVideoElement)=>{const i=new Image();i.src=el.poster;await i.decode();return i.naturalWidth;})).toBeGreaterThan(0);
  await expect(page.locator('.album-open').first()).toHaveAccessibleName(`Open album: ${album.title}`);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(await page.evaluate(()=>innerWidth));
  expect(errors).toEqual([]);
});

test('blocked opening bootstrap still loads the collection', async ({page}) => {
  const errors:string[]=[];page.on('pageerror', e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('**/opening/bootstrap-*.js',route=>route.abort());
  await page.goto('/');await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
  expect(errors).toEqual([]);
});

test('a delayed bootstrap cannot block or reopen the loaded homepage', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  let release:()=>void=()=>{};
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/opening/bootstrap-*.js',async route=>{await gate;await route.continue();});
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
  release();await page.waitForLoadState('load');
  await expect(page.locator('#opening-root')).not.toBeVisible();
  expect(await page.locator('#homepage').evaluate(el=>el.inert)).toBe(false);
});

test('failed collection can be retried once without a reload', async ({page}) => {
  let calls=0;
  await page.route('**/collection/index-*.json',route=>++calls===1 ? route.fulfill({status:503,body:'Unavailable'}) : route.continue());
  await page.goto('/');await expect(page.getByRole('button',{name:'Try again'})).toBeVisible();expect(calls).toBe(1);
  await page.getByRole('button',{name:'Try again'}).click();await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);expect(calls).toBe(2);
});

test('malformed index stays generic and retry clears the rejected data', async ({page}) => {
  let calls=0;
  await page.route('**/collection/index-*.json',async route=>{
    if(++calls!==1){await route.continue();return;}
    const response=await route.fetch();const data=await response.json();data.galleries[0].manifest='../full/data/catalog.json';
    await route.fulfill({response,json:data});
  });
  await page.goto('/');await expect(page.getByRole('button',{name:'Try again'})).toBeVisible();
  await expect(page.locator('#status')).toHaveText('The collection is temporarily unavailable. Please try again.');
  await page.getByRole('button',{name:'Try again'}).click();await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
  expect(calls).toBe(2);
});

test('stalled collection request reaches a recoverable deadline', async ({page}) => {
  await page.route('**/collection/index-*.json',()=>{});
  await page.goto('/');await expect(page.getByRole('button',{name:'Try again'})).toBeVisible({timeout:13_000});
  await page.unroute('**/collection/index-*.json');await page.getByRole('button',{name:'Try again'}).click();
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
});

test('album open Back Forward and close preserve parent history', async ({page}) => {
  await page.goto('/#collection');await page.locator('#grid .card').first().click();
  await expect(page.frameLocator('#pixor-frame').getByRole('dialog',{name:'Photo player'})).toBeVisible();
  await expect(page).toHaveURL(new RegExp('album='+album.slug));
  await page.goBack();await expect(page.locator('#lightbox')).not.toBeVisible();
  await page.goForward();await expect(page.locator('#lightbox')).toBeVisible();
  await expect(page.frameLocator('#pixor-frame').getByRole('dialog',{name:'Photo player'})).toBeVisible();
  // Exercise the normal child close message without waiting for onboarding dismissal.
  await page.frameLocator('#pixor-frame').locator('body').evaluate(()=>parent.postMessage({type:'pixor-close'},location.origin));
  await expect(page.locator('#lightbox')).not.toBeVisible();await page.goForward();await expect(page.locator('#lightbox')).toBeVisible();
});

test('photo deep link bypasses opening and uses only the selected album', async ({page}) => {
  const requested:string[]=[];page.on('request',r=>requested.push(r.url()));
  await page.goto('/?album='+album.slug+'&photo='+album.frames[4].id);
  const player=page.frameLocator('#pixor-frame').getByRole('dialog',{name:'Photo player'});
  await expect(player).toBeVisible();await expect(player).toHaveAttribute('data-player-total',String(album.frames.length));
  expect(requested.some(url=>/\/opening\/index-/.test(url))).toBe(false);
  expect(requested.some(url=>url.endsWith('/collection/collection.json'))).toBe(false);
  expect(requested.filter(url=>url.includes('/collection/albums/'))).toHaveLength(1);
});

test('player album failure retries and remains closeable', async ({page}) => {
  let calls=0;await page.route('**/collection/albums/*.json',route=>++calls===1 ? route.fulfill({status:503,body:'Unavailable'}) : route.continue());
  await page.goto('/?album='+album.slug);const frame=page.frameLocator('#pixor-frame');
  await expect(frame.getByRole('button',{name:'Try again'})).toBeVisible();
  await frame.getByRole('button',{name:'Try again'}).click();await expect(frame.getByRole('dialog',{name:'Photo player'})).toBeVisible();expect(calls).toBe(2);
});

test('intro Skip and failed module both release the homepage', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');
  await page.getByRole('button',{name:'Skip Intro'}).click();await expect(page.locator('#opening-root')).toHaveCount(0);
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
  await page.route('**/opening/index-*.js',route=>route.abort());await page.goto('/');
  await expect(page.locator('#opening-root')).toHaveCount(0,{timeout:15_000});
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
});

test('crawler resources are public while archive routes stay protected', async ({request}) => {
  for (const url of ['/robots.txt','/sitemap.xml','/collection/splash-poster.jpg']) expect((await request.get(url)).status()).toBe(200);
  for (const url of ['/full/','/full/data/catalog.json','/data/catalog.json','/api/']) {
    const response=await request.get(url);expect(response.status()).toBe(401);expect(response.headers()['cache-control']).toContain('no-store');
  }
});

// The original forced 363-frame exit is replaced by one tour and interactive playback.
const backstage = catalogue.galleries.find((a:{slug:string})=>a.slug==='640x480-2011-09-12');
async function startIntro(page: import('@playwright/test').Page) {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  // Other cases cover the real splash cycle; advance its end event for focused checks.
  await page.locator('.opening-splash video').evaluate((video:HTMLVideoElement)=>{
    video.pause(); video.dispatchEvent(new Event('ended'));
  });
  return page.frameLocator('#opening-player');
}

test('one splash cycle, exact instruction icons, all Backstage frames, replay without repeating instructions', async ({page}) => {
  test.setTimeout(65_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const observed:string[]=[];
    (window as any).introAudit={observed,steps:[] as string[]};
    new MutationObserver(()=>{
      const player=document.querySelector<HTMLElement>('[data-player-intro]');
      const phase=player?.dataset.playerOnboardingPhase;
      const step=document.querySelector<HTMLElement>('[data-onboarding-frame]')?.dataset.onboardingFrame;
      if(step && step!==(window as any).introAudit.steps.at(-1)) (window as any).introAudit.steps.push(step);
      if(phase!=='completed')return;
      const id=document.querySelector<HTMLImageElement>('.player-image:not(.player-image--incoming)')?.dataset.playerPhotoId;
      if(id && id!==observed.at(-1))observed.push(id);
    }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-player-onboarding-phase','data-player-status','data-onboarding-frame','class']});
  });
  await page.goto('/');
  const splash=page.locator('.opening-splash video');
  expect(await splash.evaluate((v:HTMLVideoElement)=>v.loop)).toBe(false);
  await expect(page.locator('#opening-player')).toHaveCount(0);
  const frame=page.frameLocator('#opening-player');
  const player=frame.getByRole('dialog',{name:'Photo player',exact:true});
  await expect(player).toHaveAttribute('data-player-onboarding-phase','instruction-1',{timeout:15_000});
  await expect(frame.locator('.player-onboarding__gesture-icon')).toHaveCount(2);
  expect(backstage.frames.map((f:{src:string})=>f.src)).toContain(await frame.locator('.player-image').first().getAttribute('src'));
  await expect(player).toHaveAttribute('data-player-onboarding-phase','instruction-2');
  await expect(frame.locator('.player-onboarding__spotlight')).toBeVisible();
  await expect(player).toHaveAttribute('data-player-onboarding-phase','completed');
  await expect(player).toHaveAttribute('data-player-status','playing');
  await expect(player).toHaveAttribute('data-player-status','ended',{timeout:45_000});
  const audit=await frame.locator('body').evaluate(()=>(window as any).introAudit);
  expect(audit.steps).toEqual(['next-1','previous-1','next-2','previous-2','speed']);
  expect(audit.observed).toEqual(backstage.frames.map((f:{id:number})=>String(f.id)));
  await expect(player).toHaveAttribute('data-player-index',String(backstage.frames.length-1));
  await expect(frame.getByRole('button',{name:'Replay',exact:true}).last()).toBeEnabled();
  expect(Number(await player.getAttribute('data-player-cache-entries'))).toBeLessThan(55);
  await frame.getByRole('button',{name:'Replay',exact:true}).last().click();
  await expect(player).toHaveAttribute('data-player-status','playing');
  await expect(frame.locator('.player-onboarding')).toHaveCount(0);
  await frame.getByRole('button',{name:'Skip intro',exact:true}).click();
  await expect(page.locator('#opening-root')).toHaveCount(0);
  await expect(page).toHaveURL(/#splash$/);
  await expect(page.locator('#title')).toBeFocused();
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
});

test('intro hands off to pause, frame navigation, speed, screen mode and existing Help', async ({page}) => {
  const frame=await startIntro(page);
  const player=frame.getByRole('dialog',{name:'Photo player',exact:true});
  await expect(player).toHaveAttribute('data-player-onboarding-phase','instruction-2',{timeout:12_000});
  const cueClear=await player.evaluate(el=>{
    const cue=el.querySelector('.player-onboarding__center-prompt--controls')!.getBoundingClientRect();
    const control=el.querySelector('[data-player-control="speed"]')!.getBoundingClientRect();
    return cue.bottom<=control.top || cue.right<=control.left || cue.left>=control.right;
  });
  expect(cueClear).toBe(true);
  await expect(player).toHaveAttribute('data-player-onboarding-phase','completed',{timeout:12_000});
  await frame.getByRole('button',{name:'Pause',exact:true}).last().click();
  await expect(player).toHaveAttribute('data-player-status','explicitly-paused');
  const index=Number(await player.getAttribute('data-player-index'));
  await frame.getByRole('button',{name:'Next photo',exact:true}).click();
  await expect(player).toHaveAttribute('data-player-index',String(index+1));
  await frame.getByRole('button',{name:'Previous photo',exact:true}).click();
  await expect(player).toHaveAttribute('data-player-index',String(index));
  await frame.getByRole('button',{name:/Playback speed:/}).click();
  await frame.getByRole('radio',{name:'2 seconds per photo',exact:true}).click();
  await expect(frame.getByRole('button',{name:/Playback speed:/})).toHaveAccessibleName('Playback speed: 2 seconds per photo');
  await frame.getByRole('button',{name:'Full screen',exact:true}).click();
  await expect(frame.getByRole('button',{name:'Exit full screen',exact:true})).toBeVisible();
  await frame.getByRole('button',{name:'Exit full screen',exact:true}).click();
  await page.setViewportSize({width:844,height:390});
  // The landscape navigation rail must leave Help and Skip independently usable.
  await expect.poll(async()=>frame.locator('.player-overlay').evaluate(el=>{
    const rects=[...el.querySelectorAll('.intro-exit,.player-help,[data-player-control]')].map(control=>control.getBoundingClientRect()).filter(r=>r.width>0 && r.height>0);
    return rects.every((r,i)=>r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
      rects.every((s,j)=>i===j || r.right<=s.left || s.right<=r.left || r.bottom<=s.top || s.bottom<=r.top));
  })).toBe(true);
  await frame.getByRole('button',{name:'Player help'}).click();
  await expect(player).toHaveAttribute('data-player-onboarding-phase','instruction-1');
  await frame.getByRole('button',{name:'Skip intro',exact:true}).click();
  await expect(page.locator('#opening-player')).toHaveCount(0);
  await expect(page).toHaveURL(/#splash$/);
  await page.locator('#grid .card').first().click();
  await expect(page.frameLocator('#pixor-frame').locator('.player-onboarding')).toHaveCount(0);
});

test('Skip remains keyboard accessible during instructions and removes the intro player', async ({page}) => {
  const frame=await startIntro(page);
  await expect(frame.locator('.player-onboarding')).toBeVisible({timeout:10_000});
  const skip=frame.getByRole('button',{name:'Skip intro',exact:true});
  await expect(skip.locator('svg path')).toHaveAttribute('d','M5 19 19 5M5 5h14v14');
  const placement=await skip.evaluate(el=>{const r=el.getBoundingClientRect();return {right:innerWidth-r.right,bottom:innerHeight-r.bottom};});
  expect(placement.right).toBeCloseTo(24,0);expect(placement.bottom).toBeCloseTo(24,0);
  await skip.focus();await expect(skip).toBeFocused();await skip.press('Space');
  await expect(page.locator('#opening-player')).toHaveCount(0);
  await expect(page.locator('#title')).toBeFocused();
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
  expect(await page.locator('#homepage').evaluate(el=>el.inert)).toBe(false);
  await expect(page).toHaveURL(/#splash$/);
  await expect.poll(()=>page.locator('#splash-video').evaluate((video:HTMLVideoElement)=>!video.paused && video.currentTime>0)).toBe(true);
});

test('Escape exits instructions and motion preference changes dispose playback', async ({page}) => {
  let frame=await startIntro(page);
  await expect(frame.locator('.player-onboarding')).toBeVisible({timeout:10_000});
  await frame.getByRole('button',{name:'Skip intro',exact:true}).press('Escape');
  await expect(page.locator('#opening-player')).toHaveCount(0);
  frame=await startIntro(page);
  await expect(frame.locator('.player-onboarding')).toBeVisible({timeout:10_000});
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#opening-root')).toHaveCount(0);
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
});

test('failed intro album and stalled player startup release the collection', async ({page}) => {
  test.setTimeout(40_000);
  await page.route('**/collection/albums/*.json',r=>r.fulfill({status:503,body:'Unavailable'}));
  await startIntro(page);
  await expect(page.locator('#opening-root')).toHaveCount(0);
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
  await page.unroute('**/collection/albums/*.json');
  await page.route('**/player/player-*.js',()=>{});
  await startIntro(page);
  await expect(page.locator('#opening-root')).toHaveCount(0,{timeout:12_000});
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
});
