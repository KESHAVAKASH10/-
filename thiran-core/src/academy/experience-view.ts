import type {EngineSnapshot} from '../core';
import {AutoPilot,CameraSetupAssistant,GuestOnboarding,IntentController,ModeController,VoiceController,explain,selectExplanation,type Locale,type FlowMode,type ExplanationMode} from '../experience';

export function mountExperience(host:HTMLElement,callbacks:{active():boolean;pause():void}) {
 const mode=new ModeController(),voice=new VoiceController(),pilot=new AutoPilot(),assistant=new CameraSetupAssistant(),intent=new IntentController();
 let locale:Locale='en',preference:ExplanationMode='text',latest:EngineSnapshot|null=null,disposed=false;
 let storage:Storage|undefined;try{storage=window.localStorage;}catch{/* guest mode stays available */}const guest=new GuestOnboarding(storage);
 const panel=document.createElement('section');panel.className='academy-panel';
 const heading=document.createElement('h2');heading.textContent='Session preferences';panel.append(heading);
 function paragraph(text:string){const el=document.createElement('p');el.textContent=text;panel.append(el);return el;}
 function select<T extends string>(label:string,choices:readonly T[],onChange:(value:T)=>void){const wrapper=document.createElement('label');wrapper.textContent=label+' ';const el=document.createElement('select');for(const choice of choices){const option=document.createElement('option');option.value=choice;option.textContent=choice;el.append(option);}el.addEventListener('change',()=>onChange(el.value as T));wrapper.append(el);panel.append(wrapper);return el;}
 function checkbox(text:string,onChange:(checked:boolean)=>void){const label=document.createElement('label');const input=document.createElement('input');input.type='checkbox';input.addEventListener('change',()=>onChange(input.checked));label.append(input,document.createTextNode(text));panel.append(label);return input;}
 function button(text:string,onClick:()=>void){const el=document.createElement('button');el.type='button';el.textContent=text;el.addEventListener('click',onClick);panel.append(el);return el;}
 const localeSelect=select('Language',['en','ta'] as const,value=>{locale=value;render();save();});
 const modeSelect=select('Interaction mode',['guided','quick','explore','pro'] as const,value=>{mode.setMode(value);panel.dispatchEvent(new CustomEvent('thiran-flow',{bubbles:true,detail:value}));render();save();});
 select('Feedback',['text','voice','animation','playback'] as const,value=>{preference=value;render();});
 const enableVoice=checkbox('Enable optional spoken cues (browser text-to-speech)',()=>save());
 const remember=checkbox('Remember these preferences on this device',checked=>{guest.setLocalConsent(checked);if(checked){const saved=guest.load();if(saved){locale=saved.locale;localeSelect.value=locale;mode.setMode(saved.mode);modeSelect.value=saved.mode;enableVoice.checked=saved.voiceEnabled;render();}}save();});
 paragraph('Start as a guest. Camera and microphone access are optional. No prerecorded audio is bundled. Browser speech services and Tamil voice support depend on your browser.');
 const guidance=paragraph('Start a session to see camera guidance.');const suggestions=paragraph('');const output=paragraph('');const availability=paragraph('');const speechStatus=paragraph('');
 button('Speak current guidance',()=>{const code=currentCode();void voice.speak(code,{locale,enabled:enableVoice.checked,activeSession:callbacks.active()}).then(result=>{if(!disposed)speechStatus.textContent=result==='tts'?'Browser text-to-speech cue requested.':result==='disabled'?'Enable spoken cues in an active session.':result==='unavailable'?'Speech is unavailable; read the text guidance.':'Recorded cue played.';}).catch(()=>{speechStatus.textContent='Speech could not play. Text guidance remains available.';});});
 paragraph('Optional recognition may send microphone audio to your browser provider for processing. Say pause or நிறுத்து to pause observation; other recognized text is shown for review.');
 const mic=checkbox('I opt in to microphone recognition for this session',checked=>{if(!checked)voice.stopListening();});
 button('Listen once (up to 10 seconds)',()=>{const started=voice.startListening({microphoneOptIn:mic.checked,userGesture:true,activeSession:callbacks.active(),locale,onTranscript:text=>{if(['pause','pause observation','நிறுத்து'].includes(text.trim().toLocaleLowerCase())){callbacks.pause();output.textContent='Observation paused by voice command.';return;}output.textContent=`Recognized text: ${text || '(empty)'}. Use the visible controls to act.`;}});speechStatus.textContent=started?'Listening once. Use Stop listening at any time.':'Recognition requires an active session, microphone opt-in and a supported browser.';});
 button('Stop listening',()=>{voice.stopListening();speechStatus.textContent='Microphone recognition stopped.';});
 const auto=checkbox('Enable AutoPilot prompts in this active session',checked=>{if(checked&&callbacks.active()){pilot.arm(true);output.textContent='AutoPilot armed: it can suggest starting and pause unreliable observation.';}else{auto.checked=false;pilot.disarm();output.textContent='AutoPilot is off. Start a session before enabling it.';}});
 paragraph('AutoPilot never starts your camera. Pauses preserve available evidence; gaps cannot establish completed repetitions.');
 host.append(panel);
 function save(){if(remember.checked)guest.save({locale,mode:mode.getMode(),voiceEnabled:enableVoice.checked});}
 function currentCode(){if(!latest)return 'SUBJECT_NOT_OBSERVED';return latest.reasons[0]??(latest.quality?.ready?'READY':'OBSERVATION_UNCERTAIN');}
 function render(){if(disposed)return;const capabilities=voice.capabilities(locale);const selected=selectExplanation(preference,{voice:capabilities.tts,animation:false,playback:false});
   if(latest?.quality){const messages=assistant.evaluate(latest.quality,latest.pose,latest.exercise?.kind,locale);guidance.textContent=messages.slice(0,3).map(m=>`${m.text} ${m.action}`).join(' ');}else{const message=explain(currentCode(),locale);guidance.textContent=`${message.text} ${message.action}`;}
   suggestions.textContent=`${mode.getMode()} tools: ${mode.tools().join(', ')}. Suggested: ${intent.suggest('assess',{qualityReady:latest?.quality?.ready}).join(', ')}. All tools remain available in the workspace.`;
   availability.textContent=`Feedback: ${selected}${selected!==preference?' (requested option unavailable here)':''}. Matching installed voices: ${capabilities.voices.join(', ')||'none reported; browser fallback may apply'}.`;
 }
 const hidden=()=>{if(document.hidden){voice.setSessionActive(false);pilot.disarm();auto.checked=false;mic.checked=false;}};document.addEventListener('visibilitychange',hidden);
 render();
 return {observe(snapshot:EngineSnapshot){if(disposed)return;latest=snapshot;const active=callbacks.active()&&!document.hidden;voice.setSessionActive(active);if(!active){mic.checked=false;auto.checked=false;pilot.disarm();}const prompt=pilot.update({timestampMs:snapshot.pose?.timestampMs??performance.now(),activeSession:active,qualityReady:!!snapshot.quality?.ready,subjectLocked:snapshot.subject?.status==='locked'||!!snapshot.pose?.subjectLocked,pageVisible:!document.hidden,running:active});if(prompt==='pause-observation'){callbacks.pause();voice.setSessionActive(false);output.textContent='AutoPilot paused observation. Check camera guidance before resuming.';}else if(prompt)output.textContent=prompt==='ready-to-start'?'Camera checks have remained ready. Use Start when ready.':'Checks have recovered. Use the visible control to resume.';render();},dispose(){if(disposed)return;disposed=true;voice.dispose();pilot.disarm();document.removeEventListener('visibilitychange',hidden);panel.remove();}};
}


