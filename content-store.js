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

export const MARKET_OPTIONS = [
  { slug: 'china', label: 'China' },
  { slug: 'japan', label: 'Japan' },
  { slug: 'korea', label: 'South Korea' },
  { slug: 'australia', label: 'Australia' },
  { slug: 'taiwan', label: 'Taiwan' },
  { slug: 'more', label: 'New Zealand & Oceania' }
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
  if (haystack.includes('new zealand') || haystack.includes('auckland') || haystack.includes('oceania') || haystack.includes('fiji') || haystack.includes('macau')) {
    markets.push('more');
  }
  return markets.length ? markets : ['more'];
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
