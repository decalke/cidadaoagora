(() => {
  'use strict';
  const places={
    '4209102':{office:'Serviços de Joinville',url:'https://www.joinville.sc.gov.br/servicos/',news:'https://www.joinville.sc.gov.br/noticias/',camera:'https://www.joinville.sc.gov.br/noticias/joinvilenses-podem-acessar-cameras-do-joinville-sempre-alerta-para-monitorar-pontos-com-risco-de-alagamento/'},
    '3205309':{office:'Prefeitura de Vitória',url:'https://www.vitoria.es.gov.br/'},
    '4202008':{office:'Prefeitura de Balneário Camboriú',url:'https://www.bc.sc.gov.br/'},
    '4208203':{panel:'itajai',news:'https://www.itajai.sc.gov.br/noticias',office:'Serviços de Itajaí',url:'https://servicos.itajai.sc.gov.br/',river:'https://monitoramento.defesacivil.itajai.sc.gov.br/monitoramento/rios?municipio_id=1'},
    '4202404':{panel:'blumenau',news:'https://www.blumenau.sc.gov.br/eficiente/sites/blumenau/secao/noticias',office:'Prefeitura de Blumenau',url:'https://www.blumenau.sc.gov.br/',river:'https://defesacivil.blumenau.sc.gov.br/d/nivel-do-rio'},
    '3205200':{office:'Ouvidoria de Vila Velha',url:'https://ouvidoria.vilavelha.es.gov.br/'}
  };
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const fresh=(value,minutes,now=Date.now())=>{const age=now-Date.parse(value);return age>=0&&age<minutes*60000};
  const read=(key,session=false)=>{try{return JSON.parse((session?sessionStorage:localStorage).getItem(key))}catch{return null}};
  async function get(path){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),9000);
    try{const res=await fetch(path,{cache:'no-store',signal:c.signal});if(!res.ok)throw Error();return await res.json()}finally{clearTimeout(timer)}
  }
  function alerts(feed,id,now=Date.now()){
    if(!fresh(feed?.collectedAt,180,now)||!Array.isArray(feed?.alerts)||!/^\d{7}$/.test(id))return null;
    const partial=feed.complete!==true||!!feed.unmapped||!!feed.failed||feed.alerts.some(a=>!Array.isArray(a?.cities)||!(Date.parse(a.start)<Date.parse(a.end)));
    const active=feed.alerts.filter(a=>Array.isArray(a?.cities)&&a.cities.includes(id)&&Date.parse(a.start)<=now&&now<Date.parse(a.end));
    return {partial,active};
  }
  function gauge(feed,id,now=Date.now()){
    if(id==='4208203'){
      const s=feed?.rios?.find(x=>x.codigo==='DC01'),q=s?.qualidade?.nivel_rio_m;
      if(!fresh(feed?.collectedAt,90,now)||!fresh(s?.medido_em,60,now)||!Number.isFinite(s?.nivel_rio_m)||!q||q.estado!=='atual'||!fresh(q.medido_em||s.medido_em,60,now))return null;
      return {name:s.nome,value:s.nivel_rio_m,time:s.medido_em,collection:feed.collectedAt};
    }
    if(id==='4202404'){
      const s=feed?.sources?.rio,r=s?.data?.readings?.at(-1);
      if(s?.ok!==true||!fresh(s.collectedAt,90,now)||!fresh(r?.time,90,now)||!Number.isFinite(r?.value))return null;
      return {name:'Rio Itajaí-Açu · Blumenau',value:r.value,time:r.time,collection:s.collectedAt};
    }
    return null;
  }
  function editorial(items,city,now=Date.now()){
    if(!city||!Array.isArray(items))return [];
    return items.filter(a=>a&&typeof a.title==='string'&&/^https:\/\/[a-z0-9.-]+\//i.test(a.url)&&Date.parse(a.start)<=now&&now<Date.parse(a.end)&&
      (Array.isArray(a.cityIds)&&a.cityIds.length?a.cityIds.includes(city.id):Array.isArray(a.states)&&a.states.includes(city.uf)));
  }
  function preferred(){
    return read('ca_visit_city',true)??read('ca_home_city')??read('ca_local_profile')?.city_id;
  }
  const api={places,norm,fresh,read,get,alerts,gauge,editorial,preferred};
  if(typeof module!=='undefined')module.exports=api;else window.PortalLocal=api;
})();
