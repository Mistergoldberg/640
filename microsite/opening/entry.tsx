import {useCallback, useEffect, useLayoutEffect, useReducer, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {createPlayerState, playerReducer} from '../player/vendor/src/player/playerReducer';
import {usePlaybackClock} from '../player/vendor/src/player/usePlaybackClock';

type Frame = {id:number; src:string; width:number; height:number};
type Sequence = {slug:string; title:string; date:string; frames:Frame[]};
const START_FRAMES=6, AHEAD=24, CONCURRENT=4;
const intro=(window as any).pixilationIntro;

function Opening({sequence}:{sequence:Sequence}) {
 const [state,dispatch]=useReducer(playerReducer,{initialIndex:0,total:sequence.frames.length,scope:{type:'year' as const,year:sequence.date.slice(0,4)}},createPlayerState);
 const stateRef=useRef(state);stateRef.current=state;
 const stage=useRef<HTMLDivElement>(null);
 const cache=useRef(new Map<number,{image:HTMLImageElement;ready:boolean}>());
 const pump=useRef(()=>{});const stopped=useRef(false);
 const finish=useCallback((reason:string)=>{if(stopped.current)return;stopped.current=true;dispatch({type:'PAUSE'});intro.finish(reason);},[]);
 const tick=useCallback(()=>{
  if(stopped.current)return false;
  const next=stateRef.current.currentIndex+1;
  if(next===sequence.frames.length){dispatch({type:'REACH_END'});return false;}
  if(!cache.current.get(next)?.ready){dispatch({type:'BUFFER_EMPTY',targetIndex:next});return false;}
  dispatch({type:'ADVANCE'});return true;
 },[sequence.frames.length]);
 usePlaybackClock({isRunning:state.status==='playing'&&!stopped.current,delayMs:state.delayMs,onTick:tick});

 useEffect(()=>{
  let disposed=false,inFlight=0;
  const stop=()=>{
   stopped.current=true;dispatch({type:'PAUSE'});
   for(const entry of cache.current.values()){
    entry.image.onload=null;entry.image.onerror=null;
    if(!entry.ready)entry.image.removeAttribute('src');
   }
  };
  pump.current=()=>{
   if(disposed||stopped.current)return;
   const current=stateRef.current.currentIndex;
   for(let index=current;index<Math.min(sequence.frames.length,current+AHEAD);index++){
    if(inFlight>=CONCURRENT)break;
    if(cache.current.has(index))continue;
    const frame=sequence.frames[index];const image=new Image();const entry={image,ready:false};
    cache.current.set(index,entry);inFlight++;
    image.decoding='async';image.width=frame.width;image.height=frame.height;
    image.alt=`${sequence.title} — frame ${index+1} of ${sequence.frames.length}`;
    image.dataset.frameId=String(frame.id);
    image.onload=async()=>{
     try{await image.decode();}catch{if(!disposed&&!stopped.current)finish('image-failed');return;}
     if(disposed||stopped.current)return;
     image.onload=null;image.onerror=null;entry.ready=true;inFlight--;
     if(stateRef.current.status==='loading'&&Array.from({length:START_FRAMES},(_,i)=>cache.current.get(i)?.ready).every(Boolean))dispatch({type:'READY'});
     if(stateRef.current.status==='buffering'&&stateRef.current.bufferTargetIndex===index)dispatch({type:'BUFFER_READY'});
     pump.current();
    };
    image.onerror=()=>{if(!disposed&&!stopped.current)finish('image-failed');};
    image.src=frame.src;
   }
  };
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')finish('skip');};
  addEventListener('pixilation-intro-stop',stop);addEventListener('keydown',escape);
  pump.current();
  return()=>{disposed=true;stop();removeEventListener('pixilation-intro-stop',stop);removeEventListener('keydown',escape);cache.current.clear();};
 },[sequence,finish]);

 useLayoutEffect(()=>{
  const entry=cache.current.get(state.currentIndex);
  if(!entry?.ready||!stage.current)return;
  stage.current.replaceChildren(entry.image);stage.current.dataset.frameIndex=String(state.currentIndex);
  clearTimeout(intro.bootTimer);
  for(const [index,cached] of cache.current){if(index<state.currentIndex-1){cached.image.onload=null;cached.image.onerror=null;cache.current.delete(index);}}
  pump.current();
  // Prepare the unchanged homepage underneath only when the final frames are buffered.
  if(state.currentIndex>=sequence.frames.length-30)intro.prepare();
 },[state.currentIndex,state.status,sequence.frames.length]);
 useEffect(()=>{
  if(state.status!=='ended')return;
  // The shared album reducer ends on arrival: hold its final frame for one full interval.
  const timeout=setTimeout(()=>finish('completed'),state.delayMs);return()=>clearTimeout(timeout);
 },[state.status,state.delayMs,finish]);
 useEffect(()=>{
  if(state.status!=='buffering')return;
  const timeout=setTimeout(()=>finish('buffer-timeout'),4000);return()=>clearTimeout(timeout);
 },[state.status,finish]);
 return <><div className="opening-stage" ref={stage} role="img" aria-label={sequence.title}/><button className="opening-skip" onClick={()=>finish('skip')}>Skip Intro <span aria-hidden="true">↗</span></button></>;
}

async function mount(){
 if(!intro?.enabled)return;
 const element=document.getElementById('opening-root')!;
 const root=createRoot(element);const abort=new AbortController();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const onReduced=()=>{if(reduced.matches)intro.finish('reduced-motion');};
 const stop=()=>abort.abort();
 const dispose=()=>{root.unmount();element.remove();reduced.removeEventListener('change',onReduced);removeEventListener('pixilation-intro-stop',stop);};
 addEventListener('pixilation-intro-dispose',dispose,{once:true});addEventListener('pixilation-intro-stop',stop);
 reduced.addEventListener('change',onReduced);
 try{
  const response=await fetch('./opening/sequence.json',{signal:abort.signal});if(!response.ok)throw Error('Sequence unavailable');
  const sequence:Sequence=await response.json();
  if(sequence.slug!=='640x480-2011-09-12'||sequence.frames.length!==363||sequence.frames.some(f=>!f.src.startsWith('https://thesubversiveartist.com/wp-content/uploads/')))throw Error('Unexpected sequence');
  if(intro.enabled)root.render(<Opening sequence={sequence}/>);
 }catch{intro.finish('unavailable');}
}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',mount,{once:true});else void mount();
