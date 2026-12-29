(()=>{
'use strict';
const $=id=>document.getElementById(id), key='ca_local_profile', read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const categories={agenda:['Agenda','cidadao_agenda_v1','agenda-cidada'],shopping:['Lista de compras','cidadao_shopping_v4','lista-compras'],budget:['Planejamento','cidadao_budget_v4','planejador-financeiro'],favorites:['Favoritos','cidadao_favoritos_v4','']};
let online=false,ready=false,profile={},cities=[],version=0;
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
function message(t){$('notice').textContent=$('msg').textContent=t}
async function api(path,body){
 const res=await fetch('/api/conta/'+path,{cache:'no-store',redirect:'error',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 if(res.status===401&&path==='session')return {};
 if(res.status===401&&online){location.replace('/minha-conta/');throw Error()}
 if(!res.ok)throw Error();
 return res.json()
}
function action(id,fn){$(id).onclick=async e=>{
 const btn=e.currentTarget;btn.disabled=true;message('');
 try{await fn()}catch{message('Ação não concluída. Verifique os dados, o tamanho da cópia ou entre novamente.')}finally{btn.disabled=false}
}}
const label=c=>c.name+' / '+c.uf;
const chosen=()=>cities.find(c=>label(c)===$('city').value);
$('city').oninput=()=>{
 const q=PortalLocal.norm($('city').value);$('cities').replaceChildren();
 if(q.length>1)cities.filter(c=>PortalLocal.norm(c.name).startsWith(q)).slice(0,40).forEach(c=>$('cities').append(new Option(label(c),label(c))));
};
$('city').onchange=()=>region(chosen());
async function region(city){
 $('weather').href=city?'/clima/#cidade-'+city.id:'/clima/';
 const id=++version,box=$('feed');box.replaceChildren();$('region').textContent=city?label(city):'Na sua região';
 if(!city){box.textContent='Selecione uma cidade da lista.';return}
 box.textContent='Consultando avisos…';
 try{
 const data=await PortalLocal.get('/clima/data/avisos.json');
 if(id!==version)return;
 const summary=PortalLocal.alerts(data,city.id);
 if(!summary)throw Error();
 box.textContent=(summary.partial?'Cobertura parcial. Consulte o INMET. ':'')+'Avisos vigentes identificados: '+summary.active.length+'. A ausência de avisos não exclui risco.';
 add(box,'small','Coleta: '+new Date(data.collectedAt).toLocaleString('pt-BR'));
 summary.active.forEach(a=>add(box,'p',a.event+' · até '+new Date(a.end).toLocaleString('pt-BR')));
 }catch{if(id!==version)return;box.textContent='Dados indisponíveis ou antigos. Confira a fonte oficial.'}
 try{
 const items=await (await fetch('/minha-conta/regional.json')).json();if(id!==version)return;
 const info=PortalLocal.places[city.id];
 if(info){const link=add(box,'a',info.office+' ↗');link.href=info.url;link.rel='noreferrer'}
 const valid=PortalLocal.editorial(items,city).filter(i=>!i.offer);
  for(const item of valid){const a=add(box,'a',(item.offer?'Publicidade · ':'Notícia · ')+item.title);a.href=item.url;a.rel='noreferrer'}
 if(!valid.length)add(box,'small','Sem notícias cadastradas para esta região.');
 }catch{}
}
const money=x=>x.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let catalog=[];
function preview(parent,type,data){
 const ul=add(parent,'ul','');
 if(type==='budget'){
   const names={renda:'Renda',moradia:'Moradia',alimentacao:'Alimentação',transporte:'Transporte',saude:'Saúde',outros:'Outros'};
   for(const [key,value] of Object.entries(data))add(ul,'li',names[key]+' · '+money(value));
 }
 if(type==='shopping')for(const x of data)add(ul,'li',x.name+' · '+x.quantity+' × '+money(x.price));
 if(type==='agenda')for(const x of data)add(ul,'li',(x.done?'Concluído · ':'')+x.date.split('-').reverse().join('/')+' · '+x.title+(x.note?' · '+x.note:''));
 if(type==='favorites')for(const href of data){
   const tool=catalog.find(x=>x.href===href);
   if(tool)add(add(ul,'li',''),'a',tool.title).href=href;
   else add(ul,'li',href);
 }
}
function render(){
 $('hello').textContent='Olá, '+(profile.full_name?.split(' ')[0]||'visitante');
 $('activities').replaceChildren();$('copies').replaceChildren();
 for(const [type,[title,k,path]] of Object.entries(categories)){
 const data=PortalCopies.clean(type,read(k)),details=add($('activities'),'details','');
 add(details,'summary',title+(Array.isArray(data)?' · '+data.length:(data?' · salvo':'')));
 const a=add(details,'a','Abrir '+title);a.href=path?'/servicos/'+path:'/#ferramentas';
 if(data){
   preview(details,type,data);
   const erase=add(details,'button','Apagar deste navegador');erase.className='alt';
   erase.onclick=()=>{if(confirm('Remover os dados locais de '+title+'?')){try{localStorage.removeItem(k);render();message('Cópia local removida.')}catch{message('O navegador não permitiu apagar.')}}};
 }
 if(!online)continue;
 if(data){const button=add(details,'button','Copiar para conta');button.id='copy'+type;action(button.id,()=>confirm('Enviar os dados exibidos para sua conta?')&&save({...profile.saved,[type]:data},true))}
 if(profile.saved?.[type]){
 const d=add($('copies'),'details','');add(d,'summary',title);
 const copy=PortalCopies.clean(type,profile.saved[type]);
 if(copy){
  preview(d,type,copy);
  const restore=add(d,'button','Restaurar neste aparelho');restore.id='restore'+type;
  action(restore.id,()=>{
   if(!confirm('Substituir '+title+' neste navegador pela cópia acima? Os dados ficam no aparelho mesmo após sair da conta.'))return;
   localStorage.setItem(k,JSON.stringify(copy));render();message('Cópia restaurada. Abra a ferramenta para editar.');
  });
 }else add(d,'small','Não foi possível verificar o formato da cópia.');

 const remove=add(d,'button','Remover cópia');remove.id='remove'+type;action(remove.id,()=>{const saved={...profile.saved};delete saved[type];return save(saved,true)})
 }
 }
}
async function save(saved,onlyCopy=false){
 if(!ready)throw Error();
 const city=chosen();if(!city&&$('city').value)return message('Escolha uma cidade na lista.');
 const next=onlyCopy?{full_name:profile.full_name||'',city_id:profile.city_id||'',saved}:{full_name:$('person').value.trim(),city_id:city?.id||'',saved:saved||{}};
 if(online)await api('save',next);else localStorage.setItem(key,JSON.stringify(next));
 if(!onlyCopy){
   try{
     if(online)sessionStorage.setItem('ca_visit_city',JSON.stringify(next.city_id));
     else{localStorage.setItem('ca_home_city',JSON.stringify(next.city_id));sessionStorage.removeItem('ca_visit_city')}
   }catch{}
 }
 profile=next;render();region(city);message(online?'Salvo na conta.':'Salvo neste navegador.');
}
action('save',()=>save(profile.saved));
action('clear',()=>{localStorage.removeItem(key);localStorage.removeItem('ca_home_city');sessionStorage.removeItem('ca_visit_city');localStorage.removeItem('cidadao_clima_city_v6');location.reload()});
action('download',()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(online?profile:{...profile,local:Object.fromEntries(Object.entries(categories).map(([t,[,k]])=>[t,read(k)]))},null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='meus-dados.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
});
for(const [id,path] of [['enter','login'],['signup','signup'],['recover','recover']])action(id,async()=>{
 const email=$('email').value.trim(),password=$('pass').value;
 if(!email||!$('email').checkValidity()||(path!=='recover'&&password.length<12))return message('Confira o e-mail e o tamanho da senha.');
 const result=await api(path,path==='recover'?{email}:{email,password});$('pass').value='';
 if(result.mail)message('Se elegível, confira o e-mail e abra o link neste navegador.');else location.replace('/minha-conta/')
});
action('google',async()=>location.assign((await api('google',{})).url));
for(const id of ['logout','password','delete'])action(id,async()=>{
 const body=id==='delete'?{confirmation:prompt('Digite EXCLUIR para apagar sua conta e todas as cópias.')}:id==='password'?{password:$('newpass').value}:{};
 if(id==='delete'&&body.confirmation!=='EXCLUIR')return;
 await api(id,body);sessionStorage.removeItem('ca_visit_city');location.replace('/minha-conta/')
});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
async function init(){
 const config=await api('status').catch(()=>({enabled:false,offline:true})),session=config.enabled?await api('session'):{};
 online=!!session.email;profile=(online?session.profile:read(key))||{};
 if(online&&profile.city_id)try{sessionStorage.setItem('ca_visit_city',JSON.stringify(profile.city_id))}catch{}
 $('mode').textContent=online?'Conta conectada · '+session.email:'Modo local · neste navegador';
 $('login').hidden=!config.enabled||online;$('google').hidden=!config.google;
 $('cloud').hidden=$('private').hidden=!online;$('clear').hidden=online;
 $('info').textContent=config.enabled?(online?'Sessão ativa':'Use o e-mail ou continue sem cadastro.'):'Cadastro e sincronização ainda não ativados. Você pode usar o perfil local.';
 if(online)$('privacy').textContent='Seu nome e cidade serão salvos na conta. As atividades só serão copiadas quando você escolher.';
 if(config.offline)$('info').textContent='Serviço de contas indisponível. Apenas os dados do navegador estão acessíveis.';
 $('person').value=profile.full_name||'';
 catalog=await PortalLocal.get('/assets/v4/services.json').catch(()=>[]);render();
 cities=(await (await fetch('/clima/data/municipios.json')).json()).cities;
 const city=cities.find(c=>c.id===(online?profile.city_id:PortalLocal.preferred()));$('city').value=city?label(city):'';ready=true;region(city);
 if(location.search.includes('erro=1'))message('Não foi possível confirmar o acesso. Tente novamente.');
}
setInterval(()=>{if(!document.hidden&&ready)region(chosen())},300000);
init().catch(()=>message('Não foi possível carregar o perfil. Recarregue a página.'));
})();
