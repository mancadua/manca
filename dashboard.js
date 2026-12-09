import {
  EVENT_CATEGORY_OPTIONS,
  EVENT_IMAGE_PRESETS,
  NEWS_CATEGORY_OPTIONS,
  NEWS_IMAGE_PRESETS,
  formatIsoToLabel,
  getEvents,
  getNews,
  hasCustomEvents,
  hasCustomNews,
  resetEvents,
  resetNews,
  saveEvents,
  saveNews,
  slugify
} from './content-store.js';

const AUTH_KEY = 'wi_admin_auth';
const VALID_USER = '123';
const VALID_PASS = '123';

/* ==========================================================================
   1. Login Gate & Session Handling
   ========================================================================== */
const loginView = document.getElementById('admin-login-view');
const appView = document.getElementById('admin-app-view');
const loginForm = document.getElementById('admin-login-form');
const loginUserInput = document.getElementById('admin-username');
const loginPassInput = document.getElementById('admin-password');
const loginError = document.getElementById('admin-login-error');
const logoutBtn = document.getElementById('admin-logout-btn');

function isAuthenticated() {
  try {
    return sessionStorage.getItem(AUTH_KEY) === '1';
  } catch {
    return false;
  }
}

function showDashboard() {
  if (loginView) loginView.hidden = true;
  if (appView) appView.hidden = false;
  refreshAllViews();
}

function showLogin() {
  if (appView) appView.hidden = true;
  if (loginView) loginView.hidden = false;
  if (loginError) loginError.hidden = true;
  loginForm?.reset();
  loginUserInput?.focus();
}

loginForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const user = (loginUserInput?.value || '').trim();
  const pass = (loginPassInput?.value || '').trim();

  if (user === VALID_USER && pass === VALID_PASS) {
    try {
      sessionStorage.setItem(AUTH_KEY, '1');
    } catch {
      // Proceed even if sessionStorage is restricted
    }
    if (loginError) loginError.hidden = true;
    showDashboard();
    showToast('Signed in as Administrator.');
  } else {
    if (loginError) {
      loginError.textContent = 'Invalid username or password. Please try again.';
      loginError.hidden = false;
    }
    loginPassInput?.focus();
    loginPassInput?.select();
  }
});

logoutBtn?.addEventListener('click', () => {
  try {
    sessionStorage.removeItem(AUTH_KEY);
  } catch {
    // Ignore
  }
  showLogin();
});

/* ==========================================================================
   2. Toast & Confirm Modal Helpers
   ========================================================================== */
const toastEl = document.getElementById('admin-toast');
let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3200);
}

const confirmModal = document.getElementById('confirm-modal');
const confirmTitle = document.getElementById('confirm-modal-title');
const confirmMsg = document.getElementById('confirm-modal-msg');
const confirmOkBtn = document.getElementById('confirm-modal-ok');
let pendingConfirmAction = null;

function openConfirm({ title, message, okLabel = 'Delete', onConfirm }) {
  if (!confirmModal || !confirmTitle || !confirmMsg || !confirmOkBtn) return;
  confirmTitle.textContent = title;
  confirmMsg.textContent = message;
  confirmOkBtn.textContent = okLabel;
  pendingConfirmAction = onConfirm;
  confirmModal.showModal();
}

confirmOkBtn?.addEventListener('click', () => {
  const fn = pendingConfirmAction;
  pendingConfirmAction = null;
  confirmModal?.close();
  if (typeof fn === 'function') fn();
});

for (const closeBtn of document.querySelectorAll('[data-close-dialog]')) {
  closeBtn.addEventListener('click', () => {
    const id = closeBtn.getAttribute('data-close-dialog');
    document.getElementById(id)?.close();
  });
}

/* ==========================================================================
   3. Tabs & KPI Stats
   ========================================================================== */
const tabButtons = document.querySelectorAll('.admin-tab[data-tab]');
const panelEvents = document.getElementById('panel-events');
const panelNews = document.getElementById('panel-news');

for (const tabBtn of tabButtons) {
  tabBtn.addEventListener('click', () => {
    const target = tabBtn.dataset.tab;
    for (const btn of tabButtons) {
      const active = btn === tabBtn;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    }
    if (panelEvents) panelEvents.hidden = target !== 'events';
    if (panelNews) panelNews.hidden = target !== 'news';
  });
}

function updateStats(events, news) {
  const salesCount = events.filter((e) => e.categorySlug === 'sales-mission').length;
  const expoCount = events.filter((e) => e.categorySlug === 'bursa-pariwisata').length;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };

  setTxt('stat-total-events', events.length);
  setTxt('stat-sales-missions', salesCount);
  setTxt('stat-exhibitions', expoCount);
  setTxt('stat-total-news', news.length);
  setTxt('tab-count-events', events.length);
  setTxt('tab-count-news', news.length);

  const syncBadge = document.getElementById('admin-sync-badge');
  const syncLabel = document.getElementById('admin-sync-label');
  const isCustom = hasCustomEvents() || hasCustomNews();
  if (syncBadge) syncBadge.classList.toggle('is-custom', isCustom);
  if (syncLabel) {
    syncLabel.textContent = isCustom
      ? 'Live Custom Changes Saved'
      : 'Default Seed Data Active';
  }
}

/* ==========================================================================
   4. Events Management (List, Search, Add, Edit, Delete, Reset)
   ========================================================================== */
const eventsListEl = document.getElementById('admin-events-list');
const eventsEmptyEl = document.getElementById('admin-events-empty');
const eventsSearchInput = document.getElementById('events-search-input');
const eventsCatFilter = document.getElementById('events-category-filter');
const addEventBtn = document.getElementById('add-event-btn');
const resetEventsBtn = document.getElementById('reset-events-btn');

const eventModal = document.getElementById('event-modal');
const eventModalTitle = document.getElementById('event-modal-title');
const eventForm = document.getElementById('event-form');
const eventEditIndex = document.getElementById('event-edit-index');
const evTitle = document.getElementById('ev-title');
const evCategory = document.getElementById('ev-category');
const evCalendarIso = document.getElementById('ev-calendar-iso');
const evShortDate = document.getElementById('ev-short-date');
const evLocation = document.getElementById('ev-location');
const evVenue = document.getElementById('ev-venue');
const evImagePreset = document.getElementById('ev-image-preset');
const evImageUrl = document.getElementById('ev-image-url');
const evDesc = document.getElementById('ev-desc');
const evOrganizer = document.getElementById('ev-organizer');
const evMarketsGroup = document.getElementById('ev-markets-group');

function populatePresetSelect(selectEl, presets) {
  if (!selectEl) return;
  selectEl.replaceChildren();
  for (const preset of presets) {
    const opt = document.createElement('option');
    opt.value = preset.value;
    opt.textContent = preset.label;
    selectEl.append(opt);
  }
}

populatePresetSelect(evImagePreset, EVENT_IMAGE_PRESETS);

evImagePreset?.addEventListener('change', () => {
  if (evImageUrl) evImageUrl.value = evImagePreset.value;
});

function renderEventsList() {
  if (!eventsListEl) return;
  const events = getEvents();
  const q = (eventsSearchInput?.value || '').trim().toLowerCase();
  const cat = eventsCatFilter?.value || 'all';

  const filtered = events
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      if (cat !== 'all' && item.categorySlug !== cat) return false;
      if (!q) return true;
      return `${item.title} ${item.location} ${item.shortDate} ${item.category}`.toLowerCase().includes(q);
    });

  const frag = document.createDocumentFragment();
  for (const { item, idx } of filtered) {
    const row = document.createElement('article');
    row.className = 'admin-item-card';

    const thumb = document.createElement('img');
    thumb.className = 'admin-item-thumb';
    thumb.src = item.image || 'assets/images/event-tokyo.jpg';
    thumb.alt = item.title;
    thumb.width = 160;
    thumb.height = 100;
    thumb.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'admin-item-info';

    const metaRow = document.createElement('div');
    metaRow.className = 'admin-item-meta';

    const badge = document.createElement('span');
    badge.className = `admin-pill ${item.categorySlug === 'bursa-pariwisata' ? 'admin-pill--expo' : 'admin-pill--sales'}`;
    badge.textContent = item.category;

    const dateSpan = document.createElement('span');
    dateSpan.className = 'admin-item-date';
    dateSpan.textContent = `${item.shortDate || item.dateRange} · ${item.location}`;

    metaRow.append(badge, dateSpan);

    const h3 = document.createElement('h3');
    h3.className = 'admin-item-title';
    h3.textContent = item.title;

    const desc = document.createElement('p');
    desc.className = 'admin-item-desc';
    desc.textContent = item.cardDesc || (item.overview && item.overview[0]) || '';

    info.append(metaRow, h3, desc);

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    const viewLink = document.createElement('a');
    viewLink.className = 'admin-btn admin-btn--sm admin-btn--ghost';
    viewLink.href = `event-detail?slug=${encodeURIComponent(item.slug)}`;
    viewLink.target = '_blank';
    viewLink.rel = 'noopener noreferrer';
    viewLink.textContent = 'View';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'admin-btn admin-btn--sm admin-btn--ghost';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openEventModal(idx));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'admin-btn admin-btn--sm admin-btn--danger-outline';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      openConfirm({
        title: 'Delete Event',
        message: `Remove "${item.title}" from the website? It will be removed from Home, Calendar, and Events pages immediately.`,
        okLabel: 'Delete Event',
        onConfirm: () => {
          const list = getEvents();
          list.splice(idx, 1);
          saveEvents(list);
          refreshAllViews();
          showToast(`Deleted event "${item.title}".`);
        }
      });
    });

    actions.append(viewLink, editBtn, delBtn);
    row.append(thumb, info, actions);
    frag.append(row);
  }

  eventsListEl.replaceChildren(frag);
  if (eventsEmptyEl) eventsEmptyEl.hidden = filtered.length > 0;
}

function openEventModal(index = -1) {
  if (!eventModal || !eventForm) return;
  eventForm.reset();
  eventEditIndex.value = String(index);

  const checkboxes = evMarketsGroup?.querySelectorAll('input[type="checkbox"]') || [];
  for (const cb of checkboxes) cb.checked = false;

  if (index >= 0) {
    const item = getEvents()[index];
    if (!item) return;
    eventModalTitle.textContent = 'Edit Event';
    evTitle.value = item.title || '';
    evCategory.value = item.categorySlug || 'sales-mission';
    evCalendarIso.value = item.calendarIso || '2027-06-15';
    evShortDate.value = item.shortDate || item.dateRange || '';
    evLocation.value = item.location || '';
    evVenue.value = item.venue || '';
    evImageUrl.value = item.image || EVENT_IMAGE_PRESETS[0].value;
    evDesc.value = item.cardDesc || (item.overview && item.overview[0]) || '';
    evOrganizer.value = item.organizer || 'Assistant Deputy for International Tourism Marketing II, Ministry of Tourism RI';

    const matchedPreset = EVENT_IMAGE_PRESETS.find((p) => p.value === item.image);
    if (matchedPreset && evImagePreset) evImagePreset.value = matchedPreset.value;

    const markets = item.markets || [];
    for (const cb of checkboxes) {
      cb.checked = markets.includes(cb.value);
    }
  } else {
    eventModalTitle.textContent = 'Add New Event';
    evCategory.value = 'sales-mission';
    evCalendarIso.value = '2027-06-15';
    evImagePreset.value = EVENT_IMAGE_PRESETS[0].value;
    evImageUrl.value = EVENT_IMAGE_PRESETS[0].value;
    evOrganizer.value = 'Assistant Deputy for International Tourism Marketing II, Ministry of Tourism RI';
  }

  eventModal.showModal();
  evTitle?.focus();
}

addEventBtn?.addEventListener('click', () => openEventModal(-1));

eventForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = evTitle.value.trim();
  const catSlug = evCategory.value;
  const catLabel = EVENT_CATEGORY_OPTIONS.find((c) => c.slug === catSlug)?.label || 'Sales Mission';
  const calendarIso = evCalendarIso.value || '2027-06-15';
  const shortDate = evShortDate.value.trim() || formatIsoToLabel(calendarIso);
  const location = evLocation.value.trim();
  const venue = evVenue.value.trim() || location;
  const image = evImageUrl.value.trim() || evImagePreset.value || 'assets/images/event-tokyo.jpg';
  const desc = evDesc.value.trim();
  const organizer = evOrganizer.value.trim() || 'Assistant Deputy for International Tourism Marketing II, Ministry of Tourism RI';

  const checkedMarkets = [...(evMarketsGroup?.querySelectorAll('input[type="checkbox"]:checked') || [])].map((cb) => cb.value);
  const markets = checkedMarkets.length ? checkedMarkets : ['more'];

  const [cityPart, ...restLoc] = location.split(',');
  const city = (cityPart || location).trim();
  const country = restLoc.join(',').trim() || city;

  const list = getEvents();
  const editIdx = Number.parseInt(eventEditIndex.value, 10);
  const existing = editIdx >= 0 ? list[editIdx] : null;
  const slug = existing?.slug || `${slugify(title)}-${Date.now().toString(36).slice(-4)}`;

  const record = {
    slug,
    id: existing?.id || slug,
    title,
    category: catLabel,
    categorySlug: catSlug,
    dateRange: shortDate,
    shortDate,
    calendarIso,
    location,
    city,
    country,
    markets,
    venue,
    mapQuery: location.replace(/\s+/g, '+'),
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
    image,
    alt: `${title} — ${location}`,
    participation: catSlug === 'bursa-pariwisata' ? 'International Exhibition · Open Registration' : 'B2B Trade Mission · By Registration',
    organizer,
    cardDesc: desc,
    overview: existing?.overview?.length > 1 ? [desc, ...existing.overview.slice(1)] : [desc],
    infoList: [
      { label: 'Event', value: title },
      { label: 'Date', value: shortDate },
      { label: 'Location', value: location },
      { label: 'Category', value: catLabel },
      { label: 'Organizer', value: organizer }
    ],
    closingNote: existing?.closingNote || 'Indonesian tourism sellers and regional trade partners are welcome to participate in this official promotional activity.'
  };

  if (editIdx >= 0 && list[editIdx]) {
    list[editIdx] = record;
    saveEvents(list);
    showToast(`Updated event "${title}".`);
  } else {
    list.unshift(record);
    saveEvents(list);
    showToast(`Added event "${title}".`);
  }

  eventModal.close();
  refreshAllViews();
});

resetEventsBtn?.addEventListener('click', () => {
  openConfirm({
    title: 'Reset Default Events',
    message: 'Restore the original 12 default events? Any custom event additions or deletions will be cleared.',
    okLabel: 'Reset Events',
    onConfirm: () => {
      resetEvents();
      refreshAllViews();
      showToast('Events restored to default data.');
    }
  });
});

eventsSearchInput?.addEventListener('input', renderEventsList);
eventsCatFilter?.addEventListener('change', renderEventsList);

/* ==========================================================================
   5. News Management (List, Search, Add, Edit, Delete, Reset)
   ========================================================================== */
const newsListEl = document.getElementById('admin-news-list');
const newsEmptyEl = document.getElementById('admin-news-empty');
const newsSearchInput = document.getElementById('news-search-input');
const newsCatFilter = document.getElementById('news-category-filter');
const addNewsBtn = document.getElementById('add-news-btn');
const resetNewsBtn = document.getElementById('reset-news-btn');

const newsModal = document.getElementById('news-modal');
const newsModalTitle = document.getElementById('news-modal-title');
const newsForm = document.getElementById('news-form');
const newsEditIndex = document.getElementById('news-edit-index');
const nwTitle = document.getElementById('nw-title');
const nwCategory = document.getElementById('nw-category');
const nwDateIso = document.getElementById('nw-date-iso');
const nwMarket = document.getElementById('nw-market');
const nwUrl = document.getElementById('nw-url');
const nwImagePreset = document.getElementById('nw-image-preset');
const nwImageUrl = document.getElementById('nw-image-url');
const nwSummary = document.getElementById('nw-summary');

populatePresetSelect(nwImagePreset, NEWS_IMAGE_PRESETS);

nwImagePreset?.addEventListener('change', () => {
  if (nwImageUrl) nwImageUrl.value = nwImagePreset.value;
});

function renderNewsList() {
  if (!newsListEl) return;
  const news = getNews();
  const q = (newsSearchInput?.value || '').trim().toLowerCase();
  const cat = newsCatFilter?.value || 'all';

  const filtered = news
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      if (cat !== 'all' && item.categorySlug !== cat) return false;
      if (!q) return true;
      return `${item.title} ${item.market} ${item.summary} ${item.category}`.toLowerCase().includes(q);
    });

  const frag = document.createDocumentFragment();
  for (const { item, idx } of filtered) {
    const row = document.createElement('article');
    row.className = 'admin-item-card';

    const thumb = document.createElement('img');
    thumb.className = 'admin-item-thumb';
    thumb.src = item.image || 'assets/images/news/luxperience-sydney.jpg';
    thumb.alt = item.title;
    thumb.width = 160;
    thumb.height = 100;
    thumb.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'admin-item-info';

    const metaRow = document.createElement('div');
    metaRow.className = 'admin-item-meta';

    const badge = document.createElement('span');
    badge.className = 'admin-pill admin-pill--news';
    badge.textContent = item.category;

    const dateSpan = document.createElement('span');
    dateSpan.className = 'admin-item-date';
    dateSpan.textContent = `${item.dateLabel} · ${item.market}`;

    metaRow.append(badge, dateSpan);

    const h3 = document.createElement('h3');
    h3.className = 'admin-item-title';
    h3.textContent = item.title;

    const desc = document.createElement('p');
    desc.className = 'admin-item-desc';
    desc.textContent = item.summary;

    info.append(metaRow, h3, desc);

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    const openLink = document.createElement('a');
    openLink.className = 'admin-btn admin-btn--sm admin-btn--ghost';
    openLink.href = item.url || 'https://kemenpar.go.id/news';
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.textContent = 'Source';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'admin-btn admin-btn--sm admin-btn--ghost';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openNewsModal(idx));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'admin-btn admin-btn--sm admin-btn--danger-outline';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      openConfirm({
        title: 'Delete News Article',
        message: `Remove "${item.title}" from the website? It will be removed from Home and News pages immediately.`,
        okLabel: 'Delete News',
        onConfirm: () => {
          const list = getNews();
          list.splice(idx, 1);
          saveNews(list);
          refreshAllViews();
          showToast(`Deleted news "${item.title}".`);
        }
      });
    });

    actions.append(openLink, editBtn, delBtn);
    row.append(thumb, info, actions);
    frag.append(row);
  }

  newsListEl.replaceChildren(frag);
  if (newsEmptyEl) newsEmptyEl.hidden = filtered.length > 0;
}

function openNewsModal(index = -1) {
  if (!newsModal || !newsForm) return;
  newsForm.reset();
  newsEditIndex.value = String(index);

  if (index >= 0) {
    const item = getNews()[index];
    if (!item) return;
    newsModalTitle.textContent = 'Edit News Article';
    nwTitle.value = item.title || '';
    nwCategory.value = item.categorySlug || 'quality-tourism';
    nwDateIso.value = item.dateIso || '2026-12-09';
    nwMarket.value = item.market || '';
    nwUrl.value = item.url || 'https://kemenpar.go.id/news';
    nwImageUrl.value = item.image || NEWS_IMAGE_PRESETS[0].value;
    nwSummary.value = item.summary || '';

    const matchedPreset = NEWS_IMAGE_PRESETS.find((p) => p.value === item.image);
    if (matchedPreset && nwImagePreset) nwImagePreset.value = matchedPreset.value;
  } else {
    newsModalTitle.textContent = 'Add New News Article';
    nwCategory.value = 'quality-tourism';
    nwDateIso.value = new Date().toISOString().slice(0, 10);
    nwUrl.value = 'https://kemenpar.go.id/news';
    nwImagePreset.value = NEWS_IMAGE_PRESETS[0].value;
    nwImageUrl.value = NEWS_IMAGE_PRESETS[0].value;
  }

  newsModal.showModal();
  nwTitle?.focus();
}

addNewsBtn?.addEventListener('click', () => openNewsModal(-1));

newsForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = nwTitle.value.trim();
  const catSlug = nwCategory.value;
  const catLabel = NEWS_CATEGORY_OPTIONS.find((c) => c.slug === catSlug)?.label || 'Quality Tourism';
  const dateIso = nwDateIso.value || new Date().toISOString().slice(0, 10);
  const dateLabel = formatIsoToLabel(dateIso);
  const market = nwMarket.value.trim();
  const url = nwUrl.value.trim() || 'https://kemenpar.go.id/news';
  const image = nwImageUrl.value.trim() || nwImagePreset.value || 'assets/images/news/luxperience-sydney.jpg';
  const summary = nwSummary.value.trim();

  const list = getNews();
  const editIdx = Number.parseInt(newsEditIndex.value, 10);
  const existing = editIdx >= 0 ? list[editIdx] : null;

  const record = {
    id: existing?.id || `${slugify(title)}-${Date.now().toString(36).slice(-4)}`,
    featured: editIdx >= 0 ? Boolean(existing?.featured) : true,
    category: catLabel,
    categorySlug: catSlug,
    market,
    dateIso,
    dateLabel,
    title,
    summary,
    image,
    alt: title,
    url
  };

  if (editIdx >= 0 && list[editIdx]) {
    list[editIdx] = record;
    saveNews(list);
    showToast(`Updated news "${title}".`);
  } else {
    list.unshift(record);
    saveNews(list);
    showToast(`Added news "${title}".`);
  }

  newsModal.close();
  refreshAllViews();
});

resetNewsBtn?.addEventListener('click', () => {
  openConfirm({
    title: 'Reset Default News',
    message: 'Restore the original default news articles? Any custom news additions or deletions will be cleared.',
    okLabel: 'Reset News',
    onConfirm: () => {
      resetNews();
      refreshAllViews();
      showToast('News restored to default data.');
    }
  });
});

newsSearchInput?.addEventListener('input', renderNewsList);
newsCatFilter?.addEventListener('change', renderNewsList);

/* ==========================================================================
   6. Export JSON Snapshot & Boot
   ========================================================================== */
const exportBtn = document.getElementById('admin-export-btn');

exportBtn?.addEventListener('click', () => {
  const payload = {
    exportedAt: new Date().toISOString(),
    events: getEvents(),
    news: getNews()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wonderful-indonesia-content-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported events & news JSON snapshot.');
});

function refreshAllViews() {
  const events = getEvents();
  const news = getNews();
  updateStats(events, news);
  renderEventsList();
  renderNewsList();
}

if (isAuthenticated()) {
  showDashboard();
} else {
  showLogin();
}
