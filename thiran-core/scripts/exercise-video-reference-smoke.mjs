import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
try{
 const page=await browser.newPage();await page.goto(process.env.THIRAN_URL||'http://127.0.0.1:5180/smoke.html');
 const result=await page.evaluate(async()=>{
  const {MonoFusion}=await import('/src/core/index.ts');const {exerciseProtocol}=await import('/src/core/protocols.ts');
  const image=new Image();image.src='/models/pose-test.jpg';await image.decode();
  const {recordImageFixture}=await import('/scripts/record-fixture.mjs');const {chunks}=await recordImageFixture(image);
  const video=document.createElement('video');document.body.append(video);const engine=new MonoFusion(video,exerciseProtocol('verticaljump'),{exercise:'verticaljump'});engine.setViewpointConfirmed(true);
  const wait=(predicate)=>new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('REFERENCE_TEST_TIMEOUT')),40000);const listener=e=>{if(predicate(e.detail)){clearTimeout(timeout);engine.removeEventListener('update',listener);resolve(e.detail);}};engine.addEventListener('update',listener);});
  let forcedReferencePause=false,frames=0,lastTime=-1;
  engine.addEventListener('update',event=>{const state=event.detail;if(state.status==='INTERRUPTED'&&state.reasons.includes('FLOOR_REFERENCE_REQUIRED'))forcedReferencePause=true;if(state.status==='ASSESSING'&&state.pose&&state.pose.timestampMs!==lastTime){lastTime=state.pose.timestampMs;frames++;if(frames===2)engine.pause('USER_PAUSED');}});
  const paused=wait(s=>s.status==='INTERRUPTED'&&s.reasons.includes('USER_PAUSED'));await engine.loadVideo(new File(chunks,'static-reference-fixture.webm',{type:'video/webm'}));const initial=await paused;
  const firstTimestamp=initial.pose?.timestampMs;await new Promise(r=>setTimeout(r,150));const held=engine.getStatus().pose?.timestampMs===firstTimestamp;
  engine.setExerciseReference('floorLine',.9);const finished=wait(s=>s.status==='COMPLETED');await engine.resume();const final=await finished;engine.dispose();
  return {fixture:'Actual video/model; automatic advancement and explicit user pause/reference/resume only, no jump accuracy claim',forcedReferencePause,frames,heldOnManualPause:held,valid:final.completed,invalid:final.exercise.invalidCount,completed:final.status==='COMPLETED',sourceSamplingFps:final.metrics.mediaSamplingFps};

 });
 if(result.forcedReferencePause||result.frames<3||!result.heldOnManualPause||!result.completed)throw Error(JSON.stringify(result));await writeFile('docs/exercise-video-reference-smoke-result.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();}
