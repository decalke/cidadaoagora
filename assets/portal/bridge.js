(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const money=value=>value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const key='portal_transfer_v1';
 const paths={item:'lista-compras',purchase:'planejador-financeiro',income:'planejador-financeiro',energy:'agenda-cidada',trip:'planejador-financeiro',goal:'agenda-cidada'};
 const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999999;
 function area(anchor,title,before=false){
   const node=document.createElement('section');node.className='bridge';
   const h=document.createElement('h3');h.textContent=title;node.append(h);
   if(before)anchor.before(node);else anchor.after(node);
   return node;
 }
 function add(node,tag,label,action){
   const el=document.createElement(tag);el.textContent=label;
   if(action){el.type='button';el.onclick=action}
   node.append(el);return el;
 }
 function send(node,type,amount,detail=''){
   let status=node.querySelector('[role=status]');
   if(!status){status=add(node,'p','');status.setAttribute('role','status')}
   const cents=Math.round(amount*100);
   if(!valid(cents)||cents===0){status.textContent='Informe valores positivos válidos antes de continuar.';return}
   try{
     sessionStorage.setItem(key,JSON.stringify({type,cents,detail,at:Date.now()}));
     location.assign('/servicos/'+paths[type]);
   }catch{status.textContent='O navegador bloqueou a transferência. Copie o valor manualmente.'}
 }
 function take(){
   try{
     const d=JSON.parse(sessionStorage.getItem(key));
     if(!d||!Object.hasOwn(paths,d.type)||!location.pathname.endsWith('/'+paths[d.type]))return;
     sessionStorage.removeItem(key);
     if(valid(d.cents)&&d.cents>0&&Date.now()-d.at>=0&&Date.now()-d.at<600000&&typeof d.detail==='string')return d;
   }catch{}
 }
 function draft(d){
   const value=d.cents/100;
   if(d.type==='item'){
     $('item-name').value=d.detail.slice(0,70);$('item-price').value=value.toFixed(2);$('item-quantity').value=1;
     $('tool-status').textContent='Revise o produto e confirme para adicionar à lista.';$('item-name').select();return;
   }
   if(['energy','goal'].includes(d.type)){
     $('agenda-title').value=d.type==='energy'?'Conferir conta de energia':'Guardar para minha meta';
     $('agenda-category').value='conta';
     $('agenda-note').value=(d.type==='energy'?'Estimativa dos aparelhos, não é o total da fatura: ':'Parcela mensal planejada: ')+money(value);
     $('agenda-status').textContent='Escolha a data e confirme o compromisso.';$('agenda-date').focus();return;
   }
   const income=d.type==='income',field=$(income?'renda':d.type==='trip'?'transporte':'alimentacao');
   const label=income?'Renda mensal':d.type==='trip'?'Transporte':'Alimentação';
   const section=area(field.closest('.v4-workspace')||field.closest('label'),label+' · '+money(value),true);
   section.dataset.preview='true';
   add(section,'p',income?'Substituir a renda pelo salário líquido estimado?':'Somar este valor à categoria? Confira se a despesa já foi incluída.');
   add(section,'small','A mudança fica na tela até você salvar o planejamento.');
   const message=add(section,'p','');message.setAttribute('role','status');
   const apply=add(section,'button',income?'Substituir renda':'Somar despesa',()=>{
     const old=field.value,n=(income?0:Math.round(Number(old)*100))+d.cents;
     if((!income&&!field.checkValidity())||!valid(n)){message.textContent='Revise o valor anterior ou o limite.';return}
     field.value=(n/100).toFixed(2);field.dispatchEvent(new Event('input'));apply.remove();cancel.remove();
     message.textContent='Novo valor em '+label+': '+money(n/100)+'.';
     const undo=add(section,'button','Desfazer',()=>{field.value=old;field.dispatchEvent(new Event('input'));section.remove()});
     field.addEventListener('input',()=>section.remove(),{once:true});
     $('budget-save').addEventListener('click',()=>section.remove(),{once:true});
     $('budget-clear').addEventListener('click',()=>section.remove(),{once:true});
     undo.focus();
   });
   const cancel=add(section,'button','Cancelar',()=>section.remove());
   section.scrollIntoView({block:'center'});
 }
 if($('unit-winner')){
   const section=area($('unit-detail'),'Levar à lista de compras');
   add(section,'small','O preço de uma embalagem será preenchido para revisão.');
   for(const key of ['a','b'])add(section,'button','Escolher '+key.toUpperCase(),()=>{
     const p=$(key+'-price'),q=$(key+'-quantity');
     const text='Produto '+key.toUpperCase()+' · '+q.value+' '+$('unit-type').value;
     send(section,'item',p.checkValidity()&&q.checkValidity()&&q.valueAsNumber>0?p.valueAsNumber:NaN,text);
   });
 }
 if($('shopping-copy')){
   const section=area($('shopping-budget-result'),'Do carrinho ao orçamento');
   add(section,'button','Revisar no planejamento',()=>send(section,'purchase',Number($('shopping-total').dataset.amount)));
   add(section,'a','Comparar preços').href='/servicos/comparador-precos';
 }
 if($('ca-result')&&$('sl-bruto')){
   const section=area($('ca-result'),'Planejar o mês');
   add(section,'button','Usar salário estimado',()=>send(section,'income',['sl-bruto','sl-dep','sl-outros'].every(x=>$(x).checkValidity())?Number($('ca-result').dataset.amount):NaN));
 }
 if($('energy-copy')){
   const section=area($('energy-tariff-note'),'Lembrete de energia');
   add(section,'button','Revisar na agenda',()=>send(section,'energy',Number($('energy-total-cost').dataset.amount)));
 }
 window.addEventListener('pageshow',e=>{
   if(e.persisted)document.querySelector('[data-preview]')?.remove();
 });
 window.PortalSend=send;
 const d=take();if(d)draft(d);
})();
