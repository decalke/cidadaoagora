(() => {
  'use strict';

  const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const TAX_ITEMS = [
    { name: 'Arroz e feijão', group: 'zero', badge: 'Alíquota 0% · Cesta Básica', desc: 'Itens essenciais da Cesta Básica Nacional de Alimentos ficam isentos de CBS e IBS (LC 214/2025).' },
    { name: 'Carnes, aves e peixes', group: 'zero', badge: 'Alíquota 0% · Cesta Básica', desc: 'Proteínas básicas de consumo popular incluídas na desoneração nacional conforme anexos da lei.' },
    { name: 'Leite, manteiga e margarina', group: 'zero', badge: 'Alíquota 0% · Cesta Básica', desc: 'Laticínios essenciais previstos na Cesta Básica Nacional com alíquota reduzida a zero.' },
    { name: 'Café, açúcar e sal', group: 'zero', badge: 'Alíquota 0% · Cesta Básica', desc: 'Produtos básicos de alimentação diária listados nos anexos fiscais da Reforma Tributária.' },
    { name: 'Farinhas, massas e pão francês', group: 'zero', badge: 'Alíquota 0% · Cesta Básica', desc: 'Farinhas de trigo, milho e mandioca, massas alimentícias e pão francês contam com alíquota zero.' },
    { name: 'Óleos vegetais e ovos', group: 'zero', badge: 'Alíquota 0% · Cesta Básica', desc: 'Itens fundamentais da alimentação das famílias brasileiras incluídos na Cesta Básica Nacional.' },
    { name: 'Frutas, verduras e legumes', group: 'zero', badge: 'Alíquota 0% · Cesta Básica', desc: 'Alimentos hortícolas, frutas e tubérculos frescos têm alíquota zero no novo sistema.' },

    { name: 'Planos de saúde e consultas', group: 'reduced', badge: 'Redução de 60%', desc: 'Serviços de saúde têm redução de 60% na alíquota padrão de CBS e IBS.' },
    { name: 'Escolas, cursos e faculdades', group: 'reduced', badge: 'Redução de 60%', desc: 'Serviços de educação formal contam com abatimento de 60% sobre a alíquota de referência.' },
    { name: 'Medicamentos (regra geral)', group: 'reduced', badge: 'Redução de 60%', desc: 'Remédios fora da lista de alíquota zero recebem redução de 60% na tributação.' },
    { name: 'Dispositivos médicos e acessibilidade', group: 'reduced', badge: 'Redução de 60%', desc: 'Equipamentos médicos e itens para pessoas com deficiência têm alíquota reduzida (parte pode chegar a zero).' },
    { name: 'Higiene básica e limpeza', group: 'reduced', badge: 'Redução de 60%', desc: 'Itens selecionados de higiene pessoal e limpeza destinados ao consumo popular têm redução de 60%.' },
    { name: 'Cultura, cinema, teatro e esporte', group: 'reduced', badge: 'Redução de 60%', desc: 'Produções culturais, artísticas e atividades desportivas previstas na LC 214/2025.' },
    { name: 'Insumos agropecuários', group: 'reduced', badge: 'Redução de 60%', desc: 'Fertilizantes, sementes e defensivos previstos em anexo contam com redução para conter custos no campo.' },

    { name: 'Cigarros e derivados do tabaco', group: 'selective', badge: 'Imposto Seletivo (IS)', desc: 'Alvo do chamado "imposto do pecado" por impacto comprovado à saúde pública.' },
    { name: 'Bebidas alcoólicas', group: 'selective', badge: 'Imposto Seletivo (IS)', desc: 'Cervejas, vinhos, destilados e demais bebidas alcoólicas sofrem incidência adicional do IS.' },
    { name: 'Bebidas açucaradas', group: 'selective', badge: 'Imposto Seletivo (IS)', desc: 'Refrigerantes e bebidas com adição de açúcar listados na regulamentação complementar.' },
    { name: 'Combustíveis fósseis e extração mineral', group: 'selective', badge: 'Imposto Seletivo (IS)', desc: 'Incidência extrafiscal sobre produtos de maior impacto ambiental e emissões.' },
    { name: 'Veículos poluentes', group: 'selective', badge: 'Imposto Seletivo (IS)', desc: 'Critérios graduados conforme eficiência energética, emissões e sustentabilidade.' },
    { name: 'Embarcações e aeronaves', group: 'selective', badge: 'Imposto Seletivo (IS)', desc: 'Bens de alto impacto ambiental sujeitos ao Imposto Seletivo nos termos da lei.' },

    { name: 'Energia elétrica residencial', group: 'standard', badge: 'Padrão + Cashback CadÚnico', desc: 'Famílias inscritas no CadÚnico têm devolução prevista (cashback) de até 100% da CBS na conta de luz.' },
    { name: 'Gás de cozinha (GLP)', group: 'standard', badge: 'Padrão + Cashback CadÚnico', desc: 'Botijão de gás entra na política de devolução automatizada de imposto para baixa renda.' },
    { name: 'Água, esgoto e telecomunicações', group: 'standard', badge: 'Padrão + Cashback CadÚnico', desc: 'Serviços essenciais com previsão de cashback tributário para famílias elegíveis no CadÚnico.' },
    { name: 'Eletrônicos, roupas e móveis', group: 'standard', badge: 'Alíquota padrão CBS', desc: 'Produtos industrializados deixam de pagar PIS/Cofins (e maioria do IPI) e passam para a CBS.' },
    { name: 'Serviços gerais e assinaturas', group: 'standard', badge: 'Alíquota padrão CBS', desc: 'Substituição de PIS/Cofins pela CBS, com crédito amplo não cumulativo para empresas.' }
  ];

  // --- SIMULADOR 2027 ---
  function initSimulator() {
    const root = document.querySelector('[data-tax-tool="simulator"]');
    if (!root) return;

    const getVal = id => {
      const n = Number(document.getElementById(id)?.value);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    const inputs = ['sim-aliquota', 'sim-cesta', 'sim-saude', 'sim-essenciais', 'sim-outros', 'sim-cadunico'];
    const update = () => {
      const ratePct = Math.min(Math.max(getVal('sim-aliquota'), 0), 40);
      const rate = ratePct / 100;
      const reducedRate = rate * 0.4; // redução de 60%

      const cesta = getVal('sim-cesta');
      const saude = getVal('sim-saude');
      const essenciais = getVal('sim-essenciais');
      const outros = getVal('sim-outros');
      const cadUnico = Boolean(document.getElementById('sim-cadunico')?.checked);

      const totalGasto = cesta + saude + essenciais + outros;

      // CBS estimada por categoria
      const taxCesta = 0;
      const taxSaude = saude * reducedRate;
      const taxEssenciais = essenciais * rate;
      const taxOutros = outros * rate;

      const grossTax = taxCesta + taxSaude + taxEssenciais + taxOutros;

      // Sem os benefícios (tudo na alíquota cheia)
      const fullTaxComparison = totalGasto * rate;
      const economiaCesta = cesta * rate;
      const economiaSaude = saude * (rate - reducedRate);

      // Cashback estimado (referência ilustrativa: até 100% CBS em essenciais + 20% em outros para CadÚnico)
      const cashbackEssenciais = cadUnico ? taxEssenciais : 0;
      const cashbackOutros = cadUnico ? (taxSaude + taxOutros) * 0.2 : 0;
      const totalCashback = cashbackEssenciais + cashbackOutros;

      const netTax = Math.max(0, grossTax - totalCashback);
      const effectivePct = totalGasto > 0 ? (netTax / totalGasto) * 100 : 0;

      const setTxt = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };

      setTxt('res-total-gasto', brl(totalGasto));
      setTxt('res-cbs-liquida', brl(netTax));
      setTxt('res-aliquota-efetiva', `${effectivePct.toFixed(1).replace('.', ',')}% sobre o gasto`);
      setTxt('res-economia-beneficios', brl(economiaCesta + economiaSaude));
      setTxt('res-cashback', brl(totalCashback));
      setTxt('res-cashback-note', cadUnico ? 'Estimativa com CadÚnico ativo' : 'Marque CadÚnico para simular');
      setTxt('res-sem-desconto', brl(fullTaxComparison));

      // Barras
      const maxTax = Math.max(taxSaude, taxEssenciais, taxOutros, 1);
      const bar = (id, val, labelId) => {
        const el = document.getElementById(id);
        if (el) el.style.width = `${Math.min(100, (val / maxTax) * 100)}%`;
        setTxt(labelId, brl(val));
      };
      bar('bar-cesta', taxCesta, 'lbl-cesta');
      bar('bar-saude', taxSaude, 'lbl-saude');
      bar('bar-essenciais', taxEssenciais, 'lbl-essenciais');
      bar('bar-outros', taxOutros, 'lbl-outros');
    };

    inputs.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', update);
        el.addEventListener('change', update);
      }
    });

    const resetBtn = document.getElementById('sim-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        document.getElementById('sim-aliquota').value = '10.4';
        document.getElementById('sim-cesta').value = '800';
        document.getElementById('sim-saude').value = '450';
        document.getElementById('sim-essenciais').value = '400';
        document.getElementById('sim-outros').value = '900';
        document.getElementById('sim-cadunico').checked = false;
        update();
      });
    }

    update();
  }

  // --- BUSCADOR DE ITENS 2027 ---
  function initLookup() {
    const root = document.querySelector('[data-tax-tool="lookup"]');
    if (!root) return;

    const searchInput = document.getElementById('tax-search');
    const grid = document.getElementById('tax-item-grid');
    const status = document.getElementById('tax-lookup-status');
    const filterBtns = [...root.querySelectorAll('[data-tax-filter]')];
    let currentGroup = 'all';

    function render() {
      const q = norm(searchInput?.value.trim() || '');
      const found = TAX_ITEMS.filter(item => {
        if (currentGroup !== 'all' && item.group !== currentGroup) return false;
        if (!q) return true;
        return norm(item.name + ' ' + item.badge + ' ' + item.desc).includes(q);
      });

      grid.replaceChildren();
      status.textContent = found.length
        ? (found.length === 1 ? '1 item encontrado.' : `${found.length} itens encontrados.`)
        : 'Nenhum item encontrado. Tente outro termo (ex.: arroz, luz, cigarros, escola).';

      found.forEach(item => {
        const card = document.createElement('article');
        card.className = 'tax-item-card';
        const badge = document.createElement('span');
        badge.className = `tax-badge ${item.group}`;
        badge.textContent = item.badge;
        const h3 = document.createElement('h3');
        h3.textContent = item.name;
        const p = document.createElement('p');
        p.textContent = item.desc;
        card.append(badge, h3, p);
        grid.append(card);
      });
    }

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        currentGroup = btn.dataset.taxFilter;
        filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        render();
      });
    });

    if (searchInput) searchInput.addEventListener('input', render);
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { initSimulator(); initLookup(); });
  } else {
    initSimulator();
    initLookup();
  }
})();
