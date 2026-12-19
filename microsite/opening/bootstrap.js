// Homepage opening. Direct links, history restoration and reduced motion bypass it.
window.pixilationHomeReady=new Promise(resolve=>{
 const allowedHost=['pixilation.org','www.pixilation.org','127.0.0.1','localhost','[::1]'].includes(location.hostname);
 const navigation=performance.getEntriesByType('navigation')[0];
 const enabled=!window.pixilationHomeStarted&&allowedHost&&!location.search&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&navigation?.type!=='back_forward';
 let prepared=false,finished=false;
 const prepare=()=>{if(prepared)return;prepared=true;document.documentElement.classList.add('opening-prepared');resolve();};
 const finish=reason=>{
  if(finished)return;finished=true;window.pixilationIntro.enabled=false;clearTimeout(window.pixilationIntro.bootTimer);
  if(reason==='skip'){const url=new URL(location.href);url.hash='splash';history.replaceState(history.state,'',url);scrollTo({top:0,behavior:'instant'});}
  window.pixilationIntro.stopSplash?.();prepare();document.getElementById('homepage')?.removeAttribute('inert');dispatchEvent(new Event('pixilation-intro-stop'));
  const opening=document.getElementById('opening-root');if(opening){opening.dataset.result=reason;opening.classList.add('is-leaving');}
  setTimeout(()=>{
   dispatchEvent(new Event('pixilation-intro-dispose'));opening?.remove();document.documentElement.classList.remove('opening-active','opening-prepared');
   if(reason==='skip'){document.getElementById('splash')?.scrollIntoView({behavior:'instant'});document.getElementById('title')?.focus({preventScroll:true});}
  },250);
 };
 window.pixilationIntro={enabled,prepare,finish};
 if(!enabled){resolve();return;}
 document.documentElement.classList.add('opening-active');
 const start=()=>{
  if(finished)return;
  const opening=document.getElementById('opening-root');
  opening.querySelector('.opening-skip').addEventListener('click',()=>finish('skip'));
  const splash=document.getElementById('splash').cloneNode(true);
  splash.removeAttribute('id');splash.removeAttribute('aria-labelledby');splash.classList.add('opening-splash');
  splash.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
  const video=splash.querySelector('video');video.loop=false;video.muted=true;video.preload='auto';
  opening.prepend(splash);
  const deadline=()=>{clearTimeout(window.pixilationIntro.bootTimer);window.pixilationIntro.bootTimer=setTimeout(()=>finish('load-timeout'),10000);};
  const stopSplash=()=>{video.pause();video.onended=null;video.onerror=null;video.ontimeupdate=null;removeEventListener('keydown',escape);motion.removeEventListener('change',changed);};
  const next=()=>{
   if(finished)return;stopSplash();deadline();
   const module=document.createElement('script');module.type='module';module.src=__OPENING_MODULE__;module.onerror=()=>finish('unavailable');document.head.append(module);
  };
  const escape=e=>{if(e.key==='Escape')finish('skip');};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');const changed=()=>{if(motion.matches)finish('reduced-motion');};
  addEventListener('keydown',escape);motion.addEventListener('change',changed);
  window.pixilationIntro.stopSplash=stopSplash;
  splash.querySelector('a').addEventListener('click',()=>finish('skip'));
  video.onended=next;video.onerror=()=>finish('splash-failed');video.ontimeupdate=deadline;
  deadline();video.play().catch(()=>finish('autoplay-blocked'));
 };
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',start,{once:true});else start();
});
