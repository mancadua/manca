/* ==========================================================================
   Wonderful Indonesia — B2B Market Insights (/data)
   Market-first B2B intelligence powered by shared market-data.js
   ========================================================================== */

import { MARKETS_DATA, MONTHS_2026 } from './market-data.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const nfInt = new Intl.NumberFormat('en-US');
const nfDec = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

function sumArrivals(arr) {
  return arr.reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
}

function getPeakMonth(arr) {
  let maxVal = -1;
  let maxIdx = 0;
  arr.forEach((v, i) => {
    if (typeof v === 'number' && v > maxVal) {
      maxVal = v;
      maxIdx = i;
    }
  });
  return { month: MONTHS_2026[maxIdx], value: maxVal };
}

function isDarkMode() {
  return document.querySelector('meta[name="color-scheme"]')?.content === 'dark';
}

function marketColor(market) {
  return isDarkMode() ? market.darkColor : market.color;
}

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function formatAxisTick(value) {
  if (value === 0) return '0';
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(value);
}

function niceMax(rawMax) {
  if (rawMax <= 0) return 10000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / magnitude;
  let step;
  if (normalized <= 1.2) step = 1.2;
  else if (normalized <= 1.5) step = 1.5;
  else if (normalized <= 2) step = 2;
  else if (normalized <= 2.5) step = 2.5;
  else if (normalized <= 3) step = 3;
  else if (normalized <= 4) step = 4;
  else if (normalized <= 5) step = 5;
  else if (normalized <= 6) step = 6;
  else if (normalized <= 8) step = 8;
  else step = 10;
  return Math.ceil((step * magnitude) / 1000) * 1000;
}

const initialMarketParam = new URLSearchParams(window.location.search).get('market');
const validInitial = MARKETS_DATA.some((m) => m.id === initialMarketParam) || initialMarketParam === 'all'
  ? initialMarketParam
  : 'australia';

const state = {
  selectedMarket: validInitial, // 'australia' | 'south-korea' | 'japan' | 'new-zealand' | 'all'
  activeIds: validInitial === 'all' ? new Set(MARKETS_DATA.map((m) => m.id)) : new Set([validInitial]),
  chartMode: 'line',
  hoveredMonth: null,
  hoveredMarket: null,
};

// DOM Refs
const selectorEl = document.getElementById('data-market-selector');
const heroEyebrowEl = document.getElementById('data-hero-eyebrow');
const heroTitleEl = document.getElementById('data-hero-heading');
const heroLeadEl = document.getElementById('data-hero-lead');
const kpiGridEl = document.getElementById('data-kpi-grid');
const filtersEl = document.getElementById('country-filters');
const summaryEl = document.getElementById('chart-active-summary');
const chartStageEl = document.getElementById('arrivals-chart-stage');
const chartWrapEl = document.getElementById('arrivals-chart-wrap');
const tooltipEl = document.getElementById('arrivals-tooltip');
const tableBodyEl = document.getElementById('arrivals-table-body');
const tableFootEl = document.getElementById('arrivals-table-foot');
const losPastelGridEl = document.getElementById('los-pastel-grid');
const losChartEl = document.getElementById('los-chart');
const aspaChartEl = document.getElementById('aspa-chart');
const b2bInsightsEl = document.getElementById('b2b-market-insights');
const b2bCtaTitleEl = document.getElementById('b2b-cta-title');
const b2bCtaDescEl = document.getElementById('b2b-cta-desc');
const b2bCtaLinkEl = document.getElementById('b2b-cta-link');
const modeButtons = document.querySelectorAll('[data-chart-mode]');

function getActiveMarkets() {
  return MARKETS_DATA.filter((m) => state.activeIds.has(m.id));
}

function getSelectedMarketObj() {
  return MARKETS_DATA.find((m) => m.id === state.selectedMarket) || null;
}

/* ==========================================================================
   1. Top Market Selector Banner & Tailored B2B KPIs
   ========================================================================== */
function selectMarket(marketId) {
  state.selectedMarket = marketId;
  state.activeIds = marketId === 'all' ? new Set(MARKETS_DATA.map((m) => m.id)) : new Set([marketId]);
  state.hoveredMarket = marketId === 'all' ? null : marketId;

  selectorEl?.querySelectorAll('[data-select-market]').forEach((btn) => {
    const active = btn.dataset.selectMarket === marketId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  renderHeroAndKpis();
  renderAllChartViews();
  renderB2BMarketInsights();
}

selectorEl?.querySelectorAll('[data-select-market]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectMarket(btn.dataset.selectMarket);
  });
});

function renderHeroAndKpis() {
  const m = getSelectedMarketObj();
  if (m) {
    const ytd = sumArrivals(m.arrivals2026);
    const peak = getPeakMonth(m.arrivals2026);
    if (heroEyebrowEl) heroEyebrowEl.textContent = `B2B MARKET INSIGHTS · ${m.name.toUpperCase()}`;
    if (heroTitleEl) heroTitleEl.textContent = `${m.name} Market Brief`;
    if (heroLeadEl) heroLeadEl.textContent = m.b2bBrief;

    renderKpiCards([
      { label: `${m.name} Arrivals (Jan–Oct 2026)`, value: nfInt.format(ytd), sub: 'Preliminary BPS data' },
      { label: 'Peak Travel Window', value: `${peak.month.full}`, sub: `${nfInt.format(peak.value)} arrivals in peak month` },
      { label: 'Avg. Length of Stay (2025)', value: `${nfDec.format(m.los2025)} days`, sub: m.packageFit },
      { label: 'Avg. Spend / Arrival (2025)', value: nfUsd.format(m.aspa2025), sub: 'Total spend per trip (USD)' },
    ]);

    if (b2bCtaTitleEl) b2bCtaTitleEl.textContent = `Join Upcoming ${m.name} Trade Events`;
    if (b2bCtaDescEl) {
      b2bCtaDescEl.textContent = `Connect directly with Indonesian hotels, DMCs, and tourism partners during our ${m.name} sales missions and travel exhibitions.`;
    }
    if (b2bCtaLinkEl) {
      b2bCtaLinkEl.href = `event?market=${m.eventFilter}`;
      const span = b2bCtaLinkEl.querySelector('span');
      if (span) span.textContent = `Explore ${m.name} Events`;
    }
  } else {
    const totalAll = MARKETS_DATA.reduce((acc, item) => acc + sumArrivals(item.arrivals2026), 0);
    if (heroEyebrowEl) heroEyebrowEl.textContent = 'B2B MARKET INSIGHTS · EAST ASIA & OCEANIA';
    if (heroTitleEl) heroTitleEl.textContent = 'Regional Market Overview';
    if (heroLeadEl) {
      heroLeadEl.textContent =
        'Combined 2026 monthly arrival momentum, 2025 average length of stay, and visitor spending per arrival across Australia, South Korea, Japan, and New Zealand.';
    }

    renderKpiCards([
      { label: 'Combined Arrivals (Jan–Oct 2026)', value: nfInt.format(totalAll), sub: '4 priority markets · Preliminary' },
      { label: 'Highest Volume Market (2026)', value: 'Australia', sub: '1,582,535 arrivals (64.1% share)' },
      { label: 'Longest Average Stay (2025)', value: '10.60 days', sub: 'New Zealand · followed by Australia (9.33)' },
      { label: 'Highest Spend / Arrival (2025)', value: '$1,609.00', sub: 'South Korea · USD per arrival' },
    ]);

    if (b2bCtaTitleEl) b2bCtaTitleEl.textContent = 'Explore Trade Events & Sales Missions';
    if (b2bCtaDescEl) {
      b2bCtaDescEl.textContent = 'Meet Indonesian hospitality suppliers, DMCs, and tourism boards across East Asia & Oceania.';
    }
    if (b2bCtaLinkEl) {
      b2bCtaLinkEl.href = 'event';
      const span = b2bCtaLinkEl.querySelector('span');
      if (span) span.textContent = 'View All Trade Events';
    }
  }
}

function renderKpiCards(items) {
  if (!kpiGridEl) return;
  const frag = document.createDocumentFragment();
  items.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'data-kpi-card';
    const lbl = document.createElement('p');
    lbl.className = 'data-kpi-label';
    lbl.textContent = item.label;
    const val = document.createElement('p');
    val.className = 'data-kpi-value';
    val.textContent = item.value;
    const sub = document.createElement('p');
    sub.className = 'data-kpi-sub';
    sub.textContent = item.sub;
    card.append(lbl, val, sub);
    frag.append(card);
  });
  kpiGridEl.replaceChildren(frag);
}

/* ==========================================================================
   2. Chart Filter Pills & Interactive SVG Arrivals Chart
   ========================================================================== */
function renderFilters() {
  if (!filtersEl) return;
  const frag = document.createDocumentFragment();

  const allActive = state.activeIds.size === MARKETS_DATA.length;
  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `data-filter-pill${allActive ? ' is-active' : ''}`;
  allBtn.setAttribute('aria-pressed', String(allActive));
  allBtn.textContent = 'Compare All 4';
  allBtn.addEventListener('click', () => {
    selectMarket('all');
  });
  frag.append(allBtn);

  MARKETS_DATA.forEach((market) => {
    const active = state.activeIds.has(market.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `data-filter-pill${active ? ' is-active' : ''}`;
    btn.setAttribute('aria-pressed', String(active));
    btn.dataset.marketId = market.id;

    const dot = document.createElement('span');
    dot.className = 'data-series-dot';
    dot.style.backgroundColor = marketColor(market);
    dot.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.textContent = market.name;

    btn.append(dot, label);
    btn.addEventListener('click', () => {
      if (state.selectedMarket !== 'all' && state.selectedMarket === market.id) {
        return;
      }
      if (state.selectedMarket === 'all') {
        if (state.activeIds.has(market.id)) {
          if (state.activeIds.size > 1) {
            state.activeIds.delete(market.id);
          } else {
            state.activeIds = new Set(MARKETS_DATA.map((m) => m.id));
          }
        } else {
          state.activeIds.add(market.id);
        }
        renderFilters();
        renderArrivalsChart();
      } else {
        selectMarket(market.id);
      }
    });

    frag.append(btn);
  });

  filtersEl.replaceChildren(frag);

  if (summaryEl) {
    const active = getActiveMarkets();
    const total = active.reduce((acc, m) => acc + sumArrivals(m.arrivals2026), 0);
    const names = active.length === MARKETS_DATA.length ? 'All 4 markets' : active.map((m) => m.name).join(', ');
    summaryEl.textContent = `${names} · YTD ${nfInt.format(total)} (Jan–Oct 2026 P)`;
  }
}

function renderArrivalsChart() {
  if (!chartWrapEl) return;

  const activeMarkets = getActiveMarkets();
  const W = 960;
  const H = 390;
  const pad = { top: 28, right: 24, bottom: 52, left: 62 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  let rawMax = 0;
  activeMarkets.forEach((m) => {
    m.arrivals2026.forEach((v) => {
      if (typeof v === 'number' && v > rawMax) rawMax = v;
    });
  });
  const yMax = niceMax(rawMax * 1.1);
  const ticks = 5;

  const xForMonth = (idx) => pad.left + ((idx + 0.5) / MONTHS_2026.length) * plotW;
  const yForVal = (val) => pad.top + plotH - (val / yMax) * plotH;
  const slotW = plotW / MONTHS_2026.length;

  const svg = svgEl('svg', {
    class: 'data-chart-svg',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': '2026 Monthly Tourist Arrivals',
  });

  const defs = svgEl('defs');
  activeMarkets.forEach((m) => {
    const grad = svgEl('linearGradient', { id: `grad-${m.id}`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
    const col = marketColor(m);
    grad.append(
      svgEl('stop', { offset: '0%', 'stop-color': col, 'stop-opacity': '0.24' }),
      svgEl('stop', { offset: '100%', 'stop-color': col, 'stop-opacity': '0.01' })
    );
    defs.append(grad);
  });
  svg.append(defs);

  const pendingX = pad.left + (10 / MONTHS_2026.length) * plotW;
  svg.append(
    svgEl('rect', {
      class: 'chart-pending-zone',
      x: pendingX,
      y: pad.top,
      width: (2 / MONTHS_2026.length) * plotW,
      height: plotH,
      rx: 6,
    })
  );
  const pendingLabel = svgEl('text', {
    class: 'chart-pending-label',
    x: pendingX + slotW,
    y: pad.top + 18,
    'text-anchor': 'middle',
  });
  pendingLabel.textContent = 'Pending';
  svg.append(pendingLabel);

  for (let i = 0; i <= ticks; i++) {
    const val = (yMax / ticks) * i;
    const y = yForVal(val);
    svg.append(
      svgEl('line', {
        class: i === 0 ? 'chart-axis-base' : 'chart-grid-line',
        x1: pad.left,
        x2: W - pad.right,
        y1: y,
        y2: y,
      })
    );
    const label = svgEl('text', {
      class: 'chart-axis-label',
      x: pad.left - 12,
      y: y + 4,
      'text-anchor': 'end',
    });
    label.textContent = formatAxisTick(Math.round(val));
    svg.append(label);
  }

  if (state.hoveredMonth !== null) {
    const hx = xForMonth(state.hoveredMonth);
    svg.append(
      svgEl('rect', {
        class: 'chart-hover-band',
        x: pad.left + state.hoveredMonth * slotW + 2,
        y: pad.top,
        width: slotW - 4,
        height: plotH,
        rx: 6,
      })
    );
    if (state.chartMode === 'line') {
      svg.append(
        svgEl('line', {
          class: 'chart-crosshair',
          x1: hx,
          x2: hx,
          y1: pad.top,
          y2: pad.top + plotH,
        })
      );
    }
  }

  if (state.chartMode === 'line') {
    if (activeMarkets.length <= 2) {
      activeMarkets.forEach((m) => {
        const pts = [];
        m.arrivals2026.forEach((v, idx) => {
          if (typeof v === 'number') pts.push([xForMonth(idx), yForVal(v)]);
        });
        if (pts.length >= 2) {
          const baseY = pad.top + plotH;
          const areaD = `M ${pts[0][0]} ${baseY} ` + pts.map((p) => `L ${p[0]} ${p[1]}`).join(' ') + ` L ${pts[pts.length - 1][0]} ${baseY} Z`;
          svg.append(svgEl('path', { d: areaD, fill: `url(#grad-${m.id})` }));
        }
      });
    }

    activeMarkets.forEach((m) => {
      const col = marketColor(m);
      const pts = [];
      m.arrivals2026.forEach((v, idx) => {
        if (typeof v === 'number') pts.push({ idx, x: xForMonth(idx), y: yForVal(v), val: v });
      });

      if (pts.length >= 2) {
        const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
        svg.append(
          svgEl('path', {
            class: 'chart-series-line',
            d: lineD,
            fill: 'none',
            stroke: col,
            'stroke-width': 2.75,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          })
        );
      }

      pts.forEach((p) => {
        const isHot = state.hoveredMonth === p.idx;
        if (isHot) {
          svg.append(svgEl('circle', { cx: p.x, cy: p.y, r: 9, fill: col, opacity: '0.2' }));
        }
        svg.append(
          svgEl('circle', {
            class: 'chart-series-point',
            cx: p.x,
            cy: p.y,
            r: isHot ? 5.5 : 3.8,
            fill: col,
            stroke: isDarkMode() ? '#18305c' : '#ffffff',
            'stroke-width': isHot ? 2.4 : 1.8,
          })
        );
      });
    });
  } else {
    const count = activeMarkets.length;
    const groupPad = 10;
    const usableW = Math.max(16, slotW - groupPad * 2);
    const gap = count > 1 ? 3 : 0;
    const barW = Math.min(28, (usableW - gap * (count - 1)) / count);
    const totalGroupW = barW * count + gap * (count - 1);

    MONTHS_2026.forEach((_, mIdx) => {
      const groupStart = xForMonth(mIdx) - totalGroupW / 2;
      activeMarkets.forEach((market, sIdx) => {
        const val = market.arrivals2026[mIdx];
        if (typeof val !== 'number') return;
        const y = yForVal(val);
        const h = Math.max(2, pad.top + plotH - y);
        const isHot = state.hoveredMonth === mIdx;
        svg.append(
          svgEl('rect', {
            class: 'chart-series-bar',
            x: groupStart + sIdx * (barW + gap),
            y,
            width: barW,
            height: h,
            rx: 4,
            fill: marketColor(market),
            opacity: state.hoveredMonth === null || isHot ? '0.94' : '0.45',
          })
        );
      });
    });
  }

  MONTHS_2026.forEach((m, idx) => {
    const isHot = state.hoveredMonth === idx;
    const label = svgEl('text', {
      class: `chart-axis-label chart-axis-month${isHot ? ' is-hot' : ''}`,
      x: xForMonth(idx),
      y: pad.top + plotH + 26,
      'text-anchor': 'middle',
    });
    label.textContent = m.short;
    svg.append(label);
  });

  MONTHS_2026.forEach((m, idx) => {
    const hit = svgEl('rect', {
      class: 'chart-hit-col',
      x: pad.left + idx * slotW,
      y: pad.top,
      width: slotW,
      height: plotH + 34,
      fill: 'transparent',
      tabindex: '0',
      role: 'button',
      'aria-label': `${m.full} 2026 arrivals`,
    });

    const activate = () => {
      if (state.hoveredMonth !== idx) {
        state.hoveredMonth = idx;
        renderArrivalsChart();
        syncTableHighlight();
      }
      showTooltip(idx, xForMonth(idx), W);
    };

    hit.addEventListener('mouseenter', activate);
    hit.addEventListener('focus', activate);
    hit.addEventListener('click', activate);
    svg.append(hit);
  });

  chartWrapEl.replaceChildren(svg);
}

function showTooltip(monthIdx, svgX, svgW) {
  if (!tooltipEl || !chartStageEl) return;
  const month = MONTHS_2026[monthIdx];
  const activeMarkets = getActiveMarkets();
  const hasAnyData = activeMarkets.some((m) => typeof m.arrivals2026[monthIdx] === 'number');

  const frag = document.createDocumentFragment();
  const header = document.createElement('div');
  header.className = 'data-tooltip-head';
  const title = document.createElement('strong');
  title.textContent = `${month.full} 2026`;
  const tag = document.createElement('span');
  tag.className = 'data-tooltip-tag';
  tag.textContent = hasAnyData ? 'Preliminary' : 'Pending';
  header.append(title, tag);
  frag.append(header);

  if (!hasAnyData) {
    const msg = document.createElement('p');
    msg.className = 'data-tooltip-empty';
    msg.textContent = 'Data not yet published by BPS.';
    frag.append(msg);
  } else {
    const list = document.createElement('ul');
    list.className = 'data-tooltip-list';
    let monthTotal = 0;
    activeMarkets.forEach((m) => {
      const val = m.arrivals2026[monthIdx];
      if (typeof val === 'number') monthTotal += val;
    });

    activeMarkets.forEach((m) => {
      const val = m.arrivals2026[monthIdx];
      const li = document.createElement('li');
      li.className = 'data-tooltip-row';

      const left = document.createElement('span');
      left.className = 'data-tooltip-name';
      const dot = document.createElement('span');
      dot.className = 'data-series-dot';
      dot.style.backgroundColor = marketColor(m);
      left.append(dot, document.createTextNode(m.name));

      const right = document.createElement('strong');
      right.className = 'data-tooltip-val';
      if (typeof val === 'number') {
        const pct = monthTotal > 0 ? Math.round((val / monthTotal) * 100) : 0;
        right.textContent = activeMarkets.length > 1 ? `${nfInt.format(val)} (${pct}%)` : nfInt.format(val);
      } else {
        right.textContent = '—';
      }

      li.append(left, right);
      list.append(li);
    });
    frag.append(list);

    if (activeMarkets.length > 1) {
      const foot = document.createElement('div');
      foot.className = 'data-tooltip-foot';
      const lbl = document.createElement('span');
      lbl.textContent = 'Selected Total';
      const tot = document.createElement('strong');
      tot.textContent = nfInt.format(monthTotal);
      foot.append(lbl, tot);
      frag.append(foot);
    }
  }

  tooltipEl.replaceChildren(frag);
  tooltipEl.hidden = false;

  const ratio = svgX / svgW;
  const stageW = chartStageEl.clientWidth || 800;
  const tipW = tooltipEl.offsetWidth || 220;
  let leftPx = ratio * stageW + 16;
  if (leftPx + tipW > stageW - 12) {
    leftPx = ratio * stageW - tipW - 16;
  }
  leftPx = Math.max(10, Math.min(leftPx, stageW - tipW - 10));
  tooltipEl.style.insetInlineStart = `${Math.round(leftPx)}px`;
}

function hideTooltip() {
  if (state.hoveredMonth !== null) {
    state.hoveredMonth = null;
    renderArrivalsChart();
    syncTableHighlight();
  }
  if (tooltipEl) tooltipEl.hidden = true;
}

chartStageEl?.addEventListener('mouseleave', hideTooltip);

/* ==========================================================================
   3. Monthly Breakdown Table
   ========================================================================== */
function renderTable() {
  if (!tableBodyEl || !tableFootEl) return;

  const bodyFrag = document.createDocumentFragment();
  MONTHS_2026.forEach((m, idx) => {
    const tr = document.createElement('tr');
    tr.dataset.monthIdx = String(idx);

    const tdMonth = document.createElement('td');
    tdMonth.className = 'month-cell';
    tdMonth.textContent = `${m.full} 2026`;
    tr.append(tdMonth);

    let rowTotal = 0;
    let hasData = false;
    MARKETS_DATA.forEach((market) => {
      const td = document.createElement('td');
      td.className = 'num';
      const val = market.arrivals2026[idx];
      if (typeof val === 'number') {
        td.textContent = nfInt.format(val);
        rowTotal += val;
        hasData = true;
      } else {
        td.textContent = '—';
        td.classList.add('is-pending');
      }
      tr.append(td);
    });

    const tdTot = document.createElement('td');
    tdTot.className = 'num total-cell';
    tdTot.textContent = hasData ? nfInt.format(rowTotal) : 'Pending';
    if (!hasData) tdTot.classList.add('is-pending');
    tr.append(tdTot);

    tr.addEventListener('mouseenter', () => {
      state.hoveredMonth = idx;
      renderArrivalsChart();
      syncTableHighlight();
    });
    tr.addEventListener('mouseleave', () => {
      state.hoveredMonth = null;
      renderArrivalsChart();
      syncTableHighlight();
    });

    bodyFrag.append(tr);
  });
  tableBodyEl.replaceChildren(bodyFrag);

  const footTr = document.createElement('tr');
  const tdLabel = document.createElement('th');
  tdLabel.scope = 'row';
  tdLabel.textContent = 'YTD Total (Jan–Oct 2026)';
  footTr.append(tdLabel);

  let grandTotal = 0;
  MARKETS_DATA.forEach((market) => {
    const tot = sumArrivals(market.arrivals2026);
    grandTotal += tot;
    const td = document.createElement('td');
    td.className = 'num';
    td.textContent = nfInt.format(tot);
    footTr.append(td);
  });

  const tdGrand = document.createElement('td');
  tdGrand.className = 'num';
  tdGrand.textContent = nfInt.format(grandTotal);
  footTr.append(tdGrand);
  tableFootEl.replaceChildren(footTr);
}

function syncTableHighlight() {
  if (!tableBodyEl) return;
  tableBodyEl.querySelectorAll('tr').forEach((tr) => {
    const idx = Number(tr.dataset.monthIdx);
    tr.classList.toggle('is-highlighted', state.hoveredMonth === idx);
  });
}

/* ==========================================================================
   4. Length of Stay Showcase & Ranked Bars (LOS + ASPA)
   ========================================================================== */
function setHoveredMarket(marketId) {
  state.hoveredMarket = marketId;
  const fallbackFocus = state.selectedMarket === 'all' ? null : state.selectedMarket;
  const effectiveFocus = marketId !== null ? marketId : fallbackFocus;

  document.querySelectorAll('.data-hbar-row, .data-los-pastel-card').forEach((el) => {
    const id = el.dataset.marketId;
    el.classList.toggle('is-highlighted', effectiveFocus !== null && id === effectiveFocus);
    el.classList.toggle('is-dimmed', effectiveFocus !== null && id !== effectiveFocus);
  });
}

function createCircularFlagSvg(marketId) {
  const svg = svgEl('svg', {
    class: 'data-los-flag',
    viewBox: '0 0 28 28',
    width: 28,
    height: 28,
    'aria-hidden': 'true',
  });

  if (marketId === 'japan') {
    svg.append(
      svgEl('circle', { cx: 14, cy: 14, r: 13.5, fill: '#ffffff', stroke: '#e2e8f0', 'stroke-width': 1 }),
      svgEl('circle', { cx: 14, cy: 14, r: 6.2, fill: '#bc002d' })
    );
  } else if (marketId === 'south-korea') {
    svg.append(
      svgEl('circle', { cx: 14, cy: 14, r: 13.5, fill: '#ffffff', stroke: '#e2e8f0', 'stroke-width': 1 }),
      svgEl('path', { d: 'M8.5 14A5.5 5.5 0 0 1 19.5 14Z', fill: '#cd2e3a' }),
      svgEl('path', { d: 'M8.5 14A5.5 5.5 0 0 0 19.5 14Z', fill: '#0047a0' }),
      svgEl('circle', { cx: 11.25, cy: 14, r: 2.75, fill: '#cd2e3a' }),
      svgEl('circle', { cx: 16.75, cy: 14, r: 2.75, fill: '#0047a0' }),
      svgEl('path', {
        d: 'M5.5 7.5L8 5M6.8 8.8L9.3 6.3M20 5L22.5 7.5M18.7 6.3L21.2 8.8M5.5 20.5L8 23M6.8 19.2L9.3 21.7M20 23L22.5 20.5M18.7 21.7L21.2 19.2',
        stroke: '#111827',
        'stroke-width': 1.25,
        'stroke-linecap': 'round',
      })
    );
  } else {
    const defs = svgEl('defs');
    const clip = svgEl('clipPath', { id: `flag-clip-${marketId}` });
    clip.append(svgEl('circle', { cx: 14, cy: 14, r: 14 }));
    defs.append(clip);
    svg.append(defs);

    const g = svgEl('g', { 'clip-path': `url(#flag-clip-${marketId})` });
    g.append(
      svgEl('rect', { x: 0, y: 0, width: 28, height: 28, fill: '#012169' }),
      svgEl('path', { d: 'M0 0L14 14M14 0L0 14', stroke: '#ffffff', 'stroke-width': 2.4 }),
      svgEl('path', { d: 'M0 0L14 14M14 0L0 14', stroke: '#c8102e', 'stroke-width': 1.1 }),
      svgEl('path', { d: 'M7 0V14M0 7H14', stroke: '#ffffff', 'stroke-width': 3.6 }),
      svgEl('path', { d: 'M7 0V14M0 7H14', stroke: '#c8102e', 'stroke-width': 2 })
    );
    const starColor = marketId === 'australia' ? '#ffffff' : '#e11d48';
    const starStroke = marketId === 'australia' ? 'none' : '#ffffff';
    [
      [21, 7, 1.5],
      [23.5, 13, 1.4],
      [18.5, 13.5, 1.3],
      [21, 20.5, 1.6],
    ].forEach(([cx, cy, r]) => {
      g.append(svgEl('circle', { cx, cy, r, fill: starColor, stroke: starStroke, 'stroke-width': starStroke === 'none' ? 0 : 0.65 }));
    });
    svg.append(g);
  }
  return svg;
}

function createLandmarkSilhouetteSvg(marketId) {
  const svg = svgEl('svg', { class: 'data-los-landmark', viewBox: '0 0 120 96', 'aria-hidden': 'true' });
  if (marketId === 'japan') {
    svg.append(
      svgEl('path', { d: 'M10 96 Q35 76 62 84 T120 76 L120 96 Z', fill: 'currentColor', opacity: '0.35' }),
      svgEl('path', {
        d: 'M78 12 L80 22 L76 22 Z M62 28 Q78 23 94 28 L88 32 L68 32 Z M58 42 Q78 36 98 42 L91 46 L65 46 Z M54 56 Q78 49 102 56 L94 61 L62 61 Z M50 71 Q78 63 106 71 L96 76 L60 76 Z M66 32 H90 V88 H66 Z',
        fill: 'currentColor',
        opacity: '0.55',
      })
    );
  } else if (marketId === 'south-korea') {
    svg.append(
      svgEl('path', { d: 'M6 96 Q36 66 68 74 T120 68 L120 96 Z', fill: 'currentColor', opacity: '0.45' }),
      svgEl('path', {
        d: 'M85 10 H87 V28 H85 Z M77 28 H95 L93 36 H79 Z M74 36 H98 V43 H74 Z M82 43 H90 V84 H82 Z',
        fill: 'currentColor',
        opacity: '0.6',
      })
    );
  } else if (marketId === 'australia') {
    svg.append(
      svgEl('path', {
        d: 'M14 82 Q36 42 54 82 Z M44 82 Q64 26 84 82 Z M72 82 Q92 40 108 82 Z M8 82 H120 V96 H8 Z',
        fill: 'currentColor',
        opacity: '0.52',
      })
    );
  } else {
    svg.append(
      svgEl('path', { d: 'M8 96 Q38 66 72 76 T120 72 L120 96 Z', fill: 'currentColor', opacity: '0.45' }),
      svgEl('path', {
        d: 'M84 6 H86 V26 H84 Z M78 26 H92 L95 36 H75 Z M80 36 H90 V42 H80 Z M82 42 H88 L91 84 H79 Z',
        fill: 'currentColor',
        opacity: '0.6',
      })
    );
  }
  return svg;
}

function renderLosPastelCards() {
  if (!losPastelGridEl) return;
  const order = ['japan', 'south-korea', 'australia', 'new-zealand'];
  const frag = document.createDocumentFragment();

  order.forEach((id) => {
    const market = MARKETS_DATA.find((m) => m.id === id);
    if (!market) return;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `data-los-pastel-card data-los-pastel-card--${market.id}`;
    card.dataset.marketId = market.id;
    card.title = `Select ${market.name} Market Brief`;

    const head = document.createElement('div');
    head.className = 'data-los-pastel-head';
    const nameEl = document.createElement('span');
    nameEl.className = 'data-los-pastel-name';
    nameEl.textContent = market.name;
    head.append(createCircularFlagSvg(market.id), nameEl);

    const valueRow = document.createElement('div');
    valueRow.className = 'data-los-pastel-val-row';
    const numEl = document.createElement('strong');
    numEl.className = 'data-los-pastel-val';
    numEl.textContent = nfDec.format(market.los2025);
    const unitEl = document.createElement('span');
    unitEl.className = 'data-los-pastel-unit';
    unitEl.textContent = 'Days';
    valueRow.append(numEl, unitEl);

    card.append(head, valueRow, createLandmarkSilhouetteSvg(market.id));
    card.addEventListener('mouseenter', () => setHoveredMarket(market.id));
    card.addEventListener('mouseleave', () => setHoveredMarket(null));
    card.addEventListener('click', () => selectMarket(market.id));

    frag.append(card);
  });

  losPastelGridEl.replaceChildren(frag);
}

function renderHorizontalMetric(container, sortedMarkets, valueKey, maxVal, formatter) {
  if (!container) return;
  const frag = document.createDocumentFragment();

  sortedMarkets.forEach((market, rank) => {
    const row = document.createElement('div');
    row.className = 'data-hbar-row';
    row.dataset.marketId = market.id;

    const top = document.createElement('div');
    top.className = 'data-hbar-meta';

    const nameWrap = document.createElement('span');
    nameWrap.className = 'data-hbar-name';

    const rankBadge = document.createElement('span');
    rankBadge.className = 'data-rank-badge';
    rankBadge.textContent = `#${rank + 1}`;

    const dot = document.createElement('span');
    dot.className = 'data-series-dot';
    dot.style.backgroundColor = marketColor(market);

    nameWrap.append(rankBadge, dot, document.createTextNode(market.name));

    const valEl = document.createElement('strong');
    valEl.className = 'data-hbar-val';
    valEl.textContent = formatter(market[valueKey]);

    top.append(nameWrap, valEl);

    const track = document.createElement('div');
    track.className = 'data-hbar-track';

    const fill = document.createElement('div');
    fill.className = 'data-hbar-fill';
    const pct = Math.max(8, (market[valueKey] / maxVal) * 100);
    fill.style.inlineSize = `${pct.toFixed(1)}%`;
    fill.style.backgroundColor = marketColor(market);
    track.append(fill);

    row.append(top, track);
    row.addEventListener('mouseenter', () => setHoveredMarket(market.id));
    row.addEventListener('mouseleave', () => setHoveredMarket(null));
    row.addEventListener('click', () => selectMarket(market.id));

    frag.append(row);
  });

  container.replaceChildren(frag);
}

function renderLosAndAspa() {
  renderLosPastelCards();
  const byLos = [...MARKETS_DATA].sort((a, b) => b.los2025 - a.los2025);
  const byAspa = [...MARKETS_DATA].sort((a, b) => b.aspa2025 - a.aspa2025);

  renderHorizontalMetric(losChartEl, byLos, 'los2025', 12, (v) => `${nfDec.format(v)} days`);
  renderHorizontalMetric(aspaChartEl, byAspa, 'aspa2025', 1800, (v) => nfUsd.format(v));
  setHoveredMarket(null);
}

/* ==========================================================================
   5. Market-Specific B2B Intelligence (Gateways, Trends & Opportunities)
   ========================================================================== */
function createRankedListCard(titleText, badgeText, items) {
  const card = document.createElement('article');
  card.className = 'data-card data-insight-card';

  const head = document.createElement('div');
  head.className = 'data-insight-head';
  const badge = document.createElement('span');
  badge.className = 'data-metric-badge';
  badge.textContent = badgeText;
  const h3 = document.createElement('h3');
  h3.textContent = titleText;
  head.append(badge, h3);

  const ol = document.createElement('ol');
  ol.className = 'data-ranked-list';
  items.forEach((item) => {
    const li = document.createElement('li');
    const lbl = document.createElement('span');
    lbl.textContent = item.label;
    const val = document.createElement('strong');
    val.textContent = nfInt.format(item.value);
    li.append(lbl, val);
    ol.append(li);
  });

  card.append(head, ol);
  return card;
}

function renderB2BMarketInsights() {
  if (!b2bInsightsEl) return;
  const m = getSelectedMarketObj();
  const frag = document.createDocumentFragment();

  if (!m) {
    // Regional Overview: show 4 concise market cards with B2B takeaways
    const grid = document.createElement('div');
    grid.className = 'data-market-cards';
    MARKETS_DATA.forEach((market) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'data-card data-market-summary-card';
      card.dataset.marketId = market.id;

      const head = document.createElement('div');
      head.className = 'data-ms-head';
      const dot = document.createElement('span');
      dot.className = 'data-series-dot data-series-dot--lg';
      dot.style.backgroundColor = marketColor(market);
      const title = document.createElement('h3');
      title.textContent = market.name;
      const code = document.createElement('span');
      code.className = 'data-ms-code';
      code.textContent = market.code;
      head.append(dot, title, code);

      const dl = document.createElement('dl');
      dl.className = 'data-ms-metrics';
      const addRow = (l, v) => {
        const w = document.createElement('div');
        const dt = document.createElement('dt');
        dt.textContent = l;
        const dd = document.createElement('dd');
        dd.textContent = v;
        w.append(dt, dd);
        dl.append(w);
      };
      const peak = getPeakMonth(market.arrivals2026);
      addRow('2026 YTD Arrivals', nfInt.format(sumArrivals(market.arrivals2026)));
      addRow('Peak Season', `${peak.month.short} (${nfInt.format(peak.value)})`);
      addRow('Length of Stay', `${nfDec.format(market.los2025)} days`);
      addRow('Avg. Spend / Arrival', nfUsd.format(market.aspa2025));

      const hint = document.createElement('span');
      hint.className = 'data-ms-hint';
      hint.textContent = `Open ${market.name} Brief →`;

      card.append(head, dl, hint);
      card.addEventListener('click', () => {
        selectMarket(market.id);
        document.getElementById('main-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      grid.append(card);
    });
    frag.append(grid);
    b2bInsightsEl.replaceChildren(frag);
    return;
  }

  // Single-Market B2B Intelligence Grid
  const grid = document.createElement('div');
  grid.className = 'data-insights-grid';

  // Left: Market-Specific Opportunities Card
  const oppCard = document.createElement('article');
  oppCard.className = 'data-card data-insight-card';
  const oppHead = document.createElement('div');
  oppHead.className = 'data-insight-head';
  const oppBadge = document.createElement('span');
  oppBadge.className = 'data-metric-badge data-metric-badge--gold';
  oppBadge.textContent = `${m.name} · B2B Takeaways`;
  const oppTitle = document.createElement('h3');
  oppTitle.textContent = m.b2bHeadline;
  oppHead.append(oppBadge, oppTitle);

  const oppList = document.createElement('ul');
  oppList.className = 'data-opp-list';
  m.b2bHighlights.forEach((h) => {
    const li = document.createElement('li');
    const st = document.createElement('strong');
    st.textContent = h.title;
    const p = document.createElement('p');
    p.textContent = h.detail;
    li.append(st, p);
    oppList.append(li);
  });
  oppCard.append(oppHead, oppList);
  grid.append(oppCard);

  // Right: Gateways & Destinations (AU/NZ) OR Travel Trends (KR)
  if (m.topGateways2026 && m.topDestinations2026) {
    const stack = document.createElement('div');
    stack.className = 'data-insight-stack';
    stack.append(
      createRankedListCard('Top 5 Entry Gateways (Jan–Oct 2026)', 'Connectivity', m.topGateways2026),
      createRankedListCard('Top 5 Destinations (Jan–Oct 2026)', 'Where Visitors Go', m.topDestinations2026)
    );
    grid.append(stack);
  } else if (m.trends2027) {
    const trendCard = document.createElement('article');
    trendCard.className = 'data-card data-insight-card';
    const tHead = document.createElement('div');
    tHead.className = 'data-insight-head';
    const tBadge = document.createElement('span');
    tBadge.className = 'data-metric-badge';
    tBadge.textContent = '2027 Travel Trends · Korea Herald';
    const tTitle = document.createElement('h3');
    tTitle.textContent = 'South Korean Traveler Preferences';
    tHead.append(tBadge, tTitle);

    const tList = document.createElement('ul');
    tList.className = 'data-trend-list';
    m.trends2027.forEach((tr) => {
      const li = document.createElement('li');
      const top = document.createElement('div');
      top.className = 'data-trend-top';
      const lbl = document.createElement('strong');
      lbl.textContent = tr.label;
      const stat = document.createElement('span');
      stat.className = 'data-trend-stat';
      stat.textContent = tr.stat;
      top.append(lbl, stat);
      const note = document.createElement('p');
      note.textContent = tr.note;
      li.append(top, note);
      tList.append(li);
    });
    trendCard.append(tHead, tList);
    grid.append(trendCard);
  }

  frag.append(grid);
  b2bInsightsEl.replaceChildren(frag);
}

/* ==========================================================================
   6. Mode Switcher & Theme Observer
   ========================================================================== */
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.chartMode;
    if (!mode || mode === state.chartMode) return;
    state.chartMode = mode;
    modeButtons.forEach((b) => {
      const active = b.dataset.chartMode === mode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderArrivalsChart();
  });
});

function renderAllChartViews() {
  renderFilters();
  renderArrivalsChart();
  renderLosAndAspa();
}

const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
if (metaColorScheme) {
  new MutationObserver(() => {
    renderAllChartViews();
    renderB2BMarketInsights();
  }).observe(metaColorScheme, { attributes: true, attributeFilter: ['content'] });
}

// Initial Render
renderTable();
selectMarket(state.selectedMarket);
