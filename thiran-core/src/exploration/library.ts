export interface MovementClip {id:string;title:string;createdAt:number;mimeType:string;sizeBytes:number;blob:Blob;description:string}
export interface MovementStore {list():Promise<MovementClip[]>;put(clip:MovementClip):Promise<void>;delete(id:string):Promise<void>;clear():Promise<void>}
export class MemoryMovementStore implements MovementStore {
 private clips=new Map<string,MovementClip>();
 async list(){return [...this.clips.values()].map(c=>({...c}));}async put(clip:MovementClip){this.clips.set(clip.id,{...clip});}async delete(id:string){this.clips.delete(id);}async clear(){this.clips.clear();}
}
export class IndexedDBMovementStore implements MovementStore {
 private database:Promise<IDBDatabase>|null=null;
 constructor(private name='thiran-private-movement-library'){}
 private db(){return this.database??=new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open(this.name,1);r.onupgradeneeded=()=>r.result.createObjectStore('clips',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Close other library tabs and retry'));});}
 private async request<T>(mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{const db=await this.db();return new Promise((resolve,reject)=>{const tx=db.transaction('clips',mode);const request=action(tx.objectStore('clips'));let result:T;request.onsuccess=()=>{result=request.result;};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error??request.error);tx.onabort=()=>reject(tx.error??new Error('Storage transaction aborted'));});}
 list(){return this.request('readonly',s=>s.getAll()) as Promise<MovementClip[]>;}async put(clip:MovementClip){await this.request('readwrite',s=>s.put(clip));}async delete(id:string){await this.request('readwrite',s=>s.delete(id));}async clear(){await this.request('readwrite',s=>s.clear());}
 async close(){if(this.database){(await this.database).close();this.database=null;}}
}
export class MovementLibrary {
 private consent=false;private queue:Promise<unknown>=Promise.resolve();
 constructor(private store:MovementStore=new IndexedDBMovementStore(),readonly maxBytes=100*1024*1024){if(!Number.isFinite(maxBytes)||maxBytes<=0)throw new Error('Invalid storage allowance');}
 setConsent(consent:boolean){this.consent=consent;}
 get consentGranted(){return this.consent;}
 private serialize<T>(action:()=>Promise<T>):Promise<T>{const next=this.queue.then(action,action);this.queue=next.catch(()=>{});return next;}
 save(blob:Blob,title:string,description=''):Promise<MovementClip>{return this.serialize(async()=>{
  if(!this.consent)throw new Error('Explicit local movement-library consent is required');
  if(!(blob instanceof Blob)||!blob.size||!/^video\/(webm|mp4|ogg|quicktime)(;|$)/i.test(blob.type)||!title.trim()||title.length>120||description.length>1000)throw new Error('Choose a supported video and a short title');
  const clips=await this.store.list();if(clips.reduce((n,c)=>n+c.sizeBytes,0)+blob.size>this.maxBytes)throw new Error('Local library allowance exceeded; delete a clip first');
  if(!this.consent)throw new Error('Library consent was withdrawn');
  const clip={id:crypto.randomUUID(),title:title.trim(),createdAt:Date.now(),mimeType:blob.type,sizeBytes:blob.size,blob,description};await this.store.put(clip);return {...clip};
 });}
 list(){return this.serialize(async()=>{if(!this.consent)return [];return (await this.store.list()).sort((a,b)=>b.createdAt-a.createdAt);});}
 delete(id:string){return this.serialize(()=>this.store.delete(id));}
 clear(){return this.serialize(()=>this.store.clear());}
 async usage(){return this.serialize(async()=>{const clips=await this.store.list();return {clips:clips.length,bytes:clips.reduce((n,c)=>n+c.sizeBytes,0),allowanceBytes:this.maxBytes};});}
}
