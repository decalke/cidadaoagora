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
 const q=$('city').value.toLowerCase();$('cities').replaceChildren();
 if(q.length>1)cities.filter(c=>c.name.toLowerCase().startsWith(q)).slice(0,40).forEach(c=>$('cities').append(new Option(label(c),label(c))));
};
$('city').onchange=()=>region(chosen());
async function region(city){
 const id=++version,box=$('feed');box.replaceChildren();$('region').textContent=city?label(city):'Na sua região';
 if(!city){box.textContent='Selecione uma cidade da lista.';return}
 box.textContent='Consultando avisos…';
 try{
 const response=await fetch('/clima/data/avisos.json',{cache:'no-cache'}),data=await response.json();
 if(id!==version)return;
 const now=Date.now(),age=now-Date.parse(data.collectedAt);
 if(!(age>=0&&age<10800000))throw Error();
 const alerts=data.alerts.filter(a=>a.cities?.includes(city.id)&&Date.parse(a.start)<=now&&now<Date.parse(a.end));
 box.textContent=(!data.complete||data.unmapped?'Cobertura parcial. Consulte o INMET. ':'')+'Avisos vigentes identificados: '+alerts.length+'. A ausência de avisos não exclui risco.';
 alerts.forEach(a=>add(box,'p',a.event+' · até '+new Date(a.end).toLocaleString('pt-BR')));
 }catch{if(id!==version)return;box.textContent='Dados indisponíveis ou antigos. Confira a fonte oficial.'}
 try{
 const items=await (await fetch('/minha-conta/regional.json')).json();if(id!==version)return;
 const valid=items.filter(i=>(i.cityIds?.includes(city.id)||i.states?.includes(city.uf))&&Date.parse(i.start)<=Date.now()&&Date.now()<Date.parse(i.end)&&/^https:\/\//.test(i.url));
 for(const item of valid){const a=add(box,'a',(item.offer?'Publicidade · ':'Notícia · ')+item.title);a.href=item.url;a.rel='noreferrer'}
 if(!valid.length)add(box,'small','Sem notícias ou promoções cadastradas para esta região.');
 }catch{}
}
function render(){
 $('hello').textContent='Olá, '+(profile.full_name?.split(' ')[0]||'visitante');
 $('activities').replaceChildren();$('copies').replaceChildren();
 for(const [type,[title,k,path]] of Object.entries(categories)){
 const data=read(k),details=add($('activities'),'details','');
 add(details,'summary',title+(data?' · salvo':''));
 const a=add(details,'a','Abrir '+title);a.href=path?'/servicos/'+path:'/#ferramentas';
 if(data)add(details,'pre',JSON.stringify(data,null,2));
 if(!online)continue;
 if(data){const button=add(details,'button','Copiar para conta');button.id='copy'+type;action(button.id,()=>confirm('Enviar os dados exibidos para sua conta?')&&save({...profile.saved,[type]:data}))}
 if(profile.saved?.[type]){
 const d=add($('copies'),'details','');add(d,'summary',title);add(d,'pre',JSON.stringify(profile.saved[type],null,2));
 const remove=add(d,'button','Remover cópia');remove.id='remove'+type;action(remove.id,()=>{const saved={...profile.saved};delete saved[type];return save(saved)})
 }
 }
}
async function save(saved){
 if(!ready)throw Error();
 const city=chosen();if(!city&&$('city').value)return message('Escolha uma cidade na lista.');
 const next={full_name:$('person').value.trim(),city_id:city?.id||'',saved:saved||{}};
 if(online)await api('save',next);else localStorage.setItem(key,JSON.stringify(next));
 profile=next;render();region(city);message(online?'Salvo na conta.':'Salvo neste navegador.');
}
action('save',()=>save(profile.saved));
action('clear',()=>{localStorage.removeItem(key);location.reload()});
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
 await api(id,body);location.replace('/minha-conta/')
});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
async function init(){
 const config=await api('status'),session=config.enabled?await api('session'):{};
 online=!!session.email;profile=(online?session.profile:read(key))||{};
 $('mode').textContent=online?'Conta conectada · '+session.email:'Modo local · neste navegador';
 $('login').hidden=!config.enabled||online;$('google').hidden=!config.google;
 $('cloud').hidden=$('private').hidden=!online;$('clear').hidden=online;
 $('info').textContent=config.enabled?(online?'Sessão ativa':'Use o e-mail ou continue sem cadastro.'):'Cadastro e sincronização ainda não ativados. Você pode usar o perfil local.';
 if(online)$('privacy').textContent='Seu nome e cidade serão salvos na conta. As atividades só serão copiadas quando você escolher.';
 $('person').value=profile.full_name||'';render();
 cities=(await (await fetch('/clima/data/municipios.json')).json()).cities;
 const city=cities.find(c=>c.id===profile.city_id);$('city').value=city?label(city):'';ready=true;region(city);
 if(location.search.includes('erro=1'))message('Não foi possível confirmar o acesso. Tente novamente.');
}
init().catch(()=>message('Não foi possível carregar o perfil. Recarregue a página.'));
})();