(() => {
 'use strict';
 const {places,norm,read,get,alerts,gauge,preferred,editorial}=PortalLocal;
 const $=id=>document.getElementById(id),box=$('localdata'),links=$('citylinks'),picker=$('picker');
 const stamp=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});
 const add=(parent,tag,text,cls='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node};
 function link(parent,title,url){
   const a=add(parent,'a',title+' ↗');a.href=url;a.rel='noreferrer';return a;
 }
 let cities=[],current=null,epoch=0,loaded=null,services=[];
 function choices(){
   const q=norm($('cityquery').value),list=$('options');list.replaceChildren();
   const found=q?cities.filter(c=>(norm(c.name)+' '+c.uf.toLowerCase()).startsWith(q)||c.uf.toLowerCase()===q||c.id===q).sort((a,b)=>Number(norm(b.name)===q)-Number(norm(a.name)===q)||b.pop-a.pop):['4208203','4202404','3205200','4209102','3205309','4202008'].map(id=>cities.find(c=>c.id===id)).filter(Boolean);
   if(!found.length)add(list,'p',cities.length?'Nenhum resultado. Tente o início do nome.':'Lista indisponível. Verifique a conexão.');
   found.slice(0,32).forEach(c=>{
     const button=add(list,'button',c.name+' · '+c.uf);
     button.onclick=()=>{picker.close();choose(c,$('remember').checked)};
   });
 }
 function choose(city,remember){
   let saved=true;
   try{
     const value=JSON.stringify(city?.id||'');
     if(remember||!city){localStorage.setItem('ca_home_city',value);sessionStorage.removeItem('ca_visit_city')}
     else {sessionStorage.setItem('ca_visit_city',value);localStorage.removeItem('ca_home_city')}
     if(!city){
       localStorage.removeItem('cidadao_clima_city_v6');
       const p=read('ca_local_profile');if(p?.city_id)localStorage.setItem('ca_local_profile',JSON.stringify({...p,city_id:''}));
     }
   }catch{saved=false}
   current=city;refresh();
   if(!saved)$('choose').textContent='Trocar · sem salvar';
 }
 $('choose').onclick=()=>{$('cityquery').value='';$('remember').checked=!!read('ca_home_city');picker.showModal();choices();$('cityquery').focus()};
 $('forget').onclick=()=>{if(confirm('Remover também a cidade do perfil local e da previsão neste navegador?')){picker.close();choose(null,true)}};
 $('cityquery').oninput=choices;
 $('cityquery').onkeydown=e=>{if(e.key==='Enter'&&$('options').childElementCount===1)$('options').querySelector('button')?.click()};
 function display(){
   if(!current||!loaded)return;
   const {id}=current,info=places[id],{feed,river,items}=loaded,summary=alerts(feed,id);
   box.replaceChildren();
   if(!summary)add(box,'p','Avisos indisponíveis ou desatualizados. Consulte a fonte oficial.','caution');
   else{
     if(summary.partial)add(box,'div','Cobertura parcial do INMET','caution');
     if(summary.active.length){
       summary.active.forEach(a=>add(box,'div',a.event+' · até '+stamp(a.end)+' (Brasília)','caution'));
     }else add(box,'div','Nenhum aviso vigente identificado nesta cópia. Isso não exclui risco.');
     add(box,'small','Coleta em '+stamp(feed.collectedAt)+' · Brasília');
   }
   link(box,'Consultar INMET','https://avisos.inmet.gov.br/');
   if(info?.panel){
     const s=gauge(river,id),section=add(box,'div','','station');
     if(s){
       add(section,'b',s.name+' · '+s.value.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' m');
       add(section,'small','Medição '+stamp(s.time)+' · Coleta '+stamp(s.collection)+' (Brasília)');
     }else add(section,'div','Nível do rio indisponível ou desatualizado.');
     link(section,'Defesa Civil',info.river);
   }else add(box,'small','Sem medição de rio integrada para este município.');
   const news=$('updates');news.replaceChildren();
   const live=editorial(items,current).filter(i=>!i.offer);
   if(live.length){
     add(news,'b','Na região');
     live.forEach(i=>link(news,i.title+' · '+(i.cityIds?.length?current.name:current.uf),i.url));
   }
   news.hidden=!live.length;
 }
 async function refresh(){
   const run=++epoch;loaded=null;$('updates').hidden=true;
   $('place').textContent=current?'Hoje em '+current.name+' · '+current.uf:'Minha cidade';
   $('choose').textContent=current?'Trocar cidade':'Escolher cidade';
   box.textContent=current?'Consultando fontes…':'Escolha uma cidade para conferir avisos do INMET e serviços da região.';
   links.replaceChildren();
   const info=places[current?.id];
   if(info?.panel)link(links,'Rios e chuvas','/clima/'+info.panel+'/');
   if(info)link(links,info.office,info.url);
   if(info?.camera)link(links,'Câmeras no Joinville Fácil',info.camera);
   if(info?.news)link(links,'Notícias da prefeitura',info.news);
   link(links,current?'Previsão local':'Central do clima',current?'/clima/#cidade-'+current.id:'/clima/');
   if(current?.uf==='SC')link(links,'Mapa de SC','/clima/santa-catarina/');
   if(!info)link(links,'Serviços gov.br','https://www.gov.br/pt-br/servicos');
   if(!current)return;
   link(box,'Consultar INMET','https://avisos.inmet.gov.br/');
   const fetchSafe=url=>get(url).catch(()=>null);
   const [feed,river,items]=await Promise.all([fetchSafe('/clima/data/avisos.json'),info?.panel?fetchSafe('/clima/data/'+info.panel+'.json'):null,fetchSafe('/minha-conta/regional.json')]);
   if(epoch!==run)return;
   loaded={feed,river,items};display();
 }
 function resume(){
   const has=k=>Array.isArray(read(k))&&read(k).length;
   $('agenda-state').textContent=has('cidadao_agenda_v1')?'Retomar agenda':'Contas e prazos';
   $('list-state').textContent=has('cidadao_shopping_v4')?'Retomar lista':'Preços e limite';
   $('budget-state').textContent=read('cidadao_budget_v4')?'Retomar planejamento':'Planejar o mês';
   const fav=read('cidadao_favoritos_v4'),pins=$('pins');pins.replaceChildren();
   const saved=services.filter(s=>Array.isArray(fav)&&fav.includes(s.href)&&/^\/(servicos|clima|conteudo)\/[a-z0-9/-]*$/.test(s.href));
   pins.hidden=!saved.length;
   if(saved.length){add(pins,'b','Favoritos');saved.slice(0,4).forEach(s=>link(pins,s.title,s.href))}
 }
 function sync(){
   const city=cities.find(c=>c.id===preferred())||null;
   if(city!==current){current=city;refresh()}
   resume();
 }
 get('/clima/data/municipios.json').then(data=>{cities=data.cities;sync();if(picker.open)choices()}).catch(()=>{box.textContent='Municípios indisponíveis. Acesse a central do clima.'});
 get('/assets/v4/services.json').then(data=>{if(Array.isArray(data))services=data;resume()}).catch(resume);
 window.addEventListener('portal:pins',resume);
 window.addEventListener('storage',e=>{if(['ca_local_profile','ca_home_city','ca_visit_city',null].includes(e.key))sync();else resume()});
 window.addEventListener('pageshow',e=>{if(e.persisted){sync();refresh()}});
 setInterval(()=>{if(!document.hidden&&!box.contains(document.activeElement))display()},30000);
 setInterval(()=>{if(current&&!document.hidden)refresh()},300000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){sync();display()}});
})();
