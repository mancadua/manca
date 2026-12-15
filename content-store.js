/**
 * Shared Zero-Dependency Content Store (Events & News CMS Layer)
 *
 * Seeds from static `event-data.js` and `news-data.js`, and persists admin
 * additions, edits, and deletions in `localStorage` so changes made in
 * `/dashboard` appear immediately across Home (`/`), `/event`, `/event-detail`,
 * and `/news` — both locally and on static hosting (GitHub Pages).
 */

import { EVENTS_DATA } from './event-data.js';
import { NEWS_DATA } from './news-data.js';

export const EVENTS_STORAGE_KEY = 'wi_cms_events_v1';
export const NEWS_STORAGE_KEY = 'wi_cms_news_v1';
export const FEEDBACK_STORAGE_KEY = 'wi_cms_feedback_v1';

export const MARKET_OPTIONS = [
  { slug: 'china', label: 'China' },
  { slug: 'japan', label: 'Japan' },
  { slug: 'korea', label: 'South Korea' },
  { slug: 'australia', label: 'Australia' },
  { slug: 'taiwan', label: 'Taiwan' },
  { slug: 'new-zealand', label: 'New Zealand' },
  { slug: 'more', label: 'More' }
];

export const EVENT_CATEGORY_OPTIONS = [
  { slug: 'sales-mission', label: 'Sales Mission' },
  { slug: 'bursa-pariwisata', label: 'International Exhibition' }
];

export const NEWS_CATEGORY_OPTIONS = [
  { slug: 'quality-tourism', label: 'Quality Tourism' },
  { slug: 'market-expansion', label: 'Market Expansion' },
  { slug: 'international-promotion', label: 'International Promotion' },
  { slug: 'industry-update', label: 'Industry Update' }
];

export const REGISTRATION_STATUS_OPTIONS = [
  { value: 'open', label: 'Registration Open (Ongoing)' },
  { value: 'scheduled', label: 'Scheduled (Opens on specific date)' },
  { value: 'closed', label: 'Registration Closed' },
  { value: 'not-open', label: 'Registration Not Yet Open' }
];

export function getRegistrationStatusInfo(event = {}) {
  const rawStatus = event?.registrationStatus;
  const valid = ['open', 'scheduled', 'closed', 'not-open'];
  const status = valid.includes(rawStatus)
    ? rawStatus
    : (event?.registerUrl ? 'open' : 'not-open');

  const openDate = (event?.registrationOpenDate || '').trim();
  const formattedDate = openDate ? formatIsoToLabel(openDate) : 'TBA';

  if (status === 'open') {
    return {
      status,
      isOpen: true,
      openDate,
      formattedDate,
      label: 'Registration Open',
      buttonLabel: 'Register'
    };
  }
  if (status === 'scheduled') {
    return {
      status,
      isOpen: false,
      openDate,
      formattedDate,
      label: `Registration opens on: ${formattedDate}`,
      buttonLabel: `Opens on: ${formattedDate}`
    };
  }
  if (status === 'closed') {
    return {
      status,
      isOpen: false,
      openDate,
      formattedDate,
      label: 'Registration Closed',
      buttonLabel: 'Registration Closed'
    };
  }
  return {
    status: 'not-open',
    isOpen: false,
    openDate,
    formattedDate,
    label: 'Registration Not Yet Open',
    buttonLabel: 'Registration Not Yet Open'
  };
}

export const EVENT_IMAGE_PRESETS = [
  { label: 'Tokyo Skyline (Japan)', value: 'assets/images/event-tokyo.jpg' },
  { label: 'Tokyo Bay & Odaiba (Japan)', value: 'assets/images/event-tokyo-tej.jpg' },
  { label: 'Seoul Namsan Tower (South Korea)', value: 'assets/images/event-seoul.jpg' },
  { label: 'Seoul Gangnam & Han River (South Korea)', value: 'assets/images/event-seoul-sitf.jpg' },
  { label: 'Shanghai The Bund (China)', value: 'assets/images/event-shanghai.jpg' },
  { label: 'Shanghai Pudong Waterfront (China)', value: 'assets/images/event-shanghai-drt.jpg' },
  { label: 'Shenzhen & Chengdu (China)', value: 'assets/images/event-shenzhen-chengdu.jpg' },
  { label: 'Taipei 101 Skyline (Taiwan)', value: 'assets/images/event-taipei.jpg' },
  { label: 'Melbourne Yarra River (Australia)', value: 'assets/images/event-melbourne.jpg' },
  { label: 'Sydney Opera House (Australia)', value: 'assets/images/event-sydney.jpg' },
  { label: 'Sydney Harbour Twilight (Australia)', value: 'assets/images/event-sydney-luxperience.jpg' },
  { label: 'Auckland Sky Tower (New Zealand)', value: 'assets/images/event-auckland.jpg' },
  { label: 'Padar Island & Phinisi (Indonesia)', value: 'assets/images/about-padar-phinisi.jpg' },
  { label: 'Raja Ampat Islands (Indonesia)', value: 'assets/images/hero-raja-ampat.jpg' }
];

export const NEWS_IMAGE_PRESETS = [
  { label: 'Luxperience Sydney Pavilion', value: 'assets/images/news/luxperience-sydney.jpg' },
  { label: 'ASEAN-Japan Wellness Workshop', value: 'assets/images/news/asean-japan-wellness.jpg' },
  { label: 'Trip.com Excellent Partner Award', value: 'assets/images/news/tripcom-partner.jpg' },
  { label: 'Pemuteran Bay Marine Festival', value: 'assets/images/news/pemuteran-bay.jpg' },
  { label: 'China Famtrip Labuan Bajo', value: 'assets/images/news/china-famtrip-bajo.jpg' },
  { label: 'Gastronomy Showcase Australia', value: 'assets/images/news/gastronomy-australia.jpg' },
  { label: 'TransNusa Melbourne Route', value: 'assets/images/news/transnusa-melbourne.jpg' },
  { label: 'ASEAN-Korea Tourism Roundtable', value: 'assets/images/news/asean-korea-akrt.jpg' },
  { label: 'Padar Island & Phinisi', value: 'assets/images/about-padar-phinisi.jpg' }
];

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function inferEventMarkets(event) {
  if (Array.isArray(event.markets) && event.markets.length > 0) {
    return event.markets;
  }
  const haystack = `${event.country || ''} ${event.location || ''} ${event.title || ''}`.toLowerCase();
  const markets = [];
  if (haystack.includes('china') || haystack.includes('shanghai') || haystack.includes('shenzhen') || haystack.includes('chengdu') || haystack.includes('beijing')) {
    markets.push('china');
  }
  if (haystack.includes('japan') || haystack.includes('tokyo') || haystack.includes('osaka')) {
    markets.push('japan');
  }
  if (haystack.includes('korea') || haystack.includes('seoul') || haystack.includes('busan')) {
    markets.push('korea');
  }
  if (haystack.includes('australia') || haystack.includes('sydney') || haystack.includes('melbourne') || haystack.includes('brisbane')) {
    markets.push('australia');
  }
  if (haystack.includes('taiwan') || haystack.includes('taipei')) {
    markets.push('taiwan');
  }
  if (haystack.includes('new zealand') || haystack.includes('auckland')) {
    markets.push('new-zealand');
  }
  if (haystack.includes('oceania') || haystack.includes('fiji') || haystack.includes('macau')) {
    markets.push('more');
  }
  return markets.length ? markets : ['more'];
}

export function formatDateRange(startIso, endIso) {
  const s = String(startIso || '').split('-').map(Number);
  if (s.length !== 3 || s.some(Number.isNaN)) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [sy, sm, sd] = s;
  const e = String(endIso || startIso || '').split('-').map(Number);
  if (e.length !== 3 || e.some(Number.isNaN)) {
    return `${sd} ${months[sm - 1] || 'Jan'} ${sy}`;
  }
  const [ey, em, ed] = e;
  if (sy === ey && sm === em && sd === ed) {
    return `${sd} ${months[sm - 1] || 'Jan'} ${sy}`;
  }
  if (sy === ey && sm === em) {
    return `${sd}–${ed} ${months[sm - 1] || 'Jan'} ${sy}`;
  }
  if (sy === ey) {
    return `${sd} ${months[sm - 1] || 'Jan'}–${ed} ${months[em - 1] || 'Jan'} ${sy}`;
  }
  return `${sd} ${months[sm - 1] || 'Jan'} ${sy}–${ed} ${months[em - 1] || 'Jan'} ${ey}`;
}

export function formatBadgeDate(shortDate) {
  const raw = String(shortDate || '').trim();
  // e.g. "13–16 May 2027" -> { days: "13–16", month: "May 2027" }
  const dayRangeMatch = raw.match(/^(\d+(?:[–-]\d+)?)\s+(.+)$/);
  if (dayRangeMatch) {
    return { days: dayRangeMatch[1], month: dayRangeMatch[2] };
  }
  // e.g. "Aug–Sep 2027" or "March 2027" -> { days: "March", month: "2027" }
  const monthYearMatch = raw.match(/^(.+?)\s+(\d{4})$/);
  if (monthYearMatch) {
    return { days: monthYearMatch[1], month: monthYearMatch[2] };
  }
  return { days: raw || 'TBA', month: '2027' };
}

export function formatIsoToLabel(iso) {
  const parts = String(iso || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso || '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${parts[2]} ${months[parts[1] - 1] || 'Jan'} ${parts[0]}`;
}

function enrichEvent(ev) {
  const clone = structuredClone(ev);
  clone.markets = inferEventMarkets(clone);
  // Migrate legacy New Zealand events previously tagged as 'more'
  if (clone.markets.includes('more') && !clone.markets.includes('new-zealand')) {
    const txt = `${clone.country || ''} ${clone.location || ''} ${clone.title || ''}`.toLowerCase();
    if (txt.includes('new zealand') || txt.includes('auckland')) {
      clone.markets = clone.markets.map((m) => (m === 'more' ? 'new-zealand' : m));
    }
  }
  if (!clone.cardDesc) {
    clone.cardDesc = (clone.overview && clone.overview[0]) || clone.closingNote || '';
  }
  return clone;
}

export function hasCustomEvents() {
  try {
    return localStorage.getItem(EVENTS_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function getEvents() {
  try {
    const raw = localStorage.getItem(EVENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(enrichEvent);
      }
    }
  } catch {
    // Fall back to static seed
  }
  return EVENTS_DATA.map(enrichEvent);
}

export function saveEvents(events) {
  const normalized = events.map(enrichEvent);
  localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(normalized));
  window.dispatchEvent(new CustomEvent('wi:contentchange', { detail: { type: 'events' } }));
  return normalized;
}

export function resetEvents() {
  localStorage.removeItem(EVENTS_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('wi:contentchange', { detail: { type: 'events' } }));
  return getEvents();
}

export function hasCustomNews() {
  try {
    return localStorage.getItem(NEWS_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function getNews() {
  try {
    const raw = localStorage.getItem(NEWS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => structuredClone(item));
      }
    }
  } catch {
    // Fall back to static seed
  }
  return NEWS_DATA.map((item) => structuredClone(item));
}

export function saveNews(news) {
  const cloned = news.map((item) => structuredClone(item));
  localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(cloned));
  window.dispatchEvent(new CustomEvent('wi:contentchange', { detail: { type: 'news' } }));
  return cloned;
}

export function resetNews() {
  localStorage.removeItem(NEWS_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('wi:contentchange', { detail: { type: 'news' } }));
  return getNews();
}

/* ==========================================================================
   Role Auth, Moderator Accounts & Change-Request Approval Workflow
   ========================================================================== */
export const ADMIN_PROFILE_STORAGE_KEY = 'wi_cms_admin_profile_v1';
export const MODERATORS_STORAGE_KEY = 'wi_cms_moderators_v1';
export const REQUESTS_STORAGE_KEY = 'wi_cms_requests_v1';

const DEFAULT_ADMIN = {
  id: 'admin-root',
  role: 'admin',
  name: 'Super Administrator',
  username: '123',
  password: '123',
  avatar: '',
  division: 'Assistant Deputy for International Tourism Marketing II'
};

export function getAdminProfile() {
  try {
    const raw = localStorage.getItem(ADMIN_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username && parsed.password) {
        return { ...DEFAULT_ADMIN, ...parsed, role: 'admin', id: 'admin-root' };
      }
    }
  } catch {
    // Fallback to default admin
  }
  return { ...DEFAULT_ADMIN };
}

export function saveAdminProfile({ name, username, password, avatar }) {
  const current = getAdminProfile();
  const next = {
    ...current,
    name: String(name || current.name).trim() || current.name,
    username: String(username || current.username).trim() || current.username,
    password: String(password || current.password).trim() || current.password,
    avatar: avatar !== undefined ? String(avatar || '') : current.avatar || ''
  };
  localStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

const DEFAULT_MODERATORS = [
  {
    id: 'mod-default-1',
    name: 'Regional Content Moderator',
    username: 'mod',
    password: '123',
    division: 'East Asia & Oceania Content Team',
    active: true,
    createdAt: '2026-12-01T08:00:00.000Z'
  }
];

export function getModerators() {
  try {
    const raw = localStorage.getItem(MODERATORS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((m) => structuredClone(m));
    }
  } catch {
    // Fallback to seed moderator
  }
  return DEFAULT_MODERATORS.map((m) => structuredClone(m));
}

export function saveModerators(list) {
  const cloned = list.map((m) => structuredClone(m));
  localStorage.setItem(MODERATORS_STORAGE_KEY, JSON.stringify(cloned));
  return cloned;
}

export function authenticateUser(username, password) {
  const u = String(username || '').trim();
  const p = String(password || '').trim();
  if (!u || !p) return null;

  const admin = getAdminProfile();
  if (u === admin.username && p === admin.password) {
    return {
      id: admin.id,
      role: 'admin',
      name: admin.name,
      username: admin.username,
      avatar: admin.avatar || '',
      division: admin.division
    };
  }

  const mods = getModerators();
  const matched = mods.find((m) => m.username === u && m.password === p);
  if (!matched) return null;
  if (matched.active === false) {
    return { error: 'This moderator account has been deactivated by an Administrator.' };
  }
  return {
    id: matched.id,
    role: 'moderator',
    name: matched.name,
    username: matched.username,
    avatar: matched.avatar || '',
    division: matched.division || 'Content Moderator'
  };
}

export function getRequests() {
  try {
    const raw = localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((r) => structuredClone(r));
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveRequests(list) {
  const cloned = list.map((r) => structuredClone(r));
  localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(cloned));
  return cloned;
}

export function submitChangeRequest({
  contentType,
  action,
  targetId = null,
  targetTitle = '',
  payload = null,
  user
}) {
  const list = getRequests();
  const req = {
    id: `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    contentType, // 'event' | 'news'
    action, // 'create' | 'update' | 'delete'
    targetId,
    targetTitle: targetTitle || payload?.title || 'Untitled item',
    payload: payload ? structuredClone(payload) : null,
    submittedBy: user?.username || 'mod',
    submittedByName: user?.name || 'Moderator',
    submittedAt: new Date().toISOString(),
    status: 'pending',
    reviewedBy: null,
    reviewedAt: null,
    reviewNote: ''
  };
  list.unshift(req);
  saveRequests(list);
  return req;
}

export function approveChangeRequest(reqId, reviewerName = 'Super Administrator') {
  const requests = getRequests();
  const req = requests.find((r) => r.id === reqId);
  if (!req || req.status !== 'pending') return null;

  if (req.contentType === 'event') {
    const events = getEvents();
    if (req.action === 'create' && req.payload) {
      events.unshift(req.payload);
      saveEvents(events);
    } else if (req.action === 'update' && req.payload) {
      const idx = events.findIndex((e) => e.slug === req.targetId || e.id === req.targetId);
      if (idx >= 0) {
        events[idx] = req.payload;
      } else {
        events.unshift(req.payload);
      }
      saveEvents(events);
    } else if (req.action === 'delete') {
      const next = events.filter((e) => e.slug !== req.targetId && e.id !== req.targetId);
      saveEvents(next);
    }
  } else if (req.contentType === 'news') {
    const news = getNews();
    if (req.action === 'create' && req.payload) {
      news.unshift(req.payload);
      saveNews(news);
    } else if (req.action === 'update' && req.payload) {
      const idx = news.findIndex((n) => n.id === req.targetId);
      if (idx >= 0) {
        news[idx] = req.payload;
      } else {
        news.unshift(req.payload);
      }
      saveNews(news);
    } else if (req.action === 'delete') {
      const next = news.filter((n) => n.id !== req.targetId);
      saveNews(next);
    }
  }

  req.status = 'approved';
  req.reviewedBy = reviewerName;
  req.reviewedAt = new Date().toISOString();
  req.reviewNote = 'Approved and published to live website.';
  saveRequests(requests);
  return req;
}

export function rejectChangeRequest(reqId, reviewerName = 'Super Administrator', note = '') {
  const requests = getRequests();
  const req = requests.find((r) => r.id === reqId);
  if (!req || req.status !== 'pending') return null;

  req.status = 'rejected';
  req.reviewedBy = reviewerName;
  req.reviewedAt = new Date().toISOString();
  req.reviewNote = note.trim() || 'Declined by Administrator.';
  saveRequests(requests);
  return req;
}

export function withdrawChangeRequest(reqId) {
  const requests = getRequests().filter((r) => r.id !== reqId);
  saveRequests(requests);
  return requests;
}

/* ==========================================================================
   Image Upload Compression, Pan/Zoom Fit & Safe Rich-Text Formatting
   ========================================================================== */
export function compressImageFile(file, maxWidth = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function applyImageFit(imgEl, fit) {
  if (!imgEl) return;
  const x = typeof fit?.x === 'number' ? fit.x : 50;
  const y = typeof fit?.y === 'number' ? fit.y : 50;
  const scale = typeof fit?.scale === 'number' ? fit.scale : 1;
  imgEl.style.objectPosition = `${x}% ${y}%`;
  imgEl.style.transformOrigin = `${x}% ${y}%`;
  imgEl.style.transform = scale > 1.001 ? `scale(${scale.toFixed(2)})` : '';
}

function appendInlineFormatted(parent, text) {
  // Supports **bold** and *italic* using safe DOM nodes only (no innerHTML)
  const tokenRe = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.append(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = token.slice(2, -2);
      parent.append(strong);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const em = document.createElement('em');
      em.textContent = token.slice(1, -1);
      parent.append(em);
    }
    lastIndex = tokenRe.lastIndex;
  }
  if (lastIndex < text.length) {
    parent.append(document.createTextNode(text.slice(lastIndex)));
  }
}

export function renderFormattedText(container, rawText) {
  if (!container) return;
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const frag = document.createDocumentFragment();

  let currentList = null;
  let currentListType = null;

  const flushList = () => {
    if (currentList) {
      frag.append(currentList);
      currentList = null;
      currentListType = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    const numMatch = line.match(/^\d+[.)]\s+(.+)$/);

    if (bulletMatch) {
      if (currentListType !== 'ul') {
        flushList();
        currentList = document.createElement('ul');
        currentList.className = 'rich-list';
        currentListType = 'ul';
      }
      const li = document.createElement('li');
      appendInlineFormatted(li, bulletMatch[1]);
      currentList.append(li);
    } else if (numMatch) {
      if (currentListType !== 'ol') {
        flushList();
        currentList = document.createElement('ol');
        currentList.className = 'rich-list';
        currentListType = 'ol';
      }
      const li = document.createElement('li');
      appendInlineFormatted(li, numMatch[1]);
      currentList.append(li);
    } else {
      flushList();
      const p = document.createElement('p');
      appendInlineFormatted(p, line);
      frag.append(p);
    }
  }

  flushList();
  container.replaceChildren(frag);
}

export function stripFormatting(rawText) {
  return String(rawText || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) =>
      line
        .trim()
        .replace(/^[-*•]\s+/, '• ')
        .replace(/^\d+[.)]\s+/, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
    )
    .filter(Boolean)
    .join(' ');
}

/* ==========================================================================
   Admin Audit History & 7-Day Soft-Delete Recovery
   ========================================================================== */
export const HISTORY_STORAGE_KEY = 'wi_cms_history_v1';
export const RESTORE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function getHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((h) => structuredClone(h));
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveHistory(list) {
  const trimmed = list.slice(0, 200).map((h) => structuredClone(h));
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  return trimmed;
}

export function logHistory({
  entityType, // 'event' | 'news' | 'moderator'
  action, // 'create' | 'update' | 'delete' | 'restore' | 'approve' | 'decline'
  title,
  actorName = 'Super Administrator',
  actorUsername = '123',
  details = '',
  snapshot = null
}) {
  const list = getHistory();
  const now = Date.now();
  const entry = {
    id: `hist-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    entityType,
    action,
    title: title || 'Untitled',
    actorName,
    actorUsername,
    details,
    snapshot: snapshot ? structuredClone(snapshot) : null,
    createdAt: new Date(now).toISOString(),
    expiresAt: action === 'delete' && (entityType === 'event' || entityType === 'news')
      ? new Date(now + RESTORE_WINDOW_MS).toISOString()
      : null,
    restoredAt: null
  };
  list.unshift(entry);
  saveHistory(list);
  return entry;
}

export function isHistoryRestorable(entry) {
  if (!entry || entry.action !== 'delete' || !entry.snapshot || entry.restoredAt) return false;
  if (entry.entityType !== 'event' && entry.entityType !== 'news') return false;
  if (!entry.expiresAt) return false;
  return Date.now() <= new Date(entry.expiresAt).getTime();
}

export function getRestoreTimeRemaining(entry) {
  if (!entry?.expiresAt) return '';
  const diff = new Date(entry.expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired (> 7 days)';
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days >= 1) return `${days}d ${hours}h left to restore`;
  const mins = Math.max(1, Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000)));
  return hours >= 1 ? `${hours}h ${mins}m left to restore` : `${mins}m left to restore`;
}

export function restoreFromHistory(historyId, actor = { name: 'Super Administrator', username: '123' }) {
  const list = getHistory();
  const entry = list.find((h) => h.id === historyId);
  if (!entry || !isHistoryRestorable(entry)) return null;

  if (entry.entityType === 'event') {
    const events = getEvents();
    const exists = events.some((e) => e.slug === entry.snapshot.slug || e.id === entry.snapshot.id);
    if (!exists) {
      events.unshift(structuredClone(entry.snapshot));
      saveEvents(events);
    }
  } else if (entry.entityType === 'news') {
    const news = getNews();
    const exists = news.some((n) => n.id === entry.snapshot.id);
    if (!exists) {
      news.unshift(structuredClone(entry.snapshot));
      saveNews(news);
    }
  }

  entry.restoredAt = new Date().toISOString();
  saveHistory(list);

  logHistory({
    entityType: entry.entityType,
    action: 'restore',
    title: entry.title,
    actorName: actor.name,
    actorUsername: actor.username,
    details: `Restored deleted ${entry.entityType} back to live website.`
  });

  return entry;
}

/* ==========================================================================
   Feedback Submissions Store (B2B Feedback Form -> /dashboard Inbox)
   ========================================================================== */
export function getFeedbackList() {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFeedbackList(list) {
  try {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function addFeedbackEntry({
  name,
  organization = '',
  country = 'Other',
  email,
  topic = 'General Feedback',
  rating = 0,
  message
}) {
  const list = getFeedbackList();
  const parsedRating = Number(rating);
  const safeRating = Number.isFinite(parsedRating) && parsedRating > 0
    ? Math.max(1, Math.min(5, Math.round(parsedRating)))
    : 0;
  const entry = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: String(name || '').trim(),
    organization: String(organization || '').trim(),
    country: String(country || 'Other').trim(),
    email: String(email || '').trim(),
    topic: String(topic || 'General Feedback').trim(),
    rating: safeRating,
    message: String(message || '').trim(),
    status: 'new', // 'new' | 'reviewed' | 'resolved'
    createdAt: new Date().toISOString()
  };
  list.unshift(entry);
  saveFeedbackList(list);
  return entry;
}

export function updateFeedbackStatus(id, status) {
  const allowed = ['new', 'reviewed', 'resolved'];
  if (!allowed.includes(status)) return null;
  const list = getFeedbackList();
  const target = list.find((item) => item.id === id);
  if (!target) return null;
  target.status = status;
  target.updatedAt = new Date().toISOString();
  saveFeedbackList(list);
  return target;
}

export function deleteFeedbackEntry(id) {
  const list = getFeedbackList();
  const next = list.filter((item) => item.id !== id);
  saveFeedbackList(next);
  return next;
}
