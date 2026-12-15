/* ==========================================================================
   Wonderful Indonesia — Past Event Documentation Archive (/documentation)
   ========================================================================== */

const DOCUMENTATION_ITEMS = [
  {
    id: 'doc-luxperience-sydney-2026',
    title: 'Luxperience Sydney 2026',
    market: 'australia',
    marketLabel: 'Australia',
    category: 'International Exhibition',
    date: '1 Dec 2026',
    location: 'Sydney, Australia',
    image: 'assets/images/event-sydney-luxperience.jpg',
    summary:
      'Wonderful Indonesia showcased ultra-luxury resorts, private phinisi charters, and curated wellness retreats to Australian luxury travel advisors.',
    highlights: [
      'IDR 56.03 billion in potential foreign exchange generated',
      '12 Indonesian luxury hospitality & DMC co-exhibitors',
      '180+ pre-scheduled B2B buyer appointments across 3 days'
    ]
  },
  {
    id: 'doc-asean-japan-wellness-2026',
    title: 'ASEAN–Japan Regional Wellness Tourism Forum',
    market: 'japan',
    marketLabel: 'Japan',
    category: 'Sales Mission',
    date: '24 Nov 2026',
    location: 'Tokyo, Japan',
    image: 'assets/images/news-culture.jpg',
    summary:
      'Collaborative policy and B2B industry workshop advancing sustainable wellness, spa, and nature-healing itineraries for Japanese outbound planners.',
    highlights: [
      'Joint promotional framework with the ASEAN–Japan Centre (AJC)',
      'Featured Bali, Yogyakarta, and Lake Toba wellness circuits',
      'Direct networking with 45+ Japanese outbound tour operators'
    ]
  },
  {
    id: 'doc-china-partner-award-2026',
    title: 'China Tourism Promotion & Partner Recognition',
    market: 'china',
    marketLabel: 'China',
    category: 'Sales Mission',
    date: '23 Nov 2026',
    location: 'Shanghai, China',
    image: 'assets/images/news-roadshow.jpg',
    summary:
      'Ministry of Tourism recognized as "Excellent Partner of the Year" alongside B2B trade roadshows strengthening airline and OTA connectivity.',
    highlights: [
      'Awarded "Excellent Partner of the Year" for active destination promotion',
      'Strategic co-marketing alignment with major Chinese OTAs & carriers',
      'Showcased marine diving, cultural heritage, and family resort packages'
    ]
  },
  {
    id: 'doc-tej-tokyo-2026',
    title: 'Tourism Expo Japan (TEJ) Pavilion 2026',
    market: 'japan',
    marketLabel: 'Japan',
    category: 'International Exhibition',
    date: '26 Sep 2026',
    location: 'Tokyo, Japan',
    image: 'assets/images/event-tokyo-tej.jpg',
    summary:
      'The Wonderful Indonesia pavilion presented cultural performances, specialty coffee tastings, and B2B trade desks at Asia’s flagship travel expo.',
    highlights: [
      'Over 4,200 trade & consumer visitors engaged at the pavilion',
      '16 Indonesian sellers representing Bali, Java, and East Nusa Tenggara',
      'Live gamelan, batik showcase, and Indonesian specialty coffee bar'
    ]
  },
  {
    id: 'doc-sitf-seoul-2026',
    title: 'Seoul International Travel Fair (SITF) 2026',
    market: 'korea',
    marketLabel: 'South Korea',
    category: 'International Exhibition',
    date: '14 Jun 2026',
    location: 'Seoul, South Korea',
    image: 'assets/images/event-seoul-sitf.jpg',
    summary:
      'Focused B2B and consumer showcase highlighting Indonesian honeymoon villas, wellness resorts, and Beyond-Bali nature escapes for Korean travelers.',
    highlights: [
      '95+ B2B business-matching sessions with Korean OTAs and wholesalers',
      'High buyer interest in Lombok, Labuan Bajo, and Ubud wellness stays',
      'Promoted direct flight connectivity from Incheon to Denpasar & Jakarta'
    ]
  },
  {
    id: 'doc-taipei-roadshow-2026',
    title: 'Taipei Travel Showcase & Trade Matching',
    market: 'taiwan',
    marketLabel: 'Taiwan',
    category: 'Sales Mission',
    date: '18 May 2026',
    location: 'Taipei, Taiwan',
    image: 'assets/images/event-taipei.jpg',
    summary:
      'Table-top business matching connecting Indonesian hotels and DMCs with leading Taiwanese group tour planners and MICE organizers.',
    highlights: [
      '60+ Taiwanese travel agencies & corporate incentive planners attended',
      'Strong demand for multi-generation family resorts and culinary tours',
      'Dedicated destination briefing on Bali, Bandung, and Surabaya–Bromo'
    ]
  }
];

const gridEl = document.getElementById('doc-grid');
const filterBtns = document.querySelectorAll('#doc-filters [data-doc-filter]');
const modalEl = document.getElementById('doc-modal');
const modalCloseBtn = document.getElementById('doc-modal-close');
const modalMetaEl = document.getElementById('doc-modal-meta');
const modalTitleEl = document.getElementById('doc-modal-title');
const modalImgEl = document.getElementById('doc-modal-img');
const modalSummaryEl = document.getElementById('doc-modal-summary');
const modalHighlightsEl = document.getElementById('doc-modal-highlights');

let activeFilter = 'all';

function openDocModal(item) {
  if (!modalEl) return;
  if (modalMetaEl) modalMetaEl.textContent = `${item.date} · ${item.location} · ${item.category}`;
  if (modalTitleEl) modalTitleEl.textContent = item.title;
  if (modalImgEl) {
    modalImgEl.src = item.image;
    modalImgEl.alt = item.title;
  }
  if (modalSummaryEl) modalSummaryEl.textContent = item.summary;
  if (modalHighlightsEl) {
    const frag = document.createDocumentFragment();
    item.highlights.forEach((h) => {
      const li = document.createElement('li');
      li.textContent = h;
      frag.append(li);
    });
    modalHighlightsEl.replaceChildren(frag);
  }
  modalEl.showModal();
}

modalCloseBtn?.addEventListener('click', () => modalEl?.close());

function renderDocs() {
  if (!gridEl) return;
  const items = activeFilter === 'all'
    ? DOCUMENTATION_ITEMS
    : DOCUMENTATION_ITEMS.filter((it) => it.market === activeFilter);

  const frag = document.createDocumentFragment();
  items.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'data-card doc-card';

    const media = document.createElement('div');
    media.className = 'doc-card-media';
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.title;
    img.width = 640;
    img.height = 400;
    img.loading = 'lazy';

    const badge = document.createElement('span');
    badge.className = 'doc-date-badge';
    badge.textContent = item.date;
    media.append(img, badge);

    const body = document.createElement('div');
    body.className = 'doc-card-body';

    const meta = document.createElement('p');
    meta.className = 'doc-card-meta';
    meta.textContent = `${item.location} · ${item.marketLabel}`;

    const h3 = document.createElement('h2');
    h3.className = 'doc-card-title';
    h3.textContent = item.title;

    const p = document.createElement('p');
    p.className = 'doc-card-summary';
    p.textContent = item.summary;

    const foot = document.createElement('div');
    foot.className = 'doc-card-foot';

    const pill = document.createElement('span');
    pill.className = item.category === 'International Exhibition' ? 'tag-pill tag-pill--bursa' : 'tag-pill';
    pill.textContent = item.category;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'doc-view-btn';
    btn.textContent = 'View Highlights →';
    btn.addEventListener('click', () => openDocModal(item));

    foot.append(pill, btn);
    body.append(meta, h3, p, foot);
    card.append(media, body);
    frag.append(card);
  });

  gridEl.replaceChildren(frag);
}

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.docFilter || 'all';
    filterBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderDocs();
  });
});

renderDocs();
