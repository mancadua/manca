import { applyImageFit, getEvents, getRegistrationStatusInfo, renderFormattedText } from './content-store.js';
import { t } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createCalendarSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('aria-hidden', 'true');

  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('x', '2');
  rect.setAttribute('y', '3');
  rect.setAttribute('width', '12');
  rect.setAttribute('height', '11');
  rect.setAttribute('rx', '2');
  rect.setAttribute('fill', 'none');
  rect.setAttribute('stroke', 'currentColor');
  rect.setAttribute('stroke-width', '1.4');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M2 6.5H14M5.2 1.8V4.2M10.8 1.8V4.2');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.4');
  path.setAttribute('stroke-linecap', 'round');

  svg.append(rect, path);
  return svg;
}

function createPinSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute(
    'd',
    'M8 1.5C5.24 1.5 3 3.74 3 6.5C3 10.1 8 14.5 8 14.5C8 14.5 13 10.1 13 6.5C13 3.74 10.76 1.5 8 1.5ZM8 8.3C7.01 8.3 6.2 7.49 6.2 6.5C6.2 5.51 7.01 4.7 8 4.7C8.99 4.7 9.8 5.51 9.8 6.5C9.8 7.49 8.99 8.3 8 8.3Z'
  );
  path.setAttribute('fill', 'currentColor');

  svg.append(path);
  return svg;
}

function renderEventDetail() {
  const allEvents = getEvents();
  const params = new URLSearchParams(window.location.search);
  const requestedSlug = params.get('slug');
  const event = (requestedSlug && allEvents.find((item) => item.slug === requestedSlug)) || allEvents[0];
  if (!event) return;

  document.title = `${t(event.title)} | ${t('Wonderful Indonesia — East Asia & Oceania')}`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && event.overview[0]) {
    metaDesc.setAttribute('content', t(event.overview[0]));
  }

  // Hero Banner (uses dedicated heroImage & heroImageFit when set, else cover image)
  const heroImg = document.getElementById('event-hero-img');
  if (heroImg) {
    heroImg.src = event.heroImage || event.image;
    heroImg.alt = event.alt;
    applyImageFit(heroImg, event.heroImageFit || event.imageFit);
  }

  // Title
  const titleEl = document.getElementById('event-title');
  if (titleEl) titleEl.textContent = t(event.title);

  // Main Narrative + Event Information Bullet List
  const contentEl = document.getElementById('event-content');
  if (contentEl) {
    const frag = document.createDocumentFragment();

    if (event.richDescription) {
      const richWrap = document.createElement('div');
      richWrap.className = 'rich-text-block';
      renderFormattedText(richWrap, t(event.richDescription));
      frag.append(richWrap);
    } else {
      for (const para of event.overview || []) {
        const p = document.createElement('p');
        p.textContent = t(para);
        frag.append(p);
      }
    }

    const infoHeading = document.createElement('p');
    infoHeading.className = 'event-detail-info-heading';
    infoHeading.textContent = t('Event Information:');
    frag.append(infoHeading);

    const ul = document.createElement('ul');
    ul.className = 'event-detail-info-list';
    for (const item of event.infoList) {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = `${t(`${item.label}:`)} `;
      li.append(strong, document.createTextNode(t(item.value)));
      ul.append(li);
    }
    frag.append(ul);

    if (event.closingNote) {
      const closing = document.createElement('p');
      closing.textContent = t(event.closingNote);
      frag.append(closing);
    }

    contentEl.replaceChildren(frag);
  }

  // Secondary 3-Column Metadata Row
  const metaCategory = document.getElementById('event-meta-category');
  const metaOrganizer = document.getElementById('event-meta-organizer');
  const metaLocation = document.getElementById('event-meta-location');
  if (metaCategory) metaCategory.textContent = t(event.category);
  if (metaOrganizer) metaOrganizer.textContent = t(event.organizer);
  if (metaLocation) metaLocation.textContent = t(event.location);

  // Venue & Google Maps Embed
  const venueEl = document.getElementById('event-venue');
  const gmapsLink = document.getElementById('event-gmaps-link');
  const mapIframe = document.getElementById('event-map-iframe');
  if (venueEl) venueEl.textContent = t(event.venue);
  if (gmapsLink) gmapsLink.href = event.mapsUrl;
  if (mapIframe) {
    mapIframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(event.mapQuery)}&t=&z=12&ie=UTF8&iwloc=&output=embed`;
    mapIframe.title = `Map of ${t(event.location)}`;
  }

  // Right Sticky Sidebar
  const registerBtn = document.getElementById('event-register-btn');
  const sidebarDate = document.getElementById('sidebar-date');
  const sidebarParticipation = document.getElementById('sidebar-participation');
  const sidebarCityImg = document.getElementById('sidebar-city-img');
  const sidebarCityName = document.getElementById('sidebar-city-name');
  const sidebarCalendarLink = document.getElementById('sidebar-calendar-link');

  const regInfo = getRegistrationStatusInfo(event);

  if (registerBtn) {
    const labelSpan = registerBtn.querySelector('span');
    const arrowSvg = registerBtn.querySelector('svg');

    if (regInfo.isOpen) {
      registerBtn.classList.remove('is-disabled');
      registerBtn.removeAttribute('aria-disabled');
      if (labelSpan) labelSpan.textContent = regInfo.buttonLabel;
      if (arrowSvg) arrowSvg.style.display = '';

      if (event.registerUrl) {
        registerBtn.href = event.registerUrl;
        registerBtn.target = '_blank';
        registerBtn.rel = 'noopener noreferrer';
      } else {
        registerBtn.href = `mailto:marketing2@indonesia.travel?subject=${encodeURIComponent(`Registration Inquiry: ${event.title}`)}`;
        registerBtn.removeAttribute('target');
        registerBtn.removeAttribute('rel');
      }
    } else {
      registerBtn.classList.add('is-disabled');
      registerBtn.setAttribute('aria-disabled', 'true');
      registerBtn.removeAttribute('href');
      registerBtn.removeAttribute('target');
      registerBtn.removeAttribute('rel');
      if (labelSpan) labelSpan.textContent = regInfo.buttonLabel;
      if (arrowSvg) arrowSvg.style.display = 'none';
    }
  }

  if (sidebarDate) sidebarDate.textContent = t(event.dateRange);
  if (sidebarParticipation) {
    sidebarParticipation.textContent = `${t(event.participation)} · ${regInfo.label}`;
  }
  if (sidebarCityImg) {
    sidebarCityImg.src = event.image;
    sidebarCityImg.alt = event.alt;
    applyImageFit(sidebarCityImg, event.imageFit);
  }
  if (sidebarCityName) sidebarCityName.textContent = t(event.city);
  if (sidebarCalendarLink) {
    sidebarCalendarLink.href = `./?date=${event.calendarIso}#event-calendar`;
  }

  // Dedicated Mobile Quick-Summary & Register Bar (below title, hidden on desktop >= 56rem)
  if (titleEl) {
    let quickBar = document.getElementById('event-mobile-quickbar');
    if (!quickBar) {
      quickBar = document.createElement('div');
      quickBar.id = 'event-mobile-quickbar';
      quickBar.className = 'event-mobile-quickbar';
      titleEl.after(quickBar);
    }

    const metaWrap = document.createElement('div');
    metaWrap.className = 'event-mobile-quick-meta';

    const dateRow = document.createElement('p');
    dateRow.className = 'event-mobile-quick-row';
    dateRow.append(createCalendarSvg(), document.createTextNode(t(event.dateRange)));

    const locRow = document.createElement('p');
    locRow.className = 'event-mobile-quick-row';
    locRow.append(createPinSvg(), document.createTextNode(t(event.location)));

    const statusBadge = document.createElement('span');
    statusBadge.className = `event-reg-status event-reg-status--${regInfo.status} event-mobile-reg-pill`;
    const dot = document.createElement('span');
    dot.className = 'event-reg-dot';
    dot.setAttribute('aria-hidden', 'true');
    statusBadge.append(dot, document.createTextNode(regInfo.label));

    metaWrap.append(dateRow, locRow, statusBadge);

    if (regInfo.isOpen) {
      const mobileCta = document.createElement('a');
      mobileCta.className = 'btn btn--navy event-register-btn event-mobile-register-cta';
      const ctaText = document.createElement('span');
      ctaText.textContent = regInfo.buttonLabel;
      mobileCta.append(ctaText);
      if (event.registerUrl) {
        mobileCta.href = event.registerUrl;
        mobileCta.target = '_blank';
        mobileCta.rel = 'noopener noreferrer';
      } else {
        mobileCta.href = `mailto:marketing2@indonesia.travel?subject=${encodeURIComponent(`Registration Inquiry: ${event.title}`)}`;
      }
      quickBar.replaceChildren(metaWrap, mobileCta);
    } else {
      const calLink = document.createElement('a');
      calLink.className = 'btn btn--outline event-mobile-register-cta';
      calLink.href = `./?date=${event.calendarIso}#event-calendar`;
      calLink.textContent = t('View on Event Calendar');
      quickBar.replaceChildren(metaWrap, calLink);
    }
  }

  // Related Upcoming Events (3 other events, starting with the next chronological ones)
  const relatedGrid = document.getElementById('related-events-grid');
  if (relatedGrid) {
    const currentIndex = allEvents.findIndex((item) => item.slug === event.slug);
    const related = [];
    for (let offset = 1; offset < allEvents.length && related.length < 3; offset++) {
      related.push(allEvents[(currentIndex + offset) % allEvents.length]);
    }

    const frag = document.createDocumentFragment();
    for (const rel of related) {
      const card = document.createElement('article');
      card.className = 'poster-event-card poster-event-card--grid';

      const ribbon = document.createElement('span');
      ribbon.className = `poster-ribbon ${rel.categorySlug === 'bursa-pariwisata' ? 'poster-ribbon--bursa' : 'poster-ribbon--sales'}`;
      ribbon.textContent = t(rel.category);

      const frame = document.createElement('div');
      frame.className = 'poster-card-frame';

      const img = document.createElement('img');
      img.src = rel.image;
      img.alt = rel.alt;
      img.width = 640;
      img.height = 400;
      img.loading = 'lazy';
      applyImageFit(img, rel.imageFit);

      const scrim = document.createElement('div');
      scrim.className = 'poster-card-scrim';
      scrim.setAttribute('aria-hidden', 'true');

      const body = document.createElement('div');
      body.className = 'poster-card-body';

      const h3 = document.createElement('h3');
      const link = document.createElement('a');
      link.className = 'card-link';
      link.href = `event-detail?slug=${rel.slug}`;
      link.textContent = t(rel.title);
      h3.append(link);

      const meta = document.createElement('ul');
      meta.className = 'poster-card-meta';

      const liDate = document.createElement('li');
      const dateSpan = document.createElement('span');
      dateSpan.textContent = t(rel.shortDate);
      liDate.append(createCalendarSvg(), dateSpan);

      const liLoc = document.createElement('li');
      const locSpan = document.createElement('span');
      locSpan.textContent = t(rel.location);
      liLoc.append(createPinSvg(), locSpan);

      meta.append(liDate, liLoc);
      body.append(h3, meta);
      frame.append(img, scrim, body);
      card.append(ribbon, frame);
      frag.append(card);
    }

    relatedGrid.replaceChildren(frag);
  }
}

window.addEventListener('wi:langchange', renderEventDetail);

renderEventDetail();
