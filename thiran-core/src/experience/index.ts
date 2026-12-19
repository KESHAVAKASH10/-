import type {PoseObservation,QualityResult} from '../types';
import {exerciseLandmarks,type ExerciseKind} from '../exercises';

export type Locale='en'|'ta';
export type FlowMode='quick'|'guided'|'explore'|'pro';
export type Tool='assessment'|'camera'|'learning'|'timeline'|'practice'|'calibration'|'evidence'|'settings';
export const manualTools:readonly Tool[]=['assessment','camera','learning','timeline','practice','calibration','evidence','settings'];
export class ModeController {
  private mode:FlowMode;
  constructor(mode:FlowMode='guided'){this.mode=mode;this.setMode(mode);}
  setMode(mode:FlowMode){if(!['quick','guided','explore','pro'].includes(mode))throw new Error('Unknown mode');this.mode=mode;return this.mode;}
  getMode(){return this.mode;}
  tools():Tool[]{return this.mode==='quick'?['assessment','camera']:this.mode==='guided'?['camera','assessment','learning']:this.mode==='explore'?['learning','practice','timeline']:['assessment','calibration','timeline','evidence'];}
}
type Message={code:string;text:string;action:string;category:'setup'|'observation'|'movement'|'information'};
const messages:Record<string,[string,string,string,string,Message['category']]>= {
 SUBJECT_NOT_OBSERVED:['Stand in front of the camera.','Keep your whole body visible.','கேமரா முன் நிற்கவும்.','உங்கள் முழு உடலும் தெரியும்படி நிற்கவும்.','setup'],
 LOCKED_SUBJECT_NOT_OBSERVED:['The selected person is out of view.','Return to the camera view to continue.','தேர்ந்தெடுத்த நபர் தெரியவில்லை.','தொடர கேமரா காட்சிக்குள் வரவும்.','observation'],
 LOW_LIGHT:['The image is too dark.','Add light facing you.','காட்சியில் வெளிச்சம் குறைவாக உள்ளது.','உங்கள் முன்புறத்தில் வெளிச்சத்தை அதிகரிக்கவும்.','setup'],
 FRAME_BLUR:['The image is blurry.','Keep the camera steady and check the lens.','காட்சி தெளிவாக இல்லை.','கேமராவை அசையாமல் வைத்து லென்ஸைச் சரிபார்க்கவும்.','setup'],
 REQUIRED_LANDMARK_MISSING:['Required body points are hidden.','Move back until the required joints are visible.','தேவையான உடல் பகுதிகள் தெரியவில்லை.','மூட்டுகள் தெரியும்படி சற்று பின்னால் செல்லவும்.','setup'],
 UNSUPPORTED_VIEWPOINT:['The camera angle needs checking.','Follow the selected exercise camera guidance.','கேமரா கோணத்தைச் சரிபார்க்கவும்.','தேர்ந்தெடுத்த பயிற்சிக்கான கேமரா வழிகாட்டுதலைப் பின்பற்றவும்.','setup'],
 SUBJECT_SELECTION_REQUIRED:['Select one person to follow.','Choose the person before starting.','ஒரு நபரைத் தேர்ந்தெடுக்கவும்.','தொடங்கும் முன் பயிற்சி செய்பவரைத் தேர்வு செய்யவும்.','setup'],
 TRACKING_LOST:['Movement tracking was interrupted.','Return to view; this gap cannot prove a repetition.','இயக்கக் கண்காணிப்பு தடைப்பட்டது.','மீண்டும் காட்சிக்குள் வரவும்; இந்த இடைவெளியில் எண்ணிக்கையை உறுதிப்படுத்த முடியாது.','observation'],
 SQUAT_DEPTH_NOT_REACHED:['The observed squat did not reach the configured depth.','Review the movement and the selected rule.','காணப்பட்ட ஸ்குவாட் நிர்ணயித்த ஆழத்தை அடையவில்லை.','இயக்கத்தையும் தேர்ந்தெடுத்த விதியையும் சரிபார்க்கவும்.','movement'],
 FACE_REFERENCE_NOT_ABOVE_BAR:['The face reference did not clear the grip reference.','Review the observed pull-up and camera angle.','முகக் குறிப்பு பிடிப்புக் குறிப்பைத் தாண்டவில்லை.','புல் அப் இயக்கத்தையும் கேமரா கோணத்தையும் சரிபார்க்கவும்.','movement'],
 BILATERAL_LIFTOFF_NOT_OBSERVED:['Both feet leaving the ground was not observed.','Keep both feet visible for the whole jump.','இரு கால்களும் தரையை விட்டது காணப்படவில்லை.','குதிப்பு முழுவதும் இரு கால்களும் தெரியும்படி இருக்கவும்.','observation'],
 AUTO_REFERENCE_LEARNING:['Learning the visible movement reference.','Hold the starting position briefly.','இயக்கத்தின் தொடக்கக் குறிப்பு கணிக்கப்படுகிறது.','தொடக்க நிலையில் சிறிது நேரம் இருக்கவும்.','setup'],
 OBSERVED_RETURN_INCOMPLETE:['The return to the starting position was incomplete.','Complete the return while remaining visible.','தொடக்க நிலைக்குத் திரும்புவது முழுமையாகக் காணப்படவில்லை.','காட்சியில் இருந்தபடி தொடக்க நிலைக்குத் திரும்பவும்.','movement'],
 READY:['The current checks are ready.','You can begin when you are ready.','தற்போதைய சோதனைகள் தயாராக உள்ளன.','நீங்கள் தயாரானதும் தொடங்கலாம்.','information']
};
export function explain(code:string,locale:Locale='en'):Message{const m=messages[code];return m?{code,text:m[locale==='ta'?2:0],action:m[locale==='ta'?3:1],category:m[4]}:{code,text:locale==='ta'?'இந்தக் கணிப்பை உறுதிப்படுத்த முடியவில்லை.':'This observation needs review.',action:locale==='ta'?'காட்சியையும் ஆதாரத்தையும் சரிபார்க்கவும்.':'Review the recording and available evidence.',category:'observation'};}
export type ExplanationMode='text'|'voice'|'animation'|'playback';
export function selectExplanation(preferred:ExplanationMode,capabilities:{voice:boolean;animation:boolean;playback:boolean}):ExplanationMode{return preferred==='text'||capabilities[preferred]?preferred:'text';}

export class CameraSetupAssistant {
 evaluate(quality:QualityResult,pose?:PoseObservation|null,exercise?:string,locale:Locale='en'):Message[]{
   const reasons=new Set(quality.reasonCodes);
   if(!pose||!pose.landmarks.length||pose.subjectCount===0)reasons.add('SUBJECT_NOT_OBSERVED');
   const required=exercise&&Object.hasOwn(exerciseLandmarks,exercise)?exerciseLandmarks[exercise as ExerciseKind]:[];
   if(pose&&required.some(i=>{const l=pose.landmarks[i];return !l||l.visibility<.65||l.presence<.65||![l.x,l.y].every(Number.isFinite)||l.x<0||l.x>1||l.y<0||l.y>1;}))reasons.add('REQUIRED_LANDMARK_MISSING');
   if(pose?.subjectCount&&pose.subjectCount>1&&!pose.subjectLocked)reasons.add('SUBJECT_SELECTION_REQUIRED');
   if(quality.viewpoint==='uncertain')reasons.add('UNSUPPORTED_VIEWPOINT');
   const priority=['SUBJECT_NOT_OBSERVED','LOCKED_SUBJECT_NOT_OBSERVED','SUBJECT_SELECTION_REQUIRED','LOW_LIGHT','FRAME_BLUR','REQUIRED_LANDMARK_MISSING','UNSUPPORTED_VIEWPOINT'];
   return reasons.size?[...reasons].sort((a,b)=>(priority.indexOf(a)<0?99:priority.indexOf(a))-(priority.indexOf(b)<0?99:priority.indexOf(b))).map(c=>explain(c,locale)): [explain(quality.ready?'READY':'OBSERVATION_UNCERTAIN',locale)];
 }
}
export class IntentController {
 suggest(intent:'assess'|'learn'|'review'|'setup',context:{qualityReady?:boolean;hasRecording?:boolean;measurementRequested?:boolean}={}):Tool[]{
   const result:Tool[]=intent==='learn'?['learning','practice']:intent==='review'?['timeline','evidence']:intent==='setup'?['camera','settings']:['assessment'];
   if(context.qualityReady===false)result.unshift('camera');
   if(context.measurementRequested)result.push('calibration');
   if(context.hasRecording&&intent==='review')result.push('timeline');
   return [...new Set(result)];
 }
 allTools(){return [...manualTools];}
}
export type AutoPilotPrompt='ready-to-start'|'pause-observation'|'resume-available';
export class AutoPilot {
 private armed=false;private stableSince:number|null=null;private lastTime=-Infinity;private lastPrompt:AutoPilotPrompt|null=null;private paused=false;
 constructor(private dwellMs=1500){if(!Number.isFinite(dwellMs)||dwellMs<0)throw new Error('Invalid dwell');}
 arm(userIntent:boolean){if(!userIntent)throw new Error('Explicit user intent required');this.armed=true;this.reset();}
 disarm(){this.armed=false;this.reset();}
 private reset(){this.stableSince=null;this.lastTime=-Infinity;this.lastPrompt=null;this.paused=false;}
 update(input:{timestampMs:number;activeSession:boolean;qualityReady:boolean;subjectLocked:boolean;pageVisible?:boolean;running?:boolean}):AutoPilotPrompt|null {
   if(!this.armed)return null;
   if(!input.activeSession||input.pageVisible===false){this.disarm();return null;}
   if(!Number.isFinite(input.timestampMs)||input.timestampMs<this.lastTime){this.stableSince=null;return null;}if(input.timestampMs-this.lastTime>500)this.stableSince=null;this.lastTime=input.timestampMs;
   const ready=input.qualityReady&&input.subjectLocked;
   if(!ready){this.stableSince=null;if(input.running){this.paused=true;return this.emit('pause-observation');}return null;}
   this.stableSince??=input.timestampMs;
   if(input.timestampMs-this.stableSince<this.dwellMs)return null;
   if(input.running)return null;
   return this.emit(this.paused?'resume-available':'ready-to-start');
 }
 private emit(prompt:AutoPilotPrompt){if(this.lastPrompt===prompt)return null;this.lastPrompt=prompt;return prompt;}
}

export interface RecognitionAdapter {start():void;stop():void;abort?():void;onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onend:(()=>void)|null;onerror:((event:unknown)=>void)|null;lang:string;continuous:boolean;interimResults:boolean}
export interface VoiceEnvironment {recognition?:()=>RecognitionAdapter;synthesis?:Pick<SpeechSynthesis,'speak'|'cancel'|'getVoices'>;utterance?:(text:string)=>SpeechSynthesisUtterance;playRecording?:(url:string)=>Promise<void>;setTimer?:(fn:()=>void,ms:number)=>unknown;clearTimer?:(id:unknown)=>void}
export function browserVoiceEnvironment():VoiceEnvironment {
 const w=typeof window==='undefined'?undefined:window as Window&{SpeechRecognition?:new()=>RecognitionAdapter;webkitSpeechRecognition?:new()=>RecognitionAdapter};
 const Constructor=w?.SpeechRecognition??w?.webkitSpeechRecognition;
 return {recognition:Constructor?()=>new Constructor():undefined,synthesis:w?.speechSynthesis,utterance:typeof SpeechSynthesisUtterance==='undefined'?undefined:text=>new SpeechSynthesisUtterance(text),setTimer:(f,ms)=>setTimeout(f,ms),clearTimer:id=>clearTimeout(id as ReturnType<typeof setTimeout>)};
}
export class VoiceController {
 private recognition:RecognitionAdapter|null=null;private timer:unknown;private disposed=false;
 constructor(private env:VoiceEnvironment=browserVoiceEnvironment(),private recordings:Partial<Record<Locale,Record<string,string>>>={}){}
 capabilities(locale:Locale){return {recognition:!!this.env.recognition,tts:!!this.env.synthesis&&!!this.env.utterance,voices:this.env.synthesis?.getVoices().filter(v=>v.lang.startsWith(locale==='ta'?'ta':'en')).map(v=>v.name)??[],recordedCues:Object.keys(this.recordings[locale]??{})};}
 async speak(code:string,options:{locale:Locale;enabled:boolean;activeSession:boolean}):Promise<'recording'|'tts'|'unavailable'|'disabled'>{
   if(this.disposed||!options.enabled||!options.activeSession)return 'disabled';
   const recording=this.recordings[options.locale]?.[code];if(recording&&this.env.playRecording){await this.env.playRecording(recording);return 'recording';}
   if(!this.env.synthesis||!this.env.utterance)return 'unavailable';
   const m=explain(code,options.locale);const u=this.env.utterance(`${m.text} ${m.action}`);u.lang=options.locale==='ta'?'ta-IN':'en-IN';const voice=this.env.synthesis.getVoices().find(v=>v.lang.startsWith(options.locale));if(voice)u.voice=voice;this.env.synthesis.speak(u);return 'tts';
 }
 startListening(options:{microphoneOptIn:boolean;userGesture:boolean;activeSession:boolean;locale:Locale;onTranscript:(text:string)=>void;maxDurationMs?:number}):boolean {
   if(this.disposed||!options.microphoneOptIn||!options.userGesture||!options.activeSession||!this.env.recognition)return false;
   this.stopListening();const r=this.env.recognition();this.recognition=r;r.lang=options.locale==='ta'?'ta-IN':'en-IN';r.continuous=false;r.interimResults=false;
   r.onresult=e=>{try{if(this.recognition===r)options.onTranscript(Array.from(e.results).map(result=>result[0]?.transcript??'').join(' ').trim());}finally{this.stopListening();}};r.onend=()=>this.stopListening();r.onerror=()=>this.stopListening();
   try{r.start();this.timer=(this.env.setTimer??((f,ms)=>setTimeout(f,ms)))(()=>this.stopListening(),Math.min(30000,Math.max(1000,options.maxDurationMs??10000)));return true;}catch{this.stopListening();return false;}
 }
 stopListening(){const r=this.recognition;this.recognition=null;if(this.timer!==undefined){(this.env.clearTimer??(id=>clearTimeout(id as ReturnType<typeof setTimeout>)))(this.timer);this.timer=undefined;}if(r){r.onresult=null;r.onend=null;r.onerror=null;try{r.stop();}catch{/* already stopped */}}}
 setSessionActive(active:boolean){if(!active){this.stopListening();this.env.synthesis?.cancel();}}
 dispose(){if(this.disposed)return;this.disposed=true;this.stopListening();this.env.synthesis?.cancel();}
}
export {VoiceController as CueController};

export interface WorkspacePreferences {locale:Locale;mode:FlowMode;voiceEnabled:boolean}
export interface WorkspaceSnapshot {version:1;preferences:WorkspacePreferences;route:Tool;history:{tool:Tool;timestampMs:number}[]}
export interface PreferenceStore {getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
export class AcademyWorkspace {
 private state:WorkspaceSnapshot={version:1,preferences:{locale:'en',mode:'guided',voiceEnabled:false},route:'assessment',history:[]};
 snapshot():WorkspaceSnapshot{return structuredClone(this.state);}
 navigate(tool:Tool,timestampMs=Date.now()){if(!manualTools.includes(tool)||!Number.isFinite(timestampMs))throw new Error('Invalid navigation');this.state.route=tool;this.state.history.push({tool,timestampMs});this.state.history=this.state.history.slice(-100);}
 preferences(value:Partial<WorkspacePreferences>){const next={...this.state.preferences,...value};if(!['en','ta'].includes(next.locale)||!['quick','guided','explore','pro'].includes(next.mode)||typeof next.voiceEnabled!=='boolean')throw new Error('Invalid preferences');this.state.preferences=next;}
 restore(value:unknown){const candidate=value as WorkspaceSnapshot;if(candidate?.version!==1||!manualTools.includes(candidate.route)||!Array.isArray(candidate.history))throw new Error('Invalid workspace');this.preferences(candidate.preferences);this.state.route=candidate.route;this.state.history=candidate.history.filter(e=>manualTools.includes(e.tool)&&Number.isFinite(e.timestampMs)).slice(-100).map(e=>({...e}));}
 clear(){this.state={version:1,preferences:{locale:'en',mode:'guided',voiceEnabled:false},route:'assessment',history:[]};}
}
export class GuestOnboarding {
 private consent=false;readonly registrationRequired=false;private key='thiran.workspace.preferences.v1';
 constructor(private store?:PreferenceStore){}
 setLocalConsent(consent:boolean){this.consent=consent;if(!consent)try{this.store?.removeItem(this.key);}catch{/* storage blocked; in-memory consent is still withdrawn */}}
 save(preferences:WorkspacePreferences){if(!this.consent||!this.store)return false;const workspace=new AcademyWorkspace();workspace.preferences(preferences);try{this.store.setItem(this.key,JSON.stringify(workspace.snapshot().preferences));return true;}catch{return false;}}
 load():WorkspacePreferences|null{if(!this.consent||!this.store)return null;try{const value=JSON.parse(this.store.getItem(this.key)??'null');if(!value)return null;const workspace=new AcademyWorkspace();workspace.preferences(value);return workspace.snapshot().preferences;}catch{return null;}}
}
