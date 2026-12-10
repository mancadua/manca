/* ==========================================================================
   Wonderful Indonesia — Color Scheme / Dark Mode Controller
   Defaults to Light Mode for all new visitors; persists explicit user toggle
   ('light' | 'dark') in localStorage and syncs across open tabs.
   ========================================================================== */

const STORAGE_KEY = 'color-scheme';

function getMeta() {
  let meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    meta.content = 'light';
    document.head.append(meta);
  }
  return meta;
}

function readStoredScheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function writeStoredScheme(val) {
  try {
    localStorage.setItem(STORAGE_KEY, val === 'dark' ? 'dark' : 'light');
  } catch {
    // Ignore storage errors (e.g. blocked site data); theme still applies in-memory
  }
}

export function initTheme() {
  const meta = getMeta();
  let currentScheme = readStoredScheme();

  const applyScheme = () => {
    const isDark = currentScheme === 'dark';
    meta.content = isDark ? 'dark' : 'light';

    document.querySelectorAll('#theme-toggle, [data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    });
  };

  applyScheme();

  document.querySelectorAll('#theme-toggle, [data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentScheme = currentScheme === 'dark' ? 'light' : 'dark';
      writeStoredScheme(currentScheme);
      applyScheme();
    });
  });

  // Stay synced when theme is toggled in another tab
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    currentScheme = readStoredScheme();
    applyScheme();
  });
}
