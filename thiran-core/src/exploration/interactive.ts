export interface Point2 {x:number;y:number}
export interface SpaceLayout {width:number;depth:number;camera:Point2&{yawRadians:number;fieldOfViewDegrees:number};obstacles:{id:string;x:number;y:number;width:number;depth:number}[]}
export function validateSpace(layout:SpaceLayout):void {
 const {camera:c}=layout;
 if(![layout.width,layout.depth,c.x,c.y,c.yawRadians,c.fieldOfViewDegrees].every(Number.isFinite)||layout.width<=0||layout.depth<=0||c.x<0||c.x>layout.width||c.y<0||c.y>layout.depth||c.fieldOfViewDegrees<=0||c.fieldOfViewDegrees>=180)throw new Error('Invalid room or camera dimensions');
 const ids=new Set<string>();for(const o of layout.obstacles){if(!o.id||ids.has(o.id)||![o.x,o.y,o.width,o.depth].every(Number.isFinite)||o.width<=0||o.depth<=0||o.x<0||o.y<0||o.x+o.width>layout.width||o.y+o.depth>layout.depth)throw new Error('Obstacle must fit inside the entered space');ids.add(o.id);}
}
const inside=(p:Point2,r:{x:number;y:number;width:number;depth:number})=>p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.depth;
function segmentIntersects(a:Point2,b:Point2,r:{x:number;y:number;width:number;depth:number}){let low=0,high=1;const d=[b.x-a.x,b.y-a.y],aValues=[a.x,a.y],mins=[r.x,r.y],maxs=[r.x+r.width,r.y+r.depth];for(let i=0;i<2;i++){if(Math.abs(d[i])<1e-10){if(aValues[i]<mins[i]||aValues[i]>maxs[i])return false;}else{let t1=(mins[i]-aValues[i])/d[i],t2=(maxs[i]-aValues[i])/d[i];if(t1>t2)[t1,t2]=[t2,t1];low=Math.max(low,t1);high=Math.min(high,t2);if(low>high)return false;}}return true;}
export function assessSpacePoint(layout:SpaceLayout,point:Point2):{visible:boolean;reasons:string[];distance:number}{
 validateSpace(layout);if(![point.x,point.y].every(Number.isFinite))throw new Error('Invalid target position');
 const reasons:string[]=[];if(point.x<0||point.y<0||point.x>layout.width||point.y>layout.depth)reasons.push('outside-entered-space');
 const dx=point.x-layout.camera.x,dy=point.y-layout.camera.y,distance=Math.hypot(dx,dy);const angle=Math.atan2(Math.sin(Math.atan2(dy,dx)-layout.camera.yawRadians),Math.cos(Math.atan2(dy,dx)-layout.camera.yawRadians));
 if(distance===0||Math.abs(angle)>layout.camera.fieldOfViewDegrees*Math.PI/360)reasons.push('outside-camera-cone');
 for(const o of layout.obstacles)if(inside(point,o)||segmentIntersects(layout.camera,point,o))reasons.push(`obstructed:${o.id}`);
 return {visible:reasons.length===0,reasons,distance};
}
export interface MapNode {id:string;label:string;group?:string}
export interface MapEdge {from:string;to:string;label?:string}
export class SkillMap {
 readonly nodes:(MapNode&Point2)[];
 constructor(nodes:MapNode[],readonly edges:MapEdge[],width=600,height=400){
  if(width<=0||height<=0||![width,height].every(Number.isFinite))throw new Error('Invalid map size');const ids=new Set(nodes.map(n=>n.id));if(ids.size!==nodes.length||nodes.some(n=>!n.id||!n.label)||edges.some(e=>!ids.has(e.from)||!ids.has(e.to)))throw new Error('Invalid skill graph');
  this.nodes=nodes.map((n,i)=>({...n,x:width/2+Math.cos(i/Math.max(1,nodes.length)*Math.PI*2)*width*.34,y:height/2+Math.sin(i/Math.max(1,nodes.length)*Math.PI*2)*height*.34}));
 }
 hitTest(point:Point2,radius=24){if(![point.x,point.y,radius].every(Number.isFinite)||radius<0)throw new Error('Invalid hit test');return this.nodes.filter(n=>Math.hypot(point.x-n.x,point.y-n.y)<=radius).sort((a,b)=>Math.hypot(point.x-a.x,point.y-a.y)-Math.hypot(point.x-b.x,point.y-b.y))[0]??null;}
 related(id:string){return this.edges.filter(e=>e.from===id||e.to===id).map(e=>({node:this.nodes.find(n=>n.id===(e.from===id?e.to:e.from))!,relationship:e.label??'related'}));}
}
export interface PracticeTarget extends Point2 {id:string;radius:number;label:string}
export class PracticeEnvironment {
 private index=0;private attempts=0;private hits=0;private active=false;
 readonly targets:readonly PracticeTarget[];
 constructor(targets:PracticeTarget[]){if(!targets.length||new Set(targets.map(t=>t.id)).size!==targets.length||targets.some(t=>!t.id||!t.label||![t.x,t.y,t.radius].every(Number.isFinite)||t.radius<=0))throw new Error('Invalid practice targets');this.targets=structuredClone(targets);}
 start(){this.index=0;this.attempts=0;this.hits=0;this.active=true;return this.state();}
 select(point:Point2){if(![point.x,point.y].every(Number.isFinite))throw new Error('Invalid selection');if(!this.active)throw new Error('Start an activity first');const target=this.targets[this.index];const hit=Math.hypot(point.x-target.x,point.y-target.y)<=target.radius;this.attempts++;if(hit){this.hits++;this.index++;if(this.index===this.targets.length)this.active=false;}return {...this.state(),hit,feedback:hit?'Target selected.':'Try selecting the highlighted target.'};}
 state(){return {active:this.active,completed:this.index===this.targets.length,target:this.active?this.targets[this.index]:null,selections:this.attempts,targetsSelected:this.hits,assessment:false as const};}
 stop(){this.active=false;}
}
export const DISCOVERY_ARENAS=[{id:'target-awareness',name:'Target awareness',description:'Explore aiming concepts by selecting illustrated targets.',targets:[{id:'near',label:'Near target',x:.3,y:.5,radius:.1},{id:'far',label:'Far target',x:.7,y:.3,radius:.08}]},{id:'space-awareness',name:'Space awareness',description:'Explore changing positions on an illustrated playing area.',targets:[{id:'left',label:'Left space',x:.2,y:.5,radius:.1},{id:'right',label:'Right space',x:.8,y:.5,radius:.1}]}] as const;
