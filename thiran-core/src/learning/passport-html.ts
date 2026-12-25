/** Reads only our inert data block; never constructs a document from imported HTML. */
export function extractPassportPayload(html:string):string {
 if(typeof html!=='string'||html.length>2500000)throw Error('Passport is too large.');
 const matches:string[]=[];
 for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  const attributes=new Map<string,string>();for(const a of match[1].matchAll(/(?:^|\s)(id|type)\s*=\s*(["'])(.*?)\2/gi))attributes.set(a[1].toLowerCase(),a[3]);
  if(attributes.get('id')==='thiran-learning-passport'&&attributes.get('type')==='application/json')matches.push(match[2]);
 }
 if(matches.length!==1||matches[0].length>2000000)throw Error('This file does not contain one supported Thiran passport.');
 return matches[0];
}
