# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This repository is the **Wonderful Indonesia — East Asia & Oceania** regional tourism landing page. It is a zero-dependency, static front-end application built with semantic HTML5, modern CSS, and vanilla ES Modules, served locally by a lightweight Node.js HTTP server.

There is no bundler, package manager, or build step. Edits to HTML, CSS, and JS take effect immediately on browser reload.

## Repository Structure

```text
.
├── index.html       # Home landing page markup, inline SVG icons/flags/ornaments, and native <dialog> search modal
├── event.html       # Dedicated /event directory page displaying all featured events with category filters
├── styles.css       # Design tokens, logical-property layout, container queries, anchor positioning, and responsive rules
├── app.js           # Vanilla ES module handling responsive nav, popovers, market cards, calendar widget, search, and event filters
├── server.mjs       # Zero-dependency Node.js static file server with clean extensionless HTML routes (default http://127.0.0.1:4173)
└── assets/
    └── images/      # Static photography (JPG) and Wonderful Indonesia brand logo (WEBP)
```

## Running Locally

Requires Node.js (ESM support, e.g., Node 18+).

```sh
node server.mjs
```

- Default URL: `http://127.0.0.1:4173`
- Override port via environment variable:
  - PowerShell: `$env:PORT=3000; node server.mjs`
  - Bash: `PORT=3000 node server.mjs`
- `server.mjs` binds strictly to `127.0.0.1`, sets `Cache-Control: no-cache`, and validates resolved paths to prevent directory traversal.
- Note: Do not open `index.html` directly via `file://` when testing `app.js` because `<script type="module">` requires HTTP(S).

## Architecture & Conventions

### HTML (`index.html`)
- **Semantic structure**: Uses `<header>`, `<main>`, `<section>`, `<article>`, `<nav>`, `<search>`, `<dialog>`, `<footer>`, and a `.skip-link`.
- **Single-tree navigation**: `#site-menu` serves both the wide inline desktop nav and the narrow mobile popover without duplicating link markup.
- **Native UI primitives**: Uses the Popover API (`popover="auto"`, `popovertarget`) for the mobile menu and language switcher, and `<dialog closedby="any">` for the search modal.
- **Media & performance**: All `<img>` elements include explicit `width` and `height` attributes. The hero image uses `fetchpriority="high"`; below-the-fold images use `loading="lazy"`. Decorative SVGs carry `aria-hidden="true"`.
- **Typography**: Loads `Playfair Display` (serif display) and `Plus Jakarta Sans` (UI/body sans) from Google Fonts.

### CSS (`styles.css`)
- **Design tokens**: Colors, typography, shadows, radii, and `--container-max` (`72rem`) are defined in `:root`. Reuse existing variables rather than hardcoding new palette values.
- **Logical properties**: Prefer logical properties (`inline-size`, `block-size`, `margin-inline`, `padding-block`, `inset-block-start`, etc.) to stay consistent with the stylesheet.
- **Modern CSS with fallbacks**:
  - CSS Anchor Positioning (`anchor-name`, `position-area`) for floating popovers, paired with `@supports not (position-area: block-end)` and JS coordinate fallback in `app.js`.
  - Popover fallback `@supports not selector(:popover-open)` and conditional polyfill loading in `app.js`.
  - Container queries (`@container card`), fluid `clamp()` sizing, and stretched card links (`.card-link::after`).
- **Accessibility & motion**: Preserve `:focus-visible` outlines, `@media (prefers-reduced-motion: reduce)` / `no-preference` guards, and `@media (forced-colors: active)` rules.

### JavaScript (`app.js`)
Organized into five modular sections (no build tools or external dependencies except the conditional Popover polyfill from unpkg when native `HTMLElement.prototype.popover` is absent):
1. **Responsive Site Navigation**: Uses `ResizeObserver` on `#site-header` to measure whether `.header-inner` fits inline (`>= 760px`), toggling `.is-wide` and the `popover` attribute on `#site-menu`.
2. **Floating Header Popover**: Wires `#lang-popover` (`aria-expanded` syncing, JS positioning fallback, language pill label updates).
3. **Focus Region Market Cards**: Toggles `.is-active`, `aria-pressed`, and `#market-detail-bar` using `data-market` and `data-highlight` attributes on `.market-card` buttons.
4. **Interactive Event Calendar**: Renders month grids from `CALENDAR_EVENTS` (defaulting to April 2027 / `2027-04-03`), supports prev/next month navigation, and listens to `[data-calendar-jump]` links on event cards.
5. **Native Modal Search Dialog**: Filters `SEARCH_INDEX` live on input and smooth-scrolls to the selected section anchor on click or form submit.

**DOM safety**: Construct dynamic elements with `document.createElement`, `textContent`, and `replaceChildren()` (as done in `renderCalendar`, `updateSelectedCaption`, and `renderSearchItems`). Avoid `innerHTML`.

## Keeping Content Synchronized

Event and news items appear in multiple places. When adding, editing, or removing content, update all relevant sources together:
- **Upcoming Events**:
  1. Cards in `index.html` (`#featured-events`, including `data-calendar-jump="YYYY-MM-DD"`) and `event.html` (`#featured-events`, including `data-category` and `./?date=YYYY-MM-DD#event-calendar` links).
  2. Date entries in `CALENDAR_EVENTS` in `app.js`.
  3. Entries in `SEARCH_INDEX` in `app.js`.
- **News & Updates**:
  1. Cards in `index.html` (`#news-updates`).
  2. Corresponding dates in `CALENDAR_EVENTS` (if tracked on the calendar) and items in `SEARCH_INDEX` in `app.js`.
- **Focus Region Markets**:
  - Update `.market-card` buttons (`data-market`, `data-highlight`, inline flag SVG) in `index.html` and, if needed, the focus region entry in `SEARCH_INDEX` in `app.js`.
- **Static Assets**:
  - Place new images in `assets/images/` and ensure their file extensions are listed in `MIME` inside `server.mjs`.

## Verification Checklist

After making changes, run `node server.mjs` and verify in a browser:
- No console errors or 404s for assets, fonts, or scripts.
- Header switches cleanly between inline desktop nav and mobile popover menu across narrow and wide viewports.
- Language switcher and search modal open, update ARIA states, and dismiss properly (including via Escape / light-dismiss).
- Clicking `.market-card` buttons updates and dismisses `#market-detail-bar`.
- Calendar month navigation, date selection, and event card `[data-calendar-jump]` links work as expected.
