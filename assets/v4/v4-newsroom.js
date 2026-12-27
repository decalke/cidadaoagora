(() => {
  'use strict';
  const root = document.querySelector('[data-newsroom]');
  if (!root) return;
  const mode = root.dataset.newsroom;
  const PAGE_SIZE = 12;
  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  let all = [];
  let selectedCategory = 'all';
  let visibleCount = PAGE_SIZE;

  const grid = document.getElementById('news-grid');
  const status = document.getElementById('news-status');
  const input = document.getElementById('news-search');

  const filtersWrap = document.createElement('div');
  filtersWrap.className = 'v4-filters v4-news-filters';
  filtersWrap.setAttribute('aria-label', 'Filtrar matérias por editoria');
  if (status && status.parentNode) {
    status.parentNode.insertBefore(filtersWrap, status);
  }

  const moreWrap = document.createElement('div');
  moreWrap.className = 'v4-more-wrap';
  if (grid && grid.parentNode) {
    grid.parentNode.insertBefore(moreWrap, grid.nextSibling);
  }

  function scopedItems() {
    return all.filter(x => mode !== 'politica' || (x.url && x.url.startsWith('/politica/')));
  }

  function buildFilters() {
    const cats = [...new Set(scopedItems().map(x => x.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    filtersWrap.replaceChildren();
    if (cats.length <= 1) {
      filtersWrap.hidden = true;
      return;
    }
    filtersWrap.hidden = false;
    const makeBtn = (value, label) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v4-filter';
      btn.dataset.newsCat = value;
      btn.textContent = label;
      btn.setAttribute('aria-pressed', String(selectedCategory === value));
      btn.addEventListener('click', () => {
        selectedCategory = value;
        visibleCount = PAGE_SIZE;
        filtersWrap.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        show();
      });
      return btn;
    };
    filtersWrap.append(makeBtn('all', 'Todas'));
    cats.forEach(c => filtersWrap.append(makeBtn(c, c)));
  }

  function show() {
    const q = norm(input ? input.value.trim() : '');
    const items = scopedItems().filter(x => {
      if (selectedCategory !== 'all' && x.category !== selectedCategory) return false;
      if (!q) return true;
      return norm((x.title || '') + ' ' + (x.summary || '') + ' ' + (x.category || '')).includes(q);
    });

    const pageItems = items.slice(0, visibleCount);
    grid.replaceChildren();
    moreWrap.replaceChildren();

    if (!items.length) {
      status.textContent = 'Nenhuma matéria disponível para este filtro. A atualização pode estar em andamento.';
      return;
    }

    status.textContent = pageItems.length < items.length
      ? `Mostrando ${pageItems.length} de ${items.length} matérias na edição.`
      : `${items.length} matérias na edição.`;

    pageItems.forEach(s => {
      const a = document.createElement('article');
      a.className = 'v4-story';
      const img = document.createElement('img');
      img.src = s.image + (s.image.includes('?') ? '&' : '?') + 'v=5.5';
      img.alt = s.imageAlt || s.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      const body = document.createElement('div');
      body.className = 'v4-story-body';
      const cat = document.createElement('span');
      cat.textContent = s.category;
      const h = document.createElement('h3');
      const link = document.createElement('a');
      link.href = s.url;
      link.textContent = s.title;
      h.append(link);
      const p = document.createElement('p');
      p.textContent = s.summary;
      const note = document.createElement('small');
      const dateStr = s.dateFormatted || (s.date ? new Date(s.date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '');
      note.textContent = dateStr ? `Síntese automatizada com IA · ${dateStr}` : 'Síntese automatizada com IA';
      body.append(cat, h, p, note);
      const imageNote = document.createElement('small');
      imageNote.className = 'v4-story-image-note';
      imageNote.textContent = s.isNeutralImage ? 'Imagem neutra institucional' : 'Ilustração · IA';
      a.append(img, imageNote, body);
      grid.append(a);
    });

    if (pageItems.length < items.length) {
      const remaining = items.length - pageItems.length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v4-btn secondary v4-more-btn';
      btn.textContent = `Carregar mais matérias (${remaining} restantes)`;
      btn.addEventListener('click', () => {
        visibleCount += PAGE_SIZE;
        show();
      });
      moreWrap.append(btn);
    }
  }

  if (input) {
    input.addEventListener('input', () => {
      visibleCount = PAGE_SIZE;
      show();
    });
  }

  fetch('/assets/v4/editorial.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw Error(); return r.json(); })
    .then(data => {
      all = Array.isArray(data.items) ? data.items : [];
      buildFilters();
      show();
    })
    .catch(() => {
      status.textContent = 'Não foi possível carregar a edição. Tente novamente mais tarde.';
    });
})();
