/* ==========================================================================
   Wonderful Indonesia — Color Scheme / Dark Mode Controller
   Follows Modern Web Guidance: <meta name="color-scheme"> + localStorage
   two-state toggle with system preference support and cross-tab sync.
   ========================================================================== */

const STORAGE_KEY = 'color-scheme';

function getMeta() {
  let meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    meta.content = 'light dark';
    document.head.append(meta);
  }
  return meta;
}

function readStoredScheme() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function writeStoredScheme(val) {
  try {
    if (val === 'light' || val === 'dark') {
      localStorage.setItem(STORAGE_KEY, val);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (e.g. blocked site data); theme still applies in-memory
  }
}

export function initTheme() {
  const meta = getMeta();
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  let currentOverride = readStoredScheme();

  const getSystemScheme = () => (mq.matches ? 'dark' : 'light');
  const getEffectiveScheme = () => currentOverride || getSystemScheme();

  const applyScheme = () => {
    meta.content = currentOverride || 'light dark';
    const effective = getEffectiveScheme();
    const isDark = effective === 'dark';

    document.querySelectorAll('#theme-toggle, [data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    });
  };

  applyScheme();

  document.querySelectorAll('#theme-toggle, [data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = getEffectiveScheme() === 'dark' ? 'light' : 'dark';
      const system = getSystemScheme();

      if (target !== system) {
        currentOverride = target;
        writeStoredScheme(target);
      } else {
        currentOverride = null;
        writeStoredScheme(null);
      }
      applyScheme();
    });
  });

  // React to OS theme changes when following system default (never clear an explicit override)
  mq.addEventListener('change', () => {
    applyScheme();
  });

  // Stay synced when theme is toggled in another tab
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    currentOverride = readStoredScheme();
    applyScheme();
  });
}
