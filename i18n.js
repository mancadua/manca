/**
 * Wonderful Indonesia — East Asia & Oceania
 * Zero-dependency Multi-Language i18n Engine (EN default, ID, JA, KO, ZH)
 *
 * - Default language is strictly English ('EN').
 * - Selected language persists across all pages via localStorage ('wi_lang').
 * - Non-English dictionaries (i18n-id.js, i18n-ja.js, i18n-ko.js, i18n-zh.js)
 *   are lazy-loaded on demand so default EN pays 0 KB overhead.
 * - Snapshots original English text nodes & attributes in WeakMaps so switching
 *   between any languages is instant, lossless, and XSS-safe (no innerHTML).
 */

const STORAGE_KEY = 'wi_lang';
const SUPPORTED_LANGS = new Set(['EN', 'ID', 'JA', 'KO', 'ZH']);

const LANG_LOCALES = {
  EN: 'en-US',
  ID: 'id-ID',
  JA: 'ja-JP',
  KO: 'ko-KR',
  ZH: 'zh-CN'
};

const LANG_HTML_ATTR = {
  EN: 'en',
  ID: 'id',
  JA: 'ja',
  KO: 'ko',
  ZH: 'zh-Hans'
};

const LANG_LABELS = {
  EN: 'English (EN)',
  ID: 'Bahasa Indonesia (ID)',
  JA: '日本語 (JA)',
  KO: '한국어 (KO)',
  ZH: '中文 (ZH)'
};

const dictCache = new Map([['EN', {}]]);
const originalTextMap = new WeakMap();
const originalRichMap = new WeakMap();
const originalAttrMap = new WeakMap();

let currentLang = 'EN';
let currentDict = {};
let originalDocTitle = null;
let initialized = false;

function normalizeText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function readStoredLang() {
  try {
    const urlLang = new URLSearchParams(window.location.search).get('lang')?.toUpperCase();
    if (urlLang && SUPPORTED_LANGS.has(urlLang)) {
      localStorage.setItem(STORAGE_KEY, urlLang);
      return urlLang;
    }
    const saved = localStorage.getItem(STORAGE_KEY)?.toUpperCase();
    if (saved && SUPPORTED_LANGS.has(saved)) return saved;
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'EN';
}

async function loadDictionary(lang) {
  if (dictCache.has(lang)) return dictCache.get(lang);
  try {
    const mod = await import(`./i18n-${lang.toLowerCase()}.js`);
    const dict = mod.default || {};
    dictCache.set(lang, dict);
    return dict;
  } catch (err) {
    console.error(`[i18n] Failed to load dictionary for ${lang}:`, err);
    return {};
  }
}

export function getLang() {
  return currentLang;
}

export function getLocale() {
  return LANG_LOCALES[currentLang] || 'en-US';
}

export function t(enText, vars) {
  const raw = String(enText ?? '');
  if (!raw) return raw;

  let out = raw;
  if (currentLang !== 'EN') {
    if (Object.prototype.hasOwnProperty.call(currentDict, raw)) {
      out = currentDict[raw];
    } else {
      const key = normalizeText(raw);
      if (Object.prototype.hasOwnProperty.call(currentDict, key)) {
        out = currentDict[key];
      }
    }
  }

  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

export function formatMonthYear(year, monthIndex) {
  try {
    return new Intl.DateTimeFormat(getLocale(), { month: 'long', year: 'numeric' }).format(
      new Date(year, monthIndex, 1)
    );
  } catch {
    return `${year}-${monthIndex + 1}`;
  }
}

export function formatHumanDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(new Date(y, m - 1, d));
  } catch {
    return isoDate;
  }
}

const RICH_INLINE_TAGS = new Set(['EM', 'STRONG', 'BR']);

function isSimpleRichBlock(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
  if (!['P', 'H1', 'H2', 'H3', 'SPAN'].includes(el.tagName)) return false;
  if (el.closest('#lang-popover, script, style, svg')) return false;

  let hasInlineTag = false;
  for (const child of el.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) continue;
    if (child.nodeType === Node.ELEMENT_NODE && RICH_INLINE_TAGS.has(child.tagName)) {
      hasInlineTag = true;
      // Ensure nested children inside <em>/<strong> are only text
      for (const grand of child.childNodes) {
        if (grand.nodeType !== Node.TEXT_NODE) return false;
      }
      continue;
    }
    return false;
  }
  return hasInlineTag;
}

function getRichBlockLookupKey(el) {
  // Preserve explicit <br> as \n first, and also provide space-normalized fallback
  const parts = [];
  for (const child of el.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      parts.push(child.nodeValue || '');
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      if (child.tagName === 'BR') {
        parts.push('\n');
      } else {
        parts.push(child.textContent || '');
      }
    }
  }
  const withNewlines = parts
    .join('')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .join('\n')
    .trim();
  const singleLine = withNewlines.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  return { withNewlines, singleLine };
}

function renderMultilineSafe(el, text) {
  const lines = text.split('\n');
  const frag = document.createDocumentFragment();
  lines.forEach((line, idx) => {
    if (idx > 0) frag.append(document.createElement('br'));
    frag.append(document.createTextNode(line));
  });
  el.replaceChildren(frag);
}

function translateAttributes(root) {
  const ATTRS = ['placeholder', 'data-market', 'data-market-label', 'data-highlight'];
  const elements = root.querySelectorAll('[placeholder], [data-market], [data-market-label], [data-highlight]');

  for (const el of elements) {
    if (el.closest('#lang-popover')) continue;
    let saved = originalAttrMap.get(el);
    if (!saved) {
      saved = {};
      for (const attr of ATTRS) {
        if (el.hasAttribute(attr)) saved[attr] = el.getAttribute(attr);
      }
      originalAttrMap.set(el, saved);
    }

    for (const [attr, origVal] of Object.entries(saved)) {
      const nextVal = currentLang === 'EN' ? origVal : t(origVal);
      if (el.getAttribute(attr) !== nextVal) {
        el.setAttribute(attr, nextVal);
      }
    }
  }
}

export function translateSubtree(root = document.body) {
  if (!root) return;

  // 1. Translate document title
  if (root === document.body) {
    if (originalDocTitle === null) {
      originalDocTitle = document.title;
    }
    document.title = currentLang === 'EN' ? originalDocTitle : t(originalDocTitle);
  }

  // 2. Translate attributes
  translateAttributes(root);

  // 3. Handle rich inline blocks (elements with <br>, <em>, or <strong>)
  const handledRichElements = new Set();
  const candidates = root.querySelectorAll('p, h1, h2, h3, span');
  for (const el of candidates) {
    if (!originalRichMap.has(el)) {
      if (!isSimpleRichBlock(el)) continue;
      const { withNewlines, singleLine } = getRichBlockLookupKey(el);
      // Only snapshot if this full block has a matching translation (or contains <br>)
      // For elements like <li><strong>Label:</strong> text</li>, those are <li>, not matched here,
      // so their inner text nodes translate cleanly while keeping <strong> bold!
      const clone = [];
      for (const child of el.childNodes) clone.push(child.cloneNode(true));
      originalRichMap.set(el, { clone, withNewlines, singleLine });
    }

    const snap = originalRichMap.get(el);
    if (!snap) continue;

    if (currentLang === 'EN') {
      const frag = document.createDocumentFragment();
      for (const node of snap.clone) frag.append(node.cloneNode(true));
      el.replaceChildren(frag);
      handledRichElements.add(el);
      continue;
    }

    let translated = null;
    if (Object.prototype.hasOwnProperty.call(currentDict, snap.withNewlines)) {
      translated = currentDict[snap.withNewlines];
    } else if (Object.prototype.hasOwnProperty.call(currentDict, snap.singleLine)) {
      translated = currentDict[snap.singleLine];
    }

    if (translated !== null) {
      renderMultilineSafe(el, translated);
      handledRichElements.add(el);
    }
  }

  // 4. Walk all remaining leaf text nodes
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest('script, style, svg, #lang-popover, [data-i18n-skip]')) {
        return NodeFilter.FILTER_REJECT;
      }
      // Skip nodes inside already-translated rich blocks
      let p = parent;
      while (p && p !== root) {
        if (handledRichElements.has(p)) return NodeFilter.FILTER_REJECT;
        p = p.parentElement;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const textNodes = [];
  let n;
  while ((n = walker.nextNode())) textNodes.push(n);

  for (const node of textNodes) {
    if (!originalTextMap.has(node)) {
      originalTextMap.set(node, node.nodeValue || '');
    }
    const orig = originalTextMap.get(node);
    const trimmed = normalizeText(orig);
    if (!trimmed) continue;

    if (currentLang === 'EN') {
      if (node.nodeValue !== orig) node.nodeValue = orig;
      continue;
    }

    const translated = t(trimmed);
    if (translated !== trimmed) {
      const lead = orig.match(/^\s*/)?.[0] || '';
      const trail = orig.match(/\s*$/)?.[0] || '';
      const next = `${lead}${translated}${trail}`;
      if (node.nodeValue !== next) node.nodeValue = next;
    }
  }
}

function syncLangPickerUI() {
  const codeEl = document.getElementById('current-lang-code');
  const triggerEl = document.getElementById('lang-trigger');
  const optionsEl = document.getElementById('lang-options');

  if (codeEl) codeEl.textContent = currentLang;
  if (triggerEl) {
    triggerEl.setAttribute('aria-label', `Language: ${LANG_LABELS[currentLang] || currentLang}`);
  }
  if (optionsEl) {
    for (const btn of optionsEl.querySelectorAll('button[data-lang]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === currentLang));
    }
  }
}

export async function setLang(lang, { persist = true } = {}) {
  const code = String(lang || 'EN').toUpperCase();
  const nextLang = SUPPORTED_LANGS.has(code) ? code : 'EN';

  currentDict = nextLang === 'EN' ? {} : await loadDictionary(nextLang);
  currentLang = nextLang;

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage errors
    }
  }

  document.documentElement.lang = LANG_HTML_ATTR[nextLang] || 'en';
  syncLangPickerUI();
  translateSubtree(document.body);

  window.dispatchEvent(new CustomEvent('wi:langchange', { detail: { lang: nextLang } }));
}

export async function initI18n() {
  if (initialized) return currentLang;
  initialized = true;

  const initial = readStoredLang();
  await setLang(initial, { persist: false });
  return currentLang;
}
