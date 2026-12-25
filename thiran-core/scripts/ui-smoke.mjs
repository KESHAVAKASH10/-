import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{const page=await browser.newPage({viewport:{width:1440,height:1100}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(process.env.THIRAN_URL||'http://127.0.0.1:5176');if(await page.locator('#receipts,#export,#protocol,#coords').count())throw Error('Developer JSON controls are still present');const results=[];for(const scenario of ['valid','missing','gap']){console.log('Scenario',scenario);await page.selectOption('#fixture',scenario);await page.click('#sample');await page.waitForFunction(()=>document.querySelector('#status').dataset.state==='COMPLETED',null,{timeout:60000});if(scenario==='valid')await page.screenshot({path:'docs/ui-preview.png',fullPage:true});results.push({scenario,count:Number(await page.locator('#count').innerText()),status:await page.locator('#status').innerText(),reasons:await page.locator('#reasons').innerText()});}const result={results,errors};await writeFile('docs/ui-smoke-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));if(results[0].count!==1||results[1].count!==0||results[2].count!==0||errors.length)throw Error('UI smoke failed');}finally{await browser.close();}



