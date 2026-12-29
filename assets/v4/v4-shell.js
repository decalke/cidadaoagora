(() => {
  'use strict';
  const logo='<a class="v4-logo" href="/" aria-label="Cidadão Agora, início"><span class="v4-logo-mark">c<span>↗</span></span><span>cidadão<b>agora</b><small>Seu dia, mais simples.</small></span></a>';
  const nav='<a href="/#cidade">Minha cidade</a><a href="/#ferramentas">Ferramentas</a><a href="/clima/">Clima</a><a href="/guias/">Guias</a><a href="/minha-conta/">Minha área</a>';
  function initialize(){
    document.body.classList.add('v4-site');
    const main=document.querySelector('main');
    if(main&&!document.querySelector('a.skip,a.skip-link,.v4-skip-link')){
      if(!main.id)main.id='v4-main-content';
      const skip=document.createElement('a');skip.className='v4-skip-link';skip.href='#'+main.id;skip.textContent='Pular para o conteúdo';document.body.prepend(skip);
    }
    document.querySelectorAll('body>header,body>footer,#menu-mobile').forEach(n=>n.remove());
    document.querySelectorAll('body>.edition-bar,body>.masthead,body>.demo').forEach(n=>n.remove());
    if(!document.querySelector('link[href*="/assets/v5/v5.css"]')){const v5css=document.createElement('link');v5css.rel='stylesheet';v5css.href='/assets/v5/v5.css?v=7';document.head.append(v5css)}
    if(!document.querySelector('link[href*="/assets/v5/v5-pages.css"]')){const pcss=document.createElement('link');pcss.rel='stylesheet';pcss.href='/assets/v5/v5-pages.css?v=6.1';document.head.append(pcss)}
    if(navigator.onLine&&!document.querySelector('script[src*="/assets/v5/v5-pages.js"]')){const pjs=document.createElement('script');pjs.defer=true;pjs.src='/assets/v5/v5-pages.js?v=6.1';document.head.append(pjs)}
    const header=document.createElement('header');header.className='v4-header';header.innerHTML='<div class="v4-width">'+logo+'<nav aria-label="Principal">'+nav+'</nav><button type="button" id="v5-theme-toggle" class="v5-theme-toggle" aria-label="Alternar modo escuro" title="Alternar modo escuro">☾</button><a class="v4-header-cta" href="/#aplicativo">Instalar <span>↗</span></a><button type="button" id="v4-menu-toggle" aria-expanded="false" aria-controls="v4-mobile-menu" aria-label="Abrir navegação">☰</button></div><nav id="v4-mobile-menu" aria-label="Navegação no celular" hidden>'+nav+'</nav>';document.body.prepend(header);
    const theme=document.createElement('select');
    theme.setAttribute('aria-label','Tema da página');
    for(const [value,label] of [['system','Automático'],['light','Claro'],['dark','Escuro']]) theme.add(new Option(label,value));
    theme.style.cssText='width:105px;max-width:32vw;border:1px solid #8292a5;border-radius:12px;padding:7px 3px;font-size:13px';
    document.getElementById('v5-theme-toggle').replaceWith(theme);
    const media=matchMedia('(prefers-color-scheme: dark)');
    function apply(){
      const mode=theme.value==='system'?(media.matches?'dark':'light'):theme.value;
      document.documentElement.dataset.theme=mode;
      document.documentElement.style.colorScheme=mode;
    }
    function read(){
      let value;try{value=localStorage.getItem('cidadao_theme_v5')}catch{}
      theme.value=['dark','light'].includes(value)?value:'system';apply();
    }
    theme.onchange=()=>{apply();try{localStorage.setItem('cidadao_theme_v5',theme.value)}catch{}};
    media.addEventListener('change',apply);window.addEventListener('storage',read);read();
    const onScroll=()=>header.classList.toggle('is-scrolled',window.scrollY>12);window.addEventListener('scroll',onScroll,{passive:true});onScroll();
    const toggle=document.getElementById('v4-menu-toggle'),menu=document.getElementById('v4-mobile-menu');toggle.addEventListener('click',()=>{const expanded=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!expanded));toggle.setAttribute('aria-label',expanded?'Abrir navegação':'Fechar navegação');menu.hidden=expanded});menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.hidden=true;toggle.setAttribute('aria-expanded','false')}));document.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.hidden=true;toggle.setAttribute('aria-expanded','false')}});
    const path=location.pathname;header.querySelectorAll('nav a').forEach(a=>{const href=a.getAttribute('href')||'';const match=(href==='/clima/'&&path.startsWith('/clima'))||(href==='/guias/'&&path.startsWith('/guias'))||(href==='/?#ferramentas'||href==='/#ferramentas')&&path.startsWith('/servicos/');if(match)a.setAttribute('aria-current','page')});
    const footer=document.createElement('footer');footer.className='v4-footer';footer.innerHTML='<div class="v4-width"><div class="v4-footer-top"><div>'+logo+'<p>Informação, serviços e boas ideias<br>para a vida acontecer.</p></div><nav aria-label="Explore"><strong>Explore</strong>'+nav+'</nav><nav aria-label="Transparência"><strong>Prazer, Cidadão Agora.</strong><a href="/conteudo/sobre">Sobre o portal</a><a href="/conteudo/contato">Fale com a gente</a><a href="/conteudo/politica-privacidade">Privacidade</a><a href="/conteudo/termos-de-uso">Termos de uso</a><button type="button" id="v4-cookie-settings">Preferências de privacidade</button></nav></div><div class="v4-footer-bottom"><span>© '+new Date().getFullYear()+' Cidadão Agora</span><span>Portal independente. Não somos um site do governo.</span><a href="#">De volta ao topo ↑</a></div></div>';document.body.append(footer);
    document.getElementById('lgpd-banner')?.remove();document.getElementById('modal-cookies')?.remove();
    const skip=document.querySelector('.v4-skip-link');if(skip)document.body.prepend(skip);
    let consent='';try{consent=localStorage.getItem('cidadao_consent_v4')||''}catch{}
    function optionalServices(){if(/^\/(minha-conta|clima|servicos\/(agenda-cidada|lista-compras|comparador-precos|planejador-financeiro|salario-liquido-2027|consumo-energia|meta-de-economia|custo-de-viagem))/.test(location.pathname)||location.pathname==='/')return;
      if(document.getElementById('v4-analytics-script'))return;
      window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'denied'});window.gtag('js',new Date());window.gtag('config','G-C8ZSTXP9WQ',{allow_google_signals:false,allow_ad_personalization_signals:false});
      const analytics=document.createElement('script');analytics.id='v4-analytics-script';analytics.async=true;analytics.src='https://www.googletagmanager.com/gtag/js?id=G-C8ZSTXP9WQ';document.head.append(analytics);
      const ads=document.createElement('script');ads.async=true;ads.crossOrigin='anonymous';ads.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1173007636108448';ads.addEventListener('load',()=>{document.querySelectorAll('ins.adsbygoogle:not([data-adsbygoogle-status])').forEach(()=>{try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch{}})});document.head.append(ads);
    }
    function showConsent(){
      document.getElementById('v4-cookie')?.remove();const banner=document.createElement('div');banner.id='v4-cookie';banner.className='v4-cookie';banner.setAttribute('role','region');banner.setAttribute('aria-label','Preferências de privacidade');banner.innerHTML='<strong>Privacidade</strong><p>Cookies opcionais só com sua permissão. <a href="/conteudo/politica-privacidade">Saiba mais</a></p><div><button type="button" data-consent="essential">Só essenciais</button><button type="button" data-consent="all">Permitir</button></div>';banner.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{consent=button.dataset.consent;try{localStorage.setItem('cidadao_consent_v4',consent)}catch{}if(consent==='all')optionalServices();else window.gtag?.('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});banner.remove()}));document.body.append(banner);
    }
    window.abrirConfiguracoesCookies=showConsent;document.getElementById('v4-cookie-settings').addEventListener('click',showConsent);if(consent==='all')optionalServices();else if(!consent&&location.pathname!=='/'&&!location.pathname.startsWith('/minha-conta')&&!location.pathname.startsWith('/clima'))showConsent();
    if(!document.querySelector('.v4-home')&&!document.querySelector('.v4-tools')&&!document.querySelector('.v4-newsroom')&&!location.pathname.startsWith('/clima'))document.body.classList.add('v4-internal');
    // Identificação explícita das ilustrações em conteúdo jornalístico.
    if(/^\/(noticias|politica|atualidades)\/[^/]+/.test(location.pathname)){
      document.querySelectorAll('main img').forEach(image=>{if(/imagens\.ebc|agenciabrasil|flickr/.test(image.src)){image.src='/assets/v4/brasil-cotidiano.webp';image.alt='Ilustração do cotidiano brasileiro gerada por inteligência artificial; não retrata o fato noticiado.';const caption=document.createElement('p');caption.className='v4-image-caption';caption.textContent='Ilustração gerada por IA. Não retrata o acontecimento noticiado.';image.insertAdjacentElement('afterend',caption)}});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
})();
