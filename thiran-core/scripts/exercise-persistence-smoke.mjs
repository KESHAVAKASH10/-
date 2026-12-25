import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5176/smoke.html');
 const result=await page.evaluate(async()=>{
  const {MonoFusion}=await import('/src/core/index.ts');const {exerciseProtocol}=await import('/src/core/protocols.ts');
  const {exerciseSequence}=await import('/src/exercises/samples.ts');const {deleteExercise,loadExerciseBundle}=await import('/src/exercises/persistence.ts');
  await deleteExercise('squat');const e=new MonoFusion(document.createElement('video'),exerciseProtocol('squat'),{exercise:'squat'});await e.enablePersistence();
  const decision={status:'ESTIMATED',passedChecks:[],failedChecks:[],qualityIndicators:{}};
  // Synthetic runtime evidence tests storage; this is deliberately not a model or athlete accuracy test.
  for(const p of exerciseSequence('squat'))e.exercise.process(p,decision,p);
  for(const p of exerciseSequence('squat','invalid')){p.timestampMs+=3000;e.exercise.process(p,decision,p);}
  e.setMode('BALANCED');e.dispose();await new Promise(r=>setTimeout(r,500));
  const next=new MonoFusion(document.createElement('video'),exerciseProtocol('squat'),{exercise:'squat'});const restored=await next.enablePersistence();const state=next.getStatus().exercise;next.clear();await new Promise(r=>setTimeout(r,500));const deleted=await loadExerciseBundle('squat')===undefined;next.dispose();
  return {fixture:'Synthetic exercise events, real IndexedDB and engine save/dispose/restore queue',restored,valid:state.validCount,invalid:state.invalidCount,phase:state.phase,deleted};
 });
 if(!result.restored||result.valid!==1||result.invalid!==1||!result.deleted||result.phase!=='SEEK_START')throw Error(JSON.stringify(result));await writeFile('docs/exercise-persistence-smoke-result.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();}
