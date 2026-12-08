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

  siteHeader.classList.add('is-measuring', 'is-wide');
  const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth && window.innerWidth >= 760;

  if (fitsInline) {
    siteMenu.removeAttribute('popover');
    menuButton.setAttribute('aria-expanded', 'false');
  } else {
    siteHeader.classList.remove('is-wide');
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
    if (menuButton) {
      menuButton.setAttribute('aria-expanded', String(event.newState === 'open'));
    }
  });

  // Close mobile popover menu when selecting an anchor link inside it
  siteMenu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link && siteMenu.hasAttribute('popover') && siteMenu.matches(':popover-open')) {
      siteMenu.hidePopover?.();
    }
  });
}

/* ==========================================================================
   2. Floating Header Popovers (Region & Language) + Anchor Fallback
   ========================================================================== */
function wireFloatingPopover(triggerId, popoverId) {
  const trigger = document.getElementById(triggerId);
  const popover = document.getElementById(popoverId);
  if (!trigger || !popover) return;

  popover.addEventListener('toggle', (event) => {
    const isOpen = event.newState === 'open';
    trigger.setAttribute('aria-expanded', String(isOpen));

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

wireFloatingPopover('region-trigger', 'region-popover');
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
    currentLangCode.textContent = code;
    langTrigger.setAttribute('aria-label', `Language: ${btn.textContent.trim()}`);
    for (const item of langOptions.querySelectorAll('button[data-lang]')) {
      item.setAttribute('aria-pressed', String(item === btn));
    }
    langPopover?.hidePopover?.();
  });
}

// Close region popover on link click
const regionPopover = document.getElementById('region-popover');
regionPopover?.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    regionPopover.hidePopover?.();
  }
});

/* ==========================================================================
   3. Focus Region Market Cards Interactive Insight Bar
   ========================================================================== */
const marketCards = document.querySelectorAll('.market-card');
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

/* ==========================================================================
   4. Interactive Event Calendar (Defaults to December 2026)
   ========================================================================== */
const CALENDAR_EVENTS = {
  '2026-11-20': { type: 'other', title: "Showcasing Indonesia's Culture in South Korea" },
  '2026-11-25': { type: 'promotion', title: 'Indonesia Tourism Roadshow Concludes in Australia' },
  '2026-11-28': { type: 'event', title: 'Wonderful Indonesia Strengthens Promotion in Asia' },
  '2026-12-02': { type: 'other', title: 'East Asia Trade Partner Briefing Webinar' },
  '2026-12-06': { type: 'other', title: 'Cultural Heritage Media Familiarization Trip' },
  '2026-12-08': { type: 'promotion', title: 'Winter Island Escapes Campaign Launch' },
  '2026-12-10': { type: 'event', title: 'Tokyo Pre-Fair B2B Tabletop Networking' },
  '2026-12-12': { type: 'event', title: 'Indonesia Travel Fair 2026 in Tokyo (Day 1)' },
  '2026-12-13': { type: 'event', title: 'Indonesia Travel Fair 2026 in Tokyo (Day 2)' },
  '2026-12-14': { type: 'event', title: 'Indonesia Travel Fair 2026 in Tokyo (Day 3)' },
  '2026-12-18': { type: 'promotion', title: 'Oceania Airlines Co-Op Holiday Showcase' },
  '2026-12-23': { type: 'other', title: 'Year-End Regional Tourism Partner Appreciation' },
  '2027-01-14': { type: 'other', title: 'Australia Travel Agents Destination Workshop' },
  '2027-01-20': { type: 'promotion', title: 'Wonderful Indonesia Travel Expo 2027 — Sydney (Day 1)' },
  '2027-01-21': { type: 'promotion', title: 'Wonderful Indonesia Travel Expo 2027 — Sydney (Day 2)' },
  '2027-01-22': { type: 'promotion', title: 'Wonderful Indonesia Travel Expo 2027 — Sydney (Day 3)' },
  '2027-02-10': { type: 'other', title: 'Korea Media & K-Creator Bali Preview' },
  '2027-02-15': { type: 'event', title: 'Indonesia Tourism Roadshow 2027 — Seoul (Day 1)' },
  '2027-02-16': { type: 'event', title: 'Indonesia Tourism Roadshow 2027 — Seoul (Day 2)' },
  '2027-02-17': { type: 'event', title: 'Indonesia Tourism Roadshow 2027 — Seoul (Day 3)' }
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

let viewYear = 2026;
let viewMonth = 11; // 0-indexed: 11 = December 2026
let selectedIso = '2026-12-12';

const calMonthLabel = document.getElementById('cal-month-label');
const calDaysGrid = document.getElementById('cal-days');
const calPrevBtn = document.getElementById('cal-prev');
const calNextBtn = document.getElementById('cal-next');
const calSelectedInfo = document.getElementById('cal-selected-info');

function formatIso(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function updateSelectedCaption(iso) {
  if (!calSelectedInfo) return;
  const [y, m, d] = iso.split('-').map(Number);
  const humanDate = `${d} ${SHORT_MONTHS[m - 1]} ${y}`;
  const entry = CALENDAR_EVENTS[iso];

  calSelectedInfo.replaceChildren();

  const dot = document.createElement('span');
  dot.className = `cal-dot cal-dot--${entry ? entry.type : 'event'}`;
  dot.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  const strong = document.createElement('strong');
  strong.textContent = `${humanDate}: `;
  text.append(strong);
  text.append(
    document.createTextNode(
      entry ? entry.title : 'No scheduled public exhibition — open for partner inquiries.'
    )
  );

  calSelectedInfo.append(dot, text);
}

function renderCalendar() {
  if (!calDaysGrid || !calMonthLabel) return;
  calMonthLabel.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;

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

  // Trailing days from next month to complete the final week row
  const totalCells = firstWeekday + daysInMonth;
  const trailingCount = (7 - (totalCells % 7)) % 7;
  for (let nextDay = 1; nextDay <= trailingCount; nextDay++) {
    const cell = document.createElement('span');
    cell.className = 'cal-day cal-day--outside';
    cell.textContent = String(nextDay);
    cell.setAttribute('aria-hidden', 'true');
    fragment.append(cell);
  }

  calDaysGrid.replaceChildren(fragment);
}

calDaysGrid?.addEventListener('click', (event) => {
  const btn = event.target.closest('button.cal-day[data-iso]');
  if (!btn) return;
  selectedIso = btn.dataset.iso;
  renderCalendar();
  updateSelectedCaption(selectedIso);
});

calPrevBtn?.addEventListener('click', () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  renderCalendar();
});

calNextBtn?.addEventListener('click', () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderCalendar();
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
    updateSelectedCaption(selectedIso);
  });
}

renderCalendar();
updateSelectedCaption(selectedIso);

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
  { title: 'Indonesia Travel Fair 2026 in Tokyo — 12–14 Dec 2026', href: '#featured-events' },
  { title: 'Wonderful Indonesia Travel Expo 2027 in Sydney — 20–22 Jan 2027', href: '#featured-events' },
  { title: 'Indonesia Tourism Roadshow 2027 in Seoul — 15–17 Feb 2027', href: '#featured-events' },
  { title: 'Focus Region: China, Japan, S. Korea, Australia, New Zealand, Taiwan, Hong Kong', href: '#focus-region' },
  { title: 'Interactive Event Calendar — Plan Your Participation', href: '#event-calendar' },
  { title: 'Wonderful Indonesia Strengthens Promotion in Asia (28 Nov 2026)', href: '#news-updates' },
  { title: 'Indonesia Tourism Roadshow Concludes in Australia (25 Nov 2026)', href: '#news-updates' },
  { title: "Showcasing Indonesia's Culture in South Korea (20 Nov 2026)", href: '#news-updates' }
];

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
    empty.textContent = `No activities matching "${query}". Try "Tokyo", "Sydney", "Seoul", or "Roadshow".`;
    searchResults.append(empty);
    return;
  }

  for (const item of matches) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = item.href;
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
    const target = document.querySelector(firstLink.getAttribute('href'));
    target?.scrollIntoView({ behavior: 'smooth' });
  }
});
