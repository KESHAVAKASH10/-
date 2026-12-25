import type { PoseObservation } from '../types';

export interface Joint3D { id:number; x:number; y:number; z:number; visibility:number }
export interface MovementFrame { timestampMs:number; joints:Joint3D[]; provenance:'illustrative'|'model-estimated'; source:string }
export const CONNECTIONS:readonly (readonly [number,number])[]=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[0,11],[0,12]];
const finite=(n:number)=>Number.isFinite(n);
export function validateFrame(frame:MovementFrame):void {
  if(!finite(frame.timestampMs)||frame.timestampMs<0||!frame.joints.length||!['illustrative','model-estimated'].includes(frame.provenance)) throw new Error('Invalid movement frame');
  const ids=new Set<number>();
  for(const j of frame.joints){if(!Number.isInteger(j.id)||ids.has(j.id)||![j.x,j.y,j.z,j.visibility].every(finite)||j.visibility<0||j.visibility>1)throw new Error('Invalid movement joint');ids.add(j.id);}
}
export function neutralMovementFrame(timestampMs=0):MovementFrame {
 const positions:Record<number,number[]>={0:[0,-.85,0],11:[-.22,-.5,0],12:[.22,-.5,0],13:[-.38,-.15,0],14:[.38,-.15,0],15:[-.43,.15,0],16:[.43,.15,0],23:[-.15,.05,0],24:[.15,.05,0],25:[-.16,.5,0],26:[.16,.5,0],27:[-.17,.95,0],28:[.17,.95,0]};
 return {timestampMs,provenance:'illustrative',source:'neutral illustration; not a measured body',joints:Object.entries(positions).map(([id,p])=>({id:Number(id),x:p[0],y:p[1],z:p[2],visibility:1}))};
}
export function createMovementTwin(pose:PoseObservation,space:'world'|'image'='world'):MovementFrame {
 const world=space==='world'; const points=world?pose.worldLandmarks:pose.landmarks;
 if(!points.length)throw new Error('Requested landmark space unavailable');
 const frame:MovementFrame={timestampMs:pose.timestampMs,provenance:world&&pose.source==='mediapipe'?'model-estimated':'illustrative',source:world?'Model-estimated world coordinates; not verified reconstruction':'Image-plane illustration; depth is not reconstructed',joints:points.map((p,id)=>({id,x:world?p.x:(p.x-.5)*2,y:world?p.y:(p.y-.5)*2,z:world?p.z:0,visibility:Math.min(p.visibility,p.presence)}))};
 validateFrame(frame);return frame;
}
export interface PhaseInterval {name:string;startMs:number;endMs:number}
export interface ObservationGap {startMs:number;endMs:number;reason:string}
export class MovementTimeline {
 readonly frames:readonly MovementFrame[]; readonly phases:readonly PhaseInterval[];readonly gaps:readonly ObservationGap[];
 constructor(frames:readonly MovementFrame[],readonly maxGapMs=250,phases:readonly PhaseInterval[]=[],gaps:readonly ObservationGap[]=[]){
  if(!finite(maxGapMs)||maxGapMs<=0)throw new Error('Invalid gap threshold');
  this.frames=frames.map(f=>{validateFrame(f);return structuredClone(f);});
  for(let i=1;i<frames.length;i++)if(frames[i].timestampMs<=frames[i-1].timestampMs)throw new Error('Timestamps must increase');
  for(const p of phases)if(!p.name.trim()||!finite(p.startMs)||!finite(p.endMs)||p.endMs<p.startMs)throw new Error('Invalid phase');
  this.phases=structuredClone(phases);
  for(const g of gaps)if(!g.reason.trim()||!finite(g.startMs)||!finite(g.endMs)||g.startMs<0||g.endMs<g.startMs)throw new Error('Invalid observation gap');
  this.gaps=structuredClone(gaps);
 }
 at(timestampMs:number):{frame:MovementFrame|null;gap:boolean;phase:string|null}{
  if(!finite(timestampMs))throw new Error('Invalid seek time');
  const phase=this.phases.find(p=>timestampMs>=p.startMs&&timestampMs<=p.endMs)?.name??null;
  if(this.gaps.some(g=>timestampMs>=g.startMs&&timestampMs<=g.endMs))return {frame:null,gap:true,phase};
  if(!this.frames.length||timestampMs<this.frames[0].timestampMs||timestampMs>this.frames.at(-1)!.timestampMs)return {frame:null,gap:true,phase};
  let low=0,high=this.frames.length-1;while(low<high){const mid=Math.ceil((low+high)/2);if(this.frames[mid].timestampMs<=timestampMs)low=mid;else high=mid-1;}
  const previous=this.frames[low],next=this.frames[low+1];
  if(this.gaps.some(g=>g.startMs>previous.timestampMs&&g.startMs<=timestampMs))return {frame:null,gap:true,phase};
  const gap=timestampMs!==previous.timestampMs&&!!next&&next.timestampMs-previous.timestampMs>this.maxGapMs;
  return {frame:gap?null:structuredClone(previous),gap,phase};
 }
 segments():{startMs:number;endMs:number;gapAfter:boolean}[]{
  const out:{startMs:number;endMs:number;gapAfter:boolean}[]=[];if(!this.frames.length)return out;
  let start=this.frames[0].timestampMs;
  for(let i=1;i<this.frames.length;i++)if(this.frames[i].timestampMs-this.frames[i-1].timestampMs>this.maxGapMs){out.push({startMs:start,endMs:this.frames[i-1].timestampMs,gapAfter:true});start=this.frames[i].timestampMs;}
  out.push({startMs:start,endMs:this.frames.at(-1)!.timestampMs,gapAfter:false});return out;
 }
}
export function projectJoint(j:Joint3D,width:number,height:number,yaw=0,pitch=0,scale=1,panX=0,panY=0):{x:number;y:number;depth:number}{
 if(![j.x,j.y,j.z,width,height,yaw,pitch,scale,panX,panY].every(finite)||width<=0||height<=0||scale<=0)throw new Error('Invalid projection');
 const x=j.x*Math.cos(yaw)+j.z*Math.sin(yaw),z=-j.x*Math.sin(yaw)+j.z*Math.cos(yaw);
 const y=j.y*Math.cos(pitch)-z*Math.sin(pitch),depth=j.y*Math.sin(pitch)+z*Math.cos(pitch);
 const perspective=3/Math.max(.25,3+depth),unit=Math.min(width,height)*.38*scale;
 return {x:width/2+x*unit*perspective+panX,y:height/2+y*unit*perspective+panY,depth};
}
export class CanvasMovementExplorer {
 private frame:MovementFrame|null=neutralMovementFrame();private timeline:MovementTimeline|null=null;private yaw=0;private pitch=0;private scale=1;private px=0;private py=0;private request:number|null=null;private currentMs=0;private disposed=false;private drag:{x:number;y:number;pan:boolean}|null=null;
 private down=(e:PointerEvent)=>{this.drag={x:e.clientX,y:e.clientY,pan:e.shiftKey};this.canvas.setPointerCapture?.(e.pointerId);};
 private move=(e:PointerEvent)=>{if(!this.drag)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;this.drag.pan?this.pan(dx,dy):this.rotate(dx*.01,dy*.01);this.drag={x:e.clientX,y:e.clientY,pan:e.shiftKey};};
 private up=()=>{this.drag=null;};private wheel=(e:WheelEvent)=>{e.preventDefault();this.zoom(Math.exp(-e.deltaY*.001));};
 constructor(private canvas:HTMLCanvasElement){canvas.addEventListener('pointerdown',this.down);canvas.addEventListener('pointermove',this.move);canvas.addEventListener('pointerup',this.up);canvas.addEventListener('pointercancel',this.up);canvas.addEventListener('wheel',this.wheel,{passive:false});this.render();}
 setModel(frame:MovementFrame){validateFrame(frame);this.frame=structuredClone(frame);this.render();}
 setTimeline(timeline:MovementTimeline){this.pause();this.timeline=timeline;this.seek(timeline.frames[0]?.timestampMs??0);}
 clearTimeline(){this.pause();this.timeline=null;this.frame=null;this.currentMs=0;this.render();}
 seek(ms:number){this.currentMs=ms;if(this.timeline)this.frame=this.timeline.at(ms).frame;this.render();}
 rotate(yaw:number,pitch:number){if(![yaw,pitch].every(finite))throw new Error('Invalid rotation');this.yaw+=yaw;this.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,this.pitch+pitch));this.render();}
 pan(x:number,y:number){if(![x,y].every(finite))throw new Error('Invalid pan');this.px+=x;this.py+=y;this.render();}
 zoom(factor:number){if(!finite(factor)||factor<=0)throw new Error('Invalid zoom');this.scale=Math.max(.2,Math.min(5,this.scale*factor));this.render();}
 play(){if(this.disposed||this.request!==null||!this.timeline?.frames.length)return;const start=performance.now(),offset=this.currentMs,end=this.timeline.frames.at(-1)!.timestampMs;const tick=(now:number)=>{this.request=null;this.seek(Math.min(end,offset+now-start));if(this.currentMs<end)this.request=requestAnimationFrame(tick);};this.request=requestAnimationFrame(tick);}
 pause(){if(this.request!==null)cancelAnimationFrame(this.request);this.request=null;}
 render(){if(this.disposed)return;const c=this.canvas.getContext('2d');if(!c)return;const w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);c.fillStyle='#0c1726';c.fillRect(0,0,w,h);c.fillStyle='#e3eef9';c.font='13px sans-serif';c.fillText(this.frame?`${this.frame.provenance} movement — illustrative view`:'No observation in this timeline gap',12,22);if(!this.frame)return;
 const points=new Map(this.frame.joints.filter(j=>j.visibility>=.5).map(j=>[j.id,projectJoint(j,w,h,this.yaw,this.pitch,this.scale,this.px,this.py)]));c.strokeStyle='#70d6c1';c.lineWidth=3;for(const [a,b] of CONNECTIONS){const p=points.get(a),q=points.get(b);if(p&&q){c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();}}c.fillStyle='#f0c77d';for(const p of points.values()){c.beginPath();c.arc(p.x,p.y,5,0,Math.PI*2);c.fill();}}
 dispose(){this.pause();this.timeline=null;this.frame=null;this.disposed=true;this.canvas.removeEventListener('pointerdown',this.down);this.canvas.removeEventListener('pointermove',this.move);this.canvas.removeEventListener('pointerup',this.up);this.canvas.removeEventListener('pointercancel',this.up);this.canvas.removeEventListener('wheel',this.wheel);}
}
