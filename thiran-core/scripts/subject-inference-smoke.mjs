import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto(process.env.THIRAN_URL||'http://127.0.0.1:5180/smoke.html');
 const result=await page.evaluate(async()=>{
  const {ResilientPoseProvider}=await import('/src/workers/index.ts');const {SubjectTracker}=await import('/src/subject-tracking/index.ts');
  const image=new Image();image.src='/models/pose-test.jpg';await image.decode();
  const c=document.createElement('canvas');c.width=image.width*2;c.height=image.height;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0);
  const provider=new ResilientPoseProvider(),tracker=new SubjectTracker();await provider.initialize();
  const first=await provider.infer({frameId:'single-photo',timestampMs:0,width:c.width,height:c.height,image:c});const selected=tracker.select(first);
  ctx.drawImage(image,image.width,0);const both=await provider.infer({frameId:'composed-two-photos',timestampMs:100,width:c.width,height:c.height,image:c});const tracked=tracker.select(both);const hip=(p)=>(p.landmarks[23].x+p.landmarks[24].x)/2;
  const result={fixture:'Actual model inference on one then two copies of the official static test photo; not live identity or crossing validation',initialCandidates:first.candidates?.length,laterCandidates:both.candidates?.length,status:tracked.status,sameTrack:selected.trackId===tracked.trackId,initialHipX:hip(selected.pose),selectedHipX:tracked.pose.landmarks.length?hip(tracked.pose):null,executionPath:provider.executionPath};provider.dispose();return result;
 });
 await writeFile('docs/subject-inference-smoke-result.json',JSON.stringify(result,null,2));console.log(result);
 if(result.initialCandidates!==1||result.laterCandidates<2||result.status!=='locked'||!result.sameTrack||Math.abs(result.initialHipX-result.selectedHipX)>.1)throw Error('Actual candidate association smoke failed');
}finally{await browser.close();}
