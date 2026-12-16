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

test('opening preserves all 363 frames, order and final-frame duration', async ({page}) => {
  test.setTimeout(65_000);
  const sequence=catalogue.galleries.find((a:{slug:string})=>a.slug==='640x480-2011-09-12');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const observed:{id:string;at:number}[]=[];
    (window as any).openingAudit={observed,stop:0};
    new MutationObserver(()=>{
      const image=document.querySelector<HTMLImageElement>('.opening-stage img');
      if(image?.dataset.frameId && image.dataset.frameId!==observed.at(-1)?.id)observed.push({id:image.dataset.frameId,at:performance.now()});
    }).observe(document,{subtree:true,childList:true});
    addEventListener('pixilation-intro-stop',()=>{(window as any).openingAudit.stop=performance.now();});
  });
  await page.goto('/');await expect(page.locator('#opening-root')).toHaveCount(0,{timeout:55_000});
  const audit=await page.evaluate(()=>(window as any).openingAudit);
  expect(audit.observed.map((f:{id:string})=>f.id)).toEqual(sequence.frames.map((f:{id:number})=>String(f.id)));
  expect(audit.stop-audit.observed.at(-1).at).toBeGreaterThanOrEqual(95);
  await expect(page.locator('#grid .card')).toHaveCount(catalogue.galleries.length);
});
