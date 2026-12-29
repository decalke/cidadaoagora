import fs from 'node:fs';import puppeteer from 'puppeteer';
fs.mkdirSync('scratch',{recursive:true});import assert from 'node:assert/strict';
const base='http://127.0.0.1:8813';
const server=(await import('./test_portal_server.mjs')).default;
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
const p=await b.newPage(), errors=[];
p.setDefaultTimeout(6500);
p.on('pageerror',err=>{errors.push(err.message);console.log('error',err.message)});
p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))console.log(r.status(),r.url())});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const go=async path=>{await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:18000});await wait(450)};
const click=async s=>p.$eval(s,e=>e.click());
const input=(id,v)=>p.$eval('#'+id,(e,x)=>{e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}))},v);
const text=s=>p.$eval(s,e=>e.innerText);
const val=id=>p.$eval('#'+id,e=>e.value);
const follow=async s=>{await Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded',timeout:15000}),click(s)]);await wait(250)};
const size=async(width,height)=>{await p.setViewport({width,height});await wait(280);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)};
await p.evaluateOnNewDocument(()=>{try{localStorage.setItem('cidadao_consent_v4','necessary')}catch{}});
await go('/');
await p.select('header select','light');await size(1320,880);await p.screenshot({path:'scratch/wide.jpg',quality:80});
await click('#choose');await input('cityquery','itajai');await click('#options button');await wait(750);
console.log(await text('#cidade'));
for(const w of [1024,768,390,320]){await size(w,844);if(w===390)await p.screenshot({path:'scratch/mobile.jpg',quality:85})}
await size(390,844);await p.select('header select','dark');await wait(420);await p.screenshot({path:'scratch/dark.jpg',quality:85});
await input('v4-search','quanto vou receber de férias');console.log(await text('#v4-count'));assert((await text('#v4-grid')).includes('Férias'));
await click('#choose');await input('cityquery','vila velha');await click('#options button');await wait(500);console.log(await text('#cidade'));
await p.waitForFunction(()=>!document.getElementById('offline').disabled);
await click('#offline');await p.waitForFunction(()=>!document.getElementById('offline').disabled,{timeout:26000});
console.log(await text('#appstate'));
assert((await text('#offline')).includes('Remover'));
{
await p.setCacheEnabled(false);server.close();server.closeAllConnections();

await go('/?offline-test');console.log('offline',await p.title());assert((await p.title()).includes('offline'));
await go('/servicos/agenda-cidada');assert(await p.$('#agenda-date'));for(const path of ['lista-compras','comparador-precos','planejador-financeiro','meta-de-economia','custo-de-viagem','consumo-energia']){
  await go('/servicos/'+path);assert(await p.$('main input'));
}
await p.setCacheEnabled(true);server.listen(8813,'127.0.0.1');
}
await go('/servicos/comparador-precos');
for (const [id,num] of Object.entries({'a-price':'9.50','b-price':'6','a-quantity':'900','b-quantity':'400'}))await input(id,num);
await follow('.bridge button');assert.equal(await val('item-price'),'9.50');
await click('#shopping-form button');console.log(await text('#shopping-total'));await follow('.bridge button');
await click('.bridge button');assert.equal(await val('alimentacao'),'9.50');await click('.bridge button');assert.equal(await val('alimentacao'),'');
await go('/servicos/salario-liquido-2027');await follow('.bridge button');await click('.bridge button');assert(Number(await val('renda'))>0);
await go('/servicos/meta-de-economia');await input('goal',1200);await click('#calculator button');console.log(await text('#estimate'));await follow('#transfer');assert((await val('agenda-title')).includes('meta'));
await go('/servicos/custo-de-viagem');for(const [id,n] of Object.entries({km:100,eff:10,price:6,people:2}))await input(id,n);await click('#calculator button');await follow('#transfer');await click('.bridge button');assert.equal(await val('transporte'),'30.00');
await go('/servicos/consumo-energia');for(const [id,n] of Object.entries({name:'Luz',watts:100,hours:10,days:30,quantity:1,rate:1}))await input('energy-'+id,n);await click('#energy-form button');console.log(await text('#energy-total-cost'));await follow('.bridge button');assert((await val('agenda-note')).includes('30,00'));
await go('/minha-conta/');await p.waitForFunction(()=>document.querySelector('#city').value.includes('Vila Velha'));console.log(await text('#mode'));
await input('city','Blumenau / SC');await input('person','Amostra');await click('#save');await wait(450);
assert((await text('#hello')).includes('Amostra'));
await go('/');await p.waitForFunction(()=>document.getElementById('place').innerText.includes('Blumenau'));
await wait(400);console.log(await text('#localdata'));
await go('/clima/#cidade-4208203');
await p.waitForFunction(()=>document.getElementById('wx-city').textContent.includes('Itajaí'),{timeout:20000});
console.log(await text('#wx-city'));await wait(1300);console.log(await text('#wx-updated'));
await go('/minha-conta/');await click('#clear');await wait(700);
console.log(await text('#hello'));assert(!(await text('#hello')).includes('Amostra'));
console.log('errors:',errors);assert.equal(errors.length,0)
}finally{await b.close();server?.close()}
