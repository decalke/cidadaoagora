(()=>{
 'use strict';
 const budget=['renda','moradia','alimentacao','transporte','saude','outros'];
 const amount=x=>Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER/100;
 function clean(type,raw){
   if(type==='budget'){
     if(!raw||!budget.every(k=>amount(raw[k]))||!amount(budget.slice(1).reduce((total,k)=>total+raw[k],0)))return null;
     return Object.fromEntries(budget.map(k=>[k,raw[k]]));
   }
   if(!Array.isArray(raw)||raw.length>500)return null;
   if(type==='shopping'&&raw.every(x=>x&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=180&&amount(x.price)&&Number.isFinite(x.quantity)&&x.quantity>0&&amount(x.price*x.quantity))&&amount(raw.reduce((total,x)=>total+x.price*x.quantity,0))){
     return raw.map(({name,price,quantity})=>({name,price,quantity}));
   }
   if(type==='favorites'&&raw.every(x=>typeof x==='string'&&/^\/(servicos|clima|conteudo)\/[a-z0-9/-]*$/.test(x)))return [...new Set(raw)];
   if(type==='agenda'){
     const ids=new Set();
     for(const a of raw){
       if(!a||typeof a.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(a.id)||ids.has(a.id)||typeof a.title!=='string'||!a.title.trim()||a.title.length>120||typeof a.note!=='string'||a.note.length>600||typeof a.done!=='boolean'||!['conta','documento','trabalho','estudo','outro'].includes(a.category))return null;
       if(typeof a.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||a.date<'1900-01-01'||a.date>'9998-12-31'||!Number.isFinite(Date.parse(a.date))||new Date(a.date).toISOString().slice(0,10)!==a.date)return null;
       ids.add(a.id);
     }
     return raw.map(({id,date,title,note,done,category})=>({id,date,title,note,done,category}));
   }
   return null;
 }
 function collection(saved){
   if(!saved||typeof saved!=='object'||Array.isArray(saved))return null;
   const entries=Object.entries(saved).map(([key,value])=>[key,clean(key,value)]);
   return entries.every(([,v])=>v)?Object.fromEntries(entries):null;
 }
 if(typeof module!=='undefined')module.exports={clean,collection};
 else window.PortalCopies={clean,collection};
})();
