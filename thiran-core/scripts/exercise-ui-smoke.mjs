import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.THIRAN_URL||'http://127.0.0.1:5176/');
 if(await page.locator('#receipts,#export,#protocol,#coords').count())throw Error('Raw JSON controls are visible');
 const results=[];
 for(const kind of ['squat','pushup','pullup','verticaljump','running']){
  await page.selectOption('#assessment',kind);
  for(const scenario of ['valid','invalid']){
   await page.selectOption('#fixture',scenario);await page.click('#sample');
   await page.waitForFunction(()=>document.querySelector('#status').dataset.state==='COMPLETED',null,{timeout:30000});
   const row={kind,scenario,valid:Number(await page.locator('#count').innerText()),invalid:Number(await page.locator('#invalid-count').innerText()),unknown:Number(await page.locator('#unknown-count').innerText()),feedback:await page.locator('#reasons').innerText()};results.push(row);
   if(row.valid!==(scenario==='valid'?(kind==='running'?3:1):0)||scenario==='invalid'&&kind!=='running'&&row.invalid!==1)throw Error(JSON.stringify(row));
  }
 }
 await page.selectOption('#assessment','squat');
 for(const scenario of ['missing','gap']){await page.selectOption('#fixture',scenario);await page.click('#sample');await page.waitForFunction(()=>document.querySelector('#status').dataset.state==='COMPLETED',null,{timeout:30000});const row={kind:'squat',scenario,valid:Number(await page.locator('#count').innerText()),invalid:Number(await page.locator('#invalid-count').innerText()),unknown:Number(await page.locator('#unknown-count').innerText()),feedback:await page.locator('#reasons').innerText()};results.push(row);if(row.valid||row.invalid)throw Error(JSON.stringify(row));}
 await page.selectOption('#fixture','invalid');await page.click('#sample');await page.waitForFunction(()=>document.querySelector('#status').dataset.state==='COMPLETED',null,{timeout:30000});await page.screenshot({path:'docs/exercise-ui-preview.png',fullPage:true});
 const result={fixture:'Labeled generated 2D joint trajectories; not real athlete accuracy validation',results,errors};await writeFile('docs/exercise-ui-smoke-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));if(errors.length)throw Error('Browser page errors');
}finally{await browser.close();}
