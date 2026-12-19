(() => {
  'use strict';


  const translations = { en: {
    'Explorar':'Explore','Registros':'Records','Asistente':'Assistant','Solo base local':'Local data only','Qué puedes hacer':'What you can do',
    'CINCO ESTACIONES · DATOS MENSUALES':'FIVE STATIONS · MONTHLY DATA','El clima,':'Climate,','con perspectiva.':'in perspective.','Explora datos':'Explore data','Estaciones':'Stations','Todas las estaciones':'All stations','Puedes elegir varias para compararlas':'Select multiple stations to compare them','Desde':'From','Hasta':'To','Aplicar filtros':'Apply filters','Restablecer':'Reset',
    'ponderada por días válidos':'weighted by valid days','Máxima absoluta':'Absolute maximum','Mínima absoluta':'Absolute minimum','Meses en vista':'Months in view','registros mensuales':'monthly records','VISUALIZACIÓN':'VISUALIZATION','Explora los históricos':'Explore the climate records','SERIE MENSUAL':'MONTHLY SERIES','Temperatura media':'Mean temperature','Por mes':'By month','Por año':'By year','Precipitación':'Precipitation','Acumulado por año':'Annual total','CICLO ANUAL':'ANNUAL CYCLE','Temperatura por mes':'Temperature by month',
    'Suma de los totales mensuales disponibles; no se rellenan meses sin dato.':'Sum of available monthly totals; missing months are not filled.','Media de Tª media diaria por mes calendario en el periodo elegido.':'Mean daily average temperature by calendar month in the selected period.','RÉCORDS DEL PERIODO':'PERIOD RECORDS','Extremos absolutos':'Absolute extremes','Cada extremo se identifica con su mes de registro; la fuente mensual no incluye el día.':'Each extreme is identified by its recorded month; the monthly source does not include the day.',
    'MES EN LA HISTORIA':'MONTH THROUGH HISTORY','ESTACIÓN DEL AÑO':'SEASON OF THE YEAR','Registros mes a mes':'Month-by-month records','CONSULTA DETALLADA':'DETAILED DATA','Buscar estación o mes…':'Search station or month…','Estación':'Station','Mes':'Month','Tª máx. media':'Mean maximum temp.','Tª mín. media':'Mean minimum temp.','Tª media':'Mean temperature','Máx. absoluta':'Absolute max.','Mín. absoluta':'Absolute min.','Cobertura TM/Tm/Tmed/P':'Coverage TM/Tm/Tmean/P',
    'PREGUNTA A LOS DATOS':'ASK THE DATA','Asistente local':'Local assistant','CONSULTA SIN CONEXIÓN':'OFFLINE QUERY','Pregunta con tus palabras.':'Ask in your own words.','Tus preguntas se procesan en esta página':'Your questions are processed on this page','Enviar':'Send','Volver arriba ↑':'Back to top ↑',
    'Selecciona una estación para enfocar su serie':'Select a station to focus on its series','Buscar en los registros':'Search records','Página anterior':'Previous page','Página siguiente':'Next page',
    'Comparar estaciones:':'Compare stations:','selecciona una o varias en el filtro.':'select one or more in the filter.','Acotar fechas:':'Set a date range:','elige los años de inicio y fin y aplica los filtros.':'choose the start and end years, then apply the filters.','Consultar puntos:':'Inspect chart points:','con periodos de hasta 5 años, pasa el ratón o toca los puntos de las gráficas para ver el mes y su valor.':'for periods of up to 5 years, hover over or tap chart points to see the month and its value.','Explorar métricas:':'Explore metrics:','cambia entre temperaturas, precipitación y vistas mensuales o anuales.':'switch between temperatures, precipitation and monthly or annual views.','Ver ciclos:':'Explore cycles:','elige un mes o una estación del año para comparar su evolución histórica.':'choose a month or season to compare its historical evolution.','Buscar registros:':'Find records:','filtra la tabla por estación o mes y navega por sus páginas.':'filter the table by station or month and browse its pages.','Preguntar al asistente:':'Ask the assistant:','escribe preguntas sobre los datos históricos disponibles.':'ask questions about the available historical data.',
    'No se ha podido cargar el archivo histórico local.':'The local historical dataset could not be loaded.'
  }};
  let currentLanguage = 'es';
  function applyLanguage(language) {
    currentLanguage = language;
    document.documentElement.lang = language;
    document.querySelectorAll('.language-button').forEach(button => {
      const active = button.dataset.language === language;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.__spanish) node.__spanish = node.nodeValue;
      const source = node.__spanish.trim();
      const translated = translations.en[source];
      node.nodeValue = language === 'en' && translated ? node.__spanish.replace(source, translated) : node.__spanish;
    }
    document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el => {
      ['placeholder','aria-label','title'].forEach(attr => {
        if (!el.dataset['original'+attr]) el.dataset['original'+attr] = el.getAttribute(attr) || '';
        const original = el.dataset['original'+attr];
        el.setAttribute(attr, language === 'en' ? (translations.en[original] || original) : original);
      });
    });
  }
  document.querySelectorAll('.language-button').forEach(button => button.addEventListener('click', () => applyLanguage(button.dataset.language)));
  const languageObserver = new MutationObserver(records => {
    if (currentLanguage !== 'en') return;
    records.forEach(record => record.addedNodes.forEach(node => {
      const nodes = [];
      if (node.nodeType === Node.TEXT_NODE) nodes.push(node);
      else if (node.nodeType === Node.ELEMENT_NODE) {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) nodes.push(walker.currentNode);
      }
      nodes.forEach(textNode => {
        const original = textNode.nodeValue.trim();
        if (translations.en[original]) textNode.nodeValue = textNode.nodeValue.replace(original, translations.en[original]);
      });
    }));
  });
  languageObserver.observe(document.body, { childList: true, subtree: true });

  const stations = Array.isArray(window.HISTORICO_DATA) ? window.HISTORICO_DATA : [];
  const MIN_YEAR = Math.min(...stations.flatMap(s => s.rows.map(r => +r.month.slice(0, 4))));
  const MAX_YEAR = Math.max(...stations.flatMap(s => s.rows.map(r => +r.month.slice(0, 4))));
  const MONTHS = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const MONTH_NAMES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const SEASONS = {
    winter: { name: 'Invierno', months: year => [`${year - 1}-12`, `${year}-01`, `${year}-02`], description: 'diciembre del año anterior, enero y febrero' },
    spring: { name: 'Primavera', months: year => [`${year}-03`, `${year}-04`, `${year}-05`], description: 'marzo, abril y mayo' },
    summer: { name: 'Verano', months: year => [`${year}-06`, `${year}-07`, `${year}-08`], description: 'junio, julio y agosto' },
    autumn: { name: 'Otoño', months: year => [`${year}-09`, `${year}-10`, `${year}-11`], description: 'septiembre, octubre y noviembre' }
  };
  const METRICS = {
    tmean: { label: 'Temperatura media', field: 'tmean', unit: '°C' },
    tmaxMean: { label: 'Temperatura máxima media', field: 'tmaxMean', unit: '°C' },
    tminMean: { label: 'Temperatura mínima media', field: 'tminMean', unit: '°C' },
    tmaxAbs: { label: 'Temperatura máxima absoluta', field: 'tmaxAbs', unit: '°C' },
    tminAbs: { label: 'Temperatura mínima absoluta', field: 'tminAbs', unit: '°C' },
    precip: { label: 'Precipitación mensual', field: 'precip', unit: 'mm' }
  };
  const state = { station: stations.map(s => s.id), from: MIN_YEAR, to: MAX_YEAR, metric: 'tmean', aggregation: 'month', page: 0, query: '' };
  const pageSize = 20;
  const $ = id => document.getElementById(id);
  const stationPickerToggle = $('station-picker-toggle');
  const stationOptions = $('station-options');
  const stationPickerSummary = $('station-picker-summary');
  const yearFrom = $('year-from');
  const yearTo = $('year-to');
  const metricFilter = $('metric-filter');
  const aggregationFilter = $('aggregation-filter');
  const monthEvolutionFilter = $('month-evolution-filter');
  const seasonEvolutionFilter = $('season-evolution-filter');
  const rowsByStationAndMonth = new Map(stations.map(station => [station.id, new Map(station.rows.map(row => [row.month, row]))]));

  if (!stations.length) {
    document.body.innerHTML = '<main style="padding:3rem;color:#fff;font-family:system-ui">No se ha podido cargar el archivo histórico local.</main>';
    return;
  }

  stations.forEach(station => {
    const label = document.createElement('label');
    label.className = 'station-option';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = station.id;
    checkbox.checked = true;
    const dot = document.createElement('span');
    dot.className = 'station-option-dot';
    dot.style.backgroundColor = station.color;
    const name = document.createElement('span');
    name.textContent = station.name;
    label.append(checkbox, dot, name);
    stationOptions.append(label);
  });
  stationPickerToggle.addEventListener('click', () => {
    const open = stationPickerToggle.getAttribute('aria-expanded') === 'true';
    stationPickerToggle.setAttribute('aria-expanded', String(!open));
    stationOptions.hidden = open;
  });
  stationOptions.addEventListener('change', event => {
    if (event.target.matches('input[type="checkbox"]')) updateStationPickerSummary(selectedStationIdsFromControl());
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.station-multifilter')) {
      stationOptions.hidden = true;
      stationPickerToggle.setAttribute('aria-expanded', 'false');
    }
  });

  const infoToggle = $('info-toggle');
  const infoPanel = $('info-panel');
  infoToggle.addEventListener('click', () => {
    const open = infoToggle.getAttribute('aria-expanded') === 'true';
    infoToggle.setAttribute('aria-expanded', String(!open));
    infoPanel.hidden = open;
  });
  $('info-close').addEventListener('click', () => {
    infoPanel.hidden = true;
    infoToggle.setAttribute('aria-expanded', 'false');
    infoToggle.focus();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.topbar-actions')) {
      infoPanel.hidden = true;
      infoToggle.setAttribute('aria-expanded', 'false');
    }
  });

  yearFrom.min = String(MIN_YEAR); yearFrom.max = String(MAX_YEAR); yearFrom.value = String(MIN_YEAR);
  yearTo.min = String(MIN_YEAR); yearTo.max = String(MAX_YEAR); yearTo.value = String(MAX_YEAR);

  const fmt = (n, digits = 1) => n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('es-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const yearOf = row => Number(row.month.slice(0, 4));
  const monthOf = row => Number(row.month.slice(5, 7));
  const stationList = (selection = state.station) => {
    const ids = Array.isArray(selection) ? selection : selection === 'all' ? stations.map(s => s.id) : [selection];
    return stations.filter(s => ids.includes(s.id));
  };
  const selectedStationIdsFromControl = () => Array.from(stationOptions.querySelectorAll('input:checked')).map(input => input.value);
  function updateStationPickerSummary(ids) {
    const selected = stationList(ids);
    stationPickerSummary.textContent = selected.length === stations.length ? 'Todas las estaciones' : selected.length === 1 ? selected[0].name : `${selected.length} estaciones seleccionadas`;
  }
  const rowsFor = (selection = state.station, from = state.from, to = state.to) => stationList(selection).flatMap(station => station.rows.filter(row => yearOf(row) >= from && yearOf(row) <= to).map(row => ({ ...row, stationId: station.id, station: station.name, color: station.color }))).sort((a, b) => a.month.localeCompare(b.month) || a.station.localeCompare(b.station));
  const valuesFor = (rows, field) => rows.filter(row => row[field] != null && Number.isFinite(row[field]));
  const weightedAverage = (rows, field, coverageIndex) => {
    let total = 0, days = 0;
    rows.forEach(row => { const count = row.coverage?.[coverageIndex] || 0; if (row[field] != null && count > 0) { total += row[field] * count; days += count; } });
    return days ? total / days : null;
  };
  const fmtMonth = key => {
    const [y, m] = key.split('-');
    return `${MONTHS[Number(m) - 1]} ${y}`;
  };
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  const stationById = id => stations.find(s => s.id === id);
  const noData = '<div class="empty-state">Sin datos para esta selección</div>';

  function selectedRows() { return rowsFor(); }
  function selectedStations() { return stationList(); }

  function updateSummary() {
    const rows = selectedRows();
    const mean = weightedAverage(rows, 'tmean', 2);
    const highs = valuesFor(rows, 'tmaxAbs');
    const lows = valuesFor(rows, 'tminAbs');
    const high = highs.reduce((best, row) => !best || row.tmaxAbs > best.tmaxAbs ? row : best, null);
    const low = lows.reduce((best, row) => !best || row.tminAbs < best.tminAbs ? row : best, null);
    $('stat-mean').textContent = mean == null ? '—' : `${fmt(mean)} °C`;
    $('stat-max').textContent = high ? `${fmt(high.tmaxAbs)} °C` : '—';
    $('stat-max-meta').textContent = high ? `${high.station} · ${fmtMonth(high.month)}` : 'sin datos';
    $('stat-min').textContent = low ? `${fmt(low.tminAbs)} °C` : '—';
    $('stat-min-meta').textContent = low ? `${low.station} · ${fmtMonth(low.month)}` : 'sin datos';
    $('stat-count').textContent = rows.length.toLocaleString('es-ES');
    $('stat-count-meta').textContent = `${selectedStations().length} ${selectedStations().length === 1 ? 'estación' : 'estaciones'} · meses en el filtro`;
    const names = selectedStations().map(station => station.name);
    const stationSummary = names.length === stations.length ? 'Todas las estaciones' : names.length ? names.join(', ') : 'Ninguna estación';
    $('filter-summary').textContent = `${stationSummary} · ${state.from}–${state.to}`;
    updateStationPickerSummary(state.station);
  }

  function svgShell(width, height, title, description) {
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><desc>${esc(description)}</desc>`;
  }
  function niceStep(span, count = 5) {
    if (!span || !Number.isFinite(span)) return 1;
    const rough = span / count;
    const power = Math.pow(10, Math.floor(Math.log10(rough)));
    const scaled = rough / power;
    return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 2.5 ? 2.5 : scaled <= 5 ? 5 : 10) * power;
  }
  function axisMarkup({ width, height, margin, minY, maxY, xTicks, yLabelFormatter, xLabelFormatter, xMap, yMap }) {
    let out = '';
    const step = niceStep(maxY - minY, 5);
    const first = Math.ceil(minY / step) * step;
    for (let value = first; value <= maxY + step * .01; value += step) {
      const y = yMap(value);
      out += `<line class="chart-gridline" x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}"/><text class="chart-tick" x="${margin.left - 9}" y="${y + 3}" text-anchor="end">${esc(yLabelFormatter(value))}</text>`;
    }
    out += `<line class="chart-axis" x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${height - margin.bottom}"/><line class="chart-axis" x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}"/>`;
    xTicks.forEach(value => {
      const x = xMap(value);
      out += `<line class="chart-gridline" x1="${x}" y1="${margin.top}" x2="${x}" y2="${height - margin.bottom}"/><text class="chart-x-tick" x="${x}" y="${height - margin.bottom + 18}" text-anchor="middle">${esc(xLabelFormatter(value))}</text>`;
    });
    return out;
  }
  function yearTicks(from, to) {
    const span = Math.max(1, to - from);
    let step = niceStep(span, 7);
    if (step < 1) step = 1;
    const ticks = [];
    const first = Math.ceil(from / step) * step;
    for (let y = first; y <= to; y += step) ticks.push(y);
    if (!ticks.length || ticks[0] !== from) ticks.unshift(from);
    if (ticks[ticks.length - 1] !== to && to - ticks[ticks.length - 1] > step * .55) ticks.push(to);
    return [...new Set(ticks)];
  }

  function drawTimeChart(target, rows, field, unit, title, annual = false) {
    const width = 960, height = 335, margin = { top: 16, right: 18, bottom: 40, left: 58 };
    const plotW = width - margin.left - margin.right, plotH = height - margin.top - margin.bottom;
    const groups = selectedStations();
    const series = groups.map(station => {
      const base = rows.filter(row => row.stationId === station.id);
      let data;
      if (annual) {
        const byYear = new Map();
        base.forEach(row => {
          const y = yearOf(row);
          if (!byYear.has(y)) byYear.set(y, { total: 0, count: 0, months: 0, extreme: null });
          const item = byYear.get(y);
          if (field === 'precip') {
            if (row.precip == null) return;
            item.total += row.precip; item.months++;
          } else if (field === 'tmaxAbs' || field === 'tminAbs') {
            if (row[field] == null) return;
            item.extreme = item.extreme == null ? row[field] : field === 'tmaxAbs' ? Math.max(item.extreme, row[field]) : Math.min(item.extreme, row[field]);
            item.months++;
          } else {
            const coverageIndex = field === 'tmaxMean' ? 0 : field === 'tminMean' ? 1 : 2;
            const days = row.coverage?.[coverageIndex] || 0;
            if (row[field] == null || !days) return;
            item.total += row[field] * days; item.count += days; item.months++;
          }
        });
        data = Array.from(byYear, ([x, item]) => {
          const value = field === 'tmaxAbs' || field === 'tminAbs' ? item.extreme : field === 'precip' ? (item.months ? item.total : null) : (item.count ? item.total / item.count : null);
          return { x, value, label: `${station.name} · ${x} · ${item.months} meses con dato${value == null ? '' : ` · ${fmt(value)} ${unit}`}` };
        });
      } else {
        data = base.map(row => ({ x: yearOf(row) + (monthOf(row) - 1) / 12, month: row.month, value: row[field], label: `${station.name} · ${fmtMonth(row.month)} · ${row[field] == null ? 'sin dato' : `${fmt(row[field])} ${unit}`}` }));
      }
      return { station, data };
    });
    const allValues = series.flatMap(s => s.data.filter(d => d.value != null).map(d => d.value));
    if (!allValues.length) { target.innerHTML = noData; return; }
    let minY = Math.min(...allValues), maxY = Math.max(...allValues);
    const pad = Math.max((maxY - minY) * .1, unit === 'mm' ? 8 : 1.2);
    minY -= pad; maxY += pad;
    const xMin = state.from, xMax = state.to + .92;
    const xMap = x => margin.left + ((x - xMin) / (xMax - xMin || 1)) * plotW;
    const yMap = y => margin.top + (1 - (y - minY) / (maxY - minY || 1)) * plotH;
    const ticks = yearTicks(state.from, state.to);
    let svg = svgShell(width, height, title, `${groups.length} series, de ${state.from} a ${state.to}; valores en ${unit}.`);
    svg += axisMarkup({ width, height, margin, minY, maxY, xTicks: ticks, yLabelFormatter: v => unit === 'mm' ? fmt(v, 0) : fmt(v), xLabelFormatter: v => String(v), xMap, yMap });
    series.forEach(({ station, data }) => {
      let segment = [], previous = null;
      const flush = () => {
        if (segment.length > 1) svg += `<path class="series-line" d="${segment.map((d, i) => `${i ? 'L' : 'M'}${xMap(d.x).toFixed(2)},${yMap(d.value).toFixed(2)}`).join(' ')}" stroke="${station.color}"/>`;
        segment.forEach(d => { svg += `<circle class="series-point" cx="${xMap(d.x).toFixed(2)}" cy="${yMap(d.value).toFixed(2)}" r="5.1" fill="${station.color}"><title>${esc(d.label)}</title></circle>`; });
        segment = [];
      };
      data.forEach(d => {
        if (d.value == null) { flush(); previous = d; return; }
        if (previous && previous.value != null) {
          const delta = annual ? d.x - previous.x : (d.x - previous.x) * 12;
          if (delta > 1.6) flush();
        }
        segment.push(d); previous = d;
      });
      flush();
    });
    svg += '</svg>';
    target.innerHTML = svg;
  }

  function renderTrend(rows) {
    const metric = METRICS[state.metric];
    const annual = state.aggregation === 'year';
    $('trend-grain-label').textContent = `SERIE ${annual ? 'ANUAL' : 'MENSUAL'}`;
    $('trend-title').textContent = metric.label;
    $('trend-caption').textContent = `${metric.label} ${annual ? 'anual' : 'mensual'} · ${metric.unit}`;
    $('trend-chart').setAttribute('aria-label', `${metric.label} ${annual ? 'anual' : 'mensual'} por estación, ${state.from} a ${state.to}`);
    $('trend-legend').innerHTML = selectedStations().map(s => `<span class="legend-key"><i class="legend-dot" style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
    drawTimeChart($('trend-chart'), rows, metric.field, metric.unit, `${metric.label} ${annual ? 'anual' : 'mensual'} por estación`, annual);
  }

  function renderRain(rows) {
    $('rain-legend').innerHTML = selectedStations().map(s => `<span class="legend-key"><i class="legend-dot" style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
    drawTimeChart($('rain-chart'), rows, 'precip', 'mm', 'Precipitación mensual acumulada por año y estación', true);
  }

  function renderProfile(rows) {
    const width = 960, height = 260, margin = { top: 13, right: 16, bottom: 39, left: 53 };
    const plotW = width - margin.left - margin.right, plotH = height - margin.top - margin.bottom;
    const profiles = selectedStations().map(station => {
      const current = rows.filter(row => row.stationId === station.id);
      const values = MONTHS.map((_, idx) => {
        const monthRows = current.filter(row => monthOf(row) === idx + 1);
        return weightedAverage(monthRows, 'tmean', 2);
      });
      return { station, values };
    });
    const all = profiles.flatMap(p => p.values.filter(v => v != null));
    if (!all.length) { $('profile-chart').innerHTML = noData; return; }
    let minY = Math.floor((Math.min(...all) - 1) / 2) * 2, maxY = Math.ceil((Math.max(...all) + 1) / 2) * 2;
    const xMap = m => margin.left + (m / 11) * plotW;
    const yMap = y => margin.top + (1 - (y - minY) / (maxY - minY || 1)) * plotH;
    let svg = svgShell(width, height, 'Temperatura media por mes calendario', `Promedio mensual entre ${state.from} y ${state.to}.`);
    svg += axisMarkup({ width, height, margin, minY, maxY, xTicks: Array.from({ length: 12 }, (_, i) => i), yLabelFormatter: v => fmt(v), xLabelFormatter: v => MONTHS[v], xMap, yMap });
    profiles.forEach(({ station, values }) => {
      let segment = [];
      const flush = () => { if (segment.length > 1) svg += `<path class="series-line" d="${segment.map((d,i)=>`${i?'L':'M'}${xMap(d.x).toFixed(2)},${yMap(d.value).toFixed(2)}`).join(' ')}" stroke="${station.color}"/>`; segment = []; };
      values.forEach((value, idx) => { if (value == null) { flush(); return; } const d={x:idx,value}; segment.push(d); svg += `<circle class="series-point" cx="${xMap(idx)}" cy="${yMap(value)}" r="7.5" fill="${station.color}"><title>${esc(station.name)} · ${MONTHS[idx]} · ${fmt(value)} °C</title></circle>`; }); flush();
    });
    svg += '</svg>';
    $('profile-chart').innerHTML = svg;
    $('profile-legend').innerHTML = selectedStations().map(s => `<span class="legend-key"><i class="legend-dot" style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
  }

  function renderExtremes(rows) {
    const groups = selectedStations().map(station => {
      const current = rows.filter(r => r.stationId === station.id);
      const high = current.filter(r => r.tmaxAbs != null).reduce((a,b) => !a || b.tmaxAbs > a.tmaxAbs ? b : a, null);
      const low = current.filter(r => r.tminAbs != null).reduce((a,b) => !a || b.tminAbs < a.tminAbs ? b : a, null);
      return { station, high, low };
    }).filter(g => g.high || g.low);
    if (!groups.length) { $('extremes-chart').innerHTML = noData; return; }
    const width=960, rowH=42, height=Math.max(95,groups.length*rowH+42), margin={left:168,right:26,top:15,bottom:29};
    const values=groups.flatMap(g=>[g.high?.tmaxAbs,g.low?.tminAbs].filter(v=>v!=null));
    const min=Math.floor((Math.min(...values)-2)/5)*5,max=Math.ceil((Math.max(...values)+2)/5)*5;
    const plotW=width-margin.left-margin.right,plotH=height-margin.top-margin.bottom;
    const xMap=v=>margin.left+(v-min)/(max-min||1)*plotW;
    let svg=svgShell(width,height,'Temperaturas extremas absolutas por estación',`Rangos mensuales de ${state.from} a ${state.to}.`);
    const step=niceStep(max-min,6);for(let v=Math.ceil(min/step)*step;v<=max;v+=step){const x=xMap(v);svg+=`<line class="chart-gridline" x1="${x}" y1="${margin.top}" x2="${x}" y2="${height-margin.bottom}"/><text class="chart-tick" x="${x}" y="${height-7}" text-anchor="middle">${fmt(v,0)}</text>`;}
    groups.forEach((g,i)=>{const y=margin.top+16+i*rowH;svg+=`<text class="chart-tick" x="${margin.left-12}" y="${y+4}" text-anchor="end">${esc(g.station.name)}</text>`;if(g.low&&g.high){svg+=`<line class="range-line" x1="${xMap(g.low.tminAbs)}" y1="${y}" x2="${xMap(g.high.tmaxAbs)}" y2="${y}" stroke="${g.station.color}"/>`;};if(g.low)svg+=`<circle class="range-dot" cx="${xMap(g.low.tminAbs)}" cy="${y}" r="15" fill="#75b9ff"><title>${esc(g.station.name)} · mínima ${fmt(g.low.tminAbs)} °C · ${fmtMonth(g.low.month)}</title></circle>`;if(g.high)svg+=`<circle class="range-dot" cx="${xMap(g.high.tmaxAbs)}" cy="${y}" r="15" fill="#ff986f"><title>${esc(g.station.name)} · máxima ${fmt(g.high.tmaxAbs)} °C · ${fmtMonth(g.high.month)}</title></circle>`;});
    svg+='<line class="chart-axis" x1="'+margin.left+'" y1="'+(height-margin.bottom)+'" x2="'+(width-margin.right)+'" y2="'+(height-margin.bottom)+'"/></svg>';
    $('extremes-chart').innerHTML=svg;
  }

  function drawYearSeriesChart(target, series, title, description) {
    const width=960,height=260,margin={top:14,right:18,bottom:38,left:55};
    const plotW=width-margin.left-margin.right,plotH=height-margin.top-margin.bottom;
    const values=series.flatMap(item=>item.data.filter(point=>point.value!=null).map(point=>point.value));
    if(!values.length){target.innerHTML=noData;return;}
    let minY=Math.min(...values),maxY=Math.max(...values);
    const pad=Math.max((maxY-minY)*.1,1);
    minY-=pad;maxY+=pad;
    const xMap=year=>margin.left+(state.from===state.to?0.5:(year-state.from)/(state.to-state.from))*plotW;
    const yMap=value=>margin.top+(1-(value-minY)/(maxY-minY||1))*plotH;
    let svg=svgShell(width,height,title,description);
    svg+=axisMarkup({width,height,margin,minY,maxY,xTicks:yearTicks(state.from,state.to),yLabelFormatter:value=>fmt(value),xLabelFormatter:value=>String(value),xMap,yMap});
    series.forEach(({station,data})=>{
      let segment=[];
      const flush=()=>{
        if(segment.length>1)svg+=`<path class="series-line" d="${segment.map((point,index)=>`${index?'L':'M'}${xMap(point.year).toFixed(2)},${yMap(point.value).toFixed(2)}`).join(' ')}" stroke="${station.color}"/>`;
        segment.forEach(point=>{svg+=`<circle class="series-point" cx="${xMap(point.year).toFixed(2)}" cy="${yMap(point.value).toFixed(2)}" r="2" fill="${station.color}"><title>${esc(point.label)}</title></circle>`;});
        segment=[];
      };
      data.forEach(point=>{if(point.value==null){flush();return;}if(segment.length&&point.year-segment[segment.length-1].year>1)flush();segment.push(point);});
      flush();
    });
    target.innerHTML=svg+'</svg>';
  }

  function renderMonthEvolution() {
    const month=monthEvolutionFilter.value;
    const monthName=MONTH_NAMES[Number(month)-1];
    $('month-evolution-title').textContent=`${monthName} en la historia`;
    $('month-evolution-caption').textContent=`Tª media mensual de ${monthName.toLocaleLowerCase('es')} por año; los meses sin Tª media disponible aparecen como huecos.`;
    const series=selectedStations().map(station=>{
      const byMonth=rowsByStationAndMonth.get(station.id);
      const data=[];
      for(let year=state.from;year<=state.to;year++){
        const key=`${year}-${month}`;const row=byMonth.get(key);const value=row?.tmean??null;
        data.push({year,value,label:`${station.name} · ${monthName} ${year} · ${value==null?'sin dato':`${fmt(value)} °C`}`});
      }
      return {station,data};
    });
    $('month-evolution-legend').innerHTML=selectedStations().map(station=>`<span class="legend-key"><i class="legend-dot" style="background:${station.color}"></i>${esc(station.name)}</span>`).join('');
    $('month-evolution-chart').setAttribute('aria-label',`${monthName} a través de los años, temperatura media mensual`);
    drawYearSeriesChart($('month-evolution-chart'),series,`${monthName} en la historia`,`Temperatura media de ${monthName} entre ${state.from} y ${state.to}.`);
  }

  function renderSeasonEvolution() {
    const season=SEASONS[seasonEvolutionFilter.value]||SEASONS.winter;
    $('season-evolution-title').textContent=`${season.name} en la historia`;
    $('season-evolution-caption').textContent=`${season.name}: ${season.description}. Media ponderada por días con Tª media válida; se muestra un hueco si falta alguno de los tres meses.`;
    const series=selectedStations().map(station=>{
      const byMonth=rowsByStationAndMonth.get(station.id);
      const data=[];
      for(let year=state.from;year<=state.to;year++){
        const keys=season.months(year);const parts=keys.map(key=>byMonth.get(key));
        const available=parts.filter(row=>row&&row.tmean!=null&&(row.coverage?.[2]||0)>0);
        const complete=available.length===3;
        const days=available.reduce((sum,row)=>sum+row.coverage[2],0);
        const value=complete&&days?available.reduce((sum,row)=>sum+row.tmean*row.coverage[2],0)/days:null;
        const label=`${station.name} · ${season.name} ${year} (${keys.map(fmtMonth).join(' + ')}) · ${complete?`${fmt(value)} °C`:'sin los tres meses'}`;
        data.push({year,value,label});
      }
      return {station,data};
    });
    $('season-evolution-legend').innerHTML=selectedStations().map(station=>`<span class="legend-key"><i class="legend-dot" style="background:${station.color}"></i>${esc(station.name)}</span>`).join('');
    $('season-evolution-chart').setAttribute('aria-label',`${season.name} a través de los años, temperatura media estacional`);
    drawYearSeriesChart($('season-evolution-chart'),series,`${season.name} en la historia`,`Media de Tª media en ${season.description}, de ${state.from} a ${state.to}.`);
  }

  function renderTable(rows) {
    const q=state.query.trim().toLocaleLowerCase('es');
    const filtered=rows.filter(r=>!q||r.station.toLocaleLowerCase('es').includes(q)||r.month.includes(q)||r.stationId.toLowerCase().includes(q)).sort((a,b)=>b.month.localeCompare(a.month)||a.station.localeCompare(b.station));
    const pages=Math.max(1,Math.ceil(filtered.length/pageSize));state.page=Math.min(state.page,pages-1);const pageRows=filtered.slice(state.page*pageSize,(state.page+1)*pageSize);
    $('table-body').innerHTML=pageRows.map(r=>`<tr><td><span class="station-cell"><i class="station-swatch" style="background:${r.color}"></i>${esc(r.station)}</span></td><td>${r.month}</td><td>${fmt(r.tmaxMean)} °C</td><td>${fmt(r.tminMean)} °C</td><td>${fmt(r.tmean)} °C</td><td>${fmt(r.tmaxAbs)} °C</td><td>${fmt(r.tminAbs)} °C</td><td>${r.precip==null?'<span class="missing">—</span>':`${fmt(r.precip)} mm`}${r.ip?` <span class="missing">+${r.ip} Ip</span>`:''}</td><td class="coverage-cell">${r.coverage.join('/')} · ${r.days} d</td></tr>`).join('')||'<tr><td colspan="9" class="missing">No hay registros con esos filtros.</td></tr>';
    $('table-count').textContent=`${filtered.length.toLocaleString('es-ES')} registros`;
    $('page-label').textContent=`${state.page+1} / ${pages}`;
    $('page-prev').disabled=state.page===0;$('page-next').disabled=state.page>=pages-1;
  }

  // Tooltip común para todos los puntos de las gráficas: hover con ratón y toque/clic.
  const chartTooltip = document.createElement('div');
  chartTooltip.className = 'chart-value-tooltip';
  chartTooltip.setAttribute('role', 'status');
  chartTooltip.setAttribute('aria-live', 'polite');
  chartTooltip.hidden = true;
  document.body.append(chartTooltip);

  function showChartValue(point, event) {
    if ((state.to - state.from + 1) > 5) { chartTooltip.hidden = true; return; }
    const title = point?.querySelector('title')?.textContent?.trim();
    if (!title) return;
    chartTooltip.textContent = title;
    chartTooltip.hidden = false;
    const margin = 14;
    const x = event.clientX || (point.getBoundingClientRect().left + point.getBoundingClientRect().width / 2);
    const y = event.clientY || (point.getBoundingClientRect().top + point.getBoundingClientRect().height / 2);
    const box = chartTooltip.getBoundingClientRect();
    chartTooltip.style.left = `${Math.max(margin, Math.min(x + 12, window.innerWidth - box.width - margin))}px`;
    chartTooltip.style.top = `${Math.max(margin, Math.min(y - box.height - 12, window.innerHeight - box.height - margin))}px`;
  }

  function updateChartPointInteraction() {
    const enabled = (state.to - state.from + 1) <= 5;
    document.querySelectorAll('.chart-wrap').forEach(chart => chart.classList.toggle('chart-points-enabled', enabled));
    if (!enabled) chartTooltip.hidden = true;
  }

  document.querySelectorAll('.chart-wrap').forEach(chart => {
    chart.addEventListener('pointerover', event => {
      const point = event.target.closest('circle');
      if (point && chart.contains(point)) showChartValue(point, event);
    });
    chart.addEventListener('pointermove', event => {
      const point = event.target.closest('circle');
      if (point && chart.contains(point) && !chartTooltip.hidden) showChartValue(point, event);
    });
    chart.addEventListener('click', event => {
      const point = event.target.closest('circle');
      if (point && chart.contains(point)) {
        event.preventDefault();
        showChartValue(point, event);
      } else {
        chartTooltip.hidden = true;
      }
    });
    chart.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') chartTooltip.hidden = true;
    });
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.chart-wrap')) chartTooltip.hidden = true;
  });

  function renderAll() {
    const rows=selectedRows();
    updateSummary();renderTrend(rows);renderRain(rows);renderProfile(rows);renderExtremes(rows);renderMonthEvolution();renderSeasonEvolution();renderTable(rows);updateChartPointInteraction();
  }

  $('apply-filters').addEventListener('click',()=>{
    let from=Number(yearFrom.value),to=Number(yearTo.value);
    from=Math.max(MIN_YEAR,Math.min(MAX_YEAR,Number.isFinite(from)?from:MIN_YEAR));to=Math.max(MIN_YEAR,Math.min(MAX_YEAR,Number.isFinite(to)?to:MAX_YEAR));
    if(from>to){[from,to]=[to,from];}
    const selectedIds = selectedStationIdsFromControl();
    if (!selectedIds.length) {
      stationPickerSummary.textContent = 'Selecciona al menos una estación';
      stationOptions.hidden = false;
      stationPickerToggle.setAttribute('aria-expanded', 'true');
      return;
    }
    state.from=from;state.to=to;state.station=selectedIds;state.page=0;yearFrom.value=String(from);yearTo.value=String(to);stationOptions.hidden=true;stationPickerToggle.setAttribute('aria-expanded','false');renderAll();
  });
  $('reset-filters').addEventListener('click',()=>{state.station=stations.map(s=>s.id);state.from=MIN_YEAR;state.to=MAX_YEAR;state.metric='tmean';state.aggregation='month';state.query='';state.page=0;stationOptions.querySelectorAll('input').forEach(input=>{input.checked=true;});stationOptions.hidden=true;stationPickerToggle.setAttribute('aria-expanded','false');yearFrom.value=String(MIN_YEAR);yearTo.value=String(MAX_YEAR);metricFilter.value='tmean';aggregationFilter.value='month';$('table-search').value='';renderAll();});
  metricFilter.addEventListener('change',()=>{state.metric=metricFilter.value;renderTrend(selectedRows());});
  aggregationFilter.addEventListener('change',()=>{state.aggregation=aggregationFilter.value;renderTrend(selectedRows());});
  monthEvolutionFilter.addEventListener('change',renderMonthEvolution);
  seasonEvolutionFilter.addEventListener('change',renderSeasonEvolution);
  $('table-search').addEventListener('input',event=>{state.query=event.target.value;state.page=0;renderTable(selectedRows());});
  $('page-prev').addEventListener('click',()=>{state.page=Math.max(0,state.page-1);renderTable(selectedRows());});
  $('page-next').addEventListener('click',()=>{state.page++;renderTable(selectedRows());});

  // El asistente solo consulta HISTORICO_DATA, que se carga desde los Markdown locales.
  const normalise=text=>text.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s-]/g,' ').replace(/\s+/g,' ').trim();
  const monthAliases={enero:1,ene:1,febrero:2,feb:2,marzo:3,mar:3,abril:4,abr:4,mayo:5,junio:6,jun:6,julio:7,jul:7,agosto:8,ago:8,septiembre:9,sep:9,setiembre:9,octubre:10,oct:10,noviembre:11,nov:11,diciembre:12,dic:12};
  function getAskedStation(text){const n=normalise(text);return stations.find(s=>n.includes(normalise(s.name))||n.includes(normalise(s.id))||s.id==='3129'&&(n.includes('barajas')||n.includes('madrid'))||s.id==='1475X'&&n.includes('santiago')||s.id==='5530E'&&n.includes('granada'))||null;}
  function allRows(){return stations.flatMap(s=>s.rows.map(r=>({...r,station:s.name,stationId:s.id,color:s.color})));}
  function commonMonthComposites(field='tmean'){
    const byMonth=new Map();
    stations.forEach(s=>s.rows.forEach(r=>{const val=r[field];if(val==null||r.coverage[2]===0)return;if(!byMonth.has(r.month))byMonth.set(r.month,[]);byMonth.get(r.month).push({station:s,value:val,days:r.coverage[2],row:r});}));
    return Array.from(byMonth,([month,values])=>({month,values,mean:values.reduce((sum,v)=>sum+v.value,0)/values.length})).filter(m=>m.values.length===stations.length).sort((a,b)=>a.month.localeCompare(b.month));
  }
  function annualRainClimatology(station){
    const months=[];
    for(let m=1;m<=12;m++){const suffix=`-${String(m).padStart(2,'0')}`;const samples=station.rows.filter(r=>r.month.endsWith(suffix)&&r.month>='1994-01'&&r.month<='2025-12'&&r.precip!=null&&r.coverage[3]>0);if(samples.length)months.push(samples.reduce((s,r)=>s+r.precip,0)/samples.length);}
    return months.length===12?months.reduce((a,b)=>a+b,0):null;
  }
  function answerLocal(question){
    const n=normalise(question), target=getAskedStation(question), rows=allRows();
    const monthName=Object.keys(monthAliases).sort((a,b)=>b.length-a.length).find(m=>new RegExp(`\\b${m}\\b`).test(n));
    const monthNum=monthName?monthAliases[monthName]:null;
    const yearMatch=n.match(/\b(19\d{2}|20\d{2})\b/);const year=yearMatch?Number(yearMatch[1]):null;
    const monthRows=rows.filter(r=>(!target||r.stationId===target.id)&&(!year||yearOf(r)===year)&&(!monthNum||monthOf(r)===monthNum));
    if(/mas caluroso|mas caliente|mes mas calido|mas calido/.test(n)&&!(/estacion|donde/.test(n))){
      const composites=commonMonthComposites('tmean');const best=composites.reduce((value,x)=>Math.max(value,x.mean),-Infinity);const ties=composites.filter(x=>Math.abs(x.mean-best)<.001);const item=ties[0];return item?`El mes-año más cálido con datos de las cinco estaciones fue ${ties.map(x=>fmtMonth(x.month)).join(' y ')}, con una media conjunta de ${fmt(best)} °C. Cada estación tiene el mismo peso. Datos: ${item.values.map(v=>`${v.station.name} ${fmt(v.value)} °C`).join('; ')}.`:'No hay un mes con datos completos de las cinco estaciones.';
    }
    if(/mas frio|mas fria|mes mas frio/.test(n)&&!(/estacion|donde/.test(n))){const composites=commonMonthComposites('tmean');const best=composites.reduce((value,x)=>Math.min(value,x.mean),Infinity);const ties=composites.filter(x=>Math.abs(x.mean-best)<.001);const item=ties[0];return item?`El mes-año más frío con datos de las cinco estaciones fue ${ties.map(x=>fmtMonth(x.month)).join(' y ')}, con una media conjunta de ${fmt(best)} °C. ${item.values.map(v=>`${v.station.name} ${fmt(v.value)} °C`).join('; ')}.`:'No hay un mes con datos completos de las cinco estaciones.';}
    if(/llueve mas|mas lluvia|mas lluvios|mayor precipitacion|mas precip/.test(n)){const ranked=stations.map(s=>({station:s,value:annualRainClimatology(s)})).filter(x=>x.value!=null).sort((a,b)=>b.value-a.value);if(target){const x=ranked.find(r=>r.station.id===target.id);return x?`En el periodo común 1994–2025, ${target.name} promedia aproximadamente ${fmt(x.value,0)} mm/año (suma de medias mensuales disponibles).`: `No puedo calcular la precipitación media de ${target.name} con los datos disponibles.`;}return `Según la suma de las medias mensuales disponibles en 1994–2025, la estación más lluviosa es ${ranked[0].station.name}: aproximadamente ${fmt(ranked[0].value,0)} mm/año. ${ranked.map(x=>`${x.station.name}: ${fmt(x.value,0)} mm`).join('; ')}.`;}
    if(/donde.*calor|estacion.*calida|mas calurosa|hace mas calor/.test(n)){const from=1994,to=2025;const ranked=stations.map(s=>({station:s,value:weightedAverage(s.rows.filter(r=>yearOf(r)>=from&&yearOf(r)<=to),'tmean',2)})).sort((a,b)=>b.value-a.value);if(target){const x=ranked.find(r=>r.station.id===target.id);return `${target.name}: media Tª media diaria de ${fmt(x.value)} °C entre 1994 y 2025.`;}return `Entre las cinco estaciones, la mayor media ponderada de Tª media diaria en 1994–2025 corresponde a ${ranked[0].station.name}: ${fmt(ranked[0].value)} °C. ${ranked.map(x=>`${x.station.name} ${fmt(x.value)} °C`).join('; ')}.`;}
    if(/maxima absoluta|maximo absoluto|record.*calor|temperatura mas alta|temperatura maxima registrada/.test(n)){const candidates=monthRows.filter(r=>r.tmaxAbs!=null);if(!candidates.length)return 'No hay registros de máxima absoluta para ese filtro.';const x=candidates.reduce((a,b)=>!a||b.tmaxAbs>a.tmaxAbs?b:a,null);return `La máxima absoluta más alta en el archivo es ${fmt(x.tmaxAbs)} °C en ${x.station}, ${fmtMonth(x.month)}. El histórico está agregado por mes, así que no conserva el día exacto.`;}
    if(/minima absoluta|minimo absoluto|record.*frio|temperatura mas baja|temperatura minima registrada/.test(n)){const candidates=monthRows.filter(r=>r.tminAbs!=null);if(!candidates.length)return 'No hay registros de mínima absoluta para ese filtro.';const x=candidates.reduce((a,b)=>!a||b.tminAbs<a.tminAbs?b:a,null);return `La mínima absoluta más baja en el archivo es ${fmt(x.tminAbs)} °C en ${x.station}, ${fmtMonth(x.month)}. El histórico está agregado por mes, así que no conserva el día exacto.`;}
    if(/tendencia|subido|aumentado|evolucion|al alza/.test(n)){const s=target||stations.find(x=>x.id==='3129');const summers=[];for(let y=MIN_YEAR;y<=MAX_YEAR;y++){const r=s.rows.filter(x=>yearOf(x)===y&&[6,7,8].includes(monthOf(x)));const v=weightedAverage(r,'tmean',2);if(v!=null)summers.push({year:y,value:v});}if(summers.length<2)return 'No hay suficientes veranos con datos para calcular una tendencia.';const xm=summers.reduce((a,b)=>a+b.year,0)/summers.length,ym=summers.reduce((a,b)=>a+b.value,0)/summers.length;let num=0,den=0;summers.forEach(x=>{num+=(x.year-xm)*(x.value-ym);den+=(x.year-xm)**2});return `Para ${s.name}, la media de Tª media en junio–agosto cambia aproximadamente ${fmt(num/den*10)} °C por década en el periodo ${summers[0].year}–${summers.at(-1).year}. Es una tendencia lineal descriptiva, no una predicción.`;}
    if(target&&monthNum&&!year){const samples=target.rows.filter(r=>monthOf(r)===monthNum&&r.tmean!=null);const value=weightedAverage(samples.map(r=>({...r,coverage:r.coverage})), 'tmean',2);return samples.length?`La media histórica de Tª media diaria en ${MONTHS[monthNum-1]} para ${target.name} es ${fmt(value)} °C, a partir de ${samples.length} meses con datos.`:`No hay datos de ${MONTHS[monthNum-1]} para ${target.name}.`;}
    if(target&&year){const candidates=target.rows.filter(r=>yearOf(r)===year&&(!monthNum||monthOf(r)===monthNum));if(!candidates.length)return `No encuentro registros de ${target.name} para ${year}${monthNum?`-${String(monthNum).padStart(2,'0')}`:''}.`;const lines=candidates.map(r=>`${fmtMonth(r.month)}: Tª media ${fmt(r.tmean)} °C; máximas medias ${fmt(r.tmaxMean)} °C; mínimas medias ${fmt(r.tminMean)} °C; extremos ${fmt(r.tminAbs)} / ${fmt(r.tmaxAbs)} °C; lluvia ${r.precip==null?'sin dato':`${fmt(r.precip)} mm`}${r.ip?` + ${r.ip} Ip`:''}.`);return lines.join('\n');}
    if(target&&/media|promedio|temperatura/.test(n)){const value=weightedAverage(target.rows,'tmean',2);return `En todos los meses con datos de ${target.name}, la Tª media ponderada por días válidos es ${fmt(value)} °C.`;}
    return 'Puedo responder sobre temperaturas medias y extremas, lluvia mensual, mes-año más cálido/frío y tendencias de las cinco estaciones. Por ejemplo: “¿Qué datos tuvo Granada en agosto de 2023?” o “¿Dónde llueve más?”. Solo consulto el archivo local.';
  }

  function addMessage(text,kind){const wrap=document.createElement('div');wrap.className=`message ${kind==='user'?'message-user':'message-bot'}`;const avatar=document.createElement('span');avatar.className='message-avatar';avatar.textContent=kind==='user'?'T':'°';const p=document.createElement('p');p.textContent=text;wrap.append(avatar,p);$('chat-messages').append(wrap);$('chat-messages').scrollTop=$('chat-messages').scrollHeight;}
  $('chat-form').addEventListener('submit',event=>{event.preventDefault();const input=$('chat-input');const question=input.value.trim();if(!question)return;addMessage(question,'user');input.value='';window.setTimeout(()=>addMessage(answerLocal(question),'bot'),120);});
  document.querySelectorAll('.suggestion').forEach(button=>button.addEventListener('click',()=>{const q=button.textContent;addMessage(q,'user');window.setTimeout(()=>addMessage(answerLocal(q),'bot'),120);}));

  renderAll();
})();
