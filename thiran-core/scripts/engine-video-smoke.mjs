import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5176/smoke.html');
 const result=await page.evaluate(async()=>{
  const {MonoFusion}=await import('/src/core/index.ts');
  const image=new Image();image.src='/models/pose-test.jpg';await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');
  let frame=0;const draw=()=>{ctx.drawImage(image,0,0);ctx.fillStyle='white';ctx.fillRect(0,0,130,30);ctx.fillStyle='black';ctx.fillText('Decode fixture '+frame++,5,20);};draw();
  document.body.append(canvas);const stream=canvas.captureStream(0),track=stream.getVideoTracks()[0],chunks=[];const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});const done=new Promise(resolve=>recorder.onstop=resolve);recorder.ondataavailable=e=>chunks.push(e.data);recorder.start();for(let i=0;i<20;i++){draw();track.requestFrame();await new Promise(r=>setTimeout(r,66));}recorder.stop();await done;stream.getTracks().forEach(t=>t.stop());
  const video=document.createElement('video');document.body.append(video);const engine=new MonoFusion(video);engine.setViewpointConfirmed(true);const timestamps=[];let maxLandmarks=0;
  const completed=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('ENGINE_VIDEO_TIMEOUT')),45000);engine.addEventListener('update',event=>{const s=event.detail;if(s.pose&&timestamps.at(-1)!==s.pose.timestampMs){timestamps.push(s.pose.timestampMs);maxLandmarks=Math.max(maxLandmarks,s.pose.landmarks.length);}if(s.status==='COMPLETED'){clearTimeout(timeout);resolve(s);}if(s.status==='ERROR'){clearTimeout(timeout);reject(Error(JSON.stringify(s.reasons)));}});});
  await engine.loadVideo(new File(chunks,'static-model-fixture.webm',{type:'video/webm'}));const status=await completed;engine.dispose();
  return {fixture:'Actual MonoFusion.loadVideo with MediaPipe; generated static-image recording validates wiring/decoding only, not exercise accuracy',timestamps,maxLandmarks,processingFps:status.metrics.effectiveFps,sourceSamplingFps:status.metrics.mediaSamplingFps,model:status.metrics.activeModel,executionPath:status.executionPath,videoReleased:video.getAttribute('src')===null};
 });
 if(result.timestamps.length<3||result.maxLandmarks!==33||!result.videoReleased)throw Error(JSON.stringify(result));await writeFile('docs/engine-video-smoke-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}
