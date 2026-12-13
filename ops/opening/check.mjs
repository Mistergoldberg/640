import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url);const sequence=JSON.parse(await fs.readFile(new URL('dist/opening/sequence.json',root),'utf8'));
const media=new Set(sequence.frames.map(f=>f.src));const base=process.env.PIXOR_CHECK_URL||'http://127.0.0.1:18084';
const browser=await chromium.launch({channel:'chrome',headless:true});
const observe=()=>{
 window.__openingCheck={frames:[],stop:null,disposed:null,reason:null,splashStart:null,splashEnd:null,splashDuration:null};
 document.addEventListener('playing',e=>{if(e.target.closest?.('.opening-splash'))window.__openingCheck.splashStart=performance.now();},true);
 document.addEventListener('ended',e=>{if(e.target.closest?.('.opening-splash')){window.__openingCheck.splashEnd=performance.now();window.__openingCheck.splashDuration=e.target.duration;}},true);
 addEventListener('pixilation-intro-stop',()=>window.__openingCheck.stop=performance.now());
 addEventListener('pixilation-intro-dispose',()=>window.__openingCheck.disposed=performance.now());
 new MutationObserver(()=>{
  const stage=document.querySelector('.opening-stage');const image=stage?.querySelector('img');const frames=window.__openingCheck.frames;
  if(image&&Number(stage.dataset.frameIndex)!==frames.at(-1)?.index)frames.push({index:Number(stage.dataset.frameIndex),id:image.dataset.frameId,at:performance.now(),width:image.naturalWidth,height:image.naturalHeight});
  const reason=document.querySelector('#opening-root')?.dataset.result;if(reason)window.__openingCheck.reason=reason;
 }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-frame-index','data-result']});
};
async function complete(name,width,height,mbps,latency){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600});await context.addInitScript(observe);const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));const client=await context.newCDPSession(page);await client.send('Network.enable');await client.send('Network.emulateNetworkConditions',{offline:false,latency,downloadThroughput:mbps*1e6/8,uploadThroughput:mbps*1e6/8});
 const responses=new Map();let inFlight=0,maximum=0,startedBeforeFirst=0;const transfer=new Map();const requests=new Map();
 client.on('Network.requestWillBeSent',e=>{if(media.has(e.request.url)){requests.set(e.requestId,e.request.url);inFlight++;maximum=Math.max(maximum,inFlight);}});
 client.on('Network.loadingFinished',e=>{if(requests.has(e.requestId)){inFlight--;const url=requests.get(e.requestId);transfer.set(url,(transfer.get(url)||0)+e.encodedDataLength);}});
 client.on('Network.loadingFailed',e=>{if(requests.has(e.requestId))inFlight--;});
 page.on('response',r=>{if(media.has(r.url()))responses.set(r.url(),r.status());});
 await page.goto(base+'/');await page.locator('.opening-stage img').waitFor({timeout:60000});startedBeforeFirst=requests.size;
 const box=await page.locator('.opening-stage').boundingBox();const fit=await page.locator('.opening-stage img').evaluate(i=>getComputedStyle(i).objectFit);const imageBox=await page.locator('.opening-stage img').boundingBox();assert.equal(Math.round(imageBox.width),width);assert.equal(Math.round(imageBox.height),height);
 await page.locator('#opening-root').waitFor({state:'detached',timeout:100000});await page.locator('#grid .card').first().waitFor();const metrics=await page.evaluate(()=>window.__openingCheck);
 assert.ok(metrics.splashStart>0);assert.ok(metrics.splashEnd>metrics.splashStart);assert.ok(metrics.frames[0].at>=metrics.splashEnd);assert.equal(metrics.reason,'completed');assert.equal(metrics.frames.length,363);assert.deepEqual(metrics.frames.map(f=>f.id),sequence.frames.map(f=>String(f.id)));assert.equal(responses.size,media.size);assert.ok([...responses.values()].every(x=>x===200));assert.ok(metrics.stop-metrics.frames.at(-1).at>=95);assert.equal(fit,'contain');assert.equal(Math.round(box.width),width);assert.equal(Math.round(box.height),height);assert.deepEqual(errors,[]);
 const gaps=metrics.frames.slice(1).map((f,i)=>f.at-metrics.frames[i].at);const sorted=[...gaps].sort((a,b)=>a-b);
 const count=metrics.frames.length;await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>window.__openingCheck.frames.length),count);
 await page.locator('#grid .card').first().click();await page.frameLocator('#pixor-frame').locator('img').first().waitFor();assert.equal(await page.locator('#opening-root').count(),0);
 const result={profile:name,network:{mbps,latency},frames:metrics.frames.length,available:responses.size,splashStartMs:Math.round(metrics.splashStart),splashDurationSeconds:metrics.splashDuration,splashToBackstageMs:Math.round(metrics.frames[0].at-metrics.splashEnd),firstFrameMs:Math.round(metrics.frames[0].at),playbackMs:Math.round(metrics.stop-metrics.frames[0].at),lastFrameMs:Math.round(metrics.stop-metrics.frames.at(-1).at),medianIntervalMs:Math.round(sorted[Math.floor(sorted.length/2)]),p95IntervalMs:Math.round(sorted[Math.floor(sorted.length*.95)]),maxIntervalMs:Math.round(Math.max(...gaps)),maximumImageRequests:maximum,requestedAtFirstObservation:startedBeforeFirst,mediaTransferredBytes:[...transfer.values()].reduce((a,b)=>a+b,0),homepageAlbums:await page.locator('#grid .card').count(),fullscreenViewport:true,preservesProportions:fit==='contain',errors};
 await context.close();console.log(JSON.stringify(result));return result;
}
try{
 const results=await Promise.all([complete('desktop',1440,900,10,40),complete('mobile',390,844,4,150)]);
 await fs.writeFile(new URL('ops/promotion/.local/'+(process.env.PIXOR_CHECK_URL?'pixor02-production-playback.json':'pixor02-playback.json'),root),JSON.stringify(results,null,2));
}finally{await browser.close();}
