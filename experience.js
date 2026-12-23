/* ==========================================================================
   Wonderful Indonesia — Interactive Quality Tourism Experience (/experience)
   4 Full Scroll Sections + Sticky Scroll-Spy + In-Section Tabs + B2B Matcher
   ========================================================================== */

// 1. In-Section Interactive Tabs (Key Highlights | B2B Market Fit | Sample Itinerary)
document.querySelectorAll('[data-pillar-tabs]').forEach((tabGroup) => {
  const section = tabGroup.closest('.experience-pillar');
  if (!section) return;
  const buttons = tabGroup.querySelectorAll('[data-tab]');
  const panels = section.querySelectorAll('[data-panel]');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.panel !== target;
      });
    });
  });
});

// 2. Sticky Scroll-Spy & Smooth Reveal
const pillarSections = ['gastronomy', 'wellness', 'marine', 'moslem-friendly']
  .map((id) => document.getElementById(id))
  .filter(Boolean);
const spyLinks = document.querySelectorAll('[data-spy-target]');
const heroPills = document.querySelectorAll('[data-scroll-pillar]');

function setActiveSpy(id) {
  spyLinks.forEach((link) => link.classList.toggle('is-active', link.dataset.spyTarget === id));
  heroPills.forEach((pill) => pill.classList.toggle('is-active', pill.dataset.scrollPillar === id));
}

function syncScrollSpy() {
  if (!pillarSections.length) return;
  let current = pillarSections[0].id;
  for (const sec of pillarSections) {
    const rect = sec.getBoundingClientRect();
    if (rect.top <= 220) {
      current = sec.id;
    }
  }
  setActiveSpy(current);
}

let spyTicking = false;
const onExpScroll = () => {
  if (spyTicking) return;
  spyTicking = true;
  requestAnimationFrame(() => {
    syncScrollSpy();
    spyTicking = false;
  });
};
window.addEventListener('scroll', onExpScroll, { passive: true });
document.addEventListener('scroll', onExpScroll, { capture: true, passive: true });
window.addEventListener('resize', syncScrollSpy, { passive: true });
syncScrollSpy();

// 3. Smart B2B Package Matcher (scrolls directly to recommended pillar section)
const PILLAR_META = {
  gastronomy: { num: '01', title: 'Gastronomy', url: 'https://drive.google.com/drive/folders/15u5LuVIeSYx2vUP_KM6qfzzpc7OQ3n1i?usp=drive_link' },
  wellness: { num: '02', title: 'Wellness Tourism', url: 'https://drive.google.com/drive/folders/1ecQHhl8LMGJBsUOlr6el4nn5eihGGOgT?usp=sharing' },
  marine: { num: '03', title: 'Marine Tourism', url: 'https://drive.google.com/drive/folders/1Xec5Xise6diVS3TpE5C6unMye7kS6ldu?usp=sharing' },
  'moslem-friendly': { num: '04', title: 'Moslem-Friendly Tourism', url: 'https://drive.google.com/drive/folders/1DdmCnSDVZd6Z5oEo74vIUWGdxYqvGWtE?usp=sharing' },
};

const MATCHER_PRESETS = {
  australia: {
    los: '9.33 days',
    aspa: '$1,436.81',
    personas: {
      wellness: { pillar: 'wellness', pitch: 'Australian winter-sun travelers love 7–10 day Bali & Lombok spa retreats paired with coastal villas.' },
      culinary: { pillar: 'gastronomy', pitch: 'Pair Ubud farm-to-table dining and specialty coffee estates with Lombok or Yogyakarta heritage.' },
      marine: { pillar: 'marine', pitch: 'High demand for private Phinisi charters in Komodo & Raja Ampat among AU adventure & luxury buyers.' },
      family: { pillar: 'moslem-friendly', pitch: 'Seamless family resorts across Bali, Jakarta, and Lombok with certified dining and multi-gen amenities.' },
    },
  },
  korea: {
    los: '7.79 days',
    aspa: '$1,609.00',
    personas: {
      wellness: { pillar: 'wellness', pitch: 'Highest spenders ($1,609/trip) seeking digital-detox nature sanctuaries and luxury villa spas.' },
      culinary: { pillar: 'gastronomy', pitch: '61% of Korean travelers seek place-exclusive coffee, batik & artisanal local gastronomy.' },
      marine: { pillar: 'marine', pitch: 'Labuan Bajo & Bali marine-luxury combos fit mini-honeymoon and boutique resort segments.' },
      family: { pillar: 'moslem-friendly', pitch: 'Curated cultural heritage & inclusive luxury resorts with private family-friendly experiences.' },
    },
  },
  japan: {
    los: '6.48 days',
    aspa: '$1,280.00',
    personas: {
      wellness: { pillar: 'wellness', pitch: 'AJC-aligned restorative spa, hot-spring, and nature healing retreats ideal for Aug–Sep peak.' },
      culinary: { pillar: 'gastronomy', pitch: 'Royal Javanese cuisine, specialty Toraja/Gayo coffee, and UNESCO cultural circuits.' },
      marine: { pillar: 'marine', pitch: 'Premium Komodo, Bali marine, and Bunaken eco-certified diving itineraries.' },
      family: { pillar: 'moslem-friendly', pitch: 'High-trust heritage trails across Jakarta, Bandung, Yogyakarta, and Lombok.' },
    },
  },
  'new-zealand': {
    los: '10.60 days',
    aspa: '$1,535.19',
    personas: {
      wellness: { pillar: 'wellness', pitch: 'Longest-staying visitors (10.60 days) ideal for extended Bali + Lombok holistic retreats.' },
      culinary: { pillar: 'gastronomy', pitch: 'Slow-travel spice route, coffee plantation stays, and regional culinary immersion.' },
      marine: { pillar: 'marine', pitch: 'Top fit for multi-island Phinisi liveaboards, surfing, and Coral Triangle dive expeditions.' },
      family: { pillar: 'moslem-friendly', pitch: 'Multi-island family comfort itineraries blending cultural landmarks and coastal resorts.' },
    },
  },
  china: {
    los: '7–9 days',
    aspa: 'High-Growth OTA',
    personas: {
      wellness: { pillar: 'wellness', pitch: 'Luxury wellness resorts in Bali and Bintan paired with private spa & holistic recovery.' },
      culinary: { pillar: 'gastronomy', pitch: 'Seafood, tropical fruit & heritage spice route experiences across Bali, Manado, and Jakarta.' },
      marine: { pillar: 'marine', pitch: 'Strong OTA demand for diving in Manado/Bunaken, Komodo, and Raja Ampat.' },
      family: { pillar: 'moslem-friendly', pitch: 'Family-friendly island resorts and cultural heritage circuits across Java & Bali.' },
    },
  },
};

const matcherMarketEl = document.getElementById('matcher-market');
const matcherPersonaEl = document.getElementById('matcher-persona');
const matcherResultEl = document.getElementById('matcher-result');

function renderMatcher() {
  if (!matcherMarketEl || !matcherPersonaEl || !matcherResultEl) return;
  const marketData = MATCHER_PRESETS[matcherMarketEl.value] || MATCHER_PRESETS.australia;
  const rec = marketData.personas[matcherPersonaEl.value] || marketData.personas.wellness;
  const pillar = PILLAR_META[rec.pillar] || PILLAR_META.gastronomy;

  const frag = document.createDocumentFragment();
  const top = document.createElement('div');
  top.className = 'exp-matcher-top';
  const badge = document.createElement('span');
  badge.className = 'data-metric-badge data-metric-badge--gold';
  badge.textContent = `Recommended Pillar · ${pillar.num} ${pillar.title}`;
  const metrics = document.createElement('span');
  metrics.className = 'exp-matcher-stats';
  metrics.textContent = `Avg Stay: ${marketData.los} · Avg Spend: ${marketData.aspa}`;
  top.append(badge, metrics);

  const pitch = document.createElement('p');
  pitch.className = 'exp-matcher-pitch';
  pitch.textContent = rec.pitch;

  const actions = document.createElement('div');
  actions.className = 'exp-matcher-actions';

  const jumpLink = document.createElement('a');
  jumpLink.className = 'btn btn--navy';
  jumpLink.href = `#${rec.pillar}`;
  jumpLink.textContent = `Jump to ${pillar.title} ↑`;
  jumpLink.addEventListener('click', () => {
    const sec = document.getElementById(rec.pillar);
    const itBtn = sec?.querySelector('[data-tab="itinerary"]');
    itBtn?.click();
  });

  const dlLink = document.createElement('a');
  dlLink.className = 'btn btn--outline';
  dlLink.href = pillar.url;
  dlLink.target = '_blank';
  dlLink.rel = 'noopener noreferrer';
  dlLink.textContent = `Download ${pillar.title} Guidebook ↗`;

  actions.append(jumpLink, dlLink);
  frag.append(top, pitch, actions);
  matcherResultEl.replaceChildren(frag);
}

matcherMarketEl?.addEventListener('change', renderMatcher);
matcherPersonaEl?.addEventListener('change', renderMatcher);
renderMatcher();
