(() => {
 'use strict';
 function goal(total,saved,months){
   return Math.ceil(Math.max(0,Math.round(total*100)-Math.round(saved*100))/months)/100;
 }
 function trip(km,eff,price,tolls,people){
   const litres=km/eff, cents=Math.round(litres*price*100)+Math.round(tolls*100);
   if(!Number.isSafeInteger(cents)||cents>999999999999)return null;
   return {litres,total:cents/100,each:Math.round(cents/people)/100};
 }
 if(typeof module!=='undefined'){module.exports={goal,trip};return}
 const $=id=>document.getElementById(id),val=id=>$(id).valueAsNumber;
 const form=$('calculator'),out=$('estimate'),send=$('transfer');
 const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 function reset(){out.textContent='Preencha os campos para calcular.';send.hidden=true;send.onclick=null}
 form.oninput=reset;form.onreset=reset;
 form.onsubmit=e=>{
   e.preventDefault();reset();
   if(!form.reportValidity())return;
   let amount;
   if($('goal')){
     amount=goal(val('goal'),val('saved'),val('months'));
     out.textContent=amount?'Guarde '+money(amount)+' por mês. Falta juntar '+money(val('goal')-val('saved'))+'.':'Meta alcançada! Não falta guardar nada.';
   }else{
     const result=trip(val('km'),val('eff'),val('price'),val('tolls'),val('people'));
     if(!result){out.textContent='Revise a distância e o valor do combustível.';return}
     amount=result.each;
     out.textContent=result.litres.toLocaleString('pt-BR',{maximumFractionDigits:2})+' L estimados · Total '+money(result.total)+' · Por pessoa '+money(amount);
   }
   send.hidden=!amount;
   send.onclick=()=>window.PortalSend(form.parentElement,$('goal')?'goal':'trip',amount);
 };
})();
