import copies from '../../assets/portal/copies.js';
import {createServerClient} from '@supabase/ssr';
import {parseCookieHeader,serializeCookieHeader} from '@supabase/ssr';
const origin='https://cidadaoagora.com.br', back=origin+'/minha-conta/';
export async function onRequest({request:r,env:e}){
 const url=new URL(r.url), path=url.pathname.slice('/api/conta/'.length);
 const headers=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
 const send=(body,status=200)=>Response.json(body,{headers,status});
 const redirect=ok=>{headers.set('Location',back+(ok?'':'?erro=1'));return new Response(null,{status:303,headers})};
 const enabled=!!(e.ACCOUNT_ENABLED==='true' && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(e.SUPABASE_URL) && e.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_') && url.origin===origin);
 const google=enabled && e.GOOGLE_AUTH_ENABLED==='true';
 if(path==='status')return send({enabled,google});
 if(!enabled)return send({error:'inactive'},503);
 const post=r.method==='POST';
 if(post && (r.headers.get('Origin')!==origin || r.headers.get('Content-Type')!=='application/json'))return send({},403);
 if(!post && (r.method!=='GET'||!['callback','session'].includes(path)))return send({},405);
 try{
 const client=createServerClient(e.SUPABASE_URL,e.SUPABASE_PUBLISHABLE_KEY,{
  cookieOptions:{name:'__Host-ca',path:'/',secure:true,httpOnly:true,sameSite:'lax'},
  cookies:{getAll:()=>parseCookieHeader(r.headers.get('Cookie')||''),setAll:items=>{
   for(const {name,value,options} of items)headers.append('Set-Cookie',serializeCookieHeader(name,value,{...options,path:'/',secure:true,httpOnly:true,sameSite:'lax'}));
  }}
 });
 const auth=client.auth,redirectTo=origin+'/api/conta/callback';
 if(path==='callback')return redirect(!(await auth.exchangeCodeForSession(url.searchParams.get('code')||'')).error);
 if(post && !(Number(r.headers.get('Content-Length')||Infinity)<=50000))return send({},413);
 const b=post?await r.json():{};
 if(path==='google' && google){
  const {data,error}=await auth.signInWithOAuth({provider:'google',options:{redirectTo,skipBrowserRedirect:true}});
  if(error||new URL(data.url).origin!==e.SUPABASE_URL)return send({},400);
  return send({url:data.url});
 }
 if(['signup','login','recover'].includes(path)){
  const {email,password}=b;
  if(typeof email!=='string'||email.length>254)return send({},400);
  if(path==='recover'){await auth.resetPasswordForEmail(email,{redirectTo});return send({mail:true})}
  if(typeof password!=='string'||password.length>128||password.length<12)return send({},400);
  if(path==='signup'){
   const {data,error}=await auth.signUp({email,password,options:{emailRedirectTo:redirectTo}});
   if(data.session)await auth.signOut({scope:'local'});
   return send({mail:true},error?.status===429?429:200);
  }
  const {error}=await auth.signInWithPassword({email,password});
  return send({},error?401:200);
 }
 if(path==='logout'){const {error}=await auth.signOut({scope:'local'});return send({},error?400:200)}
 const {data:{user}}=await auth.getUser();
 if(!user?.email_confirmed_at)return send({},401);
 const table=client.from('ca_profiles');
 if(path==='session'){
  const {data,error}=await table.select('full_name,city_id,saved').eq('id',user.id).maybeSingle();
  return error?send({},503):send({email:user.email,profile:data});
 }
 if(path==='save'){
  b.saved=copies.collection(b.saved);
  if(typeof b.full_name!=='string'||b.full_name.length>120||!/^([0-9]{7})?$/.test(b.city_id)||typeof b.city_id!=='string'||!b.saved||Object.keys(b.saved).some(k=>!['agenda','budget','shopping','favorites'].includes(k)))return send({},400);
  const {error}=await table.upsert({id:user.id,full_name:b.full_name,city_id:b.city_id,saved:b.saved});
  return send({},error?400:200);
 }
 if(path==='password' && typeof b.password==='string' && b.password.length>=12 && b.password.length<=128){
  const {data}=await auth.getClaims();
  if(data?.claims.sub!==user.id||!data.claims.session_id||!data.claims.amr?.some(a=>['password','otp','recovery','oauth'].includes(a.method)&&a.timestamp<=Date.now()/1000&&Date.now()/1000-a.timestamp<600))return send({},403);
  const {error}=await auth.updateUser({password:b.password});
  if(error)return send({},400);
  await auth.signOut();return send({});
 }
 if(path==='delete'&&b.confirmation==='EXCLUIR'){
  const {error}=await client.rpc('ca_delete_self');
  if(error)return send({},403);
  await auth.signOut({scope:'local'});return send({});
 }
 return send({},404);
 }catch{return path==='callback'?redirect(false):send({},400)}
}
