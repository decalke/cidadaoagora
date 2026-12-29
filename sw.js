'use strict';
// O cache só é criado após escolha explícita. Nunca armazena perfis, respostas de API ou clima.
const prefix='ca-public-tools-',version=prefix+'2.1';
const paths=['/offline','/servicos/agenda-cidada','/servicos/lista-compras','/servicos/comparador-precos','/servicos/planejador-financeiro','/servicos/meta-de-economia','/servicos/custo-de-viagem','/servicos/consumo-energia',
 '/assets/v4/v4.css?v=6.1','/assets/v4/v4-shell.js?v=7','/assets/v4/v4-tools.js?v=7','/assets/v4/v4-agenda.js?v=1','/assets/v4/v4-agenda.css?v=1','/assets/v4/v4-citizen-calculators.js?v=7','/assets/v4/v4-citizen-calculators.css?v=1',
 '/assets/v5/v5.css?v=7','/assets/v5/v5-pages.css?v=6.1','/assets/portal/bridge.js?v=2','/assets/portal/portal.css?v=2','/assets/portal/calc.js?v=2','/js/lucide.min.js'];
async function prepare(){
 const cache=await caches.open(version);
 try{
   const requests=paths.map(path=>new Request(new URL(path,self.location.origin),{credentials:'omit',cache:'reload',redirect:'error'}));
   await cache.addAll(requests);
 }catch(e){await caches.delete(version);throw e}
}
async function enabled(){return (await caches.keys()).includes(version)&&!!await caches.match('/offline',{cacheName:version})}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 if((await caches.keys()).some(k=>k.startsWith(prefix)))await prepare();
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{
 const port=e.ports[0];if(!port)return;
 e.waitUntil((async()=>{
   try{
     if(e.data==='prepare')await prepare();
     if(e.data==='remove')await caches.delete(version);
     port.postMessage({ok:true,active:await enabled()});
   }catch{port.postMessage({ok:false})}
 })());
});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==self.location.origin||e.request.method!=='GET')return;
 const key=u.pathname+u.search;
 if(!paths.includes(key)&&!(e.request.mode==='navigate'&&u.pathname==='/'))return;
 e.respondWith(fetch(e.request).catch(async()=>{
   const cached=await caches.match(u.pathname==='/'?'/offline':key,{cacheName:version});
   return cached||Response.error();
 }));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(self.clients.openWindow('/servicos/agenda-cidada'));
});
