import { INDONESIA_MAP } from './map-data.js';
import { initI18n, setLang, t, formatMonthYear, formatHumanDate as formatLocalizedDate } from './i18n.js';
import { applyImageFit, formatBadgeDate, getEvents, getNews, getRegistrationStatusInfo, hasCustomEvents, stripFormatting } from './content-store.js';
import { initTheme } from './theme.js';

initTheme();

// Conditional Popover API polyfill per Modern Web Guidance
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
}

/* ==========================================================================
   1. Responsive Site Navigation (Width-measured inline vs popover layout)
   ========================================================================== */
const siteHeader = document.getElementById('site-header');
const headerInner = siteHeader?.querySelector('.header-inner');
const menuButton = document.getElementById('menu-button');
const siteMenu = document.getElementById('site-menu');

let lastHeaderWidth = 0;

function syncNavbarLayout(forceMeasure = false) {
  if (!siteHeader || !headerInner || !siteMenu || !menuButton) return;

  const currentWidth = headerInner.clientWidth;
  const currentlyWide = siteHeader.classList.contains('is-wide');

  // While collapsed, only re-measure if header grew (avoids resize thrashing)
  if (!forceMeasure && !currentlyWide && currentWidth <= lastHeaderWidth) {
    lastHeaderWidth = currentWidth;
    return;
  }
  lastHeaderWidth = currentWidth;

  const wasOpen =
    !currentlyWide &&
    siteMenu.hasAttribute('popover') &&
    siteMenu.matches(':popover-open');

  siteHeader.classList.remove('is-narrow');
  siteHeader.classList.add('is-measuring', 'is-wide');
  const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth && window.innerWidth >= 760;

  if (fitsInline) {
    siteHeader.classList.remove('is-narrow');
    siteMenu.removeAttribute('popover');
    menuButton.setAttribute('aria-expanded', 'false');
  } else {
    siteHeader.classList.remove('is-wide');
    siteHeader.classList.add('is-narrow');
    if (!siteMenu.hasAttribute('popover')) {
      siteMenu.setAttribute('popover', 'auto');
    }
    if (wasOpen && typeof siteMenu.showPopover === 'function') {
      try {
        siteMenu.showPopover();
      } catch {
        // Ignore if state changed mid-frame
      }
    }
  }

  requestAnimationFrame(() => {
    siteHeader.classList.remove('is-measuring');
  });
}

if (siteHeader && headerInner && siteMenu) {
  syncNavbarLayout(true);

  const navObserver = new ResizeObserver(() => syncNavbarLayout(false));
  navObserver.observe(siteHeader);

  window.addEventListener('resize', () => syncNavbarLayout(true));

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => syncNavbarLayout(true));
  }

  siteMenu.addEventListener('toggle', (event) => {
    const isOpen = event.newState === 'open';
    if (menuButton) {
      menuButton.setAttribute('aria-expanded', String(isOpen));
    }
    if (!siteHeader.classList.contains('is-wide')) {
      if (isOpen) {
        // Auto-expand active dropdown group on mobile so current subpage is immediately visible
        siteMenu.querySelectorAll('.nav-dropdown').forEach((dd) => {
          const hasActiveChild = Boolean(dd.querySelector('a[aria-current="page"]'));
          const trigger = dd.querySelector('.nav-dropdown-trigger');
          const menu = dd.querySelector('.nav-dropdown-menu');
          dd.classList.toggle('is-open', hasActiveChild);
          if (trigger) trigger.setAttribute('aria-expanded', String(hasActiveChild));
          if (menu) menu.hidden = !hasActiveChild;
        });
      } else {
        closeAllNavDropdowns();
      }
    }
    syncHeaderPopoverState();
  });

  // Close mobile popover menu when selecting an anchor link inside it
  siteMenu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link && siteMenu.hasAttribute('popover') && siteMenu.matches(':popover-open')) {
      siteMenu.hidePopover?.();
    }
  });
}

function syncHeaderScrollState() {
  if (!siteHeader) return;
  const top = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
  siteHeader.classList.toggle('is-scrolled', top > 12);
}

function syncHeaderPopoverState() {
  if (!siteHeader) return;
  const openPopovers = siteHeader.querySelectorAll('[popover]');
  let anyOpen = false;
  for (const el of openPopovers) {
    if (el.matches(':popover-open') || el.classList.contains(':popover-open')) {
      anyOpen = true;
      break;
    }
  }
  siteHeader.classList.toggle('has-open-popover', anyOpen);
}

if (siteHeader) {
  syncHeaderScrollState();
  window.addEventListener('scroll', syncHeaderScrollState, { passive: true });
  document.addEventListener('scroll', syncHeaderScrollState, { capture: true, passive: true });
}

/* Primary Nav Dropdown (About -> About Us & Feedback) */
const navDropdowns = document.querySelectorAll('.nav-dropdown');
function closeAllNavDropdowns() {
  navDropdowns.forEach((dd) => {
    const trigger = dd.querySelector('.nav-dropdown-trigger');
    const menu = dd.querySelector('.nav-dropdown-menu');
    dd.classList.remove('is-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (menu) menu.hidden = true;
  });
}

navDropdowns.forEach((dd) => {
  const trigger = dd.querySelector('.nav-dropdown-trigger');
  const menu = dd.querySelector('.nav-dropdown-menu');
  if (!trigger || !menu) return;

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = menu.hidden;
    closeAllNavDropdowns();
    if (willOpen) {
      dd.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      menu.hidden = false;
    }
  });
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.nav-dropdown')) {
    closeAllNavDropdowns();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeAllNavDropdowns();
  }
});

/* ==========================================================================
   2. Floating Header Popover (Language) + Anchor Fallback
   ========================================================================== */
function wireFloatingPopover(triggerId, popoverId) {
  const trigger = document.getElementById(triggerId);
  const popover = document.getElementById(popoverId);
  if (!trigger || !popover) return;

  popover.addEventListener('toggle', (event) => {
    const isOpen = event.newState === 'open';
    trigger.setAttribute('aria-expanded', String(isOpen));
    syncHeaderPopoverState();

    // JS coordinate fallback when CSS Anchor Positioning `position-area` is unsupported
    if (isOpen && !CSS.supports('position-area', 'block-end')) {
      const tRect = trigger.getBoundingClientRect();
      const pRect = popover.getBoundingClientRect();
      let top = tRect.bottom + 8;
      if (top + pRect.height > window.innerHeight - 12) {
        top = Math.max(12, tRect.top - pRect.height - 8);
      }
      const left = Math.min(
        Math.max(12, tRect.left),
        Math.max(12, window.innerWidth - pRect.width - 12)
      );
      popover.style.insetBlockStart = `${top}px`;
      popover.style.insetInlineStart = `${left}px`;
    }
  });
}

wireFloatingPopover('lang-trigger', 'lang-popover');

// Language option switcher
const langOptions = document.getElementById('lang-options');
const currentLangCode = document.getElementById('current-lang-code');
const langTrigger = document.getElementById('lang-trigger');
const langPopover = document.getElementById('lang-popover');

if (langOptions && currentLangCode && langTrigger) {
  langOptions.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-lang]');
    if (!btn) return;
    const code = btn.dataset.lang;
    setLang(code);
    langPopover?.hidePopover?.();
  });
}

/* ==========================================================================
   3. Focus Region Market Cards Interactive Insight Bar (Home)
   ========================================================================== */
const marketCards = document.querySelectorAll('#focus-region .market-card');
const marketBar = document.getElementById('market-detail-bar');
const marketTitle = document.getElementById('market-detail-title');
const marketDesc = document.getElementById('market-detail-desc');
const marketClose = document.getElementById('market-detail-close');

for (const card of marketCards) {
  card.addEventListener('click', () => {
    const isAlreadyActive = card.classList.contains('is-active');
    for (const c of marketCards) {
      c.classList.remove('is-active');
      c.setAttribute('aria-pressed', 'false');
    }
    if (isAlreadyActive) {
      if (marketBar) marketBar.hidden = true;
      return;
    }
    card.classList.add('is-active');
    card.setAttribute('aria-pressed', 'true');
    if (marketBar && marketTitle && marketDesc) {
      marketTitle.textContent = card.dataset.market || '';
      marketDesc.textContent = card.dataset.highlight || '';
      marketBar.hidden = false;
    }
  });
}

marketClose?.addEventListener('click', () => {
  if (marketBar) marketBar.hidden = true;
  for (const c of marketCards) {
    c.classList.remove('is-active');
    c.setAttribute('aria-pressed', 'false');
  }
});

window.addEventListener('wi:langchange', () => {
  if (!marketBar || marketBar.hidden) return;
  const activeCard = document.querySelector('#focus-region .market-card.is-active');
  if (activeCard && marketTitle && marketDesc) {
    marketTitle.textContent = activeCard.dataset.market || '';
    marketDesc.textContent = activeCard.dataset.highlight || '';
  }
});

/* ==========================================================================
   4. Interactive Event Calendar (Defaults to April 2027)
   ========================================================================== */
const EVENTS_CATALOG = {
  'sm-japan': {
    type: 'sales-mission',
    date: 'March 2027',
    title: 'Japan Market Sales Mission',
    description: 'Business matching and networking with Japanese travel partners in Tokyo.',
    image: 'assets/images/event-tokyo.jpg',
    alt: 'Tokyo skyline with Tokyo Tower and cherry blossoms',
    href: 'event-detail?slug=sales-mission-pasar-jepang'
  },
  'sm-korea': {
    type: 'sales-mission',
    date: 'March 2027',
    title: 'South Korea Market Sales Mission',
    description: 'Connecting Indonesian tourism sellers with South Korean buyers in Seoul.',
    image: 'assets/images/event-seoul.jpg',
    alt: 'Namsan Seoul Tower overlooking Seoul',
    href: 'event-detail?slug=sales-mission-pasar-korea'
  },
  'sm-aus-nz': {
    type: 'sales-mission',
    date: '1–9 Apr 2027',
    title: 'Australia & New Zealand Sales Mission',
    description: 'Business matching and networking across Auckland & Melbourne.',
    image: 'assets/images/event-melbourne.jpg',
    alt: 'Melbourne skyline and Yarra River waterfront at golden hour',
    href: 'event-detail?slug=sales-mission-pasar-australia-selandia-baru'
  },
  'auckland-travel-show': {
    type: 'bursa-pariwisata',
    date: '3–4 Apr 2027',
    title: 'Auckland Travel Show',
    description: 'Showcasing Indonesia’s best destinations alongside 60+ global exhibitors.',
    image: 'assets/images/event-auckland.jpg',
    alt: 'Auckland city skyline and Sky Tower along Waitemata Harbour',
    href: 'event-detail?slug=auckland-travel-show'
  },
  'sm-china-1': {
    type: 'sales-mission',
    date: 'May 2027',
    title: 'China Market Sales Mission 1',
    description: 'Strategic sellers & buyers networking session for the Shanghai market.',
    image: 'assets/images/event-shanghai.jpg',
    alt: 'Shanghai skyline viewed from The Bund',
    href: 'event-detail?slug=sales-mission-pasar-tiongkok-1'
  },
  'seoul-sitf': {
    type: 'bursa-pariwisata',
    date: '13–16 May 2027',
    title: 'Seoul International Travel Fair (SITF)',
    description: 'South Korea’s largest annual travel fair featuring 40 countries and 423 global stakeholders.',
    image: 'assets/images/event-seoul-sitf.jpg',
    alt: 'Seoul modern Gangnam and Jamsil skyline along the Han River',
    href: 'event-detail?slug=seoul-international-travel-fair-sitf'
  },
  'drt-shanghai': {
    type: 'bursa-pariwisata',
    date: '14–16 May 2027',
    title: 'DRT Show Shanghai',
    description: 'Asia’s premier specialized marine and diving tourism expo in Shanghai.',
    image: 'assets/images/event-shanghai-drt.jpg',
    alt: 'Shanghai Pudong waterfront illuminated along the Huangpu River',
    href: 'event-detail?slug=drt-show-shanghai'
  },
  'sm-china-2': {
    type: 'sales-mission',
    date: 'August / September 2027',
    title: 'China Market Sales Mission 2',
    description: 'B2B networking and trade partnerships across Shenzhen & Chengdu.',
    image: 'assets/images/event-shenzhen-chengdu.jpg',
    alt: 'Modern Shenzhen Bay waterfront skyline',
    href: 'event-detail?slug=sales-mission-pasar-tiongkok-2'
  },
  'sm-taiwan': {
    type: 'sales-mission',
    date: 'September 2027',
    title: 'Taiwan Market Sales Mission',
    description: 'Connecting Indonesian tourism sellers with potential trade partners in Taipei.',
    image: 'assets/images/event-taipei.jpg',
    alt: 'Taipei 101 skyscraper and city skyline at sunset',
    href: 'event-detail?slug=sales-mission-pasar-taiwan'
  },
  'sm-australia-2': {
    type: 'sales-mission',
    date: 'September 2027',
    title: 'Australia Market Sales Mission 2',
    description: 'Expanding bilateral travel partnerships and buyer networks in Sydney.',
    image: 'assets/images/event-sydney.jpg',
    alt: 'Sydney Opera House and Harbour Bridge at sunset',
    href: 'event-detail?slug=sales-mission-pasar-australia-2'
  },
  'tej-tokyo': {
    type: 'bursa-pariwisata',
    date: '23–26 Sep 2027',
    title: 'Tourism Expo Japan (TEJ)',
    description: 'Asia’s flagship international tourism exhibition uniting 74 countries in Tokyo.',
    image: 'assets/images/event-tokyo-tej.jpg',
    alt: 'Tokyo Bay and Rainbow Bridge waterfront skyline',
    href: 'event-detail?slug=tourism-expo-japan-tej'
  },
  'luxperience-sydney': {
    type: 'bursa-pariwisata',
    date: '12–14 Oct 2027',
    title: 'Luxperience',
    description: 'Annual premium luxury travel exhibition connecting bespoke buyers in Sydney.',
    image: 'assets/images/event-sydney-luxperience.jpg',
    alt: 'Sydney Harbour Bridge and skyline at twilight',
    href: 'event-detail?slug=luxperience'
  }
};

const CALENDAR_EVENTS = {
  '2027-03-01': {
    type: 'sales-mission',
    title: 'Japan Market Sales Mission (Tokyo) & South Korea Market Sales Mission (Seoul)',
    items: [
      { id: 'sm-japan', date: '1 Mar 2027 · Tokyo, Japan' },
      { id: 'sm-korea', date: '1 Mar 2027 · Seoul, South Korea' }
    ]
  },
  '2027-04-01': {
    type: 'sales-mission',
    title: 'Australia & New Zealand Sales Mission — Auckland (Option 1)',
    items: [{ id: 'sm-aus-nz', date: '1 Apr 2027 · Auckland (Option 1)' }]
  },
  '2027-04-03': {
    type: 'bursa-pariwisata',
    title: 'Auckland Travel Show — Auckland, New Zealand (Day 1)',
    items: [{ id: 'auckland-travel-show', date: '3 Apr 2027 · Day 1 — Auckland' }]
  },
  '2027-04-04': {
    type: 'bursa-pariwisata',
    title: 'Auckland Travel Show — Auckland, New Zealand (Day 2)',
    items: [{ id: 'auckland-travel-show', date: '4 Apr 2027 · Day 2 — Auckland' }]
  },
  '2027-04-06': {
    type: 'sales-mission',
    title: 'Australia & New Zealand Sales Mission — Auckland (Option 2)',
    items: [{ id: 'sm-aus-nz', date: '6 Apr 2027 · Auckland (Option 2)' }]
  },
  '2027-04-08': {
    type: 'sales-mission',
    title: 'Australia & New Zealand Sales Mission — Melbourne (Option 1)',
    items: [{ id: 'sm-aus-nz', date: '8 Apr 2027 · Melbourne (Option 1)' }]
  },
  '2027-04-09': {
    type: 'sales-mission',
    title: 'Australia & New Zealand Sales Mission — Melbourne (Option 2)',
    items: [{ id: 'sm-aus-nz', date: '9 Apr 2027 · Melbourne (Option 2)' }]
  },
  '2027-05-01': {
    type: 'sales-mission',
    title: 'China Market Sales Mission 1 — Shanghai, China',
    items: [{ id: 'sm-china-1', date: '1 May 2027 · Shanghai, China' }]
  },
  '2027-05-13': {
    type: 'bursa-pariwisata',
    title: 'Seoul International Travel Fair (SITF) — Day 1',
    items: [{ id: 'seoul-sitf', date: '13 May 2027 · Day 1 — Seoul' }]
  },
  '2027-05-14': {
    type: 'bursa-pariwisata',
    title: 'Seoul International Travel Fair (SITF) & DRT Show Shanghai',
    items: [
      { id: 'seoul-sitf', date: '14 May 2027 · Day 2 — Seoul' },
      { id: 'drt-shanghai', date: '14 May 2027 · Day 1 — Shanghai' }
    ]
  },
  '2027-05-15': {
    type: 'bursa-pariwisata',
    title: 'Seoul International Travel Fair (SITF) & DRT Show Shanghai',
    items: [
      { id: 'seoul-sitf', date: '15 May 2027 · Day 3 — Seoul' },
      { id: 'drt-shanghai', date: '15 May 2027 · Day 2 — Shanghai' }
    ]
  },
  '2027-05-16': {
    type: 'bursa-pariwisata',
    title: 'Seoul International Travel Fair (SITF) & DRT Show Shanghai',
    items: [
      { id: 'seoul-sitf', date: '16 May 2027 · Day 4 — Seoul' },
      { id: 'drt-shanghai', date: '16 May 2027 · Day 3 — Shanghai' }
    ]
  },
  '2027-08-01': {
    type: 'sales-mission',
    title: 'China Market Sales Mission 2 — Shenzhen & Chengdu, China',
    items: [{ id: 'sm-china-2', date: '1 Aug 2027 · Shenzhen & Chengdu' }]
  },
  '2027-09-01': {
    type: 'sales-mission',
    title: 'Taiwan Market Sales Mission (Taipei) & Australia Market Sales Mission 2 (Sydney)',
    items: [
      { id: 'sm-taiwan', date: '1 Sep 2027 · Taipei, Taiwan' },
      { id: 'sm-australia-2', date: '1 Sep 2027 · Sydney, Australia' }
    ]
  },
  '2027-09-23': {
    type: 'bursa-pariwisata',
    title: 'Tourism Expo Japan (TEJ) — Tokyo, Japan (Day 1)',
    items: [{ id: 'tej-tokyo', date: '23 Sep 2027 · Day 1 — Tokyo' }]
  },
  '2027-09-24': {
    type: 'bursa-pariwisata',
    title: 'Tourism Expo Japan (TEJ) — Tokyo, Japan (Day 2)',
    items: [{ id: 'tej-tokyo', date: '24 Sep 2027 · Day 2 — Tokyo' }]
  },
  '2027-09-25': {
    type: 'bursa-pariwisata',
    title: 'Tourism Expo Japan (TEJ) — Tokyo, Japan (Day 3)',
    items: [{ id: 'tej-tokyo', date: '25 Sep 2027 · Day 3 — Tokyo' }]
  },
  '2027-09-26': {
    type: 'bursa-pariwisata',
    title: 'Tourism Expo Japan (TEJ) — Tokyo, Japan (Day 4)',
    items: [{ id: 'tej-tokyo', date: '26 Sep 2027 · Day 4 — Tokyo' }]
  },
  '2027-10-12': {
    type: 'bursa-pariwisata',
    title: 'Luxperience — Sydney, Australia (Day 1)',
    items: [{ id: 'luxperience-sydney', date: '12 Oct 2027 · Day 1 — Sydney' }]
  },
  '2027-10-13': {
    type: 'bursa-pariwisata',
    title: 'Luxperience — Sydney, Australia (Day 2)',
    items: [{ id: 'luxperience-sydney', date: '13 Oct 2027 · Day 2 — Sydney' }]
  },
  '2027-10-14': {
    type: 'bursa-pariwisata',
    title: 'Luxperience — Sydney, Australia (Day 3)',
    items: [{ id: 'luxperience-sydney', date: '14 Oct 2027 · Day 3 — Sydney' }]
  }
};

const MONTHLY_HIGHLIGHTS = {
  '2027-03': ['sm-japan', 'sm-korea'],
  '2027-04': ['sm-aus-nz', 'auckland-travel-show'],
  '2027-05': ['sm-china-1', 'seoul-sitf', 'drt-shanghai'],
  '2027-08': ['sm-china-2'],
  '2027-09': ['sm-china-2', 'sm-taiwan', 'sm-australia-2', 'tej-tokyo'],
  '2027-10': ['luxperience-sydney']
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

let viewYear = 2027;
let viewMonth = 3; // 0-indexed: 3 = April 2027
let selectedIso = null;

const initialDateParam = new URLSearchParams(window.location.search).get('date');
if (initialDateParam && /^\d{4}-\d{2}-\d{2}$/.test(initialDateParam)) {
  const [y, m] = initialDateParam.split('-').map(Number);
  if (m >= 1 && m <= 12) {
    viewYear = y;
    viewMonth = m - 1;
    selectedIso = initialDateParam;
  }
}

const calMonthLabel = document.getElementById('cal-month-label');
const calDaysGrid = document.getElementById('cal-days');
const calPrevBtn = document.getElementById('cal-prev');
const calNextBtn = document.getElementById('cal-next');

function formatIso(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatHumanDate(iso) {
  return formatLocalizedDate(iso);
}

function renderCalendar() {
  if (!calDaysGrid || !calMonthLabel) return;
  calMonthLabel.textContent = formatMonthYear(viewYear, viewMonth);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const fragment = document.createDocumentFragment();

  // Leading days from previous month
  for (let i = firstWeekday - 1; i >= 0; i--) {
    const dayNum = daysInPrevMonth - i;
    const cell = document.createElement('span');
    cell.className = 'cal-day cal-day--outside';
    cell.textContent = String(dayNum);
    cell.setAttribute('aria-hidden', 'true');
    fragment.append(cell);
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = formatIso(viewYear, viewMonth, day);
    const entry = CALENDAR_EVENTS[iso];
    const isSelected = iso === selectedIso;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cal-day';
    if (isSelected) btn.classList.add('is-selected');
    btn.dataset.iso = iso;

    const labelParts = [`${day} ${MONTH_NAMES[viewMonth]} ${viewYear}`];
    if (entry) labelParts.push(entry.title);
    btn.setAttribute('aria-label', labelParts.join(' — '));
    btn.setAttribute('aria-pressed', String(isSelected));

    const numSpan = document.createElement('span');
    numSpan.className = 'cal-day-num';
    numSpan.textContent = String(day);
    btn.append(numSpan);

    if (entry && !isSelected) {
      const dot = document.createElement('span');
      dot.className = `cal-day-dot cal-dot--${entry.type}`;
      dot.setAttribute('aria-hidden', 'true');
      btn.append(dot);
    }

    fragment.append(btn);
  }

  // Always render 6 full week rows (42 cells) so card height stays identical across every month
  const totalCells = firstWeekday + daysInMonth;
  const trailingCount = 42 - totalCells;
  for (let nextDay = 1; nextDay <= trailingCount; nextDay++) {
    const cell = document.createElement('span');
    cell.className = 'cal-day cal-day--outside';
    cell.textContent = String(nextDay);
    cell.setAttribute('aria-hidden', 'true');
    fragment.append(cell);
  }

  calDaysGrid.replaceChildren(fragment);
}

const highlightsTrack = document.getElementById('highlights-track');
const highlightsControls = document.getElementById('highlights-controls');
const highlightsPrev = document.getElementById('highlights-prev');
const highlightsNext = document.getElementById('highlights-next');
const highlightsIndicator = document.getElementById('highlights-page-indicator');
const highlightsDatePill = document.getElementById('highlights-date-pill');
const highlightsDatePillLabel = document.getElementById('highlights-date-pill-label');

let currentHighlightSlides = 1;
let currentHighlightPage = 0;

function syncHighlightsNav() {
  if (!highlightsTrack || !highlightsControls || !highlightsPrev || !highlightsNext || !highlightsIndicator) return;
  const width = highlightsTrack.clientWidth || 1;
  const page = Math.min(
    currentHighlightSlides - 1,
    Math.max(0, Math.round(highlightsTrack.scrollLeft / width))
  );
  currentHighlightPage = page;
  highlightsPrev.disabled = page <= 0;
  highlightsNext.disabled = page >= currentHighlightSlides - 1;
  highlightsIndicator.textContent = `${page + 1} / ${currentHighlightSlides}`;
}

function getHighlightsForCurrentSelection() {
  const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthIds = MONTHLY_HIGHLIGHTS[monthKey] || [];

  if (selectedIso) {
    const dayEntry = CALENDAR_EVENTS[selectedIso];
    const items = dayEntry
      ? dayEntry.items
          .map((ref) => {
            const base = EVENTS_CATALOG[ref.id];
            return base ? { ...base, date: ref.date || base.date } : null;
          })
          .filter(Boolean)
      : [];
    return { mode: 'date', items, monthHasEvents: monthIds.length > 0 };
  }

  const items = monthIds.map((id) => EVENTS_CATALOG[id]).filter(Boolean);
  return { mode: 'month', items, monthHasEvents: items.length > 0 };
}

function renderHighlights() {
  if (!highlightsTrack) return;

  const { mode, items, monthHasEvents } = getHighlightsForCurrentSelection();
  highlightsTrack.replaceChildren();
  highlightsTrack.scrollLeft = 0;
  currentHighlightPage = 0;

  if (highlightsDatePill && highlightsDatePillLabel) {
    if (selectedIso) {
      const shortDate = formatHumanDate(selectedIso, true);
      highlightsDatePillLabel.textContent = shortDate;
      highlightsDatePill.setAttribute(
        'aria-label',
        `Clear filter for ${formatHumanDate(selectedIso)} and show all ${MONTH_NAMES[viewMonth]} ${viewYear} events`
      );
      highlightsDatePill.hidden = false;
    } else {
      highlightsDatePill.hidden = true;
    }
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';

  if (!items.length) {
    currentHighlightSlides = 1;
    stopHighlightsAutoSlide();
    if (highlightsControls) highlightsControls.hidden = true;

    const empty = document.createElement('div');
    empty.className = 'highlights-empty';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'highlights-empty-icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    const calSvg = document.createElementNS(SVG_NS, 'svg');
    calSvg.setAttribute('viewBox', '0 0 24 24');
    calSvg.setAttribute('width', '20');
    calSvg.setAttribute('height', '20');
    const calPath = document.createElementNS(SVG_NS, 'path');
    calPath.setAttribute(
      'd',
      'M8 2v3M16 2v3M3.5 9.5h17M5 5h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 21H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 5Z'
    );
    calPath.setAttribute('fill', 'none');
    calPath.setAttribute('stroke', 'currentColor');
    calPath.setAttribute('stroke-width', '1.7');
    calPath.setAttribute('stroke-linecap', 'round');
    calPath.setAttribute('stroke-linejoin', 'round');
    calSvg.append(calPath);
    iconWrap.append(calSvg);

    const heading = document.createElement('h4');
    heading.className = 'highlights-empty-title';

    const msg = document.createElement('p');
    const actions = document.createElement('div');
    actions.className = 'highlights-empty-actions';

    const monthYearLabel = formatMonthYear(viewYear, viewMonth);

    if (mode === 'date' && selectedIso) {
      heading.textContent = t('No Events on {date}', { date: formatHumanDate(selectedIso) });
      if (monthHasEvents) {
        msg.textContent = t(
          'There are no scheduled exhibitions or sales missions on this date. Switch back to explore all Wonderful Indonesia activities in {monthYear}.',
          { monthYear: monthYearLabel }
        );
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'highlights-reset-btn';
        resetBtn.textContent = t('View All {monthYear} Events', { monthYear: monthYearLabel });
        resetBtn.addEventListener('click', () => {
          selectedIso = null;
          renderCalendar();
          renderHighlights();
        });
        actions.append(resetBtn);
      } else {
        msg.textContent = t(
          'There are no scheduled exhibitions or sales missions on this date. Browse another month or explore our full 2027 calendar across East Asia & Oceania.'
        );
      }
    } else {
      heading.textContent = t('No Events in {monthYear}', { monthYear: monthYearLabel });
      msg.textContent = t(
        'Our promotional calendar is currently quiet in {monthYear}. Discover upcoming sales missions and international travel fairs across East Asia & Oceania.',
        { monthYear: monthYearLabel }
      );
    }

    if (mode === 'month' || !monthHasEvents) {
      const link = document.createElement('a');
      link.className = 'highlight-event-link';
      link.href = 'event';
      link.textContent = t('Explore All 2027 Events →');
      actions.append(link);
    }

    empty.append(iconWrap, heading, msg, actions);
    highlightsTrack.append(empty);
    return;
  }

  // Group into slides of 2 items so > 2 events can be slid horizontally
  const slides = [];
  for (let i = 0; i < items.length; i += 2) {
    slides.push(items.slice(i, i + 2));
  }
  currentHighlightSlides = slides.length;

  const fragment = document.createDocumentFragment();

  for (const group of slides) {
    const slide = document.createElement('div');
    slide.className = 'highlights-slide';

    for (const ev of group) {
      const article = document.createElement('article');
      article.className = 'highlight-event-item';

      const thumb = document.createElement('div');
      thumb.className = 'highlight-event-thumb';
      const img = document.createElement('img');
      img.src = ev.image;
      img.alt = ev.alt;
      img.width = 320;
      img.height = 240;
      img.loading = 'lazy';
      thumb.append(img);

      const copy = document.createElement('div');
      copy.className = 'highlight-event-copy';

      const dateP = document.createElement('p');
      dateP.className = 'highlight-event-date';
      if (ev.type) {
        const dot = document.createElement('span');
        dot.className = `cal-dot cal-dot--${ev.type}`;
        dot.setAttribute('aria-hidden', 'true');
        dateP.append(dot);
      }
      const dateText = document.createElement('span');
      dateText.textContent = t(ev.date);
      dateP.append(dateText);

      const titleEl = document.createElement('h4');
      titleEl.className = 'highlight-event-title';
      titleEl.textContent = t(ev.title);

      const descP = document.createElement('p');
      descP.className = 'highlight-event-desc';
      descP.textContent = t(ev.description);

      const link = document.createElement('a');
      link.className = 'highlight-event-link';
      link.href = ev.href;
      const span = document.createElement('span');
      span.textContent = t('Learn More');
      const arrowSvg = document.createElementNS(SVG_NS, 'svg');
      arrowSvg.setAttribute('viewBox', '0 0 18 18');
      arrowSvg.setAttribute('width', '14');
      arrowSvg.setAttribute('height', '14');
      arrowSvg.setAttribute('aria-hidden', 'true');
      const arrowPath = document.createElementNS(SVG_NS, 'path');
      arrowPath.setAttribute('d', 'M3.75 9H14.25M10 4.75L14.25 9L10 13.25');
      arrowPath.setAttribute('fill', 'none');
      arrowPath.setAttribute('stroke', 'currentColor');
      arrowPath.setAttribute('stroke-width', '1.7');
      arrowPath.setAttribute('stroke-linecap', 'round');
      arrowPath.setAttribute('stroke-linejoin', 'round');
      arrowSvg.append(arrowPath);
      link.append(span, arrowSvg);

      copy.append(dateP, titleEl, descP, link);
      article.append(thumb, copy);
      slide.append(article);
    }

    fragment.append(slide);
  }

  highlightsTrack.append(fragment);

  if (highlightsControls) {
    highlightsControls.hidden = slides.length <= 1;
  }
  syncHighlightsNav();
  startHighlightsAutoSlide();
}

const highlightsPanel = document.querySelector('.calendar-highlights-panel');
let highlightsAutoTimer = null;
let highlightsPaused = false;

function goToHighlightPage(targetPage) {
  if (!highlightsTrack || currentHighlightSlides <= 1) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style = getComputedStyle(highlightsTrack);
  const gap = parseFloat(style.columnGap || style.gap) || 16;
  const step = highlightsTrack.clientWidth + gap;
  highlightsTrack.scrollTo({
    left: targetPage * step,
    behavior: reduced ? 'auto' : 'smooth'
  });
}

function stopHighlightsAutoSlide() {
  if (highlightsAutoTimer) {
    clearInterval(highlightsAutoTimer);
    highlightsAutoTimer = null;
  }
}

function startHighlightsAutoSlide() {
  stopHighlightsAutoSlide();
  if (currentHighlightSlides < 2 || highlightsPaused) return;
  highlightsAutoTimer = setInterval(() => {
    if (highlightsPaused || currentHighlightSlides < 2) return;
    const nextPage = (currentHighlightPage + 1) % currentHighlightSlides;
    goToHighlightPage(nextPage);
  }, 3000);
}

highlightsPanel?.addEventListener('mouseenter', () => {
  highlightsPaused = true;
  stopHighlightsAutoSlide();
});

highlightsPanel?.addEventListener('mouseleave', () => {
  highlightsPaused = false;
  startHighlightsAutoSlide();
});

highlightsPanel?.addEventListener('focusin', () => {
  highlightsPaused = true;
  stopHighlightsAutoSlide();
});

highlightsPanel?.addEventListener('focusout', (event) => {
  if (!highlightsPanel.contains(event.relatedTarget)) {
    highlightsPaused = false;
    startHighlightsAutoSlide();
  }
});

function slideHighlights(direction) {
  if (!highlightsTrack || currentHighlightSlides <= 1) return;
  const targetPage = Math.min(currentHighlightSlides - 1, Math.max(0, currentHighlightPage + direction));
  goToHighlightPage(targetPage);
  startHighlightsAutoSlide();
}

calDaysGrid?.addEventListener('click', (event) => {
  const btn = event.target.closest('button.cal-day[data-iso]');
  if (!btn) return;
  const clickedIso = btn.dataset.iso;
  selectedIso = selectedIso === clickedIso ? null : clickedIso;
  renderCalendar();
  renderHighlights();
});

highlightsDatePill?.addEventListener('click', () => {
  selectedIso = null;
  renderCalendar();
  renderHighlights();
});

highlightsPrev?.addEventListener('click', () => slideHighlights(-1));
highlightsNext?.addEventListener('click', () => slideHighlights(1));
highlightsTrack?.addEventListener('scroll', syncHighlightsNav, { passive: true });

calPrevBtn?.addEventListener('click', () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  selectedIso = null;
  renderCalendar();
  renderHighlights();
});

calNextBtn?.addEventListener('click', () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  selectedIso = null;
  renderCalendar();
  renderHighlights();
});

// Clicking an event card jumps to its month & date in the calendar
for (const jumpLink of document.querySelectorAll('[data-calendar-jump]')) {
  jumpLink.addEventListener('click', () => {
    const iso = jumpLink.getAttribute('data-calendar-jump');
    if (!iso) return;
    const [y, m] = iso.split('-').map(Number);
    viewYear = y;
    viewMonth = m - 1;
    selectedIso = iso;
    renderCalendar();
    renderHighlights();
  });
}

renderCalendar();
renderHighlights();

/* ==========================================================================
   5. Native Modal Search Dialog
   ========================================================================== */
const searchDialog = document.getElementById('search-dialog');
const searchOpenBtn = document.getElementById('search-open-btn');
const searchCloseBtn = document.getElementById('search-close-btn');
const searchInput = document.getElementById('site-search-input');
const searchForm = document.getElementById('search-form');
const searchResults = document.getElementById('search-results');

const SEARCH_INDEX = [
  { title: 'Japan Market Sales Mission — Tokyo, Japan (March 2027)', href: 'event' },
  { title: 'South Korea Market Sales Mission — Seoul, South Korea (March 2027)', href: 'event' },
  { title: 'Australia & New Zealand Sales Mission — Auckland & Melbourne (1–9 April 2027)', href: 'event' },
  { title: 'Auckland Travel Show — Auckland, New Zealand (3–4 April 2027)', href: 'event' },
  { title: 'China Market Sales Mission 1 — Shanghai, China (May 2027)', href: 'event' },
  { title: 'Seoul International Travel Fair (SITF) — Seoul, South Korea (13–16 May 2027)', href: 'event' },
  { title: 'DRT Show Shanghai — Shanghai, China (14–16 May 2027)', href: 'event' },
  { title: 'China Market Sales Mission 2 — Shenzhen & Chengdu, China (August / September 2027)', href: 'event' },
  { title: 'Taiwan Market Sales Mission — Taipei, Taiwan (September 2027)', href: 'event' },
  { title: 'Australia Market Sales Mission 2 — Sydney, Australia (September 2027)', href: 'event' },
  { title: 'Tourism Expo Japan (TEJ) — Tokyo, Japan (23–26 September 2027)', href: 'event' },
  { title: 'Luxperience — Sydney, Australia (12–14 Oktober 2027)', href: 'event' },
  { title: 'Focus Region: China, Japan, S. Korea, Australia, Taiwan', href: '#focus-region' },
  { title: 'Interactive Event Calendar — Plan Your Participation', href: '#event-calendar' },
  { title: 'Wonderful Indonesia Strengthens Promotion in Asia (28 Nov 2026)', href: '#news-updates' },
  { title: 'Indonesia Tourism Roadshow Concludes in Australia (25 Nov 2026)', href: '#news-updates' },
  { title: "Showcasing Indonesia's Culture in South Korea (20 Nov 2026)", href: '#news-updates' }
];

function resolveSearchHref(href) {
  if (href.startsWith('#') && !document.querySelector(href)) {
    return `./${href}`;
  }
  return href;
}

function renderSearchItems(query = '') {
  if (!searchResults) return;
  const q = query.trim().toLowerCase();
  const matches = q
    ? SEARCH_INDEX.filter((item) => item.title.toLowerCase().includes(q))
    : SEARCH_INDEX.slice(0, 4);

  searchResults.replaceChildren();

  if (!matches.length) {
    const empty = document.createElement('li');
    empty.className = 'search-empty';
    empty.textContent = `No activities matching "${query}". Try "Sales Mission", "Auckland", "SITF", "DRT", "TEJ", or "Luxperience".`;
    searchResults.append(empty);
    return;
  }

  for (const item of matches) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = resolveSearchHref(item.href);
    a.textContent = item.title;
    a.addEventListener('click', () => searchDialog?.close());
    li.append(a);
    searchResults.append(li);
  }
}

searchOpenBtn?.addEventListener('click', () => {
  if (typeof searchDialog?.showModal === 'function') {
    renderSearchItems(searchInput?.value || '');
    searchDialog.showModal();
    searchInput?.focus();
  }
});

searchCloseBtn?.addEventListener('click', () => {
  searchDialog?.close();
});

searchInput?.addEventListener('input', () => {
  renderSearchItems(searchInput.value);
});

searchForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const firstLink = searchResults?.querySelector('a');
  if (firstLink) {
    searchDialog?.close();
    const href = firstLink.getAttribute('href');
    if (href?.startsWith('#')) {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    } else if (href) {
      window.location.href = href;
    }
  }
});

/* ==========================================================================
   6. Events Directory Category & Market Flag Filter (/event)
   ========================================================================== */
const eventFilters = document.getElementById('event-filters');
const eventMarketFilters = document.getElementById('event-market-filters');
const eventMarketClear = document.getElementById('event-market-clear');
const eventMarketClearLabel = document.getElementById('event-market-clear-label');
const eventEmptyState = document.getElementById('event-empty-state');
const eventEmptyTitle = document.getElementById('event-empty-title');
const eventResetFilters = document.getElementById('event-reset-filters');
const eventsGrid = document.getElementById('events-grid');
const eventFilterStatus = document.getElementById('event-filter-status');

if (eventFilters && eventsGrid) {
  const filterButtons = eventFilters.querySelectorAll('button[data-filter]');
  const marketButtons = eventMarketFilters
    ? eventMarketFilters.querySelectorAll('button[data-market-filter]')
    : [];

  const getEventCards = () => eventsGrid.querySelectorAll('.event-card[data-category]');

  const renderEventsDirectoryFromStore = () => {
    if (!hasCustomEvents()) return;
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const items = getEvents();
    const frag = document.createDocumentFragment();

    for (const ev of items) {
      const article = document.createElement('article');
      article.className = 'event-card';
      article.dataset.category = ev.categorySlug || 'sales-mission';
      article.dataset.markets = (ev.markets || ['more']).join(',');

      const media = document.createElement('div');
      media.className = 'media event-media';
      const img = document.createElement('img');
      img.src = ev.image || 'assets/images/event-tokyo.jpg';
      img.alt = ev.alt || ev.title;
      img.width = 640;
      img.height = 400;
      img.loading = 'lazy';
      applyImageFit(img, ev.imageFit);

      const badge = document.createElement('div');
      badge.className = 'date-badge';
      const { days, month } = formatBadgeDate(ev.shortDate || ev.dateRange);
      const spanDays = document.createElement('span');
      spanDays.className = 'date-days';
      spanDays.textContent = t(days);
      const spanMonth = document.createElement('span');
      spanMonth.className = 'date-month';
      spanMonth.textContent = t(month);
      badge.append(spanDays, spanMonth);
      media.append(img, badge);

      const locP = document.createElement('p');
      locP.className = 'event-location';
      const pinSvg = document.createElementNS(SVG_NS, 'svg');
      pinSvg.setAttribute('viewBox', '0 0 16 16');
      pinSvg.setAttribute('width', '14');
      pinSvg.setAttribute('height', '14');
      pinSvg.setAttribute('aria-hidden', 'true');
      const pinPath = document.createElementNS(SVG_NS, 'path');
      pinPath.setAttribute('d', 'M8 1.5C5.24 1.5 3 3.74 3 6.5C3 10.1 8 14.5 8 14.5C8 14.5 13 10.1 13 6.5C13 3.74 10.76 1.5 8 1.5ZM8 8.3C7.01 8.3 6.2 7.49 6.2 6.5C6.2 5.51 7.01 4.7 8 4.7C8.99 4.7 9.8 5.51 9.8 6.5C9.8 7.49 8.99 8.3 8 8.3Z');
      pinPath.setAttribute('fill', 'currentColor');
      pinSvg.append(pinPath);
      const locSpan = document.createElement('span');
      locSpan.textContent = t(ev.location);
      locP.append(pinSvg, locSpan);

      const h3 = document.createElement('h3');
      const link = document.createElement('a');
      link.className = 'card-link';
      link.href = `event-detail?slug=${encodeURIComponent(ev.slug)}`;
      link.textContent = t(ev.title);
      h3.append(link);

      const desc = document.createElement('p');
      desc.className = 'event-desc';
      desc.textContent = stripFormatting(t(ev.richDescription || ev.cardDesc || (ev.overview && ev.overview[0]) || ''));

      const regInfo = getRegistrationStatusInfo(ev);
      const regStatus = document.createElement('p');
      regStatus.className = `event-reg-status event-reg-status--${regInfo.status}`;
      const regDot = document.createElement('span');
      regDot.className = 'event-reg-dot';
      regDot.setAttribute('aria-hidden', 'true');
      const regText = document.createElement('span');
      regText.textContent = regInfo.label;
      regStatus.append(regDot, regText);

      const footer = document.createElement('footer');
      footer.className = 'event-card-footer';
      const pill = document.createElement('span');
      pill.className = ev.categorySlug === 'bursa-pariwisata' ? 'tag-pill tag-pill--bursa' : 'tag-pill';
      pill.textContent = t(ev.category);

      const arrowWrap = document.createElement('span');
      arrowWrap.className = 'circle-arrow';
      arrowWrap.setAttribute('aria-hidden', 'true');
      const arrowSvg = document.createElementNS(SVG_NS, 'svg');
      arrowSvg.setAttribute('viewBox', '0 0 16 16');
      arrowSvg.setAttribute('width', '14');
      arrowSvg.setAttribute('height', '14');
      const arrowPath = document.createElementNS(SVG_NS, 'path');
      arrowPath.setAttribute('d', 'M3.5 8H12.5M8.75 4.25L12.5 8L8.75 11.75');
      arrowPath.setAttribute('fill', 'none');
      arrowPath.setAttribute('stroke', 'currentColor');
      arrowPath.setAttribute('stroke-width', '1.6');
      arrowPath.setAttribute('stroke-linecap', 'round');
      arrowPath.setAttribute('stroke-linejoin', 'round');
      arrowSvg.append(arrowPath);
      arrowWrap.append(arrowSvg);

      footer.append(pill, arrowWrap);
      article.append(media, locP, h3, desc, regStatus, footer);
      frag.append(article);
    }

    eventsGrid.replaceChildren(frag);
  };

  renderEventsDirectoryFromStore();

  let activeCategory = 'all';
  let activeMarket = 'all';
  let activeMarketLabel = '';

  const cardMatchesMarket = (card, market) => {
    if (market === 'all') return true;
    const markets = (card.dataset.markets || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    return markets.includes(market);
  };

  const applyEventFilters = () => {
    const eventCards = getEventCards();
    for (const item of filterButtons) {
      const active = item.dataset.filter === activeCategory;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    }

    for (const item of marketButtons) {
      const active = item.dataset.marketFilter === activeMarket;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    }

    let marketTotal = 0;
    let visibleCount = 0;

    for (const card of eventCards) {
      const matchesMarket = cardMatchesMarket(card, activeMarket);
      if (matchesMarket) marketTotal += 1;
      const matchesCategory = activeCategory === 'all' || card.dataset.category === activeCategory;
      const show = matchesMarket && matchesCategory;
      card.hidden = !show;
      if (show) visibleCount += 1;
    }

    const allBtn = eventFilters.querySelector('button[data-filter="all"]');
    if (allBtn) {
      allBtn.textContent = `${t('All Events')} (${marketTotal})`;
    }

    if (eventMarketClear && eventMarketClearLabel) {
      const hasMarket = activeMarket !== 'all';
      eventMarketClear.hidden = !hasMarket;
      if (hasMarket) {
        eventMarketClearLabel.textContent = `${t('Market:')} ${t(activeMarketLabel)}`;
      }
    }

    if (eventEmptyState) {
      eventEmptyState.hidden = visibleCount > 0;
      if (visibleCount === 0 && eventEmptyTitle) {
        eventEmptyTitle.textContent = activeMarketLabel
          ? t('No activities found for {market} in this category.', { market: t(activeMarketLabel) })
          : t('No activities match the selected filters.');
      }
    }

    if (eventFilterStatus) {
      eventFilterStatus.textContent = t('Showing {count} upcoming activities.', { count: visibleCount });
    }
  };

  window.addEventListener('wi:langchange', applyEventFilters);

  eventFilters.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-filter]');
    if (!btn) return;
    activeCategory = btn.dataset.filter || 'all';
    applyEventFilters();
  });

  eventMarketFilters?.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-market-filter]');
    if (!btn) return;
    const market = btn.dataset.marketFilter || 'all';
    if (activeMarket === market) {
      activeMarket = 'all';
      activeMarketLabel = '';
    } else {
      activeMarket = market;
      activeMarketLabel = btn.dataset.marketLabel || btn.textContent.trim();
    }
    applyEventFilters();
  });

  eventMarketClear?.addEventListener('click', () => {
    activeMarket = 'all';
    activeMarketLabel = '';
    applyEventFilters();
  });

  eventResetFilters?.addEventListener('click', () => {
    activeCategory = 'all';
    activeMarket = 'all';
    activeMarketLabel = '';
    applyEventFilters();
  });

  // Initial filter count sync (e.g. when admin added/deleted events)
  applyEventFilters();

  window.addEventListener('storage', () => {
    renderEventsDirectoryFromStore();
    applyEventFilters();
  });

  // Optional ?market=<slug> deep link support
  const initialMarket = new URLSearchParams(window.location.search).get('market')?.toLowerCase();
  if (initialMarket && eventMarketFilters) {
    const matchedBtn = eventMarketFilters.querySelector(`button[data-market-filter="${CSS.escape(initialMarket)}"]`);
    if (matchedBtn) {
      activeMarket = matchedBtn.dataset.marketFilter || 'all';
      activeMarketLabel = matchedBtn.dataset.marketLabel || matchedBtn.textContent.trim();
      applyEventFilters();
    }
  }
}

/* ==========================================================================
   7. Home Featured Events & News Carousel Controls
   ========================================================================== */
function bindHorizontalCarousel(trackId, prevId, nextId, cardSelector) {
  const track = document.getElementById(trackId);
  const prevBtn = document.getElementById(prevId);
  const nextBtn = document.getElementById(nextId);
  if (!track || !prevBtn || !nextBtn) return null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function syncButtons() {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    prevBtn.disabled = track.scrollLeft <= 4;
    nextBtn.disabled = track.scrollLeft >= maxScroll - 4;
  }

  function scrollByCard(direction) {
    const firstCard = track.querySelector(cardSelector);
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap || style.gap) || 20;
    const step = firstCard ? firstCard.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
    track.scrollBy({
      left: direction * step,
      behavior: prefersReducedMotion.matches ? 'auto' : 'smooth'
    });
  }

  prevBtn.addEventListener('click', () => scrollByCard(-1));
  nextBtn.addEventListener('click', () => scrollByCard(1));
  track.addEventListener('scroll', syncButtons, { passive: true });
  new ResizeObserver(syncButtons).observe(track);
  syncButtons();

  return { track, syncButtons };
}

const eventsCarousel = bindHorizontalCarousel(
  'events-carousel-track',
  'events-carousel-prev',
  'events-carousel-next',
  '.poster-event-card'
);
const carouselTrack = eventsCarousel?.track || document.getElementById('events-carousel-track');

const newsCarousel = bindHorizontalCarousel(
  'news-carousel-track',
  'news-carousel-prev',
  'news-carousel-next',
  '.news-card'
);

/* ==========================================================================
   8. Hero Video Floating Destination Hotspots (Synced to Video Timestamps)
   ========================================================================== */
const heroVideo = document.getElementById('hero-video');
const heroHotspotsLayer = document.getElementById('hero-hotspots');

const HERO_HOTSPOTS = [
  {
    start: 0,
    end: 7,
    x: '68%',
    y: '38%',
    title: 'Padar Island, Labuan Bajo',
    region: 'East Nusa Tenggara',
    description: 'Iconic tri-colored bays and sweeping volcanic ridges rising over Komodo National Park.'
  },
  {
    start: 7,
    end: 14,
    x: '71%',
    y: '43%',
    title: 'Pink Beach & Komodo Island',
    region: 'East Nusa Tenggara',
    description: 'Rare blush-pink coral sands and crystal-clear waters home to the legendary Komodo dragons.'
  },
  {
    start: 14,
    end: 28,
    x: '69%',
    y: '38%',
    title: 'Borobudur Temple',
    region: 'Central Java',
    description: 'The world’s largest Buddhist monument, crowned with ancient stone stupas overlooking the misty Kedu Plain.'
  },
  {
    start: 28,
    end: 42,
    x: '70%',
    y: '41%',
    title: 'Likupang',
    region: 'North Sulawesi',
    description: 'Pristine white-sand coastline, rolling green hills, and vibrant coral reefs at the northern tip of Sulawesi.'
  },
  {
    start: 42,
    end: 49,
    x: '68%',
    y: '40%',
    title: 'Samosir Island, Lake Toba',
    region: 'North Sumatra',
    description: 'A lush volcanic island cradled inside Southeast Asia’s largest crater lake, rich in Batak cultural heritage.'
  },
  {
    start: 49,
    end: 56,
    x: '71%',
    y: '37%',
    title: 'Sipiso-piso Waterfall',
    region: 'North Sumatra',
    description: 'A dramatic 120-meter plunge waterfall framing panoramic views of the northern Lake Toba highlands.'
  },
  {
    start: 56,
    end: 70,
    x: '69%',
    y: '42%',
    title: 'Mandalika',
    region: 'Lombok, West Nusa Tenggara',
    description: 'Turquoise surf bays, sculpted coastal headlands, and world-class sport tourism along Lombok’s southern shore.'
  },
  {
    start: 70,
    end: 78,
    x: '70%',
    y: '43%',
    title: 'Tanjung Kelayang',
    region: 'Belitung',
    description: 'Sculptural giant granite boulders resting along calm emerald waters and powdery white-sand beaches.'
  },
  {
    start: 78,
    end: 86,
    x: '68%',
    y: '37%',
    title: 'Mount Bromo',
    region: 'East Java',
    description: 'Otherworldly volcanic caldera and vast sea of sand glowing beneath golden highland sunrises.'
  },
  {
    start: 86,
    end: 94,
    x: '70%',
    y: '42%',
    title: 'Morotai Island',
    region: 'North Maluku',
    description: 'Untouched Pacific-edge atolls, historic heritage dive sites, and luminous turquoise lagoons.'
  },
  {
    start: 94,
    end: 102,
    x: '69%',
    y: '41%',
    title: 'Wakatobi',
    region: 'Southeast Sulawesi',
    description: 'A UNESCO biosphere reserve at the heart of the Coral Triangle, celebrated for unmatched marine biodiversity.'
  },
  {
    start: 102,
    end: 110,
    x: '68%',
    y: '39%',
    title: 'Raja Ampat',
    region: 'Southwest Papua',
    description: 'Emerald limestone karst islands scattered across crystal lagoons — the crown jewel of Indonesia’s marine paradise.'
  },
  {
    start: 110,
    end: 118,
    x: '70%',
    y: '38%',
    title: 'Jakarta',
    region: 'Special Capital Region',
    description: 'A vibrant cosmopolitan capital blending modern skylines, rich culinary heritage, and cultural landmarks.'
  },
  {
    start: 118,
    end: 126,
    x: '69%',
    y: '41%',
    title: 'Bali, Island of the Gods',
    region: 'Bali',
    description: 'Timeless temple rituals, terraced emerald rice fields, and world-renowned coastal hospitality.'
  },
  {
    start: 126,
    end: 999,
    x: '69%',
    y: '42%',
    title: 'Riau Islands',
    region: 'Riau Islands',
    description: 'Sun-drenched tropical archipelagos offering luxury coastal resorts, sailing, and serene island escapes.'
  }
];

if (heroVideo && heroHotspotsLayer) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hotspotNodes = [];
  let activeIndex = -1;
  let hoveredIndex = -1;

  for (let i = 0; i < HERO_HOTSPOTS.length; i++) {
    const item = HERO_HOTSPOTS[i];
    const wrapper = document.createElement('div');
    wrapper.className = 'hero-hotspot';
    wrapper.style.setProperty('--hotspot-x', item.x);
    wrapper.style.setProperty('--hotspot-y', item.y);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'hero-hotspot-card';
    card.setAttribute('aria-expanded', 'false');

    const header = document.createElement('span');
    header.className = 'hero-hotspot-header';

    const dot = document.createElement('span');
    dot.className = 'hero-hotspot-dot';
    dot.setAttribute('aria-hidden', 'true');

    const title = document.createElement('span');
    title.className = 'hero-hotspot-title';
    title.textContent = item.title;

    header.append(dot, title);

    const panel = document.createElement('span');
    panel.className = 'hero-hotspot-panel';

    const panelInner = document.createElement('span');
    panelInner.className = 'hero-hotspot-panel-inner';

    const region = document.createElement('span');
    region.className = 'hero-hotspot-region';
    region.textContent = item.region;

    const desc = document.createElement('p');
    desc.className = 'hero-hotspot-desc';
    desc.textContent = item.description;

    panelInner.append(region, desc);
    panel.append(panelInner);
    card.append(header, panel);
    wrapper.append(card);
    heroHotspotsLayer.append(wrapper);
    hotspotNodes.push(wrapper);

    wrapper.addEventListener('mouseenter', () => {
      hoveredIndex = i;
      card.setAttribute('aria-expanded', 'true');
    });

    wrapper.addEventListener('mouseleave', () => {
      if (hoveredIndex === i) hoveredIndex = -1;
      if (!wrapper.classList.contains('is-expanded')) {
        card.setAttribute('aria-expanded', 'false');
      }
      syncActiveHotspot();
    });

    card.addEventListener('click', () => {
      const nextState = !wrapper.classList.contains('is-expanded');
      for (const node of hotspotNodes) {
        node.classList.remove('is-expanded');
        node.querySelector('.hero-hotspot-card')?.setAttribute('aria-expanded', 'false');
      }
      if (nextState) {
        wrapper.classList.add('is-expanded');
        card.setAttribute('aria-expanded', 'true');
        hoveredIndex = i;
      } else {
        hoveredIndex = -1;
        syncActiveHotspot();
      }
    });
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.hero-hotspot')) {
      let hadExpanded = false;
      for (const node of hotspotNodes) {
        if (node.classList.contains('is-expanded')) {
          node.classList.remove('is-expanded');
          node.querySelector('.hero-hotspot-card')?.setAttribute('aria-expanded', 'false');
          hadExpanded = true;
        }
      }
      if (hadExpanded) {
        hoveredIndex = -1;
        syncActiveHotspot();
      }
    }
  });

  function setActiveHotspot(index) {
    if (index === activeIndex) return;
    activeIndex = index;
    for (let i = 0; i < hotspotNodes.length; i++) {
      const isCurrent = i === index;
      hotspotNodes[i].classList.toggle('is-active', isCurrent);
      if (!isCurrent) {
        hotspotNodes[i].classList.remove('is-expanded');
        hotspotNodes[i].querySelector('.hero-hotspot-card')?.setAttribute('aria-expanded', 'false');
      }
    }
  }

  const HOTSPOT_LEAD_SECONDS = 0.5;

  function syncActiveHotspot() {
    if (hoveredIndex !== -1) return;
    const currentTime = (heroVideo.currentTime || 0) + HOTSPOT_LEAD_SECONDS;
    const idx = HERO_HOTSPOTS.findIndex((item) => currentTime >= item.start && currentTime < item.end);
    setActiveHotspot(idx === -1 ? 0 : idx);
  }

  if (prefersReducedMotion.matches) {
    heroVideo.pause();
    const rajaAmpatIdx = HERO_HOTSPOTS.findIndex((item) => item.title === 'Raja Ampat');
    setActiveHotspot(rajaAmpatIdx !== -1 ? rajaAmpatIdx : 0);
  } else {
    heroVideo.addEventListener('timeupdate', syncActiveHotspot);
    heroVideo.addEventListener('loadedmetadata', syncActiveHotspot);
    syncActiveHotspot();
    heroVideo.play().catch(() => {});
  }
}

/* ==========================================================================
   9. Interactive Indonesia Archipelago Map (6 Clickable Regions -> 4 Cards)
   ========================================================================== */
const mapStage = document.getElementById('archipelago-map-stage');
const mapHint = document.getElementById('archipelago-hint');
const mapResults = document.getElementById('archipelago-results');
const mapRegionTitle = document.getElementById('archipelago-region-title');
const mapRegionSubtitle = document.getElementById('archipelago-region-subtitle');
const mapDestGrid = document.getElementById('archipelago-dest-grid');
const mapResetBtn = document.getElementById('archipelago-reset-btn');

if (mapStage && mapResults && mapDestGrid) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const PIN_PATH =
    'M8 1.5C5.24 1.5 3 3.74 3 6.5C3 10.1 8 14.5 8 14.5C8 14.5 13 10.1 13 6.5C13 3.74 10.76 1.5 8 1.5ZM8 8.3C7.01 8.3 6.2 7.49 6.2 6.5C6.2 5.51 7.01 4.7 8 4.7C8.99 4.7 9.8 5.51 9.8 6.5C9.8 7.49 8.99 8.3 8 8.3Z';

  function createPinSvg(size = 13) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', PIN_PATH);
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'archipelago-svg');
  svg.setAttribute('viewBox', `0 0 ${INDONESIA_MAP.width} ${INDONESIA_MAP.height}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Interactive regional map of Indonesia');

  const pinsLayer = document.createElement('div');
  pinsLayer.className = 'archipelago-pins';

  const regionPaths = new Map();
  const regionPins = new Map();
  const regionMobilePills = new Map();
  let activeRegionId = null;

  // Dedicated Mobile Quick-Select Island Pill Strip (< 48rem only via CSS)
  const mobilePillsBar = document.createElement('div');
  mobilePillsBar.className = 'archipelago-mobile-pills';
  mobilePillsBar.setAttribute('role', 'group');
  mobilePillsBar.setAttribute('aria-label', 'Quick select Indonesian region');
  mapStage.before(mobilePillsBar);

  function renderDestinations(region) {
    if (mapRegionTitle) mapRegionTitle.textContent = t(region.name);
    if (mapRegionSubtitle) mapRegionSubtitle.textContent = t(region.subtitle);

    const fragment = document.createDocumentFragment();
    for (const dest of region.destinations) {
      const card = document.createElement('article');
      card.className = 'archipelago-dest-card';

      const img = document.createElement('img');
      img.src = dest.image;
      img.alt = dest.alt;
      img.width = 720;
      img.height = 540;
      img.loading = 'lazy';

      const scrim = document.createElement('div');
      scrim.className = 'archipelago-dest-scrim';
      scrim.setAttribute('aria-hidden', 'true');

      const pin = document.createElement('span');
      pin.className = 'archipelago-dest-pin';
      pin.setAttribute('aria-hidden', 'true');
      pin.append(createPinSvg(15));

      const body = document.createElement('div');
      body.className = 'archipelago-dest-body';

      const meta = document.createElement('p');
      meta.className = 'archipelago-dest-meta';
      meta.textContent = t(dest.meta);

      const heading = document.createElement('h4');
      heading.textContent = t(dest.title);

      body.append(meta, heading);
      card.append(img, scrim, pin, body);
      fragment.append(card);
    }

    mapDestGrid.replaceChildren(fragment);
    mapResults.hidden = false;
    if (mapHint) mapHint.hidden = true;
  }

  window.addEventListener('wi:langchange', () => {
    for (const region of INDONESIA_MAP.regions) {
      const pinBtn = regionPins.get(region.id);
      const label = pinBtn?.querySelector('.archipelago-pin-label');
      if (label) label.textContent = t(region.name);
      const pillBtn = regionMobilePills.get(region.id);
      const pillLabel = pillBtn?.querySelector('.archipelago-mobile-pill-label');
      if (pillLabel) pillLabel.textContent = t(region.name);
    }
    if (activeRegionId) {
      const activeRegion = INDONESIA_MAP.regions.find((r) => r.id === activeRegionId);
      if (activeRegion) renderDestinations(activeRegion);
    }
  });

  function clearRegionSelection() {
    activeRegionId = null;
    for (const path of regionPaths.values()) {
      path.classList.remove('is-active');
      path.setAttribute('aria-pressed', 'false');
    }
    for (const pin of regionPins.values()) {
      pin.classList.remove('is-active');
      pin.setAttribute('aria-pressed', 'false');
    }
    for (const pill of regionMobilePills.values()) {
      pill.classList.remove('is-active');
      pill.setAttribute('aria-pressed', 'false');
    }
    mapResults.hidden = true;
    mapDestGrid.replaceChildren();
    if (mapHint) mapHint.hidden = false;
  }

  function selectRegion(regionId) {
    const region = INDONESIA_MAP.regions.find((r) => r.id === regionId);
    if (!region) return;

    activeRegionId = regionId;
    for (const [id, path] of regionPaths.entries()) {
      const isSelected = id === regionId;
      path.classList.toggle('is-active', isSelected);
      path.setAttribute('aria-pressed', String(isSelected));
    }
    for (const [id, pin] of regionPins.entries()) {
      const isSelected = id === regionId;
      pin.classList.toggle('is-active', isSelected);
      pin.setAttribute('aria-pressed', String(isSelected));
    }
    for (const [id, pill] of regionMobilePills.entries()) {
      const isSelected = id === regionId;
      pill.classList.toggle('is-active', isSelected);
      pill.setAttribute('aria-pressed', String(isSelected));
    }

    renderDestinations(region);

    // Gently frame map + 4 destination cards together in one viewport when needed
    const mapWrap = mapStage.closest('.archipelago-map-wrap');
    if (mapWrap) {
      const resultsRect = mapResults.getBoundingClientRect();
      const mapRect = mapWrap.getBoundingClientRect();
      if (resultsRect.bottom > window.innerHeight - 12 || mapRect.top < 76) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        mapWrap.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    }
  }

  for (const region of INDONESIA_MAP.regions) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', 'archipelago-region-path');
    path.setAttribute('d', region.path);
    path.setAttribute('fill-rule', 'evenodd');
    path.setAttribute('tabindex', '0');
    path.setAttribute('role', 'button');
    path.setAttribute('aria-label', `Explore ${region.name}`);
    path.setAttribute('aria-pressed', 'false');
    path.dataset.region = region.id;

    path.addEventListener('click', () => selectRegion(region.id));
    path.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectRegion(region.id);
      }
    });

    svg.append(path);
    regionPaths.set(region.id, path);

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = 'archipelago-pin';
    pinBtn.style.setProperty('--pin-x', `${((region.pinX / INDONESIA_MAP.width) * 100).toFixed(2)}%`);
    pinBtn.style.setProperty('--pin-y', `${((region.pinY / INDONESIA_MAP.height) * 100).toFixed(2)}%`);
    pinBtn.setAttribute('aria-label', `Explore ${region.name}`);
    pinBtn.setAttribute('aria-pressed', 'false');

    const pinIcon = document.createElement('span');
    pinIcon.className = 'archipelago-pin-icon';
    pinIcon.setAttribute('aria-hidden', 'true');
    pinIcon.append(createPinSvg(12));

    const pinLabel = document.createElement('span');
    pinLabel.className = 'archipelago-pin-label';
    pinLabel.textContent = region.name;

    pinBtn.append(pinIcon, pinLabel);
    pinBtn.addEventListener('click', () => selectRegion(region.id));
    pinBtn.addEventListener('mouseenter', () => path.classList.add('is-hovered'));
    pinBtn.addEventListener('mouseleave', () => path.classList.remove('is-hovered'));

    pinsLayer.append(pinBtn);
    regionPins.set(region.id, pinBtn);

    const mobilePill = document.createElement('button');
    mobilePill.type = 'button';
    mobilePill.className = 'archipelago-mobile-pill';
    mobilePill.setAttribute('aria-pressed', 'false');
    const pillIcon = document.createElement('span');
    pillIcon.className = 'archipelago-mobile-pill-icon';
    pillIcon.setAttribute('aria-hidden', 'true');
    pillIcon.append(createPinSvg(12));
    const pillText = document.createElement('span');
    pillText.className = 'archipelago-mobile-pill-label';
    pillText.textContent = t(region.name);
    mobilePill.append(pillIcon, pillText);
    mobilePill.addEventListener('click', () => {
      if (activeRegionId === region.id) {
        clearRegionSelection();
      } else {
        selectRegion(region.id);
      }
    });
    mobilePillsBar.append(mobilePill);
    regionMobilePills.set(region.id, mobilePill);
  }

  mapStage.replaceChildren(svg, pinsLayer);
  mapResetBtn?.addEventListener('click', clearRegionSelection);
}

/* ==========================================================================
   8. Newsletter Subscription Form
   ========================================================================== */
const newsletterForm = document.getElementById('newsletter-form');
const newsletterEmail = document.getElementById('newsletter-email');
const newsletterStatus = document.getElementById('newsletter-status');

newsletterForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!newsletterEmail || !newsletterStatus) return;

  const value = newsletterEmail.value.trim();
  const isValid = value.length > 0 && newsletterEmail.checkValidity();

  newsletterStatus.hidden = false;
  if (!isValid) {
    newsletterStatus.classList.add('is-error');
    newsletterStatus.textContent = 'Please enter a valid email address to subscribe.';
    newsletterEmail.focus();
    return;
  }

  newsletterStatus.classList.remove('is-error');
  newsletterStatus.textContent = t(
    'Thank you! {email} is now subscribed to Wonderful Indonesia East Asia & Oceania updates.',
    { email: value }
  );
  newsletterForm.reset();
});

/* ==========================================================================
   10. Home Live Sync with Admin Dashboard Content Store (Events & News)
   ========================================================================== */
function syncHomeContentFromStore() {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Sync Home Upcoming Activities Carousel & Calendar when admin modified events
  if (hasCustomEvents()) {
    const customEvents = getEvents();

    // Sync Calendar catalog & dates for custom events
    for (const key of Object.keys(EVENTS_CATALOG)) delete EVENTS_CATALOG[key];
    for (const key of Object.keys(CALENDAR_EVENTS)) delete CALENDAR_EVENTS[key];
    for (const key of Object.keys(MONTHLY_HIGHLIGHTS)) delete MONTHLY_HIGHLIGHTS[key];

    for (const ev of customEvents) {
      const id = ev.id || ev.slug;
      EVENTS_CATALOG[id] = {
        type: ev.categorySlug || 'sales-mission',
        date: ev.shortDate || ev.dateRange,
        title: ev.title,
        description: ev.cardDesc || (ev.overview && ev.overview[0]) || '',
        image: ev.image || 'assets/images/event-tokyo.jpg',
        alt: ev.alt || ev.title,
        href: `event-detail?slug=${encodeURIComponent(ev.slug)}`
      };

      const startIso = ev.calendarIso || '2027-04-01';
      const endIso = ev.calendarEndIso && ev.calendarEndIso >= startIso ? ev.calendarEndIso : startIso;
      const startDate = new Date(`${startIso}T00:00:00`);
      const endDate = new Date(`${endIso}T00:00:00`);
      const maxDays = 31;
      for (let d = new Date(startDate), step = 0; d <= endDate && step < maxDays; d.setDate(d.getDate() + 1), step += 1) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const iso = `${y}-${m}-${day}`;
        if (!CALENDAR_EVENTS[iso]) {
          CALENDAR_EVENTS[iso] = {
            type: ev.categorySlug || 'sales-mission',
            title: ev.title,
            items: []
          };
        }
        if (!CALENDAR_EVENTS[iso].items.some((x) => x.id === id)) {
          CALENDAR_EVENTS[iso].items.push({ id, date: `${ev.shortDate || ev.dateRange} · ${ev.location}` });
        }
        const monthKey = iso.slice(0, 7);
        if (!MONTHLY_HIGHLIGHTS[monthKey]) MONTHLY_HIGHLIGHTS[monthKey] = [];
        if (!MONTHLY_HIGHLIGHTS[monthKey].includes(id)) MONTHLY_HIGHLIGHTS[monthKey].push(id);
      }
    }

    renderCalendar();
    renderHighlights();

    if (carouselTrack) {
      const frag = document.createDocumentFragment();
      for (const ev of customEvents) {
        const card = document.createElement('article');
        card.className = 'poster-event-card';

        const ribbon = document.createElement('span');
        ribbon.className = `poster-ribbon ${ev.categorySlug === 'bursa-pariwisata' ? 'poster-ribbon--bursa' : 'poster-ribbon--sales'}`;
        ribbon.textContent = t(ev.category);

        const frame = document.createElement('div');
        frame.className = 'poster-card-frame';

        const img = document.createElement('img');
        img.src = ev.image || 'assets/images/event-tokyo.jpg';
        img.alt = ev.alt || ev.title;
        img.width = 640;
        img.height = 400;
        img.loading = 'lazy';
        applyImageFit(img, ev.imageFit);

        const scrim = document.createElement('div');
        scrim.className = 'poster-card-scrim';
        scrim.setAttribute('aria-hidden', 'true');

        const body = document.createElement('div');
        body.className = 'poster-card-body';

        const h3 = document.createElement('h3');
        const link = document.createElement('a');
        link.className = 'card-link';
        link.href = `event-detail?slug=${encodeURIComponent(ev.slug)}`;
        link.textContent = t(ev.title);
        h3.append(link);

        const meta = document.createElement('ul');
        meta.className = 'poster-card-meta';

        const liDate = document.createElement('li');
        const calSvg = document.createElementNS(SVG_NS, 'svg');
        calSvg.setAttribute('viewBox', '0 0 16 16');
        calSvg.setAttribute('width', '14');
        calSvg.setAttribute('height', '14');
        calSvg.setAttribute('aria-hidden', 'true');
        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', '2');
        rect.setAttribute('y', '3');
        rect.setAttribute('width', '12');
        rect.setAttribute('height', '11');
        rect.setAttribute('rx', '2');
        rect.setAttribute('fill', 'none');
        rect.setAttribute('stroke', 'currentColor');
        rect.setAttribute('stroke-width', '1.4');
        const cPath = document.createElementNS(SVG_NS, 'path');
        cPath.setAttribute('d', 'M2 6.5H14M5.2 1.8V4.2M10.8 1.8V4.2');
        cPath.setAttribute('fill', 'none');
        cPath.setAttribute('stroke', 'currentColor');
        cPath.setAttribute('stroke-width', '1.4');
        cPath.setAttribute('stroke-linecap', 'round');
        calSvg.append(rect, cPath);
        const dateSpan = document.createElement('span');
        dateSpan.textContent = t(ev.shortDate || ev.dateRange);
        liDate.append(calSvg, dateSpan);

        const liLoc = document.createElement('li');
        const pinSvg = document.createElementNS(SVG_NS, 'svg');
        pinSvg.setAttribute('viewBox', '0 0 16 16');
        pinSvg.setAttribute('width', '14');
        pinSvg.setAttribute('height', '14');
        pinSvg.setAttribute('aria-hidden', 'true');
        const pPath = document.createElementNS(SVG_NS, 'path');
        pPath.setAttribute('d', 'M8 1.5C5.24 1.5 3 3.74 3 6.5C3 10.1 8 14.5 8 14.5C8 14.5 13 10.1 13 6.5C13 3.74 10.76 1.5 8 1.5ZM8 8.3C7.01 8.3 6.2 7.49 6.2 6.5C6.2 5.51 7.01 4.7 8 4.7C8.99 4.7 9.8 5.51 9.8 6.5C9.8 7.49 8.99 8.3 8 8.3Z');
        pPath.setAttribute('fill', 'currentColor');
        pinSvg.append(pPath);
        const locSpan = document.createElement('span');
        locSpan.textContent = t(ev.location);
        liLoc.append(pinSvg, locSpan);

        meta.append(liDate, liLoc);
        body.append(h3, meta);
        frame.append(img, scrim, body);
        card.append(ribbon, frame);
        frag.append(card);
      }
      carouselTrack.replaceChildren(frag);
    }
  }

  // Sync Home Stay Updated News Carousel with all articles from Content Store
  const homeNewsTrack = document.getElementById('news-carousel-track');
  if (homeNewsTrack) {
    const allNews = getNews();
    const frag = document.createDocumentFragment();
    for (const item of allNews) {
      const article = document.createElement('article');
      article.className = 'news-card';

      const img = document.createElement('img');
      img.src = item.image || 'assets/images/news/luxperience-sydney.jpg';
      img.alt = item.alt || item.title;
      img.width = 640;
      img.height = 380;
      img.loading = 'lazy';
      applyImageFit(img, item.imageFit);

      const dateP = document.createElement('p');
      dateP.className = 'news-date';
      const calSvg = document.createElementNS(SVG_NS, 'svg');
      calSvg.setAttribute('viewBox', '0 0 16 16');
      calSvg.setAttribute('width', '14');
      calSvg.setAttribute('height', '14');
      calSvg.setAttribute('aria-hidden', 'true');
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', '2');
      rect.setAttribute('y', '3');
      rect.setAttribute('width', '12');
      rect.setAttribute('height', '11');
      rect.setAttribute('rx', '2');
      rect.setAttribute('fill', 'none');
      rect.setAttribute('stroke', 'currentColor');
      rect.setAttribute('stroke-width', '1.4');
      const cPath = document.createElementNS(SVG_NS, 'path');
      cPath.setAttribute('d', 'M2 6.5H14M5.2 1.8V4.2M10.8 1.8V4.2');
      cPath.setAttribute('fill', 'none');
      cPath.setAttribute('stroke', 'currentColor');
      cPath.setAttribute('stroke-width', '1.4');
      cPath.setAttribute('stroke-linecap', 'round');
      calSvg.append(rect, cPath);
      const time = document.createElement('time');
      time.dateTime = item.dateIso || '';
      time.textContent = t(item.dateLabel || item.dateIso || '');
      dateP.append(calSvg, time);

      const h3 = document.createElement('h3');
      const link = document.createElement('a');
      link.className = 'card-link';
      link.href = item.url || 'https://kemenpar.go.id/news';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = t(item.title);
      h3.append(link);

      article.append(img, dateP, h3);
      frag.append(article);
    }
    homeNewsTrack.replaceChildren(frag);
    newsCarousel?.syncButtons();
  }
  eventsCarousel?.syncButtons();
}

syncHomeContentFromStore();
window.addEventListener('storage', syncHomeContentFromStore);

// Re-render dynamic calendar & highlights when language switches
window.addEventListener('wi:langchange', () => {
  syncHomeContentFromStore();
  renderCalendar();
  renderHighlights();
  syncNavbarLayout(true);
});

/* ==========================================================================
   11. Dedicated Mobile Bottom Navigation Dock (Public Pages < 760px Only)
   ========================================================================== */
function initMobileBottomNav() {
  if (!siteHeader || document.getElementById('mobile-bottom-nav')) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const lastSeg = (rawPath.split('/').pop() || 'index').replace(/\.html$/, '');
  const activeKey =
    lastSeg === '' || lastSeg === 'index' || lastSeg === 'manca'
      ? 'home'
      : lastSeg === 'event' || lastSeg === 'event-detail'
        ? 'events'
        : lastSeg === 'experience' || lastSeg === 'documentation'
          ? 'experience'
          : lastSeg === 'news'
            ? 'news'
            : '';

  const items = [
    {
      key: 'home',
      href: './',
      labelKey: 'Home',
      paths: ['M3 8.5L10 3L17 8.5V16.2A1.3 1.3 0 0 1 15.7 17.5H4.3A1.3 1.3 0 0 1 3 16.2V8.5Z', 'M7.5 17.5V11.5H12.5V17.5'],
    },
    {
      key: 'events',
      href: 'event',
      labelKey: 'Events',
      paths: ['M3.5 5.5A1.5 1.5 0 0 1 5 4H15A1.5 1.5 0 0 1 16.5 5.5V15.5A1.5 1.5 0 0 1 15 17H5A1.5 1.5 0 0 1 3.5 15.5V5.5Z', 'M3.5 8.2H16.5M6.8 2.5V5.2M13.2 2.5V5.2'],
    },
    {
      key: 'experience',
      href: 'experience',
      labelKey: 'Experience',
      paths: ['M10 2.5L12.1 7.6L17.5 8.1L13.4 11.7L14.6 17L10 14.2L5.4 17L6.6 11.7L2.5 8.1L7.9 7.6L10 2.5Z'],
    },
    {
      key: 'news',
      href: 'news',
      labelKey: 'News',
      paths: ['M4 4.5H13.5A1.5 1.5 0 0 1 15 6V15.5A1.5 1.5 0 0 0 16.5 14V7.5H15', 'M4 4.5V15A1.5 1.5 0 0 0 5.5 16.5H15.2', 'M6.8 8H12.2M6.8 11H12.2M6.8 13.8H10.2'],
    },
  ];

  const nav = document.createElement('nav');
  nav.id = 'mobile-bottom-nav';
  nav.className = 'mobile-bottom-nav';
  nav.setAttribute('aria-label', 'Mobile quick navigation');

  const labelSpans = [];

  for (const item of items) {
    const link = document.createElement('a');
    link.className = 'mobile-bottom-link';
    link.href = item.href;
    if (item.key === activeKey) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
    }

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', '19');
    svg.setAttribute('height', '19');
    svg.setAttribute('aria-hidden', 'true');

    for (const d of item.paths) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', '1.65');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      svg.append(p);
    }

    const span = document.createElement('span');
    span.className = 'mobile-bottom-label';
    span.textContent = t(item.shortLabel || item.labelKey);
    labelSpans.push({ span, key: item.shortLabel || item.labelKey });

    link.append(svg, span);
    nav.append(link);
  }

  document.body.append(nav);

  window.addEventListener('wi:langchange', () => {
    for (const entry of labelSpans) {
      entry.span.textContent = t(entry.key);
    }
  });
}

initMobileBottomNav();

// Initialize saved language (defaults to English 'EN')
initI18n();
