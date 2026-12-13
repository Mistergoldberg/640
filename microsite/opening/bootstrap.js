// Local-only experiment. Direct links, history restoration and reduced motion bypass it.
window.pixilationHomeReady=new Promise(resolve=>{
 const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
 const navigation=performance.getEntriesByType('navigation')[0];
 const enabled=local&&!location.search&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&navigation?.type!=='back_forward';
 let prepared=false,finished=false;
 const prepare=()=>{if(prepared)return;prepared=true;document.documentElement.classList.add('opening-prepared');resolve();};
 const finish=reason=>{
  if(finished)return;finished=true;window.pixilationIntro.enabled=false;clearTimeout(window.pixilationIntro.bootTimer);
  prepare();document.getElementById('homepage')?.removeAttribute('inert');dispatchEvent(new Event('pixilation-intro-stop'));
  const opening=document.getElementById('opening-root');if(opening){opening.dataset.result=reason;opening.classList.add('is-leaving');}
  setTimeout(()=>{dispatchEvent(new Event('pixilation-intro-dispose'));opening?.remove();document.documentElement.classList.remove('opening-active','opening-prepared');},250);
 };
 window.pixilationIntro={enabled,prepare,finish};
 if(!enabled){resolve();return;}
 document.documentElement.classList.add('opening-active');
 window.pixilationIntro.bootTimer=setTimeout(()=>finish('load-timeout'),10000);
 const module=document.createElement('script');module.type='module';module.src='./opening/index.js';module.onerror=()=>finish('unavailable');document.head.append(module);
});
