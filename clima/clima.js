(() => {
  'use strict';

  const QUICK_CITIES = [
    { name: 'São Paulo', state: 'SP', lat: -23.5505, lon: -46.6333 },
    { name: 'Rio de Janeiro', state: 'RJ', lat: -22.9068, lon: -43.1729 },
    { name: 'Brasília', state: 'DF', lat: -15.7939, lon: -47.8828 },
    { name: 'Florianópolis', state: 'SC', lat: -27.5954, lon: -48.5480 },
    { name: 'Itajaí', state: 'SC', lat: -26.9078, lon: -48.6619 },
    { name: 'Blumenau', state: 'SC', lat: -26.9194, lon: -49.0661 },
    { name: 'Curitiba', state: 'PR', lat: -25.4284, lon: -49.2733 },
    { name: 'Porto Alegre', state: 'RS', lat: -30.0346, lon: -51.2177 },
    { name: 'Belo Horizonte', state: 'MG', lat: -19.9167, lon: -43.9345 },
    { name: 'Salvador', state: 'BA', lat: -12.9714, lon: -38.5014 },
    { name: 'Recife', state: 'PE', lat: -8.0476, lon: -34.8770 },
    { name: 'Manaus', state: 'AM', lat: -3.1190, lon: -60.0217 },
  ];

  const WMO = {
    0: ['Céu limpo', '☀️', '🌙', 'is-sunny'],
    1: ['Predominantemente limpo', '🌤️', '🌙', 'is-sunny'],
    2: ['Parcialmente nublado', '⛅', '☁️', 'is-sunny'],
    3: ['Nublado', '☁️', '☁️', 'is-cloudy'],
    45: ['Neblina', '🌫️', '🌫️', 'is-cloudy'],
    48: ['Nevoeiro com geada', '🌫️', '🌫️', 'is-cloudy'],
    51: ['Garoa fraca', '🌦️', '🌧️', 'is-rain'],
    53: ['Garoa moderada', '🌦️', '🌧️', 'is-rain'],
    55: ['Garoa forte', '🌧️', '🌧️', 'is-rain'],
    56: ['Garoa congelante', '🌧️', '🌧️', 'is-rain'],
    57: ['Garoa congelante forte', '🌧️', '🌧️', 'is-rain'],
    61: ['Chuva fraca', '🌦️', '🌧️', 'is-rain'],
    63: ['Chuva moderada', '🌧️', '🌧️', 'is-rain'],
    65: ['Chuva forte', '🌧️', '🌧️', 'is-rain'],
    66: ['Chuva congelante', '🌧️', '🌧️', 'is-rain'],
    67: ['Chuva congelante forte', '🌧️', '🌧️', 'is-rain'],
    71: ['Neve fraca', '🌨️', '🌨️', 'is-cloudy'],
    73: ['Neve moderada', '🌨️', '🌨️', 'is-cloudy'],
    75: ['Neve forte', '❄️', '❄️', 'is-cloudy'],
    80: ['Pancadas de chuva fracas', '🌦️', '🌧️', 'is-rain'],
    81: ['Pancadas de chuva', '🌧️', '🌧️', 'is-rain'],
    82: ['Pancadas fortes de chuva', '⛈️', '⛈️', 'is-storm'],
    95: ['Trovoada', '⛈️', '⛈️', 'is-storm'],
    96: ['Trovoada com granizo', '⛈️', '⛈️', 'is-storm'],
    99: ['Tempestade severa', '⛈️', '⛈️', 'is-storm'],
  };

  const STORAGE_KEY = 'cidadao_clima_city_v6';
  let currentCity = loadSavedCity() || QUICK_CITIES[0];
  let currentLayer = 'rain';
  let searchTimer = null;

  const $ = id => document.getElementById(id);

  function loadSavedCity() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (obj && typeof obj.name === 'string' && Number.isFinite(obj.lat) && Number.isFinite(obj.lon)) {
        return obj;
      }
    } catch {}
    return null;
  }

  function saveCity(city) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(city));
    } catch {}
  }

  function describe(code, isDay) {
    const info = WMO[code] || ['Tempo variável', '⛅', '☁️', 'is-cloudy'];
    return {
      label: info[0],
      icon: isDay === 0 ? info[2] : info[1],
      theme: isDay === 0 ? 'is-night' : info[3],
    };
  }

  function fmtHour(iso) {
    if (!iso) return '--:--';
    const parts = iso.split('T');
    return parts[1] ? parts[1].slice(0, 5) : '--:--';
  }

  function uvLabel(uv) {
    if (!Number.isFinite(uv)) return '--';
    const v = Math.round(uv);
    if (v <= 2) return `${v} (Baixo)`;
    if (v <= 5) return `${v} (Moderado)`;
    if (v <= 7) return `${v} (Alto)`;
    if (v <= 10) return `${v} (Muito alto)`;
    return `${v} (Extremo)`;
  }

  function dayLabel(dateStr, idx) {
    if (idx === 0) return 'Hoje';
    if (idx === 1) return 'Amanhã';
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  }

  function updateWindy() {
    const frame = $('wx-windy');
    if (!frame) return;
    const { lat, lon } = currentCity;
    frame.src =
      `https://embed.windy.com/embed2.html?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}` +
      `&detailLat=${lat.toFixed(2)}&detailLon=${lon.toFixed(2)}` +
      `&width=650&height=360&zoom=7&level=surface&overlay=${currentLayer}` +
      `&product=ecmwf&menu=&message=&marker=true&calendar=now&pressure=&type=map` +
      `&location=coordinates&detail=&metricWind=km%2Fh&metricTemp=%C2%B0C&radarRange=-1`;
  }

  function renderQuickCities() {
    const wrap = $('wx-quick-cities');
    if (!wrap) return;
    wrap.replaceChildren();
    QUICK_CITIES.forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wx-pill' + (c.name === currentCity.name && c.state === currentCity.state ? ' is-active' : '');
      btn.textContent = c.name;
      btn.addEventListener('click', () => selectCity(c));
      wrap.append(btn);
    });
  }

  function showError(msg) {
    const el = $('wx-error');
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = '';
    } else {
      el.hidden = false;
      el.textContent = msg;
    }
  }

  async function fetchWeather(city) {
    showError('');
    $('wx-city').textContent = city.state ? `${city.name}, ${city.state}` : city.name;
    $('wx-updated').textContent = 'Atualizando previsão…';

    const params = new URLSearchParams({
      latitude: String(city.lat),
      longitude: String(city.lon),
      timezone: 'America/Sao_Paulo',
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,pressure_msl,wind_speed_10m',
      hourly: 'temperature_2m,precipitation_probability,weather_code,is_day,uv_index',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max',
      forecast_days: '7',
    });

    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Falha ao consultar serviço de meteorologia.');
      const data = await res.json();
      renderWeather(data);
    } catch (err) {
      showError('Não foi possível atualizar a previsão agora. Tente novamente em instantes ou consulte o INMET.');
      $('wx-updated').textContent = 'Indisponível temporariamente';
    }
  }

  function renderWeather(data) {
    const cur = data.current || {};
    const daily = data.daily || {};
    const hourly = data.hourly || {};
    const cond = describe(cur.weather_code, cur.is_day);

    const hero = $('wx-hero');
    hero.className = 'wx-hero ' + cond.theme;

    $('wx-icon').textContent = cond.icon;
    $('wx-temp').textContent = Number.isFinite(cur.temperature_2m) ? `${Math.round(cur.temperature_2m)}°` : '--°';
    $('wx-condition').textContent = cond.label;

    const hi = Array.isArray(daily.temperature_2m_max) ? Math.round(daily.temperature_2m_max[0]) : '--';
    const lo = Array.isArray(daily.temperature_2m_min) ? Math.round(daily.temperature_2m_min[0]) : '--';
    const feels = Number.isFinite(cur.apparent_temperature) ? `${Math.round(cur.apparent_temperature)}°` : '--°';
    $('wx-hilo').textContent = `Sensação ${feels} · Máx ${hi}° / Mín ${lo}°`;

    $('wx-humidity').textContent = Number.isFinite(cur.relative_humidity_2m) ? `${Math.round(cur.relative_humidity_2m)}%` : '--%';
    $('wx-wind').textContent = Number.isFinite(cur.wind_speed_10m) ? `${Math.round(cur.wind_speed_10m)} km/h` : '-- km/h';
    $('wx-precip').textContent = Number.isFinite(cur.precipitation) ? `${cur.precipitation.toFixed(1).replace('.', ',')} mm` : '-- mm';

    const uvMax = Array.isArray(daily.uv_index_max) ? daily.uv_index_max[0] : NaN;
    $('wx-uv').textContent = uvLabel(uvMax);
    $('wx-pressure').textContent = Number.isFinite(cur.pressure_msl) ? `${Math.round(cur.pressure_msl)} hPa` : '-- hPa';

    const sr = Array.isArray(daily.sunrise) ? fmtHour(daily.sunrise[0]) : '--:--';
    const ss = Array.isArray(daily.sunset) ? fmtHour(daily.sunset[0]) : '--:--';
    $('wx-sun').textContent = `${sr} / ${ss}`;

    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    $('wx-updated').textContent = `Atualizado às ${nowStr} (horário de Brasília) · Modelo Open-Meteo`;

    // Hourly (next 24 hours starting from current hour)
    const hWrap = $('wx-hourly');
    hWrap.replaceChildren();
    const times = hourly.time || [];
    const curHourPrefix = (cur.time || '').slice(0, 13);
    let startIdx = times.findIndex(t => t.slice(0, 13) >= curHourPrefix);
    if (startIdx < 0) startIdx = 0;

    for (let i = startIdx; i < Math.min(startIdx + 24, times.length); i++) {
      const card = document.createElement('div');
      card.className = 'wx-hour-card' + (i === startIdx ? ' is-now' : '');
      const hCond = describe(hourly.weather_code?.[i], hourly.is_day?.[i]);
      const rainProb = hourly.precipitation_probability?.[i];
      card.innerHTML =
        `<span class="wx-hour-time">${i === startIdx ? 'Agora' : fmtHour(times[i])}</span>` +
        `<span class="wx-hour-icon" aria-hidden="true">${hCond.icon}</span>` +
        `<span class="wx-hour-temp">${Math.round(hourly.temperature_2m?.[i] ?? 0)}°</span>` +
        `<span class="wx-hour-rain">${rainProb > 0 ? '💧 ' + rainProb + '%' : ''}</span>`;
      hWrap.append(card);
    }

    // 7-day forecast with relative min/max bar
    const dWrap = $('wx-daily');
    dWrap.replaceChildren();
    const days = daily.time || [];
    const mins = daily.temperature_2m_min || [];
    const maxs = daily.temperature_2m_max || [];
    const gMin = Math.min(...mins);
    const gMax = Math.max(...maxs);
    const span = Math.max(1, gMax - gMin);

    days.forEach((day, idx) => {
      const row = document.createElement('div');
      row.className = 'wx-day-row';
      const dCond = describe(daily.weather_code?.[idx], 1);
      const loV = Math.round(mins[idx] ?? 0);
      const hiV = Math.round(maxs[idx] ?? 0);
      const leftPct = ((mins[idx] - gMin) / span) * 100;
      const widthPct = Math.max(10, ((maxs[idx] - mins[idx]) / span) * 100);
      const rainP = daily.precipitation_probability_max?.[idx] ?? 0;

      row.innerHTML =
        `<span class="wx-day-name">${dayLabel(day, idx)}</span>` +
        `<span class="wx-day-icon" title="${dCond.label}">${dCond.icon}</span>` +
        `<span class="wx-day-rain">${rainP > 0 ? '💧 ' + rainP + '%' : ''}</span>` +
        `<span class="wx-day-min">${loV}°</span>` +
        `<div class="wx-bar-track"><div class="wx-bar-fill" style="left:${leftPct.toFixed(1)}%;width:${Math.min(100 - leftPct, widthPct).toFixed(1)}%;"></div></div>` +
        `<span class="wx-day-max">${hiV}°</span>`;
      dWrap.append(row);
    });
  }

  function selectCity(city) {
    currentCity = city;
    saveCity(city);
    $('wx-suggestions').hidden = true;
    $('wx-search').setAttribute('aria-expanded', 'false');
    $('wx-search').value = '';
    renderQuickCities();
    fetchWeather(city);
    updateWindy();
  }

  async function searchCities(query) {
    const box = $('wx-suggestions');
    const q = query.trim();
    if (q.length < 2) {
      box.hidden = true;
      $('wx-search').setAttribute('aria-expanded', 'false');
      return;
    }

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=pt&format=json&countryCode=BR`;
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      const data = await res.json();
      const results = Array.isArray(data.results) ? data.results : [];
      box.replaceChildren();
      if (!results.length) {
        const empty = document.createElement('div');
        empty.className = 'wx-suggestion-item';
        empty.textContent = 'Nenhuma cidade encontrada no Brasil.';
        box.append(empty);
      } else {
        results.forEach(r => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'wx-suggestion-item';
          const uf = r.admin1 || '';
          const cityObj = { name: r.name, state: uf, lat: r.latitude, lon: r.longitude };
          btn.innerHTML = `<span><strong>${r.name}</strong></span><small>${uf ? uf + ' · ' : ''}Brasil</small>`;
          btn.addEventListener('click', () => selectCity(cityObj));
          box.append(btn);
        });
      }
      box.hidden = false;
      $('wx-search').setAttribute('aria-expanded', 'true');
    } catch {
      box.hidden = true;
    }
  }

  async function loadOfficialData() {
    // INMET avisos.json
    try {
      const res = await fetch('/clima/data/avisos.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const alerts = Array.isArray(data.alerts) ? data.alerts : [];
      const now = Date.now();
      const age=now-Date.parse(data.collectedAt);
      if(!(age>=0 && age<=10800000))throw Error();
      const active=alerts.filter(a=>Date.parse(a.start)<=now && now<Date.parse(a.end));
      $('wx-inmet-count').textContent = active.length
        ? `${active.length} aviso${active.length === 1 ? '' : 's'} vigente${active.length === 1 ? '' : 's'}`
        : 'Nenhum aviso vigente localizado na cópia local';
      if(!data.complete || data.unmapped) $('wx-inmet-count').textContent='Cobertura parcial · '+active.length+' aviso(s) identificado(s)';
      $('wx-inmet-summary').textContent = active.length
        ? 'Consulte as regiões atingidas e orientações diretamente no mapa oficial do INMET.'
        : 'Ausência de aviso no feed local não garante ausência de risco. Confira sempre o site oficial.';
    } catch {
      $('wx-inmet-count').textContent = 'Consulte o INMET oficial';
      $('wx-inmet-summary').textContent = 'Não foi possível ler a cópia local de avisos agora.';
    }

    // NOAA ENSO
    try {
      const res = await fetch('/clima/data/enso.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      $('wx-enso-status').textContent = data.status || 'Consulte o boletim NOAA';
      $('wx-enso-date').textContent = data.issued ? `Boletim oficial emitido em: ${data.issued}` : 'Análise periódica do Oceano Pacífico Equatorial.';
    } catch {
      $('wx-enso-status').textContent = 'Consulte o boletim NOAA';
    }
  }

  function init() {
    renderQuickCities();
    fetchWeather(currentCity);
    updateWindy();
    loadOfficialData();

    const input = $('wx-search');
    input.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => searchCities(input.value), 260);
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        $('wx-suggestions').hidden = true;
        input.setAttribute('aria-expanded', 'false');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const first = $('wx-suggestions').querySelector('button.wx-suggestion-item');
        if (first) first.click();
        else searchCities(input.value);
      }
    });

    $('wx-search-btn').addEventListener('click', () => {
      const first = $('wx-suggestions').querySelector('button.wx-suggestion-item');
      if (!$('wx-suggestions').hidden && first) first.click();
      else searchCities(input.value);
    });

    $('wx-refresh').addEventListener('click', () => fetchWeather(currentCity));

    document.addEventListener('click', e => {
      if (!e.target.closest('.wx-search-wrap')) {
        $('wx-suggestions').hidden = true;
        input.setAttribute('aria-expanded', 'false');
      }
    });

    document.querySelectorAll('.wx-map-layers button').forEach(btn => {
      btn.addEventListener('click', () => {
        currentLayer = btn.dataset.layer;
        document.querySelectorAll('.wx-map-layers button').forEach(b => b.classList.toggle('is-active', b === btn));
        updateWindy();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
