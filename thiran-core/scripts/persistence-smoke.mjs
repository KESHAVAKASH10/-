import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto(process.env.THIRAN_URL||'http://127.0.0.1:5176/smoke.html');
 const result=await page.evaluate(async()=>{
  const {MonoFusion}=await import('/src/core/index.ts');
  const {IndexedDBCheckpointStore}=await import('/src/recovery/index.ts');
  const {syntheticPose,cycleAngles}=await import('/tests/fixtures.ts');
  const store=new IndexedDBCheckpointStore();await store.delete('local-session-v1');
  const e=new MonoFusion(document.createElement('video'));await e.enablePersistence();
  const decision={status:'ESTIMATED',passedChecks:[],failedChecks:[],qualityIndicators:{}};
  // Inject deterministic protocol evidence to test storage only, not model accuracy.
  cycleAngles.forEach((angle,i)=>e.protocol.process(syntheticPose(i*50,angle),{elbowAngle:angle},decision));
  e.setMode('BALANCED');e.dispose();await new Promise(r=>setTimeout(r,500));
  const restored=new MonoFusion(document.createElement('video'));const found=await restored.enablePersistence();const count=restored.getStatus().completed;
  restored.clear();await new Promise(r=>setTimeout(r,500));const deleted=await store.get('local-session-v1')===undefined;restored.dispose();
  return {fixture:'Synthetic protocol evidence; actual IndexedDB and engine queue/disposal',found,count,deleted};
 });
 if(!result.found||result.count!==1||!result.deleted)throw Error(JSON.stringify(result));
 await writeFile('docs/persistence-smoke-result.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();}

