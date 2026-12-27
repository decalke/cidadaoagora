(() => {
  'use strict';

  const THEMES = [
    { match: /reforma-tributaria|cesta-basica|impostos-2027/, accent: 'emerald', label: 'Especial Reforma 2027', sub: 'Simulações educativas e guias claros baseados na EC 132/2023 e LC 214/2025.', img: '/assets/v4/editorial/instituicoes.webp?v=5.2', gif: '/assets/v5/media/reforma-2027.gif', gifTitle: 'Entenda os novos impostos em segundos', gifDesc: 'Compare cenários de alíquota zero, redução de 60% e Cashback do CadÚnico direto no navegador.' },
    { match: /consulta-mei|cnpj|cnae/, accent: 'indigo', label: 'Empresas & MEI', sub: 'Consultas rápidas com dados públicos oficiais direto no navegador.', img: '/assets/v4/editorial/comercio.webp?v=5.2', gif: '/assets/v5/media/consultas-dados.gif', gifTitle: 'Consultas em tempo real em bases abertas', gifDesc: 'Verifique situação cadastral, CNAE e dados públicos sem pagar taxas nem criar conta.' },
    { match: /rescisao|ferias|decimo|salario/, accent: 'emerald', label: 'Direitos Trabalhistas', sub: 'Cálculos CLT simplificados para ajudar no seu planejamento.', img: '/assets/v4/editorial/economia.webp?v=5.2', gif: '/assets/v5/media/calculos-financas.gif', gifTitle: 'Simulações claras para proteger seu bolso', gifDesc: 'Veja estimativas imediatas e compare cenários sem sair da página.' },
    { match: /aluguel|residencia|moradia|energia/, accent: 'amber', label: 'Casa & Moradia', sub: 'Ferramentas práticas para controlar contas e contratos residenciais.', img: '/assets/v4/editorial/moradia.webp?v=5.2', gif: '/assets/v5/media/calculos-financas.gif', gifTitle: 'Controle de gastos da casa sem planilha complexa', gifDesc: 'Faça contas rápidas de consumo, reajuste e documentos residenciais.' },
    { match: /cpf|hipossuficiencia|processual|lai|contrato|promissoria|recibo|declaracao/, accent: 'indigo', label: 'Documentos & Direitos', sub: 'Modelos e validações 100% locais — seus dados não saem do navegador.', img: '/assets/v4/editorial/justica.webp?v=5.2', gif: '/assets/v5/media/documentos-pdf.gif', gifTitle: 'Documentos prontos para imprimir ou salvar em PDF', gifDesc: 'Preencha, revise e baixe na hora — privacidade total, processamento local.' },
    { match: /veicular|placa|fipe/, accent: 'amber', label: 'Veículos & Mobilidade', sub: 'Consultas de placas, estados e referências automotivas.', img: '/assets/v4/brasil-cotidiano.webp?v=5.2', gif: '/assets/v5/media/consultas-dados.gif', gifTitle: 'Checagem prática antes de fechar negócio', gifDesc: 'Consulte informações essenciais de veículos, estados e referências públicas.' },
    { match: /saude|profissionais/, accent: 'sky', label: 'Saúde & Serviços', sub: 'Verificações úteis e orientação direta com fontes oficiais.', img: '/assets/v4/editorial/saude.webp?v=5.2', gif: '/assets/v5/media/consultas-dados.gif', gifTitle: 'Informação segura com acesso direto às fontes', gifDesc: 'Encontre canais oficiais para confirmar registros profissionais e serviços.' },
    { match: /clima|itajai|blumenau|santa-catarina/, accent: 'sky', label: 'Tempo & Alertas Oficiais', sub: 'Monitoramento regional e nacional com fontes INMET e NOAA.', img: '/assets/v4/clima-brasil.webp?v=5.2', gif: '/assets/v5/media/consultas-dados.gif', gifTitle: 'Previsão e avisos oficiais atualizados', gifDesc: 'Acompanhe tendências climáticas e alertas com links diretos para fontes públicas.' },
    { match: /compras|comparador|dividir|planejador|orcamento|agenda|feriados/, accent: 'violet', label: 'Organização do Dia', sub: 'Economize tempo e dinheiro com ferramentas simples e gratuitas.', img: '/assets/v4/editorial/comercio.webp?v=5.2', gif: '/assets/v5/media/calculos-financas.gif', gifTitle: 'Mais organização, menos conta de cabeça', gifDesc: 'Planeje compras, rateios e prazos com visual limpo no celular ou computador.' },
    { match: /whatsapp|formatador|conversor/, accent: 'violet', label: 'Produtividade Rápida', sub: 'Utilitários instantâneos para texto, imagens e atendimento.', img: '/assets/v4/brasil-cotidiano.webp?v=5.2', gif: '/assets/v5/media/documentos-pdf.gif', gifTitle: 'Utilitários instantâneos sem instalar nada', gifDesc: 'Gere links, converta imagens e formate textos em segundos no navegador.' }
  ];

  const DEFAULT_THEME = {
    accent: 'sky',
    label: 'Cidadão Agora · 2027',
    sub: 'Ferramenta gratuita, rápida e sem cadastro no seu navegador.',
    img: '/assets/v4/brasil-cotidiano.webp?v=5.2',
    gif: '/assets/v5/media/reforma-2027.gif',
    gifTitle: 'Feito para facilitar o seu dia',
    gifDesc: 'Tudo gratuito, direto no navegador e com foco em privacidade.'
  };

  function pickTheme(path) {
    return THEMES.find(t => t.match.test(path)) || DEFAULT_THEME;
  }

  function themeForService(s) {
    return pickTheme(s.href || '');
  }

  function injectPageBanner() {
    const path = location.pathname;
    if (path === '/' || path === '/index.html') return;
    if (path.startsWith('/clima')) return; // clima já possui seu próprio hero fotográfico
    // Não aplicar banner/subtítulo genérico de "Ferramenta gratuita..." em matérias, editorias, páginas institucionais, guias ou 404
    if (/^\/(noticias|politica|atualidades|guias|404)/.test(path)) return;
    if (/^\/conteudo\/(sobre|contato|noticias|politica|politica-privacidade|termos-de-uso|atualidades)/.test(path)) return;
    if (document.querySelector('.v5-page-banner')) return;

    const main = document.querySelector('main');
    if (!main) return;
    const h1 = main.querySelector('h1');
    if (!h1) return;

    const theme = pickTheme(path);
    const titleText = (h1.textContent || '').replace(/\s+/g, ' ').trim();

    const banner = document.createElement('section');
    banner.className = 'v5-page-banner';
    banner.dataset.themeAccent = theme.accent;
    banner.setAttribute('aria-label', 'Destaque visual da página');
    banner.innerHTML =
      '<img class="v5-banner-bg" src="' + theme.img + '" alt="" aria-hidden="true" loading="eager" decoding="async">' +
      '<span class="v5-banner-orb" aria-hidden="true"></span>' +
      '<div class="v5-banner-inner">' +
        '<div>' +
          '<span class="v5-banner-pill"><span class="v5-banner-dot" aria-hidden="true"></span>' + theme.label + '</span>' +
          '<p class="v5-banner-title">' + titleText + '</p>' +
          '<p class="v5-banner-sub">' + theme.sub + '</p>' +
        '</div>' +
        '<span class="v5-banner-credit">Foto ilustrativa · IA</span>' +
      '</div>';

    main.insertBefore(banner, main.firstChild);
    h1.style.display = 'none';
  }

  function injectRelatedCards() {
    const path = location.pathname;
    if (!path.startsWith('/servicos/') && !path.startsWith('/guias/')) return;
    if (document.querySelector('.v5-related-section')) return;
    const main = document.querySelector('main');
    if (!main) return;

    fetch('/assets/v4/services.json', { cache: 'default' })
      .then(r => (r.ok ? r.json() : []))
      .then(services => {
        if (!Array.isArray(services) || !services.length) return;
        const cleanPath = path.replace(/\.html$/, '');
        const candidates = services.filter(s => s.href !== cleanPath && s.href !== path);
        // Embaralhamento determinístico por caminho para cada página exibir sugestões únicas
        let seed = 0;
        for (let i = 0; i < cleanPath.length; i++) seed = (seed * 31 + cleanPath.charCodeAt(i)) >>> 0;
        candidates.sort((a, b) => ((seed ^ a.title.length * 131) % 97) - ((seed ^ b.title.length * 131) % 97));
        const picked = candidates.slice(0, 3);
        if (!picked.length) return;

        const section = document.createElement('section');
        section.className = 'v5-related-section';
        section.setAttribute('aria-label', 'Outras ferramentas recomendadas');
        const head = document.createElement('div');
        head.className = 'v5-related-head';
        head.innerHTML = '<h2>Continue resolvendo seu dia</h2><a href="/#ferramentas">Ver todas ↗</a>';

        const grid = document.createElement('div');
        grid.className = 'v5-related-grid';
        picked.forEach(s => {
          const t = themeForService(s);
          const a = document.createElement('a');
          a.className = 'v5-related-card';
          a.href = s.href;
          const img = document.createElement('img');
          img.src = t.img;
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          const body = document.createElement('div');
          body.className = 'v5-related-body';
          const tag = document.createElement('span');
          tag.textContent = t.label;
          const title = document.createElement('strong');
          title.textContent = s.title;
          body.append(tag, title);
          a.append(img, body);
          grid.append(a);
        });

        section.append(head, grid);
        main.append(section);
      })
      .catch(() => {});
  }

  function injectGifBanner() {
    const path = location.pathname;
    if (path === '/' || path === '/index.html') return;
    if (!path.startsWith('/servicos/') && !path.startsWith('/clima')) return;
    if (document.querySelector('.v5-gif-banner')) return;
    const main = document.querySelector('main');
    if (!main) return;
    const theme = pickTheme(path);
    const box = document.createElement('section');
    box.className = 'v5-gif-banner';
    box.setAttribute('aria-label', 'Destaque animado');
    box.innerHTML =
      '<div class="v5-gif-copy">' +
        '<span class="v5-gif-tag"><span class="v5-banner-dot" aria-hidden="true"></span>' + theme.label + '</span>' +
        '<h2>' + theme.gifTitle + '</h2>' +
        '<p>' + theme.gifDesc + '</p>' +
        '<div class="v5-gif-pills"><span>100% Gratuito</span><span>No Navegador</span><span>Sem Cadastro</span></div>' +
      '</div>' +
      '<div class="v5-gif-media">' +
        '<img src="' + theme.gif + '?v=5.4" alt="Animação ilustrativa: ' + theme.gifTitle + '" loading="lazy" decoding="async">' +
      '</div>';
    const related = main.querySelector('.v5-related-section');
    if (related) main.insertBefore(box, related);
    else main.append(box);
  }

  function init() {
    injectPageBanner();
    injectGifBanner();
    injectRelatedCards();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
