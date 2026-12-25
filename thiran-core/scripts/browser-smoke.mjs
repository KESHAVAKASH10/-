import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
try{
const page=await browser.newPage();page.on('console',m=>console.log(m.text()));await page.goto(process.env.THIRAN_URL||'http://127.0.0.1:5175/smoke.html');
const result=await page.evaluate(async()=>{
 const {ResilientPoseProvider:MediaPipePoseProvider}=await import('/src/workers/index.ts');
 const {VideoFileFrameSource}=await import('/src/capture/index.ts');
 const image=new Image();image.src='/models/pose-test.jpg';await image.decode();
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').drawImage(image,0,0);
 const provider=new MediaPipePoseProvider();await provider.initialize();
 const observation=await provider.infer({frameId:'official-image',timestampMs:0,width:canvas.width,height:canvas.height,image:canvas});
 provider.dispose();
 const chunks=[];const stream=canvas.captureStream(10);const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});recorder.ondataavailable=e=>chunks.push(e.data);const done=new Promise(resolve=>recorder.onstop=resolve);recorder.start();const redraw=setInterval(()=>canvas.getContext('2d').drawImage(image,0,0),40);await new Promise(resolve=>setTimeout(resolve,1000));clearInterval(redraw);recorder.stop();await done;stream.getTracks().forEach(t=>t.stop());
 if(!chunks.reduce((sum,b)=>sum+b.size,0))throw Error('Empty MediaRecorder output');const header=Array.from(new Uint8Array(await chunks[0].arrayBuffer()).slice(0,16));console.log('RECORDED',chunks.map(b=>b.size),header);const video=document.createElement('video');document.body.append(video);const source=new VideoFileFrameSource(video,5);const times=[];const landmarks=[];await provider.initialize();source.onFrame(async frame=>{times.push(frame.timestampMs);const pose=await provider.infer(frame);landmarks.push(pose.landmarks.length);});await source.initialize(new File(chunks,'static-fixture.webm',{type:'video/webm;codecs=vp8'}));await source.start();source.dispose();const workerPath=provider.executionPath;const fallbackReason=provider.fallbackReason;provider.dispose();
 return {fixture:'Official MediaPipe pose.jpg; generated static video tests decoding only, not movement validity',workerPath,fallbackReason,image:{landmarks:observation.landmarks.length,subjects:observation.subjectCount,firstLandmark:observation.landmarks[0]},video:{timestamps:times,landmarkCounts:landmarks},userAgent:navigator.userAgent};
});
if(result.image.landmarks!==33||!result.video.timestamps.length||!result.video.landmarkCounts.some(n=>n===33))throw Error(JSON.stringify(result));
await writeFile('docs/browser-smoke-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}






