(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const hint=t=>$('appstate').textContent=t;
 const remember='ca_agenda_notice',key='ca_last_notice';
 let prompt,worker,active=false;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;$('install').textContent='Instalar aplicativo'});
 $('install').onclick=async()=>{
   if(prompt){await prompt.prompt();prompt=null;$('install').textContent='Como instalar';return}
   hint('No iPhone, use Compartilhar e Adicionar à Tela de Início. No Android ou computador, procure Instalar aplicativo ou Adicionar à tela inicial no menu do navegador. A opção depende do dispositivo.');
 };
 if(matchMedia('(display-mode: standalone)').matches)$('install').hidden=true;
 function ask(task){
   return new Promise((resolve,reject)=>{
     const ch=new MessageChannel(),timer=setTimeout(()=>reject(Error()),30000);
     ch.port1.onmessage=e=>{clearTimeout(timer);if(!e.data?.ok)return reject(Error());active=!!e.data.active;$('offline').textContent=active?'Remover modo offline':'Ativar modo offline';resolve()};
     worker.postMessage(task,[ch.port2]);
   });
 }
 $('offline').onclick=async()=>{
   $('offline').disabled=true;hint('Preparando…');
   try{
     await ask(active?'remove':'prepare');
     hint(active?'Sete ferramentas prontas. Abra a página inicial sem internet para acessá-las.':'Arquivos offline removidos. Seus registros pessoais permanecem no navegador.');
   }catch{hint('Não foi possível preparar o modo offline. Confira a conexão e o espaço disponível.')}
   finally{$('offline').disabled=false}
 };
 const notify=$('remind'),offline=$('offline');
 function isOn(){return PortalLocal.read(remember)===true&&Notification.permission==='granted'}
 function toggle(){notify.textContent=isOn()?'Desativar lembretes':'Ativar lembretes'}
 async function check(){
   if(!worker||!isOn())return;
   const d=new Date(),today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
   const rows=PortalLocal.read('cidadao_agenda_v1');
   if(!Array.isArray(rows)||!rows.some(a=>a?.date===today&&a.done===false)||PortalLocal.read(key)===today)return;
   const reg=await navigator.serviceWorker.ready;
   if(!isOn())return;
   await reg.showNotification('Cidadão Agora',{body:'Você tem compromissos pendentes para hoje. Abra sua agenda.',tag:'ca-agenda-'+today,icon:'/favicon.png'});
   localStorage.setItem(key,JSON.stringify(today));
 }
 notify.onclick=async()=>{
   try{
     if(isOn()){localStorage.removeItem(remember);hint('Lembretes desativados neste navegador.')}
     else{
       if(await Notification.requestPermission()!=='granted'){hint('Permissão de notificações não concedida.');return}
       localStorage.setItem(remember,'true');hint('Lembrete diário para compromissos de hoje, enquanto a página inicial estiver aberta.');
       await check();
     }
   }catch{hint('Lembretes indisponíveis. Verifique as permissões deste navegador.')}
   toggle();
 };
 offline.disabled=notify.disabled=true;
 if(!('serviceWorker' in navigator)){offline.hidden=notify.hidden=true;hint('Este navegador não oferece suporte ao modo offline.');return}
 navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(async reg=>{
   worker=reg.active;
   if('Notification' in window&&'showNotification' in reg){
     notify.disabled=false;toggle();
     const run=()=>check().catch(()=>hint('Não foi possível exibir o lembrete.'));
     run();setInterval(run,60000);window.addEventListener('storage',e=>{if(e.key===remember)toggle();if(e.key==='cidadao_agenda_v1')run()});
   }else notify.hidden=true;
   await ask('status');offline.disabled=false;
 }).catch(()=>{offline.hidden=true;hint('O modo offline está indisponível neste navegador.')});
})();
