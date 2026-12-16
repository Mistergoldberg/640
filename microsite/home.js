import {loadCollectionIndex} from './collection-data';
function waitForOpeningBootstrap(){
 const script=document.getElementById('intro-bootstrap');
 if(window.pixilationIntro||!script||location.search||location.hash||matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
 return new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);script.removeEventListener('load',finish);script.removeEventListener('error',finish);resolve();};
  const timer=setTimeout(finish,1000);
  script.addEventListener('load',finish,{once:true});script.addEventListener('error',finish,{once:true});
 });
}
waitForOpeningBootstrap().then(()=>{
 window.pixilationHomeStarted=true;
 if(window.pixilationIntro?.enabled)document.getElementById('homepage').inert=true;
 return window.pixilationHomeReady;
}).then(()=>{
'use strict';
const $=id=>document.getElementById(id);
function createArrow(){const arrow=document.querySelector('.hero-copy .arrow-icon').cloneNode(true);arrow.setAttribute('class','arrow-icon');return arrow;}
const splash=$('splash'),splashVideo=$('splash-video');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let splashReady=false,splashHasLeft=false,splashScrollPending=false;
function playSplash(){
 if(reducedMotion.matches||document.hidden||$('lightbox').open)return;
 splashVideo.currentTime=0;splashVideo.muted=true;
 splashVideo.play().then(()=>{if(!splashVideo.paused)splash.dataset.state='playing';}).catch(()=>{splash.dataset.state='blocked';});
}
// Restart once per return to the top, never continuously while it remains visible.
addEventListener('scroll',()=>{
 if(splashScrollPending)return;
 splashScrollPending=true;
 requestAnimationFrame(()=>{
  splashScrollPending=false;
  updateSectionNavigation();
  if(scrollY>splash.offsetHeight*.5){
   splashHasLeft=true;
   if(!splashVideo.paused){splashVideo.pause();splash.dataset.state='paused';}
  }else if(scrollY<=24&&splashHasLeft&&splashReady){
   splashHasLeft=false;playSplash();
  }
 });
},{passive:true});
// Loop while viewing the splash; section navigation remains visitor-controlled.
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',()=>{
 if(link.hash==='#splash'){if(scrollY<=24&&splashReady)playSplash();return;}
 splashVideo.pause();splash.dataset.state='paused';
}));
const sectionLinks=[...document.querySelectorAll('.section-nav a')];
function updateSectionNavigation(){
 const marker=scrollY+parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-height'))+Math.min(160,innerHeight*.15);
 const active=['splash','story','collection'].filter(id=>$(id).getBoundingClientRect().top+scrollY<=marker).at(-1)||'splash';
 for(const link of sectionLinks){if(link.hash==='#'+active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
}
addEventListener('resize',updateSectionNavigation);
new ResizeObserver(updateSectionNavigation).observe(splash);
document.fonts.ready.then(()=>{
 updateSectionNavigation();
 splashReady=true;splashHasLeft=scrollY>splash.offsetHeight*.5;
 if((location.hash&&location.hash!=='#splash')||new URLSearchParams(location.search).has('album')||scrollY>40||reducedMotion.matches){splash.dataset.state='paused';return;}
 playSplash();
});
let galleries=[],originButton=null;
const allowedHosts=['127.0.0.1','localhost','[::1]','pixilation.org'];
function localImage(src){const url=new URL(src,location.href);if(!(url.origin===location.origin || (url.origin==='https://thesubversiveartist.com' && url.pathname.startsWith('/wp-content/uploads/'))))throw Error('Unexpected media URL');return url.href;}
function openGallery(g,button,photo='',push=true){
 clearTimeout(rotationTimer);originButton=button||originButton;
 const url=new URL(location.href);url.searchParams.set('album',g.slug);
 if(photo)url.searchParams.set('photo',photo);else url.searchParams.delete('photo');
 if(push)history.pushState({pixorAlbum:true},'',url);
 // A fresh browsing context avoids adding/truncating the parent's Forward history.
 const frame=document.createElement('iframe');frame.id='pixor-frame';
 frame.title=g.title+' — Album player';frame.allow='fullscreen; clipboard-write';frame.referrerPolicy='no-referrer';
 frame.src='./player/index.html?v='+__PLAYER_PAGE_VERSION__+'&album='+encodeURIComponent(g.slug)+(photo?'&photo='+encodeURIComponent(photo):'');
 frame.onload=()=>{if($('lightbox').open)frame.contentWindow?.focus();};
 $('lightbox').replaceChildren(frame);
 if(!$('lightbox').open)$('lightbox').showModal();document.body.style.overflow='hidden';
}
function releasePlayer(){
 if($('lightbox').open)$('lightbox').close();
 // Dispose the player without navigating an existing iframe to about:blank.
 $('lightbox').replaceChildren();document.body.style.overflow='';
 originButton?.focus({preventScroll:true});scheduleRotation();
}
function closeGallery(){
 releasePlayer();
 if(history.state?.pixorAlbum)history.back();
 else{const url=new URL(location.href);for(const key of ['album','photo','year'])url.searchParams.delete(key);history.replaceState(null,'',url);}
}
$('lightbox').addEventListener('cancel',e=>{e.preventDefault();closeGallery();});
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===$('pixor-frame')?.contentWindow&&e.data?.type==='pixor-close')closeGallery();});
function restoreAlbum(){const query=new URLSearchParams(location.search);const album=galleries.find(g=>g.slug===query.get('album'));if(album)openGallery(album,null,query.get('photo')||'',false);else releasePlayer();}
window.addEventListener('popstate',restoreAlbum);
// Album selection changes only the cover; the existing player retains every frame.
let visibleAlbums=[],slideIndex=0,rotationTimer=null,collectionVisible=false,focusHeld=false;
let rotationEnabled=!reducedMotion.matches;
const carousel=$('album-carousel'),track=$('album-track');
function scheduleRotation(){
 clearTimeout(rotationTimer);
 rotationTimer=null;
 if(rotationEnabled&&collectionVisible&&!focusHeld&&!document.hidden&&!$('lightbox').open&&visibleAlbums.length>1)
  rotationTimer=setTimeout(()=>showSlide(slideIndex+1),2000);
}
function updateRotation(){
 $('album-rotation').textContent=rotationEnabled?'Pause':'Play';
 $('album-rotation').setAttribute('aria-label',rotationEnabled?'Pause album rotation':'Start album rotation');
 scheduleRotation();
}
function pauseRotation(){rotationEnabled=false;updateRotation();}
function showSlide(index,announce=false){
 if(!visibleAlbums.length)return;
 const previousIndex=slideIndex;
 slideIndex=(index+visibleAlbums.length)%visibleAlbums.length;
 // Adjacent albums slide; filters and distant selections change directly.
 track.style.transition=Math.abs(slideIndex-previousIndex)===1&&!reducedMotion.matches?'':'none';
 track.style.transform=`translateX(-${slideIndex*100}%)`;
 [...track.children].forEach((slide,i)=>{slide.inert=i!==slideIndex;slide.setAttribute('aria-hidden',String(i!==slideIndex));});
 $('album-position').textContent=`${String(slideIndex+1).padStart(2,'0')} / ${String(visibleAlbums.length).padStart(2,'0')}`;
 $('album-chooser').value=String(slideIndex);
 for(const i of [slideIndex,(slideIndex+1)%visibleAlbums.length])track.children[i].querySelector('img').loading='eager';
 if(announce)$('album-announcement').textContent=`${visibleAlbums[slideIndex].title}, album ${slideIndex+1} of ${visibleAlbums.length}`;
 scheduleRotation();
}
function browseSlide(index){showSlide(index,true);}
function renderAlbumGrid(){const year=$('year').value;$('all-albums-title').textContent=year==='all'?'All albums':year+' albums';const visible=galleries.filter(g=>year==='all'||g.date.startsWith(year));$('grid').replaceChildren();$('grid-count').textContent=`/ ${String(visible.length).padStart(2,'0')}`;for(const g of visible){const button=document.createElement('button');button.className='card';const picture=document.createElement('div');picture.className='image-wrap';const img=document.createElement('img');img.src=localImage(g.cover.src);img.alt='';img.width=640;img.height=480;img.loading='lazy';img.decoding='async';picture.append(img);const mark=document.createElement('span');mark.className='open-mark';mark.append(createArrow());mark.setAttribute('aria-hidden','true');picture.append(mark);const meta=document.createElement('div');meta.className='card-meta mono';const date=document.createElement('span');date.textContent=`${g.date} / ${g.frameCount} frames`;const number=document.createElement('span');number.className='index';number.textContent=String(galleries.indexOf(g)+1).padStart(2,'0');meta.append(date,number);const title=document.createElement('h4');title.textContent=g.title;button.append(picture,meta,title);button.onclick=()=>openGallery(g,button);$('grid').append(button);}}

function render(){
 const year=$('year').value;
 visibleAlbums=galleries.filter(g=>year==='all'||g.date.startsWith(year));
 track.replaceChildren();$('album-chooser').replaceChildren();
 $('total').textContent=`/ ${String(visibleAlbums.length).padStart(2,'0')}`;
 for(const [index,g] of visibleAlbums.entries()){
  const slide=document.createElement('article');slide.className='album-slide';slide.setAttribute('role','group');slide.setAttribute('aria-roledescription','slide');slide.setAttribute('aria-label',`${index+1} of ${visibleAlbums.length}: ${g.title}`);
  const button=document.createElement('button');button.className='card';button.setAttribute('aria-label',`Open ${g.title}, ${g.frameCount} frames`);
  const picture=document.createElement('div');picture.className='image-wrap';
  const img=document.createElement('img');img.src=localImage(g.cover.src);img.alt='';img.width=640;img.height=480;img.loading=index<2?'eager':'lazy';img.decoding='async';picture.append(img);button.append(picture);button.onclick=()=>openGallery(g,button);
  const info=document.createElement('div');info.className='album-info';
  const meta=document.createElement('p');meta.className='mono';meta.textContent=`${g.date} / ${g.frameCount} frames`;
  const title=document.createElement('h3');title.textContent=g.title;
  const open=document.createElement('button');open.className='album-open';open.append('Open album ');const arrow=createArrow();open.append(arrow);open.setAttribute('aria-label',`Open album: ${g.title}`);open.onclick=()=>openGallery(g,open);
  info.append(meta,title,open);slide.append(button,info);track.append(slide);
  const option=document.createElement('option');option.value=String(index);option.textContent=g.title;$('album-chooser').append(option);
 }
 carousel.hidden=false;
 $('album-prev').disabled=$('album-next').disabled=$('album-rotation').disabled=visibleAlbums.length<2;
 renderAlbumGrid();showSlide(0);updateRotation();
}
$('year').onchange=()=>{focusHeld=false;render();};
$('album-chooser').onchange=()=>{
 focusHeld=false;browseSlide(Number($('album-chooser').value));
 const card=$('grid').children[slideIndex];
 card?.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'center'});
 card?.focus({preventScroll:true});
};
$('album-prev').onclick=()=>browseSlide(slideIndex-1);
$('album-next').onclick=()=>browseSlide(slideIndex+1);
$('album-rotation').onclick=()=>{rotationEnabled=!rotationEnabled;updateRotation();};
// Focus only suspends motion while a keyboard user is inside a moving slide.
// Hover and ordinary browsing never change the explicit Play/Pause preference.
function updateFocusHold(){
 const target=document.activeElement;
 focusHeld=(!!target.closest('#album-filters')&&target.tagName==='SELECT')||(carousel.contains(target)&&!!target.closest('.album-slide')&&target.matches(':focus-visible'));
 scheduleRotation();
}
carousel.addEventListener('focusin',updateFocusHold);
carousel.addEventListener('focusout',()=>queueMicrotask(updateFocusHold));
$('album-filters').addEventListener('focusin',updateFocusHold);
$('album-filters').addEventListener('focusout',()=>queueMicrotask(updateFocusHold));
carousel.addEventListener('keydown',event=>{
 if(event.target.tagName==='SELECT')return;
 if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();browseSlide(slideIndex+(event.key==='ArrowRight'?1:-1));}
});
let touchStart=null,suppressClickUntil=0;
$('slider-window').addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'){clearTimeout(rotationTimer);touchStart={x:event.clientX,y:event.clientY};}});
$('slider-window').addEventListener('pointerup',event=>{
 if(!touchStart)return;
 const dx=event.clientX-touchStart.x,dy=event.clientY-touchStart.y;touchStart=null;
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){suppressClickUntil=performance.now()+400;browseSlide(slideIndex+(dx<0?1:-1));}else scheduleRotation();
});
$('slider-window').addEventListener('pointercancel',()=>{touchStart=null;scheduleRotation();});
$('slider-window').addEventListener('click',event=>{if(performance.now()<suppressClickUntil){event.preventDefault();event.stopPropagation();}},true);
// Observe the slider itself: the full album grid makes the section much taller.
new IntersectionObserver(entries=>{collectionVisible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.15;scheduleRotation();},{threshold:[0,.15]}).observe($('slider-window'));
addEventListener('visibilitychange',scheduleRotation);
reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)pauseRotation();});
let loadingCollection=false;
async function loadCollection(){
 if(loadingCollection)return;
 loadingCollection=true;$('collection-retry').hidden=true;
 $('status').textContent='Opening the collection…';
 try{
  if(!allowedHosts.includes(location.hostname))throw Error('Unsupported host');
  galleries=await loadCollectionIndex(new URL('./',location.href));
  $('year').replaceChildren(new Option('All years','all'));
  for(const year of [...new Set(galleries.map(g=>g.date.slice(0,4)))].sort().reverse())$('year').append(new Option(year,year));
  render();restoreAlbum();$('collection-status').hidden=true;
 }catch{
  $('status').textContent='The collection is temporarily unavailable. Please try again.';
  $('collection-retry').hidden=false;
 }finally{loadingCollection=false;}
}
$('collection-retry').onclick=loadCollection;
void loadCollection();
});
