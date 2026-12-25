export interface KnowledgeEntry {id:string;title:string;explanation:string;related:string[];illustration:'timing'|'balance'|'visibility'|'space'|'learning'|'equipment'}
export const KNOWLEDGE_LIBRARY:readonly KnowledgeEntry[]=[
 {id:'timing',title:'Movement timing',explanation:'A movement has an order and duration. A timeline helps inspect its phases; a missing frame is a gap in evidence.',related:['visibility','learning'],illustration:'timing'},
 {id:'balance',title:'Balance and support',explanation:'Support points and body position change throughout movement. A single camera shows a projected view and cannot establish every force or contact.',related:['space','timing'],illustration:'balance'},
 {id:'visibility',title:'A clear camera view',explanation:'Keep the required joints and equipment visible throughout the activity. Turn, distance and obstruction can make an observation unreliable.',related:['equipment','space'],illustration:'visibility'},
 {id:'space',title:'Planning a practice space',explanation:'Enter the available dimensions and obstacles yourself. The diagram estimates camera coverage; it does not scan or certify the room.',related:['visibility','balance'],illustration:'space'},
 {id:'learning',title:'Learning over time',explanation:'A successful attempt shows performance at that moment. Later independent attempts under comparable conditions help explore retention.',related:['timing'],illustration:'learning'},
 {id:'equipment',title:'Equipment and body observations',explanation:'Equipment position and skeletal landmarks are separate observations. If either is hidden, the system should preserve that uncertainty.',related:['visibility'],illustration:'equipment'}
];
export function searchKnowledge(query:string){const words=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);return KNOWLEDGE_LIBRARY.filter(e=>words.every(word=>`${e.title} ${e.explanation}`.toLocaleLowerCase().includes(word)));}
export interface VisualFeedback {code:string;category:'observation'|'movement'|'review';text:string;action:string;illustration:'visibility'|'timing'|'space'|'none';evidenceClaim:false}
const FEEDBACK:Record<string,Omit<VisualFeedback,'code'|'evidenceClaim'>>={
 SUBJECT_LOST:{category:'observation',text:'The current person is no longer visible.',action:'Stand in front of the camera with the required joints visible.',illustration:'visibility'},
 LOW_LIGHT:{category:'observation',text:'The image is too dark for a reliable observation.',action:'Use an evenly lit view and check the camera preview.',illustration:'visibility'},
 TEMPORAL_GAP:{category:'observation',text:'There is a gap in the observed movement.',action:'Inspect the timeline gap; no movement is inferred inside it.',illustration:'timing'},
 INCOMPLETE_REP:{category:'movement',text:'The observed movement did not complete the configured phases.',action:'Review the phase timeline and the exercise instructions.',illustration:'timing'},
 INSUFFICIENT_EVIDENCE:{category:'observation',text:'There is not enough clear evidence to assess this attempt.',action:'Check the camera view and repeat only when ready.',illustration:'visibility'},
 REVIEW_REQUIRED:{category:'review',text:'An observation needs review.',action:'Inspect the original recording and decision receipt.',illustration:'none'}
};
export function translateVisualFeedback(code:string):VisualFeedback {const upper=code.toUpperCase();const entry=FEEDBACK[upper]??(upper.includes('VISIBILITY')||upper.includes('OCCLU')||upper.includes('SUBJECT')?FEEDBACK.INSUFFICIENT_EVIDENCE:upper.includes('INCOMPLETE')?FEEDBACK.INCOMPLETE_REP:FEEDBACK.REVIEW_REQUIRED);return {code,...entry,evidenceClaim:false};}
