(() => {
  'use strict';

  const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // 1. Contagem regressiva real para 1º de março de 2027 (início efetivo da CBS — acordo STF)
  function initCountdown() {
    const el = document.getElementById('v5-countdown');
    if (!el) return;
    const target = new Date('2027-03-01T00:00:00-03:00').getTime();
    function tick() {
      const diff = target - Date.now();
      if (diff <= 0) {
        el.textContent = 'Vigência iniciada';
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      el.textContent = `Faltam ${days}d ${hours}h`;
    }
    tick();
    setInterval(tick, 60000);
  }

  // 2. Mini Simulador CBS & Cashback 2027 direto na Home
  function initMiniCbs() {
    const range = document.getElementById('v5-cbs-spend');
    const spendLabel = document.getElementById('v5-cbs-spend-val');
    const cadCheck = document.getElementById('v5-cbs-cad');
    const resultEl = document.getElementById('v5-cbs-out');
    const noteEl = document.getElementById('v5-cbs-note');
    if (!range || !resultEl) return;

    const RATE = 0.104; // CBS referência 10,4%
    function update() {
      const spend = Number(range.value) || 0;
      const cad = Boolean(cadCheck?.checked);
      if (spendLabel) spendLabel.textContent = brl(spend);

      // Perfil simplificado ilustrativo: 35% cesta básica (0%), 15% saúde/educ (-60%), 50% padrão
      const cesta = spend * 0.35;
      const saude = spend * 0.15;
      const padrao = spend * 0.50;
      const gross = (saude * RATE * 0.4) + (padrao * RATE);
      const cashback = cad ? (padrao * 0.35 * RATE) + (gross * 0.20) : 0;
      const net = Math.max(0, gross - cashback);

      resultEl.textContent = brl(net);
      if (noteEl) {
        noteEl.textContent = cad
          ? `Com CadÚnico (cashback ~${brl(cashback)})`
          : `Sem CadÚnico (cesta ${brl(cesta)} isenta)`;
      }
    }
    range.addEventListener('input', update);
    cadCheck?.addEventListener('change', update);
    update();
  }

  // 3. Barra visual no widget "Seu mês fecha no azul?"
  function initMiniBudgetBar() {
    const inc = document.getElementById('v4-mini-income');
    const exp = document.getElementById('v4-mini-expense');
    const fill = document.getElementById('v5-mini-bar-fill');
    if (!inc || !exp || !fill) return;
    function update() {
      const i = Number(inc.value) || 0;
      const e = Number(exp.value) || 0;
      if (i <= 0 && e <= 0) {
        fill.style.width = '0%';
        fill.classList.remove('over');
        return;
      }
      const pct = i > 0 ? Math.min(100, (e / i) * 100) : 100;
      fill.style.width = `${pct}%`;
      fill.classList.toggle('over', e > i);
    }
    inc.addEventListener('input', update);
    exp.addEventListener('input', update);
    update();
  }

  // 4. Atalho de teclado "/" para focar a busca rapidamente
  function initSearchShortcut() {
    document.addEventListener('keydown', e => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
      const search = document.getElementById('v4-search') || document.getElementById('news-search') || document.getElementById('tax-search');
      if (search) {
        e.preventDefault();
        search.focus();
        search.select?.();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initCountdown();
      initMiniCbs();
      initMiniBudgetBar();
      initSearchShortcut();
    });
  } else {
    initCountdown();
    initMiniCbs();
    initMiniBudgetBar();
    initSearchShortcut();
  }
})();
