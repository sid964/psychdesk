/* Optional guided scrolling; native scrolling is always available. */
const world=window.PsychDeskWorld3D;
const toggle=document.getElementById('worldGuide');
const panel=document.getElementById('worldGuidePanel');
const content=document.getElementById('worldGuideContent');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const status=document.getElementById('worldStatus');
const otherControls=['ambientToggle','qualityToggle','worldReset','worldTour'].map(id=>document.getElementById(id)).filter(Boolean);
let active=false,disposed=false,epoch=0,lenis=null,trigger=null,tick=null,loading=null,previousDisabled=[];
function reduced(){
 try{return media.matches||['quiet','off'].includes(localStorage.getItem('psychdesk-motion-mode-v1'));}
 catch{return media.matches;}
}
function progress(){
 const max=panel.scrollHeight-panel.clientHeight;
 return max>0?Math.max(0,Math.min(1,panel.scrollTop/max)):0;
}
function apply(p=progress()){if(active)world.setGuideProgress(p,reduced());}
function nativeScroll(){if(!trigger)apply();}
function loadScript(src,ready){
 if(ready())return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const timer=setTimeout(()=>finish(new Error('Animation library timed out')),10000);
  function finish(error){clearTimeout(timer);script.onload=script.onerror=null;if(error){script.remove();reject(error);}else resolve();}
  script.src=src;script.async=true;
  script.onload=()=>finish(ready()?null:new Error('Library did not initialize'));
  script.onerror=()=>finish(new Error('Animation library unavailable'));
  document.head.append(script);
 });
}
function libraries(){
 if(!loading){
  const base='https://cdn.jsdelivr.net/npm/';
  loading=Promise.allSettled([
   loadScript(base+'gsap@3.13.0/dist/gsap.min.js',()=>window.gsap).then(()=>loadScript(base+'gsap@3.13.0/dist/ScrollTrigger.min.js',()=>window.ScrollTrigger)),
   loadScript(base+'lenis@1.3.4/dist/lenis.min.js',()=>window.Lenis)
  ]).finally(()=>{loading=null;});
 }
 return loading;
}
function stopEnhancements(){
 if(tick&&window.gsap)window.gsap.ticker.remove(tick);
 tick=null;
 trigger?.kill();trigger=null;
 lenis?.destroy();lenis=null;
}
async function enhance(){
 const current=++epoch;
 stopEnhancements();
 if(reduced()||!active)return;
 await libraries();
 if(disposed||!active||current!==epoch||reduced())return;
 try{
  const {gsap,ScrollTrigger,Lenis}=window;
  if(!gsap||!ScrollTrigger)return;
  gsap.registerPlugin(ScrollTrigger);
  trigger=ScrollTrigger.create({scroller:panel,trigger:content,start:0,end:()=>Math.max(1,panel.scrollHeight-panel.clientHeight),onUpdate:self=>apply(self.progress),onRefresh:()=>apply()});
  if(Lenis){
   lenis=new Lenis({wrapper:panel,content,eventsTarget:panel,autoRaf:false,smoothWheel:true,lerp:.12});
   lenis.on('scroll',ScrollTrigger.update);
   tick=time=>lenis?.raf(time*1000);
   gsap.ticker.add(tick);
  }
  trigger.refresh();apply();
 }catch(error){stopEnhancements();apply();console.warn('Guided scroll uses native scrolling:',error);}
}
function open(){
 if(active||disposed)return;
 active=true;
 previousDisabled=otherControls.map(el=>el.disabled);
 otherControls.forEach(el=>el.disabled=true);
 world.setGuideMode(true);
 panel.hidden=false;document.body.classList.add('world-guided');
 panel.scrollTop=0;
 toggle.setAttribute('aria-pressed','true');toggle.textContent='Free explore';
 status.textContent='Guided route · scroll the panel or use Page Down';
 panel.focus({preventScroll:true});apply();enhance();
}
function close({restoreFocus=true}={}){
 if(!active)return;
 active=false;++epoch;stopEnhancements();
 panel.hidden=true;document.body.classList.remove('world-guided');
 otherControls.forEach((el,i)=>el.disabled=previousDisabled[i]);
 world.setGuideMode(false);
 toggle.setAttribute('aria-pressed','false');toggle.textContent='Scroll tour';
 status.textContent='Living landscape · free exploration';
 if(restoreFocus)toggle.focus({preventScroll:true});
}
function preferenceChange(){if(active){++epoch;stopEnhancements();apply();enhance();}}
function keydown(event){
 if(active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();}
}
if(world?.setGuideMode&&toggle&&panel&&content){
 toggle.hidden=false;toggle.addEventListener('click',()=>active?close():open());
 panel.addEventListener('scroll',nativeScroll,{passive:true});
 panel.addEventListener('keydown',event=>{
  if(event.target!==panel)return;
  const delta={PageDown:panel.clientHeight,PageUp:-panel.clientHeight,ArrowDown:45,ArrowUp:-45}[event.key];
  if(delta!==undefined){event.preventDefault();if(lenis)lenis.scrollTo(panel.scrollTop+delta);else panel.scrollTop+=delta;}
 });
 media.addEventListener('change',preferenceChange);
 window.addEventListener('storage',preferenceChange);
 window.addEventListener('keydown',keydown,true);
 window.addEventListener('pagehide',event=>{
  close({restoreFocus:false});
  if(event.persisted)return;
  disposed=true;media.removeEventListener('change',preferenceChange);
  window.removeEventListener('storage',preferenceChange);
  window.removeEventListener('keydown',keydown,true);
 });
}
