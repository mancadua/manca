import { applyImageFit, getNews, renderFormattedText, stripFormatting } from './content-store.js';
import { t } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createCalendarSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('aria-hidden', 'true');

  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('x', '2');
  rect.setAttribute('y', '3');
  rect.setAttribute('width', '12');
  rect.setAttribute('height', '11');
  rect.setAttribute('rx', '2');
  rect.setAttribute('fill', 'none');
  rect.setAttribute('stroke', 'currentColor');
  rect.setAttribute('stroke-width', '1.4');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M2 6.5H14M5.2 1.8V4.2M10.8 1.8V4.2');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.4');
  path.setAttribute('stroke-linecap', 'round');

  svg.append(rect, path);
  return svg;
}

function createArrowSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 18 18');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M3.75 9H14.25M10 4.75L14.25 9L10 13.25');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.7');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');

  svg.append(path);
  return svg;
}

const spotlightWrap = document.getElementById('news-spotlight');
const directoryGrid = document.getElementById('news-directory-grid');
const filterContainer = document.getElementById('news-filters');
const filterStatus = document.getElementById('news-filter-status');

function buildSpotlightCard(item) {
  const article = document.createElement('article');
  article.className = 'news-spotlight-card';

  const media = document.createElement('div');
  media.className = 'news-spotlight-media';
  const img = document.createElement('img');
  img.src = item.heroImage || item.image;
  img.alt = item.alt;
  img.width = 800;
  img.height = 500;
  img.fetchPriority = 'high';
  applyImageFit(img, item.heroImageFit || item.imageFit);
  media.append(img);

  const body = document.createElement('div');
  body.className = 'news-spotlight-body';

  const meta = document.createElement('div');
  meta.className = 'news-meta-badges';

  const badge = document.createElement('span');
  badge.className = 'news-category-badge';
  badge.textContent = t(item.category);

  const dateEl = document.createElement('p');
  dateEl.className = 'news-inline-date';
  const time = document.createElement('time');
  time.dateTime = item.dateIso;
  time.textContent = t(item.dateLabel);
  dateEl.append(createCalendarSvg(), time);

  meta.append(badge, dateEl);

  const h2 = document.createElement('h2');
  const link = document.createElement('a');
  link.className = 'card-link';
  link.href = item.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = t(item.title);
  h2.append(link);

  const summary = document.createElement('div');
  summary.className = 'news-spotlight-summary rich-text-block';
  if (item.richSummary) {
    renderFormattedText(summary, t(item.richSummary));
  } else {
    const p = document.createElement('p');
    p.textContent = t(item.summary);
    summary.append(p);
  }

  const footer = document.createElement('div');
  footer.className = 'news-card-cta';
  const ctaSpan = document.createElement('span');
  ctaSpan.textContent = t('Read on Kemenpar.go.id');
  footer.append(ctaSpan, createArrowSvg());

  body.append(meta, h2, summary, footer);
  article.append(media, body);
  return article;
}

function buildDirectoryCard(item) {
  const article = document.createElement('article');
  article.className = 'news-directory-card';

  const media = document.createElement('div');
  media.className = 'news-directory-media';
  const img = document.createElement('img');
  img.src = item.image;
  img.alt = item.alt;
  img.width = 640;
  img.height = 400;
  img.loading = 'lazy';
  applyImageFit(img, item.imageFit);
  const badge = document.createElement('span');
  badge.className = 'news-directory-badge';
  badge.textContent = t(item.category);
  media.append(img, badge);

  const body = document.createElement('div');
  body.className = 'news-directory-body';

  const dateEl = document.createElement('p');
  dateEl.className = 'news-inline-date';
  const time = document.createElement('time');
  time.dateTime = item.dateIso;
  time.textContent = `${t(item.dateLabel)} · ${t(item.market)}`;
  dateEl.append(createCalendarSvg(), time);

  const h3 = document.createElement('h3');
  const link = document.createElement('a');
  link.className = 'card-link';
  link.href = item.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = t(item.title);
  h3.append(link);

  const summary = document.createElement('p');
  summary.className = 'news-directory-summary';
  summary.textContent = stripFormatting(t(item.richSummary || item.summary));

  const footer = document.createElement('div');
  footer.className = 'news-card-cta';
  const ctaSpan = document.createElement('span');
  ctaSpan.textContent = t('Read on Kemenpar.go.id');
  footer.append(ctaSpan, createArrowSvg());

  body.append(dateEl, h3, summary, footer);
  article.append(media, body);
  return article;
}

function buildMoreNewsCard() {
  const article = document.createElement('article');
  article.className = 'news-more-card';

  const icon = document.createElement('span');
  icon.className = 'news-more-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.append(createArrowSvg());

  const kicker = document.createElement('p');
  kicker.className = 'news-more-kicker';
  kicker.textContent = t('OFFICIAL PORTAL');

  const h3 = document.createElement('h3');
  const link = document.createElement('a');
  link.className = 'card-link';
  link.href = 'https://kemenpar.go.id/news';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = t('More News');
  h3.append(link);

  const desc = document.createElement('p');
  desc.className = 'news-more-desc';
  desc.textContent = t(
    'Explore the complete archive of press releases, tourism statistics, and international updates on the official Ministry of Tourism portal.'
  );

  const cta = document.createElement('span');
  cta.className = 'news-more-cta';
  const ctaText = document.createElement('span');
  ctaText.textContent = t('Visit kemenpar.go.id/news');
  cta.append(ctaText, createArrowSvg());

  article.append(icon, kicker, h3, desc, cta);
  return article;
}

let currentNewsFilter = 'all';

function renderNews(filter = 'all') {
  if (!directoryGrid || !spotlightWrap) return;
  currentNewsFilter = filter;

  const allNews = getNews();
  const allBtn = filterContainer?.querySelector('button[data-news-filter="all"]');
  if (allBtn) {
    allBtn.textContent = `${t('All News')} (${allNews.length})`;
  }

  const filtered =
    filter === 'all'
      ? allNews
      : allNews.filter((item) => item.categorySlug === filter);

  if (filterStatus) {
    filterStatus.textContent = t('Showing {count} news articles.', { count: filtered.length });
  }

  if (filter === 'all' && filtered.length > 0) {
    spotlightWrap.hidden = false;
    spotlightWrap.replaceChildren(buildSpotlightCard(filtered[0]));
    const rest = filtered.slice(1);
    directoryGrid.replaceChildren(...rest.map(buildDirectoryCard), buildMoreNewsCard());
  } else {
    spotlightWrap.hidden = true;
    spotlightWrap.replaceChildren();
    directoryGrid.replaceChildren(...filtered.map(buildDirectoryCard), buildMoreNewsCard());
  }
}

filterContainer?.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-news-filter]');
  if (!btn) return;
  const selected = btn.dataset.newsFilter || 'all';
  for (const pill of filterContainer.querySelectorAll('button[data-news-filter]')) {
    const active = pill === btn;
    pill.classList.toggle('is-active', active);
    pill.setAttribute('aria-pressed', String(active));
  }
  renderNews(selected);
});

window.addEventListener('wi:langchange', () => {
  renderNews(currentNewsFilter);
});

window.addEventListener('storage', () => {
  renderNews(currentNewsFilter);
});

renderNews('all');
