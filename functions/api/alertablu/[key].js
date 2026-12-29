const routes={
  "rio": "/static/data/nivel_oficial.json",
  "chuva": "/static/data/chuva.json",
  "situacao": "/static/data/situacao_atual.json",
  "temperatura": "/static/data/temperaturas.json",
  "abrigos": "/static/data/abrigos.json",
  "aviso": "/static/data/aviso.json",
  "cotas": "/p/cotas",
  "barragens": "/d/barragens"
};
export async function onRequestGet({params}) {
  if (!Object.hasOwn(routes,params.key)) return new Response(null,{status:404});
  try {
    const upstream=await fetch('https://defesacivil.blumenau.sc.gov.br'+routes[params.key],{
      redirect:'error',signal:AbortSignal.timeout(11000),cf:{cacheEverything:true,cacheTtl:180}
    });
    if(upstream.ok) return new Response(upstream.body,{headers:{
      'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'public,max-age=120'
    }});
  } catch {}
  return new Response(null,{status:502});
}
