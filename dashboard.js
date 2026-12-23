import {
  EVENT_CATEGORY_OPTIONS,
  NEWS_CATEGORY_OPTIONS,
  applyImageFit,
  approveChangeRequest,
  authenticateUser,
  compressImageFile,
  deleteFeedbackEntry,
  formatDateRange,
  formatIsoToLabel,
  getAdminProfile,
  getEvents,
  getFeedbackList,
  getHistory,
  getModerators,
  getNews,
  getRequests,
  getRestoreTimeRemaining,
  isHistoryRestorable,
  logHistory,
  rejectChangeRequest,
  renderFormattedText,
  restoreFromHistory,
  saveAdminProfile,
  saveEvents,
  saveModerators,
  saveNews,
  slugify,
  stripFormatting,
  submitChangeRequest,
  updateFeedbackStatus,
  withdrawChangeRequest
} from './content-store.js';
import { initTheme } from './theme.js';
import { COMPETITOR_BENCHMARK_AU, MARKETS_DATA, MONTHS_2026 } from './market-data.js';

initTheme();

const SESSION_KEY = 'wi_cms_session_v2';

let currentUser = null;
let activeView = 'overview';
let activeReqStatusFilter = 'all';
let activeHistoryFilter = 'all';
let activeFeedbackStatusFilter = 'all';

/* ==========================================================================
   1. Session & Role Auth (Admin + Moderator)
   ========================================================================== */
const loginView = document.getElementById('admin-login-view');
const appView = document.getElementById('admin-app-view');
const loginForm = document.getElementById('admin-login-form');
const loginUserInput = document.getElementById('admin-username');
const loginPassInput = document.getElementById('admin-password');
const loginError = document.getElementById('admin-login-error');
const logoutBtn = document.getElementById('admin-logout-btn');

const isAdmin = () => currentUser?.role === 'admin';

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.role === 'admin' || parsed.role === 'moderator')) {
      return parsed;
    }
  } catch {
    // Ignore
  }
  return null;
}

function saveSession(user) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } catch {
    // Ignore
  }
}

function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

function getInitials(name) {
  const parts = String(name || 'U').trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
}

function formatDateTime(iso) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return iso || '';
  }
}

function renderAvatarContent(el, name, avatarUrl) {
  if (!el) return;
  if (avatarUrl) {
    const img = document.createElement('img');
    img.className = 'admin-user-avatar-img';
    img.src = avatarUrl;
    img.alt = name || 'Profile photo';
    el.replaceChildren(img);
    el.classList.add('has-photo');
  } else {
    el.textContent = getInitials(name);
    el.classList.remove('has-photo');
  }
}

function applyRoleUI() {
  const admin = isAdmin();

  const avatarEl = document.getElementById('sidebar-user-avatar');
  const nameEl = document.getElementById('sidebar-user-name');
  const roleBadge = document.getElementById('sidebar-role-badge');
  const handleEl = document.getElementById('sidebar-user-handle');

  renderAvatarContent(avatarEl, currentUser?.name, currentUser?.avatar);
  if (nameEl) nameEl.textContent = currentUser?.name || 'User';
  if (roleBadge) {
    roleBadge.textContent = admin ? 'Admin' : 'Moderator';
    roleBadge.className = `admin-role-badge ${admin ? 'admin-role-badge--admin' : 'admin-role-badge--mod'}`;
  }
  if (handleEl) handleEl.textContent = `@${currentUser?.username || ''}`;

  const modNavItem = document.getElementById('nav-item-moderators');
  const historyTabBtn = document.getElementById('contents-tab-history');
  const statCardMods = document.getElementById('stat-card-mods');
  const quickOpenMods = document.getElementById('quick-open-mods');
  const editProfileBtn = document.getElementById('admin-edit-profile-btn');

  if (modNavItem) modNavItem.hidden = !admin;
  if (historyTabBtn) historyTabBtn.hidden = !admin;
  if (statCardMods) statCardMods.hidden = !admin;
  if (quickOpenMods) quickOpenMods.hidden = !admin;
  if (editProfileBtn) editProfileBtn.hidden = false;

  const navLabelReq = document.getElementById('nav-label-requests');
  const overviewEyebrow = document.getElementById('overview-eyebrow');
  const overviewDesc = document.getElementById('overview-desc');
  const statPendingLabel = document.getElementById('stat-pending-label');
  const statPendingSub = document.getElementById('stat-pending-sub');
  const reqEyebrow = document.getElementById('requests-eyebrow');
  const reqHeading = document.getElementById('requests-view-heading');
  const reqDesc = document.getElementById('requests-view-desc');
  const overviewRecentTitle = document.getElementById('overview-recent-title');
  const eventsSubmitBtn = document.getElementById('event-submit-btn');
  const newsSubmitBtn = document.getElementById('news-submit-btn');

  if (navLabelReq) navLabelReq.textContent = admin ? 'Approval Queue' : 'Change Requests';
  if (overviewEyebrow) overviewEyebrow.textContent = admin ? 'ADMINISTRATOR WORKSPACE' : 'MODERATOR WORKSPACE';
  if (overviewDesc) {
    overviewDesc.textContent = admin
      ? 'Monitor live website events, regional news articles, pending moderator change requests, and team access.'
      : 'Draft new events or news updates and track the approval status of your submitted change requests.';
  }
  if (statPendingLabel) statPendingLabel.textContent = admin ? 'Pending Approvals' : 'My Pending Requests';
  if (statPendingSub) statPendingSub.textContent = admin ? 'Awaiting your review' : 'Awaiting Administrator approval';
  if (reqEyebrow) reqEyebrow.textContent = admin ? 'ADMIN REVIEW QUEUE' : 'SUBMISSION TRACKER';
  if (reqHeading) reqHeading.textContent = admin ? 'Approval Queue' : 'My Change Requests';
  if (reqDesc) {
    reqDesc.textContent = admin
      ? 'Review event and news change requests submitted by Moderators. Approving a request publishes the change live immediately.'
      : 'Track every event and news addition, edit, or deletion request you have submitted for Administrator review.';
  }
  if (overviewRecentTitle) overviewRecentTitle.textContent = admin ? 'Recent Moderator Requests' : 'My Recent Change Requests';
  if (eventsSubmitBtn) eventsSubmitBtn.textContent = admin ? 'Save Event' : 'Submit for Approval';
  if (newsSubmitBtn) newsSubmitBtn.textContent = admin ? 'Save News' : 'Submit for Approval';

  if (!admin && (activeView === 'moderators' || activeView === 'history')) {
    switchView('overview');
  }
}

function showDashboard(user) {
  currentUser = user;
  if (loginView) loginView.hidden = true;
  if (appView) appView.hidden = false;
  applyRoleUI();
  switchView('overview');
  refreshAllViews();
}

function showLogin() {
  currentUser = null;
  if (appView) appView.hidden = true;
  if (loginView) loginView.hidden = false;
  if (loginError) loginError.hidden = true;
  loginForm?.reset();
  loginUserInput?.focus();
}

loginForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const res = authenticateUser(loginUserInput?.value, loginPassInput?.value);
  if (!res || res.error) {
    if (loginError) {
      loginError.textContent = res?.error || 'Invalid username or password. Please try again.';
      loginError.hidden = false;
    }
    loginPassInput?.focus();
    loginPassInput?.select();
    return;
  }

  saveSession(res);
  if (loginError) loginError.hidden = true;
  showDashboard(res);
  showToast(`Signed in as ${res.name} (${res.role === 'admin' ? 'Admin' : 'Moderator'}).`);
});

logoutBtn?.addEventListener('click', () => {
  clearSession();
  closeMobileSidebar();
  showLogin();
});

/* ==========================================================================
   2. Left Sidebar Navigation & Mobile Drawer
   ========================================================================== */
const sidebarEl = document.getElementById('admin-sidebar');
const sidebarToggleBtn = document.getElementById('admin-sidebar-toggle');
const sidebarBackdrop = document.getElementById('admin-sidebar-backdrop');
const sidebarCloseBtn = document.getElementById('admin-sidebar-close');
const mobileTitleEl = document.getElementById('admin-mobile-title');
const navButtons = document.querySelectorAll('.admin-nav-item[data-nav]');
const viewsMap = {
  overview: document.getElementById('view-overview'),
  contents: document.getElementById('view-contents'),
  requests: document.getElementById('view-requests'),
  moderators: document.getElementById('view-moderators'),
  analytics: document.getElementById('view-analytics'),
  feedback: document.getElementById('view-feedback')
};

const contentTabButtons = document.querySelectorAll('.admin-content-tab[data-content-tab]');
const contentPanelsMap = {
  events: document.getElementById('contents-panel-events'),
  news: document.getElementById('contents-panel-news'),
  history: document.getElementById('contents-panel-history')
};

function switchContentTab(tabName) {
  const safeTab = tabName === 'history' && !isAdmin() ? 'events' : tabName;
  for (const [key, panel] of Object.entries(contentPanelsMap)) {
    if (panel) panel.hidden = key !== safeTab;
  }
  for (const btn of contentTabButtons) {
    const active = btn.dataset.contentTab === safeTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }
}

for (const btn of contentTabButtons) {
  btn.addEventListener('click', () => switchContentTab(btn.dataset.contentTab));
}

function closeMobileSidebar() {
  sidebarEl?.classList.remove('is-open');
  if (sidebarBackdrop) sidebarBackdrop.hidden = true;
  sidebarToggleBtn?.setAttribute('aria-expanded', 'false');
}

sidebarToggleBtn?.addEventListener('click', () => {
  const open = !sidebarEl?.classList.contains('is-open');
  sidebarEl?.classList.toggle('is-open', open);
  if (sidebarBackdrop) sidebarBackdrop.hidden = !open;
  sidebarToggleBtn.setAttribute('aria-expanded', String(open));
});

sidebarBackdrop?.addEventListener('click', closeMobileSidebar);
sidebarCloseBtn?.addEventListener('click', closeMobileSidebar);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sidebarEl?.classList.contains('is-open')) {
    closeMobileSidebar();
  }
});

function switchView(viewName) {
  if (viewName === 'moderators' && !isAdmin()) return;
  activeView = viewName;

  for (const [key, section] of Object.entries(viewsMap)) {
    if (section) section.hidden = key !== viewName;
  }

  for (const btn of navButtons) {
    const active = btn.dataset.nav === viewName;
    btn.classList.toggle('is-active', active);
    if (active) {
      btn.setAttribute('aria-current', 'page');
      if (mobileTitleEl) {
        const labelSpan = btn.querySelector('.admin-nav-text');
        mobileTitleEl.textContent = labelSpan?.textContent || viewName;
      }
    } else {
      btn.removeAttribute('aria-current');
    }
  }

  closeMobileSidebar();
}

for (const btn of navButtons) {
  btn.addEventListener('click', () => switchView(btn.dataset.nav));
}

document.getElementById('quick-add-event')?.addEventListener('click', () => {
  switchView('contents');
  switchContentTab('events');
  openEventModal(-1);
});

document.getElementById('quick-add-news')?.addEventListener('click', () => {
  switchView('contents');
  switchContentTab('news');
  openNewsModal(-1);
});

document.getElementById('quick-open-requests')?.addEventListener('click', () => switchView('requests'));
document.getElementById('overview-view-all-req')?.addEventListener('click', () => switchView('requests'));
document.getElementById('quick-open-mods')?.addEventListener('click', () => switchView('moderators'));

/* ==========================================================================
   3. Interactive Image Upload + URL + Pan & Zoom Framing Controller
   ========================================================================== */
function createImageFramingController({
  editorId,
  fileInputId,
  urlInputId,
  stageId,
  previewImgId,
  zoomInputId,
  zoomValId,
  fallbackSrc,
  maxWidth = 1280
}) {
  const editor = document.getElementById(editorId);
  const fileInput = document.getElementById(fileInputId);
  const urlInput = document.getElementById(urlInputId);
  const stage = document.getElementById(stageId);
  const previewImg = document.getElementById(previewImgId);
  const zoomInput = document.getElementById(zoomInputId);
  const zoomVal = document.getElementById(zoomValId);

  const state = { src: '', x: 50, y: 50, scale: 1 };

  const render = () => {
    if (previewImg) {
      previewImg.src = state.src || fallbackSrc;
      applyImageFit(previewImg, state);
    }
    if (zoomInput) zoomInput.value = String(state.scale);
    if (zoomVal) zoomVal.textContent = `${state.scale.toFixed(2)}×`;
  };

  // Ratio switcher (Landscape 16:10 vs Portrait 3:4) when present
  const ratioButtons = editor?.querySelectorAll('.admin-ratio-btn[data-ratio]') || [];
  for (const btn of ratioButtons) {
    btn.addEventListener('click', () => {
      const ratio = btn.dataset.ratio;
      for (const b of ratioButtons) b.classList.toggle('is-active', b === btn);
      if (stage) {
        stage.classList.toggle('admin-crop-stage--landscape', ratio === 'landscape');
        stage.classList.toggle('admin-crop-stage--portrait', ratio === 'portrait');
      }
    });
  }

  // File upload with canvas compression
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, maxWidth, 0.82);
      state.src = dataUrl;
      state.x = 50;
      state.y = 50;
      state.scale = 1;
      if (urlInput) urlInput.value = '';
      render();
      showToast(`Uploaded "${file.name}". Drag or zoom to adjust framing.`);
    } catch {
      showToast('Could not read the selected image file.');
    }
    fileInput.value = '';
  });

  // Direct URL typing/pasting
  urlInput?.addEventListener('input', () => {
    const val = urlInput.value.trim();
    state.src = val;
    render();
  });

  // Zoom slider & step buttons
  zoomInput?.addEventListener('input', () => {
    state.scale = Math.min(2.5, Math.max(1, Number.parseFloat(zoomInput.value) || 1));
    render();
  });

  for (const stepBtn of editor?.querySelectorAll('[data-zoom-step]') || []) {
    stepBtn.addEventListener('click', () => {
      const delta = Number.parseFloat(stepBtn.dataset.zoomStep) || 0;
      state.scale = Math.min(2.5, Math.max(1, Number((state.scale + delta).toFixed(2))));
      render();
    });
  }

  editor?.querySelector('[data-zoom-reset]')?.addEventListener('click', () => {
    state.x = 50;
    state.y = 50;
    state.scale = 1;
    render();
  });

  // Drag-to-pan pointer interaction
  let dragging = false;
  let startClientX = 0;
  let startClientY = 0;
  let startPosX = 50;
  let startPosY = 50;

  stage?.addEventListener('pointerdown', (e) => {
    dragging = true;
    startClientX = e.clientX;
    startClientY = e.clientY;
    startPosX = state.x;
    startPosY = state.y;
    stage.classList.add('is-dragging');
    stage.setPointerCapture?.(e.pointerId);
  });

  stage?.addEventListener('pointermove', (e) => {
    if (!dragging || !stage) return;
    const rect = stage.getBoundingClientRect();
    const dx = ((e.clientX - startClientX) / Math.max(rect.width, 1)) * 100;
    const dy = ((e.clientY - startClientY) / Math.max(rect.height, 1)) * 100;
    state.x = Math.round(Math.min(100, Math.max(0, startPosX - dx)));
    state.y = Math.round(Math.min(100, Math.max(0, startPosY - dy)));
    render();
  });

  const endDrag = () => {
    dragging = false;
    stage?.classList.remove('is-dragging');
  };
  stage?.addEventListener('pointerup', endDrag);
  stage?.addEventListener('pointercancel', endDrag);

  return {
    set(src, fit) {
      state.src = src || '';
      state.x = typeof fit?.x === 'number' ? fit.x : 50;
      state.y = typeof fit?.y === 'number' ? fit.y : 50;
      state.scale = typeof fit?.scale === 'number' ? fit.scale : 1;
      if (urlInput) {
        urlInput.value = state.src.startsWith('data:') ? '' : state.src;
      }
      render();
    },
    get() {
      return {
        src: state.src,
        fit: { x: state.x, y: state.y, scale: state.scale }
      };
    }
  };
}

const evCoverCtrl = createImageFramingController({
  editorId: 'ev-cover-editor',
  fileInputId: 'ev-cover-file',
  urlInputId: 'ev-cover-url',
  stageId: 'ev-cover-stage',
  previewImgId: 'ev-cover-preview',
  zoomInputId: 'ev-cover-zoom',
  zoomValId: 'ev-cover-zoom-val',
  fallbackSrc: 'assets/images/event-tokyo.jpg',
  maxWidth: 1080
});

const evHeroCtrl = createImageFramingController({
  editorId: 'ev-hero-editor',
  fileInputId: 'ev-hero-file',
  urlInputId: 'ev-hero-url',
  stageId: 'ev-hero-stage',
  previewImgId: 'ev-hero-preview',
  zoomInputId: 'ev-hero-zoom',
  zoomValId: 'ev-hero-zoom-val',
  fallbackSrc: 'assets/images/event-tokyo.jpg',
  maxWidth: 1600
});

const nwCoverCtrl = createImageFramingController({
  editorId: 'nw-cover-editor',
  fileInputId: 'nw-cover-file',
  urlInputId: 'nw-cover-url',
  stageId: 'nw-cover-stage',
  previewImgId: 'nw-cover-preview',
  zoomInputId: 'nw-cover-zoom',
  zoomValId: 'nw-cover-zoom-val',
  fallbackSrc: 'assets/images/news/luxperience-sydney.jpg',
  maxWidth: 1080
});

const nwHeroCtrl = createImageFramingController({
  editorId: 'nw-hero-editor',
  fileInputId: 'nw-hero-file',
  urlInputId: 'nw-hero-url',
  stageId: 'nw-hero-stage',
  previewImgId: 'nw-hero-preview',
  zoomInputId: 'nw-hero-zoom',
  zoomValId: 'nw-hero-zoom-val',
  fallbackSrc: 'assets/images/news/luxperience-sydney.jpg',
  maxWidth: 1600
});

/* ==========================================================================
   4. Safe Rich-Text Toolbar (Bold, Italic, Bullet List, Numbered List, Preview)
   ========================================================================== */
function setupRichToolbars() {
  for (const toolbar of document.querySelectorAll('.admin-rich-toolbar[data-rich-for]')) {
    const targetId = toolbar.dataset.richFor;
    const textarea = document.getElementById(targetId);
    const previewBox = document.getElementById(`${targetId}-preview`);
    if (!textarea) continue;

    toolbar.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-fmt]');
      if (!btn) return;
      const fmt = btn.dataset.fmt;

      if (fmt === 'preview') {
        if (!previewBox) return;
        const nextOpen = previewBox.hidden;
        previewBox.hidden = !nextOpen;
        btn.classList.toggle('is-active', nextOpen);
        if (nextOpen) renderFormattedText(previewBox, textarea.value);
        return;
      }

      const start = textarea.selectionStart ?? textarea.value.length;
      const end = textarea.selectionEnd ?? textarea.value.length;
      const selected = textarea.value.slice(start, end);
      let replacement = '';

      if (fmt === 'bold') {
        replacement = `**${selected || 'bold text'}**`;
      } else if (fmt === 'italic') {
        replacement = `*${selected || 'italic text'}*`;
      } else if (fmt === 'bullet') {
        const lines = (selected || 'List item 1\nList item 2').split('\n');
        replacement = lines.map((l) => `- ${l.replace(/^[-*•]\s+/, '').trim()}`).join('\n');
        if (start > 0 && textarea.value[start - 1] !== '\n') replacement = `\n${replacement}`;
      } else if (fmt === 'number') {
        const lines = (selected || 'First point\nSecond point').split('\n');
        replacement = lines
          .map((l, idx) => `${idx + 1}. ${l.replace(/^\d+[.)]\s+/, '').trim()}`)
          .join('\n');
        if (start > 0 && textarea.value[start - 1] !== '\n') replacement = `\n${replacement}`;
      }

      textarea.setRangeText(replacement, start, end, 'end');
      textarea.focus();
      if (previewBox && !previewBox.hidden) {
        renderFormattedText(previewBox, textarea.value);
      }
    });

    textarea.addEventListener('input', () => {
      if (previewBox && !previewBox.hidden) {
        renderFormattedText(previewBox, textarea.value);
      }
    });
  }
}

setupRichToolbars();

/* ==========================================================================
   5. Toast & Confirm Modal Helpers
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
  }, 3400);
}

const confirmModal = document.getElementById('confirm-modal');
const confirmTitle = document.getElementById('confirm-modal-title');
const confirmMsg = document.getElementById('confirm-modal-msg');
const confirmOkBtn = document.getElementById('confirm-modal-ok');
let pendingConfirmAction = null;

function openConfirm({ title, message, okLabel = 'Confirm', onConfirm }) {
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
   6. Overview Stats & Recent Requests
   ========================================================================== */
function getVisibleRequests() {
  const all = getRequests();
  if (isAdmin()) return all;
  return all.filter((r) => r.submittedBy === currentUser?.username);
}

function updateStats() {
  const events = getEvents();
  const news = getNews();
  const mods = getModerators();
  const requests = getVisibleRequests();

  const salesCount = events.filter((e) => e.categorySlug === 'sales-mission').length;
  const expoCount = events.filter((e) => e.categorySlug === 'bursa-pariwisata').length;
  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const activeModsCount = mods.filter((m) => m.active !== false).length;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };

  setTxt('stat-total-events', events.length);
  setTxt('stat-events-breakdown', `${salesCount} Sales Missions · ${expoCount} Exhibitions`);
  setTxt('stat-total-news', news.length);
  setTxt('stat-pending-requests', pendingCount);
  setTxt('stat-active-mods', activeModsCount);

  setTxt('nav-count-contents', events.length + news.length);
  setTxt('nav-count-events', events.length);
  setTxt('nav-count-news', news.length);
  setTxt('nav-count-mods', mods.length);
  setTxt('nav-count-history', getHistory().length);

  const navPendingBadge = document.getElementById('nav-count-pending');
  if (navPendingBadge) {
    navPendingBadge.textContent = String(pendingCount);
    navPendingBadge.hidden = pendingCount === 0;
  }

  renderOverviewRecentRequests(requests);
}

function renderOverviewRecentRequests(requests) {
  const container = document.getElementById('overview-recent-requests');
  if (!container) return;

  const recent = requests.slice(0, 4);
  if (!recent.length) {
    const empty = document.createElement('p');
    empty.className = 'admin-empty-inline';
    empty.textContent = isAdmin()
      ? 'No pending or historical moderator change requests yet.'
      : 'You have not submitted any change requests yet. Add, edit, or delete an Event or News item to create one.';
    container.replaceChildren(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const req of recent) {
    const item = document.createElement('div');
    item.className = 'admin-recent-row';

    const left = document.createElement('div');
    left.className = 'admin-recent-info';

    const title = document.createElement('p');
    title.className = 'admin-recent-title';
    title.textContent = req.targetTitle;

    const meta = document.createElement('p');
    meta.className = 'admin-recent-meta';
    meta.textContent = `${formatActionLabel(req.action)} ${req.contentType === 'event' ? 'Event' : 'News'} · by ${req.submittedByName}`;

    left.append(title, meta);

    const statusBadge = createStatusBadge(req.status);
    item.append(left, statusBadge);
    frag.append(item);
  }
  container.replaceChildren(frag);
}

function formatActionLabel(action) {
  if (action === 'create') return 'Add';
  if (action === 'update') return 'Edit';
  if (action === 'delete') return 'Delete';
  return action;
}

function createStatusBadge(status) {
  const span = document.createElement('span');
  span.className = `admin-status-badge admin-status-badge--${status}`;
  if (status === 'pending') span.textContent = 'Pending Review';
  else if (status === 'approved') span.textContent = 'Approved';
  else span.textContent = 'Declined';
  return span;
}

/* ==========================================================================
   7. Events Management
   ========================================================================== */
const eventsListEl = document.getElementById('admin-events-list');
const eventsEmptyEl = document.getElementById('admin-events-empty');
const eventsSearchInput = document.getElementById('events-search-input');
const eventsCatFilter = document.getElementById('events-category-filter');
const addEventBtn = document.getElementById('add-event-btn');

const eventModal = document.getElementById('event-modal');
const eventModalTitle = document.getElementById('event-modal-title');
const eventForm = document.getElementById('event-form');
const eventEditIndex = document.getElementById('event-edit-index');
const evTitle = document.getElementById('ev-title');
const evCategory = document.getElementById('ev-category');
const evCalendarIso = document.getElementById('ev-calendar-iso');
const evCalendarEndIso = document.getElementById('ev-calendar-end-iso');
const evLocation = document.getElementById('ev-location');
const evVenue = document.getElementById('ev-venue');
const evRegStatus = document.getElementById('ev-reg-status');
const evRegOpenDateWrap = document.getElementById('ev-reg-open-date-wrap');
const evRegOpenDate = document.getElementById('ev-reg-open-date');
const evRegisterUrl = document.getElementById('ev-register-url');

function syncRegOpenDateVisibility() {
  const isScheduled = evRegStatus?.value === 'scheduled';
  if (evRegOpenDateWrap) evRegOpenDateWrap.hidden = !isScheduled;
  if (evRegOpenDate) evRegOpenDate.required = Boolean(isScheduled);
}

evRegStatus?.addEventListener('change', syncRegOpenDateVisibility);
const evDesc = document.getElementById('ev-desc');
const evDescPreview = document.getElementById('ev-desc-preview');
const evOrganizer = document.getElementById('ev-organizer');
const evMarketsGroup = document.getElementById('ev-markets-group');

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

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'admin-item-thumb-wrap';
    const thumb = document.createElement('img');
    thumb.className = 'admin-item-thumb';
    thumb.src = item.image || 'assets/images/event-tokyo.jpg';
    thumb.alt = item.title;
    thumb.width = 160;
    thumb.height = 100;
    thumb.loading = 'lazy';
    applyImageFit(thumb, item.imageFit);
    thumbWrap.append(thumb);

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
    desc.textContent = stripFormatting(item.richDescription || item.cardDesc || (item.overview && item.overview[0]) || '');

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
    delBtn.textContent = isAdmin() ? 'Delete' : 'Request Delete';
    delBtn.addEventListener('click', () => {
      if (isAdmin()) {
        openConfirm({
          title: 'Delete Event',
          message: `Remove "${item.title}" from the website? It will be removed from Home, Calendar, and Events pages immediately.`,
          okLabel: 'Delete Event',
          onConfirm: () => {
            const list = getEvents();
            const [removed] = list.splice(idx, 1);
            saveEvents(list);
            if (removed) {
              logHistory({
                entityType: 'event',
                action: 'delete',
                title: removed.title,
                actorName: currentUser.name,
                actorUsername: currentUser.username,
                details: `${removed.shortDate || removed.dateRange || ''} · ${removed.location || ''}`,
                snapshot: removed
              });
            }
            refreshAllViews();
            showToast(`Deleted event "${item.title}". Recoverable in History for 7 days.`);
          }
        });
      } else {
        openConfirm({
          title: 'Submit Event Deletion Request',
          message: `Submit a request to remove "${item.title}"? This event will remain live until an Administrator approves your request.`,
          okLabel: 'Submit Request',
          onConfirm: () => {
            submitChangeRequest({
              contentType: 'event',
              action: 'delete',
              targetId: item.slug,
              targetTitle: item.title,
              user: currentUser
            });
            refreshAllViews();
            showToast(`Deletion request submitted for "${item.title}".`);
          }
        });
      }
    });

    actions.append(viewLink, editBtn, delBtn);
    row.append(thumbWrap, info, actions);
    frag.append(row);
  }

  eventsListEl.replaceChildren(frag);
  if (eventsEmptyEl) eventsEmptyEl.hidden = filtered.length > 0;
}

function openEventModal(index = -1) {
  if (!eventModal || !eventForm) return;
  eventForm.reset();
  eventEditIndex.value = String(index);
  if (evDescPreview) evDescPreview.hidden = true;

  const checkboxes = evMarketsGroup?.querySelectorAll('input[type="checkbox"]') || [];
  for (const cb of checkboxes) cb.checked = false;

  if (index >= 0) {
    const item = getEvents()[index];
    if (!item) return;
    eventModalTitle.textContent = isAdmin() ? 'Edit Event' : 'Propose Event Edit';
    evTitle.value = item.title || '';
    evCategory.value = item.categorySlug || 'sales-mission';
    evCalendarIso.value = item.calendarIso || '2027-06-15';
    evCalendarEndIso.value = item.calendarEndIso || item.calendarIso || '2027-06-15';
    evCalendarEndIso.min = evCalendarIso.value;
    evLocation.value = item.location || '';
    evVenue.value = item.venue || '';
    if (evRegStatus) {
      evRegStatus.value = item.registrationStatus || (item.registerUrl ? 'open' : 'not-open');
    }
    if (evRegOpenDate) evRegOpenDate.value = item.registrationOpenDate || '';
    syncRegOpenDateVisibility();
    if (evRegisterUrl) evRegisterUrl.value = item.registerUrl || '';
    evDesc.value = item.richDescription || item.cardDesc || (item.overview && item.overview.join('\n\n')) || '';
    evOrganizer.value = item.organizer || 'Assistant Deputy for International Tourism Marketing II, Ministry of Tourism RI';

    evCoverCtrl.set(item.image || 'assets/images/event-tokyo.jpg', item.imageFit);
    evHeroCtrl.set(item.heroImage || item.image || 'assets/images/event-tokyo.jpg', item.heroImageFit || item.imageFit);

    const markets = item.markets || [];
    for (const cb of checkboxes) cb.checked = markets.includes(cb.value);
  } else {
    eventModalTitle.textContent = isAdmin() ? 'Add New Event' : 'Propose New Event';
    evCategory.value = 'sales-mission';
    evCalendarIso.value = '2027-06-15';
    evCalendarEndIso.value = '2027-06-17';
    evCalendarEndIso.min = evCalendarIso.value;
    evOrganizer.value = 'Assistant Deputy for International Tourism Marketing II, Ministry of Tourism RI';
    if (evRegStatus) evRegStatus.value = 'not-open';
    if (evRegOpenDate) evRegOpenDate.value = '';
    syncRegOpenDateVisibility();
    evCoverCtrl.set('assets/images/event-tokyo.jpg', { x: 50, y: 50, scale: 1 });
    evHeroCtrl.set('', { x: 50, y: 50, scale: 1 });
  }

  eventModal.showModal();
  evTitle?.focus();
}

addEventBtn?.addEventListener('click', () => openEventModal(-1));

evCalendarIso?.addEventListener('change', () => {
  if (!evCalendarEndIso) return;
  evCalendarEndIso.min = evCalendarIso.value;
  if (!evCalendarEndIso.value || evCalendarEndIso.value < evCalendarIso.value) {
    evCalendarEndIso.value = evCalendarIso.value;
  }
});

eventForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = evTitle.value.trim();
  const catSlug = evCategory.value;
  const catLabel = EVENT_CATEGORY_OPTIONS.find((c) => c.slug === catSlug)?.label || 'Sales Mission';
  const calendarIso = evCalendarIso.value || '2027-06-15';
  const calendarEndIso =
    evCalendarEndIso?.value && evCalendarEndIso.value >= calendarIso
      ? evCalendarEndIso.value
      : calendarIso;
  const shortDate = formatDateRange(calendarIso, calendarEndIso);
  const location = evLocation.value.trim();
  const venue = evVenue.value.trim() || location;
  const registrationStatus = evRegStatus?.value || 'not-open';
  const registrationOpenDate = registrationStatus === 'scheduled' ? (evRegOpenDate?.value || '') : '';
  const registerUrl = (evRegisterUrl?.value || '').trim();
  const richDescription = evDesc.value.trim();
  const plainDesc = stripFormatting(richDescription);
  const organizer = evOrganizer.value.trim() || 'Assistant Deputy for International Tourism Marketing II, Ministry of Tourism RI';

  const cover = evCoverCtrl.get();
  const hero = evHeroCtrl.get();
  const image = cover.src || 'assets/images/event-tokyo.jpg';
  const heroImage = hero.src || image;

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
    calendarEndIso,
    location,
    city,
    country,
    markets,
    venue,
    registrationStatus,
    registrationOpenDate,
    registerUrl,
    mapQuery: location.replace(/\s+/g, '+'),
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
    image,
    imageFit: cover.fit,
    heroImage,
    heroImageFit: hero.src ? hero.fit : cover.fit,
    alt: `${title} — ${location}`,
    participation: catSlug === 'bursa-pariwisata' ? 'International Exhibition · Open Registration' : 'B2B Trade Mission · By Registration',
    organizer,
    cardDesc: plainDesc,
    richDescription,
    overview: [plainDesc],
    infoList: [
      { label: 'Event', value: title },
      { label: 'Date', value: shortDate },
      { label: 'Location', value: location },
      { label: 'Category', value: catLabel },
      { label: 'Organizer', value: organizer }
    ],
    closingNote: existing?.closingNote || 'Indonesian tourism sellers and regional trade partners are welcome to participate in this official promotional activity.'
  };

  if (isAdmin()) {
    if (editIdx >= 0 && list[editIdx]) {
      list[editIdx] = record;
      saveEvents(list);
      logHistory({
        entityType: 'event',
        action: 'update',
        title,
        actorName: currentUser.name,
        actorUsername: currentUser.username,
        details: `Updated event (${shortDate} · ${location})`
      });
      showToast(`Updated event "${title}".`);
    } else {
      list.unshift(record);
      saveEvents(list);
      logHistory({
        entityType: 'event',
        action: 'create',
        title,
        actorName: currentUser.name,
        actorUsername: currentUser.username,
        details: `Published new event (${shortDate} · ${location})`
      });
      showToast(`Published event "${title}".`);
    }
  } else {
    submitChangeRequest({
      contentType: 'event',
      action: editIdx >= 0 ? 'update' : 'create',
      targetId: existing?.slug || null,
      targetTitle: title,
      payload: record,
      user: currentUser
    });
    showToast(`Submitted "${title}" for Administrator approval.`);
  }

  eventModal.close();
  refreshAllViews();
});

eventsSearchInput?.addEventListener('input', renderEventsList);
eventsCatFilter?.addEventListener('change', renderEventsList);

/* ==========================================================================
   8. News Management (Matches All Event Features)
   ========================================================================== */
const newsListEl = document.getElementById('admin-news-list');
const newsEmptyEl = document.getElementById('admin-news-empty');
const newsSearchInput = document.getElementById('news-search-input');
const newsCatFilter = document.getElementById('news-category-filter');
const addNewsBtn = document.getElementById('add-news-btn');

const newsModal = document.getElementById('news-modal');
const newsModalTitle = document.getElementById('news-modal-title');
const newsForm = document.getElementById('news-form');
const newsEditIndex = document.getElementById('news-edit-index');
const nwTitle = document.getElementById('nw-title');
const nwCategory = document.getElementById('nw-category');
const nwDateIso = document.getElementById('nw-date-iso');
const nwMarket = document.getElementById('nw-market');
const nwUrl = document.getElementById('nw-url');
const nwSummary = document.getElementById('nw-summary');
const nwSummaryPreview = document.getElementById('nw-summary-preview');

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

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'admin-item-thumb-wrap';
    const thumb = document.createElement('img');
    thumb.className = 'admin-item-thumb';
    thumb.src = item.image || 'assets/images/news/luxperience-sydney.jpg';
    thumb.alt = item.title;
    thumb.width = 160;
    thumb.height = 100;
    thumb.loading = 'lazy';
    applyImageFit(thumb, item.imageFit);
    thumbWrap.append(thumb);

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
    desc.textContent = stripFormatting(item.richSummary || item.summary || '');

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
    delBtn.textContent = isAdmin() ? 'Delete' : 'Request Delete';
    delBtn.addEventListener('click', () => {
      if (isAdmin()) {
        openConfirm({
          title: 'Delete News Article',
          message: `Remove "${item.title}" from the website? It will be removed from Home and News pages immediately.`,
          okLabel: 'Delete News',
          onConfirm: () => {
            const list = getNews();
            const [removed] = list.splice(idx, 1);
            saveNews(list);
            if (removed) {
              logHistory({
                entityType: 'news',
                action: 'delete',
                title: removed.title,
                actorName: currentUser.name,
                actorUsername: currentUser.username,
                details: `${removed.dateLabel || ''} · ${removed.market || ''}`,
                snapshot: removed
              });
            }
            refreshAllViews();
            showToast(`Deleted news "${item.title}". Recoverable in History for 7 days.`);
          }
        });
      } else {
        openConfirm({
          title: 'Submit News Deletion Request',
          message: `Submit a request to remove "${item.title}"? This article will remain live until an Administrator approves your request.`,
          okLabel: 'Submit Request',
          onConfirm: () => {
            submitChangeRequest({
              contentType: 'news',
              action: 'delete',
              targetId: item.id,
              targetTitle: item.title,
              user: currentUser
            });
            refreshAllViews();
            showToast(`Deletion request submitted for "${item.title}".`);
          }
        });
      }
    });

    actions.append(openLink, editBtn, delBtn);
    row.append(thumbWrap, info, actions);
    frag.append(row);
  }

  newsListEl.replaceChildren(frag);
  if (newsEmptyEl) newsEmptyEl.hidden = filtered.length > 0;
}

function openNewsModal(index = -1) {
  if (!newsModal || !newsForm) return;
  newsForm.reset();
  newsEditIndex.value = String(index);
  if (nwSummaryPreview) nwSummaryPreview.hidden = true;

  if (index >= 0) {
    const item = getNews()[index];
    if (!item) return;
    newsModalTitle.textContent = isAdmin() ? 'Edit News Article' : 'Propose News Edit';
    nwTitle.value = item.title || '';
    nwCategory.value = item.categorySlug || 'quality-tourism';
    nwDateIso.value = item.dateIso || '2026-12-09';
    nwMarket.value = item.market || '';
    nwUrl.value = item.url || 'https://kemenpar.go.id/news';
    nwSummary.value = item.richSummary || item.summary || '';

    nwCoverCtrl.set(item.image || 'assets/images/news/luxperience-sydney.jpg', item.imageFit);
    nwHeroCtrl.set(item.heroImage || item.image || 'assets/images/news/luxperience-sydney.jpg', item.heroImageFit || item.imageFit);
  } else {
    newsModalTitle.textContent = isAdmin() ? 'Add New News Article' : 'Propose New News Article';
    nwCategory.value = 'quality-tourism';
    nwDateIso.value = new Date().toISOString().slice(0, 10);
    nwUrl.value = 'https://kemenpar.go.id/news';
    nwCoverCtrl.set('assets/images/news/luxperience-sydney.jpg', { x: 50, y: 50, scale: 1 });
    nwHeroCtrl.set('', { x: 50, y: 50, scale: 1 });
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
  const richSummary = nwSummary.value.trim();
  const summary = stripFormatting(richSummary);

  const cover = nwCoverCtrl.get();
  const hero = nwHeroCtrl.get();
  const image = cover.src || 'assets/images/news/luxperience-sydney.jpg';
  const heroImage = hero.src || image;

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
    richSummary,
    image,
    imageFit: cover.fit,
    heroImage,
    heroImageFit: hero.src ? hero.fit : cover.fit,
    alt: title,
    url
  };

  if (isAdmin()) {
    if (editIdx >= 0 && list[editIdx]) {
      list[editIdx] = record;
      saveNews(list);
      logHistory({
        entityType: 'news',
        action: 'update',
        title,
        actorName: currentUser.name,
        actorUsername: currentUser.username,
        details: `Updated news article (${dateLabel} · ${market})`
      });
      showToast(`Updated news "${title}".`);
    } else {
      list.unshift(record);
      saveNews(list);
      logHistory({
        entityType: 'news',
        action: 'create',
        title,
        actorName: currentUser.name,
        actorUsername: currentUser.username,
        details: `Published new news article (${dateLabel} · ${market})`
      });
      showToast(`Published news "${title}".`);
    }
  } else {
    submitChangeRequest({
      contentType: 'news',
      action: editIdx >= 0 ? 'update' : 'create',
      targetId: existing?.id || null,
      targetTitle: title,
      payload: record,
      user: currentUser
    });
    showToast(`Submitted "${title}" for Administrator approval.`);
  }

  newsModal.close();
  refreshAllViews();
});

newsSearchInput?.addEventListener('input', renderNewsList);
newsCatFilter?.addEventListener('change', renderNewsList);

/* ==========================================================================
   9. Change Requests / Approval Queue
   ========================================================================== */
const requestsListEl = document.getElementById('admin-requests-list');
const requestsEmptyEl = document.getElementById('admin-requests-empty');
const reqStatusFilters = document.getElementById('requests-status-filters');
const rejectModal = document.getElementById('reject-modal');
const rejectForm = document.getElementById('reject-form');
const rejectReqId = document.getElementById('reject-req-id');
const rejectNote = document.getElementById('reject-note');

reqStatusFilters?.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-req-status]');
  if (!btn) return;
  activeReqStatusFilter = btn.dataset.reqStatus || 'all';
  for (const pill of reqStatusFilters.querySelectorAll('button[data-req-status]')) {
    pill.classList.toggle('is-active', pill === btn);
  }
  renderRequestsList();
});

rejectForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = rejectReqId.value;
  if (!id || !isAdmin()) return;
  const res = rejectChangeRequest(id, currentUser.name, rejectNote.value);
  rejectModal.close();
  rejectForm.reset();
  if (res) {
    refreshAllViews();
    showToast(`Declined request for "${res.targetTitle}".`);
  }
});

function renderRequestsList() {
  if (!requestsListEl) return;
  const all = getVisibleRequests();
  const filtered =
    activeReqStatusFilter === 'all'
      ? all
      : all.filter((r) => r.status === activeReqStatusFilter);

  const frag = document.createDocumentFragment();
  for (const req of filtered) {
    const card = document.createElement('article');
    card.className = 'admin-request-card';

    const top = document.createElement('div');
    top.className = 'admin-request-head';

    const badges = document.createElement('div');
    badges.className = 'admin-item-meta';

    const actionPill = document.createElement('span');
    actionPill.className = `admin-pill admin-pill--action-${req.action}`;
    actionPill.textContent = `${formatActionLabel(req.action)} ${req.contentType === 'event' ? 'Event' : 'News'}`;

    const statusBadge = createStatusBadge(req.status);
    badges.append(actionPill, statusBadge);

    const timeSpan = document.createElement('span');
    timeSpan.className = 'admin-item-date';
    timeSpan.textContent = formatDateTime(req.submittedAt);

    top.append(badges, timeSpan);

    const h3 = document.createElement('h3');
    h3.className = 'admin-item-title';
    h3.textContent = req.targetTitle;

    const sub = document.createElement('p');
    sub.className = 'admin-request-byline';
    sub.textContent = `Submitted by ${req.submittedByName} (@${req.submittedBy})`;

    card.append(top, h3, sub);

    if (req.payload) {
      const preview = document.createElement('p');
      preview.className = 'admin-item-desc';
      if (req.contentType === 'event') {
        preview.textContent = `${req.payload.shortDate || ''} · ${req.payload.location || ''} — ${stripFormatting(req.payload.richDescription || req.payload.cardDesc || '')}`;
      } else {
        preview.textContent = `${req.payload.dateLabel || ''} · ${req.payload.market || ''} — ${stripFormatting(req.payload.richSummary || req.payload.summary || '')}`;
      }
      card.append(preview);
    }

    if (req.reviewNote && req.status !== 'pending') {
      const note = document.createElement('p');
      note.className = `admin-review-note admin-review-note--${req.status}`;
      note.textContent = `${req.reviewedBy || 'Administrator'}: ${req.reviewNote}`;
      card.append(note);
    }

    if (req.status === 'pending') {
      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';

      if (isAdmin()) {
        const approveBtn = document.createElement('button');
        approveBtn.type = 'button';
        approveBtn.className = 'admin-btn admin-btn--sm admin-btn--success';
        approveBtn.textContent = 'Approve & Publish';
        approveBtn.addEventListener('click', () => {
          let deletedSnapshot = null;
          if (req.action === 'delete') {
            if (req.contentType === 'event') {
              deletedSnapshot = getEvents().find((e) => e.slug === req.targetId || e.id === req.targetId) || null;
            } else {
              deletedSnapshot = getNews().find((n) => n.id === req.targetId) || null;
            }
          }
          const done = approveChangeRequest(req.id, currentUser.name);
          if (done) {
            logHistory({
              entityType: req.contentType,
              action: req.action,
              title: req.targetTitle,
              actorName: currentUser.name,
              actorUsername: currentUser.username,
              details: `Approved moderator request from ${req.submittedByName} (@${req.submittedBy})`,
              snapshot: deletedSnapshot
            });
            refreshAllViews();
            showToast(`Approved and published "${req.targetTitle}".`);
          }
        });

        const declineBtn = document.createElement('button');
        declineBtn.type = 'button';
        declineBtn.className = 'admin-btn admin-btn--sm admin-btn--danger-outline';
        declineBtn.textContent = 'Decline';
        declineBtn.addEventListener('click', () => {
          rejectReqId.value = req.id;
          rejectNote.value = '';
          rejectModal.showModal();
          rejectNote.focus();
        });

        actions.append(approveBtn, declineBtn);
      } else {
        const withdrawBtn = document.createElement('button');
        withdrawBtn.type = 'button';
        withdrawBtn.className = 'admin-btn admin-btn--sm admin-btn--danger-outline';
        withdrawBtn.textContent = 'Withdraw Request';
        withdrawBtn.addEventListener('click', () => {
          withdrawChangeRequest(req.id);
          refreshAllViews();
          showToast(`Withdrew request for "${req.targetTitle}".`);
        });
        actions.append(withdrawBtn);
      }

      card.append(actions);
    }

    frag.append(card);
  }

  requestsListEl.replaceChildren(frag);
  if (requestsEmptyEl) {
    requestsEmptyEl.hidden = filtered.length > 0;
    requestsEmptyEl.textContent = isAdmin()
      ? 'No change requests in this filter.'
      : 'You have no change requests in this filter yet.';
  }
}

/* ==========================================================================
   10. Moderator Management (Admin Only)
   ========================================================================== */
const modsListEl = document.getElementById('admin-mods-list');
const modsEmptyEl = document.getElementById('admin-mods-empty');
const modsSearchInput = document.getElementById('mods-search-input');
const addModBtn = document.getElementById('add-mod-btn');

const modModal = document.getElementById('mod-modal');
const modModalTitle = document.getElementById('mod-modal-title');
const modForm = document.getElementById('mod-form');
const modEditId = document.getElementById('mod-edit-id');
const modName = document.getElementById('mod-name');
const modDivision = document.getElementById('mod-division');
const modUsername = document.getElementById('mod-username');
const modPassword = document.getElementById('mod-password');
const modFormError = document.getElementById('mod-form-error');
const modAvatarPreview = document.getElementById('mod-avatar-preview');
const modAvatarFile = document.getElementById('mod-avatar-file');
const modAvatarClear = document.getElementById('mod-avatar-clear');
let pendingModAvatar = '';

modAvatarFile?.addEventListener('change', async () => {
  const file = modAvatarFile.files?.[0];
  if (!file) return;
  try {
    pendingModAvatar = await compressImageFile(file, 256, 0.85);
    renderAvatarContent(modAvatarPreview, modName?.value || 'MD', pendingModAvatar);
    if (modAvatarClear) modAvatarClear.hidden = false;
  } catch {
    showToast('Could not read the selected photo.');
  }
  modAvatarFile.value = '';
});

modAvatarClear?.addEventListener('click', () => {
  pendingModAvatar = '';
  renderAvatarContent(modAvatarPreview, modName?.value || 'MD', '');
  modAvatarClear.hidden = true;
});

function renderModeratorsList() {
  if (!modsListEl || !isAdmin()) return;
  const mods = getModerators();
  const q = (modsSearchInput?.value || '').trim().toLowerCase();

  const filtered = mods.filter((m) => {
    if (!q) return true;
    return `${m.name} ${m.username} ${m.division}`.toLowerCase().includes(q);
  });

  const frag = document.createDocumentFragment();
  for (const mod of filtered) {
    const card = document.createElement('article');
    card.className = 'admin-mod-card';

    const left = document.createElement('div');
    left.className = 'admin-mod-identity';

    const avatar = document.createElement('span');
    avatar.className = 'admin-user-avatar admin-user-avatar--mod';
    renderAvatarContent(avatar, mod.name, mod.avatar);

    const info = document.createElement('div');
    info.className = 'admin-item-info';

    const metaRow = document.createElement('div');
    metaRow.className = 'admin-item-meta';

    const statusPill = document.createElement('span');
    statusPill.className = `admin-status-badge ${mod.active !== false ? 'admin-status-badge--approved' : 'admin-status-badge--rejected'}`;
    statusPill.textContent = mod.active !== false ? 'Active Moderator' : 'Suspended';

    const handle = document.createElement('span');
    handle.className = 'admin-item-date';
    handle.textContent = `@${mod.username}`;

    metaRow.append(statusPill, handle);

    const h3 = document.createElement('h3');
    h3.className = 'admin-item-title';
    h3.textContent = mod.name;

    const divP = document.createElement('p');
    divP.className = 'admin-item-desc';
    divP.textContent = mod.division || 'Regional Content Team';

    info.append(metaRow, h3, divP);
    left.append(avatar, info);

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'admin-btn admin-btn--sm admin-btn--ghost';
    toggleBtn.textContent = mod.active !== false ? 'Suspend' : 'Activate';
    toggleBtn.addEventListener('click', () => {
      const list = getModerators();
      const target = list.find((item) => item.id === mod.id);
      if (!target) return;
      target.active = target.active === false;
      saveModerators(list);
      logHistory({
        entityType: 'moderator',
        action: 'update',
        title: `${target.name} (@${target.username})`,
        actorName: currentUser.name,
        actorUsername: currentUser.username,
        details: target.active ? 'Activated moderator account' : 'Suspended moderator account'
      });
      refreshAllViews();
      showToast(`${target.active ? 'Activated' : 'Suspended'} moderator "${target.name}".`);
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'admin-btn admin-btn--sm admin-btn--ghost';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openModModal(mod.id));

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'admin-btn admin-btn--sm admin-btn--danger-outline';
    removeBtn.textContent = 'Revoke';
    removeBtn.addEventListener('click', () => {
      openConfirm({
        title: 'Revoke Moderator Role',
        message: `Remove "${mod.name}" (@${mod.username}) from the moderator team? They will no longer be able to sign in to the dashboard.`,
        okLabel: 'Revoke Access',
        onConfirm: () => {
          const next = getModerators().filter((item) => item.id !== mod.id);
          saveModerators(next);
          logHistory({
            entityType: 'moderator',
            action: 'delete',
            title: `${mod.name} (@${mod.username})`,
            actorName: currentUser.name,
            actorUsername: currentUser.username,
            details: `Revoked moderator access (${mod.division || 'Content Team'})`
          });
          refreshAllViews();
          showToast(`Revoked moderator access for "${mod.name}".`);
        }
      });
    });

    actions.append(toggleBtn, editBtn, removeBtn);
    card.append(left, actions);
    frag.append(card);
  }

  modsListEl.replaceChildren(frag);
  if (modsEmptyEl) modsEmptyEl.hidden = filtered.length > 0;
}

function openModModal(id = '') {
  if (!modModal || !modForm || !isAdmin()) return;
  modForm.reset();
  modEditId.value = id;
  if (modFormError) modFormError.hidden = true;

  if (id) {
    const target = getModerators().find((m) => m.id === id);
    if (!target) return;
    modModalTitle.textContent = 'Edit Moderator Account';
    modName.value = target.name || '';
    modDivision.value = target.division || '';
    modUsername.value = target.username || '';
    modPassword.value = target.password || '';
    pendingModAvatar = target.avatar || '';
  } else {
    modModalTitle.textContent = 'Appoint New Moderator';
    pendingModAvatar = '';
  }

  renderAvatarContent(modAvatarPreview, modName.value || 'MD', pendingModAvatar);
  if (modAvatarClear) modAvatarClear.hidden = !pendingModAvatar;

  modModal.showModal();
  modName?.focus();
}

addModBtn?.addEventListener('click', () => openModModal(''));

modForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!isAdmin()) return;

  const name = modName.value.trim();
  const division = modDivision.value.trim();
  const username = modUsername.value.trim();
  const password = modPassword.value.trim();
  const editId = modEditId.value;

  const adminProfile = getAdminProfile();
  if (username === adminProfile.username) {
    modFormError.textContent = `Username "${adminProfile.username}" is reserved for the Administrator.`;
    modFormError.hidden = false;
    return;
  }

  const list = getModerators();
  const duplicate = list.find((m) => m.username === username && m.id !== editId);
  if (duplicate) {
    modFormError.textContent = `Username "@${username}" is already in use.`;
    modFormError.hidden = false;
    return;
  }

  if (editId) {
    const target = list.find((m) => m.id === editId);
    if (target) {
      target.name = name;
      target.division = division;
      target.username = username;
      target.password = password;
      target.avatar = pendingModAvatar;
      saveModerators(list);
      logHistory({
        entityType: 'moderator',
        action: 'update',
        title: `${name} (@${username})`,
        actorName: currentUser.name,
        actorUsername: currentUser.username,
        details: `Updated moderator profile (${division})`
      });
      showToast(`Updated moderator "${name}".`);
    }
  } else {
    list.unshift({
      id: `mod-${Date.now().toString(36)}`,
      name,
      division,
      username,
      password,
      avatar: pendingModAvatar,
      active: true,
      createdAt: new Date().toISOString()
    });
    saveModerators(list);
    logHistory({
      entityType: 'moderator',
      action: 'create',
      title: `${name} (@${username})`,
      actorName: currentUser.name,
      actorUsername: currentUser.username,
      details: `Appointed new moderator (${division})`
    });
    showToast(`Appointed "${name}" (@${username}) as Moderator.`);
  }

  modModal.close();
  refreshAllViews();
});

modsSearchInput?.addEventListener('input', renderModeratorsList);

/* ==========================================================================
   11. Admin Change History & 7-Day Deleted Content Recovery
   ========================================================================== */
const historyListEl = document.getElementById('admin-history-list');
const historyEmptyEl = document.getElementById('admin-history-empty');
const historyFiltersEl = document.getElementById('history-filters');

historyFiltersEl?.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-hist-filter]');
  if (!btn) return;
  activeHistoryFilter = btn.dataset.histFilter || 'all';
  for (const pill of historyFiltersEl.querySelectorAll('button[data-hist-filter]')) {
    pill.classList.toggle('is-active', pill === btn);
  }
  renderHistoryList();
});

function formatHistoryAction(action) {
  if (action === 'create') return 'Added';
  if (action === 'update') return 'Edited';
  if (action === 'delete') return 'Deleted';
  if (action === 'restore') return 'Restored';
  return action;
}

function formatEntityLabel(entityType) {
  if (entityType === 'event') return 'Event';
  if (entityType === 'news') return 'News';
  if (entityType === 'moderator') return 'Moderator';
  return entityType;
}

function renderHistoryList() {
  if (!historyListEl || !isAdmin()) return;
  const all = getHistory();
  const filtered = all.filter((entry) => {
    if (activeHistoryFilter === 'all') return true;
    if (activeHistoryFilter === 'deleted') return entry.action === 'delete' && (entry.entityType === 'event' || entry.entityType === 'news');
    return entry.entityType === activeHistoryFilter;
  });

  const frag = document.createDocumentFragment();
  for (const entry of filtered) {
    const card = document.createElement('article');
    card.className = 'admin-request-card';

    const top = document.createElement('div');
    top.className = 'admin-request-head';

    const badges = document.createElement('div');
    badges.className = 'admin-item-meta';

    const actionPill = document.createElement('span');
    actionPill.className = `admin-pill admin-pill--action-${entry.action === 'restore' ? 'create' : entry.action}`;
    actionPill.textContent = `${formatHistoryAction(entry.action)} ${formatEntityLabel(entry.entityType)}`;
    badges.append(actionPill);

    if (entry.action === 'delete' && (entry.entityType === 'event' || entry.entityType === 'news')) {
      const recoveryPill = document.createElement('span');
      if (entry.restoredAt) {
        recoveryPill.className = 'admin-status-badge admin-status-badge--approved';
        recoveryPill.textContent = 'Restored';
      } else if (isHistoryRestorable(entry)) {
        recoveryPill.className = 'admin-status-badge admin-status-badge--pending';
        recoveryPill.textContent = getRestoreTimeRemaining(entry);
      } else {
        recoveryPill.className = 'admin-status-badge admin-status-badge--rejected';
        recoveryPill.textContent = 'Expired (> 7 days)';
      }
      badges.append(recoveryPill);
    }

    const timeSpan = document.createElement('span');
    timeSpan.className = 'admin-item-date';
    timeSpan.textContent = formatDateTime(entry.createdAt);

    top.append(badges, timeSpan);

    const h3 = document.createElement('h3');
    h3.className = 'admin-item-title';
    h3.textContent = entry.title;

    const byline = document.createElement('p');
    byline.className = 'admin-request-byline';
    byline.textContent = `By ${entry.actorName} (@${entry.actorUsername})`;

    card.append(top, h3, byline);

    if (entry.details) {
      const det = document.createElement('p');
      det.className = 'admin-item-desc';
      det.textContent = entry.details;
      card.append(det);
    }

    if (isHistoryRestorable(entry)) {
      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';

      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.className = 'admin-btn admin-btn--sm admin-btn--success';
      restoreBtn.textContent = `Restore ${formatEntityLabel(entry.entityType)}`;
      restoreBtn.addEventListener('click', () => {
        const restored = restoreFromHistory(entry.id, currentUser);
        if (restored) {
          refreshAllViews();
          showToast(`Restored "${entry.title}" back to live website.`);
        }
      });

      actions.append(restoreBtn);
      card.append(actions);
    }

    frag.append(card);
  }

  historyListEl.replaceChildren(frag);
  if (historyEmptyEl) historyEmptyEl.hidden = filtered.length > 0;
}

/* ==========================================================================
   12. Edit Profile Modal (Admin & Moderator, with Profile Photo Upload) & Boot
   ========================================================================== */
const editProfileBtn = document.getElementById('admin-edit-profile-btn');
const profileModal = document.getElementById('profile-modal');
const profileForm = document.getElementById('profile-form');
const profNameInput = document.getElementById('prof-name');
const profUserInput = document.getElementById('prof-username');
const profPassInput = document.getElementById('prof-password');
const profFormError = document.getElementById('profile-form-error');
const profAvatarPreview = document.getElementById('prof-avatar-preview');
const profAvatarFile = document.getElementById('prof-avatar-file');
const profAvatarClear = document.getElementById('prof-avatar-clear');
let pendingProfileAvatar = '';

profAvatarFile?.addEventListener('change', async () => {
  const file = profAvatarFile.files?.[0];
  if (!file) return;
  try {
    pendingProfileAvatar = await compressImageFile(file, 256, 0.85);
    renderAvatarContent(profAvatarPreview, profNameInput?.value || currentUser?.name, pendingProfileAvatar);
    if (profAvatarClear) profAvatarClear.hidden = false;
  } catch {
    showToast('Could not read the selected photo.');
  }
  profAvatarFile.value = '';
});

profAvatarClear?.addEventListener('click', () => {
  pendingProfileAvatar = '';
  renderAvatarContent(profAvatarPreview, profNameInput?.value || currentUser?.name, '');
  profAvatarClear.hidden = true;
});

editProfileBtn?.addEventListener('click', () => {
  if (!currentUser || !profileModal) return;
  if (profFormError) profFormError.hidden = true;

  if (isAdmin()) {
    const profile = getAdminProfile();
    if (profNameInput) profNameInput.value = profile.name;
    if (profUserInput) profUserInput.value = profile.username;
    if (profPassInput) profPassInput.value = profile.password;
    pendingProfileAvatar = profile.avatar || '';
  } else {
    const mod = getModerators().find((m) => m.id === currentUser.id || m.username === currentUser.username);
    if (profNameInput) profNameInput.value = mod?.name || currentUser.name;
    if (profUserInput) profUserInput.value = mod?.username || currentUser.username;
    if (profPassInput) profPassInput.value = mod?.password || '';
    pendingProfileAvatar = mod?.avatar || currentUser.avatar || '';
  }

  renderAvatarContent(profAvatarPreview, profNameInput?.value || currentUser.name, pendingProfileAvatar);
  if (profAvatarClear) profAvatarClear.hidden = !pendingProfileAvatar;
  profileModal.showModal();
  profNameInput?.focus();
});

profileForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const name = (profNameInput?.value || '').trim();
  const username = (profUserInput?.value || '').trim();
  const password = (profPassInput?.value || '').trim();

  if (!name || !username || !password) {
    if (profFormError) {
      profFormError.textContent = 'Name, username, and password are required.';
      profFormError.hidden = false;
    }
    return;
  }

  if (isAdmin()) {
    const modConflict = getModerators().some((m) => m.username === username);
    if (modConflict) {
      if (profFormError) {
        profFormError.textContent = `Username "@${username}" is already used by a Moderator.`;
        profFormError.hidden = false;
      }
      return;
    }

    const updated = saveAdminProfile({ name, username, password, avatar: pendingProfileAvatar });
    currentUser = {
      id: updated.id,
      role: 'admin',
      name: updated.name,
      username: updated.username,
      avatar: updated.avatar || '',
      division: updated.division
    };
    saveSession(currentUser);
    applyRoleUI();

    logHistory({
      entityType: 'moderator',
      action: 'update',
      title: `${updated.name} (@${updated.username})`,
      actorName: updated.name,
      actorUsername: updated.username,
      details: 'Updated Administrator profile, photo & credentials'
    });
  } else {
    const adminProfile = getAdminProfile();
    if (username === adminProfile.username) {
      if (profFormError) {
        profFormError.textContent = `Username "@${username}" is reserved for the Administrator.`;
        profFormError.hidden = false;
      }
      return;
    }

    const mods = getModerators();
    const conflict = mods.some((m) => m.username === username && m.id !== currentUser.id);
    if (conflict) {
      if (profFormError) {
        profFormError.textContent = `Username "@${username}" is already in use.`;
        profFormError.hidden = false;
      }
      return;
    }

    const target = mods.find((m) => m.id === currentUser.id || m.username === currentUser.username);
    if (target) {
      target.name = name;
      target.username = username;
      target.password = password;
      target.avatar = pendingProfileAvatar;
      saveModerators(mods);
    }

    currentUser = {
      ...currentUser,
      name,
      username,
      avatar: pendingProfileAvatar
    };
    saveSession(currentUser);
    applyRoleUI();
  }

  profileModal.close();
  refreshAllViews();
  showToast('Profile updated successfully.');
});

function refreshAllViews() {
  updateStats();
  renderEventsList();
  renderNewsList();
  renderRequestsList();
  renderModeratorsList();
  renderHistoryList();
  renderAnalyticsView();
  renderFeedbackView();
}

function renderFeedbackView() {
  const listEl = document.getElementById('admin-feedback-list');
  const emptyEl = document.getElementById('admin-feedback-empty');
  const badgeEl = document.getElementById('nav-count-feedback');
  const searchEl = document.getElementById('admin-feedback-search');
  const query = (searchEl?.value || '').trim().toLowerCase();

  const allFeedback = getFeedbackList();
  const newCount = allFeedback.filter((f) => f.status === 'new').length;
  if (badgeEl) {
    badgeEl.textContent = String(newCount);
    badgeEl.hidden = newCount === 0;
  }

  const filtered = allFeedback.filter((item) => {
    if (activeFeedbackStatusFilter !== 'all' && item.status !== activeFeedbackStatusFilter) return false;
    if (query) {
      const hay = `${item.name} ${item.organization} ${item.country} ${item.email} ${item.topic} ${item.message}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (!listEl || !emptyEl) return;
  if (filtered.length === 0) {
    listEl.replaceChildren();
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  const frag = document.createDocumentFragment();

  filtered.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'admin-request-card';

    const top = document.createElement('div');
    top.className = 'admin-request-top';

    const left = document.createElement('div');
    const title = document.createElement('h3');
    title.className = 'admin-request-title';
    title.textContent = `${item.name}${item.organization ? ` · ${item.organization}` : ''}`;

    const meta = document.createElement('p');
    meta.className = 'admin-request-meta';
    const dt = item.createdAt ? new Date(item.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '';
    const ratingStr = item.rating > 0 ? `★ ${item.rating}/5` : 'No rating';
    meta.textContent = `${item.country} · ${item.email} · ${item.topic} · ${ratingStr} · ${dt}`;
    left.append(title, meta);

    const statusBadge = document.createElement('span');
    const badgeMap = {
      new: { cls: 'admin-status-badge--pending', label: 'New' },
      reviewed: { cls: 'admin-pill--action-update', label: 'Reviewed' },
      resolved: { cls: 'admin-status-badge--approved', label: 'Resolved' }
    };
    const bInfo = badgeMap[item.status] || badgeMap.new;
    statusBadge.className = `admin-status-badge ${bInfo.cls}`;
    statusBadge.textContent = bInfo.label;

    top.append(left, statusBadge);

    const msg = document.createElement('p');
    msg.className = 'admin-feedback-msg';
    msg.textContent = item.message;

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    if (item.status !== 'reviewed') {
      const revBtn = document.createElement('button');
      revBtn.type = 'button';
      revBtn.className = 'admin-btn admin-btn--ghost admin-btn--sm';
      revBtn.textContent = 'Mark Reviewed';
      revBtn.addEventListener('click', () => {
        updateFeedbackStatus(item.id, 'reviewed');
        renderFeedbackView();
      });
      actions.append(revBtn);
    }

    if (item.status !== 'resolved') {
      const resBtn = document.createElement('button');
      resBtn.type = 'button';
      resBtn.className = 'admin-btn admin-btn--primary admin-btn--sm';
      resBtn.textContent = 'Mark Resolved';
      resBtn.addEventListener('click', () => {
        updateFeedbackStatus(item.id, 'resolved');
        renderFeedbackView();
      });
      actions.append(resBtn);
    }

    if (isAdmin()) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'admin-btn admin-btn--danger-outline admin-btn--sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        deleteFeedbackEntry(item.id);
        renderFeedbackView();
        showToast('Feedback entry removed.');
      });
      actions.append(delBtn);
    }

    card.append(top, msg, actions);
    frag.append(card);
  });

  listEl.replaceChildren(frag);
}

document.querySelectorAll('#feedback-status-filters [data-fb-status]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFeedbackStatusFilter = btn.dataset.fbStatus || 'all';
    document.querySelectorAll('#feedback-status-filters [data-fb-status]').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
    });
    renderFeedbackView();
  });
});

document.getElementById('admin-feedback-search')?.addEventListener('input', renderFeedbackView);

window.addEventListener('storage', (event) => {
  if (event.key === 'wi_cms_feedback_v1') {
    renderFeedbackView();
  }
});

function renderAnalyticsView() {
  const marketsBody = document.getElementById('admin-analytics-markets-body');
  const benchBody = document.getElementById('admin-analytics-benchmark-body');
  const nfInt = new Intl.NumberFormat('en-US');
  const nfDec = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nfUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (marketsBody) {
    const totals = MARKETS_DATA.map((m) => m.arrivals2026.reduce((a, v) => a + (typeof v === 'number' ? v : 0), 0));
    const grandTotal = totals.reduce((a, b) => a + b, 0);
    const frag = document.createDocumentFragment();

    MARKETS_DATA.forEach((m, idx) => {
      const ytd = totals[idx];
      const share = grandTotal > 0 ? ((ytd / grandTotal) * 100).toFixed(1) : '0.0';
      let peakVal = -1;
      let peakIdx = 0;
      m.arrivals2026.forEach((v, i) => {
        if (typeof v === 'number' && v > peakVal) {
          peakVal = v;
          peakIdx = i;
        }
      });

      const tr = document.createElement('tr');
      const cells = [
        { text: m.name, cls: 'month-cell' },
        { text: nfInt.format(ytd), cls: 'num total-cell' },
        { text: `${share}%`, cls: 'num' },
        { text: `${MONTHS_2026[peakIdx].short} (${nfInt.format(peakVal)})`, cls: 'num' },
        { text: `${nfDec.format(m.los2025)} days`, cls: 'num' },
        { text: nfUsd.format(m.aspa2025), cls: 'num' },
      ];
      cells.forEach((c) => {
        const td = document.createElement('td');
        td.className = c.cls;
        td.textContent = c.text;
        tr.append(td);
      });
      frag.append(tr);
    });
    marketsBody.replaceChildren(frag);
  }

  if (benchBody) {
    const frag = document.createDocumentFragment();
    COMPETITOR_BENCHMARK_AU.forEach((row) => {
      const tr = document.createElement('tr');
      if (row.country === 'Indonesia') tr.className = 'is-highlighted';
      const cells = [
        { text: row.country, cls: 'month-cell' },
        { text: nfInt.format(row.y2025), cls: 'num' },
        { text: nfInt.format(row.y2026), cls: 'num total-cell' },
        { text: row.period2026, cls: 'num' },
      ];
      cells.forEach((c) => {
        const td = document.createElement('td');
        td.className = c.cls;
        td.textContent = c.text;
        tr.append(td);
      });
      frag.append(tr);
    });
    benchBody.replaceChildren(frag);
  }
}

const existingSession = readSession();
if (existingSession) {
  showDashboard(existingSession);
} else {
  showLogin();
}
