import {mountCollaboration} from '../collaboration/ui';
import type {EngineSnapshot} from '../core';
import type {PoseObservation,Receipt} from '../types';
import {mountLearning} from './learning-view';
import {mountExploration} from './exploration-view';
import {mountExperience} from './experience-view';
import './style.css';

/** Optional DOM adapter; engine modules also work independently. */
export function mountAcademy(options:{observer:HTMLElement;getPose:()=>PoseObservation|null;getReceipts?:()=>Receipt[];active:()=>boolean;stop:()=>void;pause:()=>void}) {
  const nav=document.createElement('nav');nav.className='academy-nav';nav.setAttribute('aria-label','Sports workspace');
  const workspace=document.createElement('main');workspace.className='academy-workspace';workspace.hidden=true;
  const welcome=document.createElement('p');welcome.textContent='Your sports workspace · Start as a guest. Learning records stay in memory unless you choose device saving.';workspace.append(welcome);
  options.observer.before(nav);options.observer.after(workspace);
  const panels=new Map<string,HTMLElement>();
  for(const [id,title] of [['learn','Discover & learn'],['explore','Movement & practice'],['collaborate','Review & connections'],['settings','Guidance & voice']]){const panel=document.createElement('section');panel.hidden=true;panel.setAttribute('aria-label',title);workspace.append(panel);panels.set(id,panel);}
  const learning=mountLearning(panels.get('learn')!);
  const exploration=mountExploration(panels.get('explore')!,options.getPose);
  const collaboration=mountCollaboration(panels.get('collaborate')!,{getReceipts:options.getReceipts});
  const experience=mountExperience(panels.get('settings')!,{active:options.active,pause:options.pause});
  const capture=document.createElement('button');capture.type='button';capture.textContent='Capture an 8-second movement timeline';capture.onclick=()=>{if(!options.active()){captureNotice.textContent='Start a camera or recorded-video session first.';return;}panels.get('explore')!.querySelector<HTMLButtonElement>('[data-capture]')!.click();captureNotice.textContent='Capturing up to 8 seconds in memory. Open Movement & practice after capture to inspect or delete it.';};
  const captureNotice=document.createElement('p');captureNotice.setAttribute('role','status');options.observer.append(capture,captureNotice);
  const guidance=document.createElement('details');guidance.className='academy-controls';const summary=document.createElement('summary');summary.textContent='Guidance, voice and hands-free preferences';guidance.append(summary,panels.get('settings')!);panels.get('settings')!.hidden=false;panels.delete('settings');options.observer.append(guidance);
  let selected='observe';const buttons=new Map<string,HTMLButtonElement>();
  const select=(id:string)=>{const route=id==='settings'?'observe':id;if(selected==='explore'&&route!=='explore')exploration.pausePlayback();if(selected==='observe'&&route!=='observe')options.stop();selected=route;options.observer.hidden=route!=='observe';workspace.hidden=route==='observe';for(const [key,panel]of panels)panel.hidden=key!==route;for(const[key,button]of buttons)button.setAttribute('aria-current',key===id?'page':'false');if(id==='settings'){guidance.open=true;guidance.scrollIntoView({block:'start'});}};
  for(const[id,label]of [['observe','Observe exercises'],['learn','Discover & learn'],['explore','Movement & practice'],['collaborate','Review & connections'],['settings','Guidance & voice']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>select(id);nav.append(button);buttons.set(id,button);}
  select('observe');
  const flow=(event:Event)=>{const mode=(event as CustomEvent<string>).detail;guidance.open=mode==='guided';for(const detail of options.observer.querySelectorAll('details'))if(detail!==guidance)detail.open=mode==='pro';const order=mode==='explore'?['learn','explore','collaborate','observe','settings']:['observe','learn','explore','collaborate','settings'];for(const key of order)nav.append(buttons.get(key)!);};
  options.observer.addEventListener('thiran-flow',flow);
  return {observe(snapshot:EngineSnapshot){experience.observe(snapshot);exploration.observe(snapshot.pose);},dispose(){options.observer.removeEventListener('thiran-flow',flow);learning.dispose();exploration.dispose();experience.dispose();collaboration.dispose();guidance.remove();capture.remove();captureNotice.remove();nav.remove();workspace.remove();}};
}

